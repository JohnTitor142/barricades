// Les salons : le serveur tient le monstre, les vies et les relèves ; chaque joueur tient son propre chasseur et dit s'il est touché.
// (Ce que je vois est ce qui compte : une roulade réussie à l'écran l'est toujours. On joue entre amis, pas de triche à craindre.)
// Aucune horloge ni réseau ici : on lui donne le temps et une fonction d'envoi, donc tout se teste.
import { WEAPONS } from '../../shared/src/content/weapons.ts';
import { ARENA, type Boss, beginDuel, createBoss, hearRoar, hurtBoss, moveBoss, parry, type Prey, safeDistance, settleDuel, tickAttack, tickShots, toughness } from '../../shared/src/boss.ts';
import { BOSSES, FIRST_FOE, HP_SCALE, HUNTED } from '../../shared/src/content/bosses.ts';
import { SLAYER } from '../../shared/src/content/weapon.ts';
import type { Worn } from '../../shared/src/content/armor.ts';
import { armorOf } from '../../shared/src/loot.ts';
import { ARMS } from '../../shared/src/content/arsenal.ts';
import { HARVEST } from '../../shared/src/content/harvest.ts';
import { setTrap, throwSmoke, tickGear } from '../../shared/src/gear.ts';
import { SMOKE, TRAP, TRAPS, type TrapKind } from '../../shared/src/content/traps.ts';
import { gauge } from '../../shared/src/stagger.ts';
import { COOP, roomCode } from '../../shared/src/coop.ts';
import { type Charge, ailingView } from '../../shared/src/ailments.ts';
import { woundView } from '../../shared/src/wound.ts';
import { type Tally, newTally, strike, takeOwn } from '../../shared/src/tally.ts';
import { BOURG } from '../../shared/src/content/bourg.ts';
import { atGate } from '../../shared/src/ville.ts';
import { PROTOCOL, type Pose, type ToClient, type Walk, isDown, isDrinking, packShot, isReeling, wasStruck, validPose, validWalk } from '../../shared/src/protocol.ts';

const AWAY_MS = 2500; // sans nouvelles (onglet caché) : le monstre l'ignore
const EMPTY_MS = 120_000; // un salon vide attend un peu : on peut recharger la page
const MAX_ROOMS = 200;
const TICK = 1000 / 60;
const LOADING_MS = 20_000; // sa page ouvre le bourg : on l'attend, mais pas indéfiniment
export const DEPART_MS = 3000; // tous prêts au portail : le temps de se raviser
/** Plus que le plus gros coup possible (vérifié dans rooms.test.ts) : au-delà, le message est faux. */
export const MOST_DAMAGE = 3000;

interface Player {
  id: number; name: string; weapon: string; worn: Worn; send: (m: ToClient) => void;
  open: string[]; // monstres que son niveau lui ouvre : ceux du premier du salon valent pour tous
  walk: Walk | null; // sa place au bourg
  pose: Pose | null; silent: number; down: number; lift: number; rising: number; tally: Tally;
}
interface Room {
  code: string; players: Player[]; foe: string; boss: Boss | null; harvest: { left: number; votes: Set<number> } | null; leaving: number | null; lives: number; nextId: number; empty: number; wiped: number; tick: number;
}
export interface Seat { room: Room; player: Player }

/** Les monstres du premier rang, et ceux qu'il annonce. (On le croit : on joue entre amis.) */
const openOf = (said: unknown): string[] => HUNTED.filter((id) => BOSSES[id].rank === 1 || (Array.isArray(said) && said.includes(id)));
const finite = (...values: unknown[]): boolean => values.every((v) => typeof v === 'number' && Number.isFinite(v));
/** L'enduit que la page annonce, borné : seul un archer en a, et jamais plus que n'en dépose un tir entier. */
const coatOf = (dose: unknown, weapon: string): Charge | null =>
  ARMS[weapon].kind === 'arc' && Array.isArray(dose) && (dose[0] === 'poison' || dose[0] === 'paralysie') && finite(dose[1]) ? { kind: dose[0], value: 10 * Math.max(0, Math.min(30, dose[1])) } : null;

export class Rooms {
  readonly all = new Map<string, Room>();
  private readonly random: { seed: number };
  constructor(seed: number) { this.random = { seed }; }

  join(message: unknown, send: (m: ToClient) => void): Seat | null {
    const m = message as Record<string, unknown>;
    const refuse = (why: string) => { send({ t: 'refused', why }); return null; };
    if (m?.t !== 'join') return null;
    if (m.v !== PROTOCOL) return refuse('Le jeu a été mis à jour : recharge la page.');
    let room: Room | undefined;
    if (m.code) {
      room = this.all.get(String(m.code).toUpperCase());
      if (!room) return refuse('Ce salon n’existe pas, ou plus.');
      if (room.players.length >= COOP.maxPlayers) return refuse('Ce salon est complet (4 joueurs).');
    } else {
      if (this.all.size >= MAX_ROOMS) return refuse('Trop de salons ouverts, réessaie plus tard.');
      let code = roomCode(this.random);
      while (this.all.has(code)) code = roomCode(this.random);
      room = { code, players: [], foe: FIRST_FOE, boss: null, harvest: null, leaving: null, lives: COOP.lives, nextId: 1, empty: 0, wiped: 0, tick: 0 };
      this.all.set(code, room);
    }
    const id = room.nextId++;
    const name = String(m.name ?? '').replace(/\p{C}/gu, '').trim().slice(0, 16) || `Joueur ${id}`;
    const player: Player = { id, name, weapon: Object.hasOwn(ARMS, String(m.weapon)) ? String(m.weapon) : 'epee', worn: armorOf(m.worn), open: openOf(m.open), send, walk: null, pose: null, silent: 0, down: 0, lift: 0, rising: 0, tally: newTally() };
    room.players.push(player);
    room.empty = 0;
    this.tell(room);
    if (room.boss) this.launch(room, player);
    return { room, player };
  }

  leave({ room, player }: Seat): void {
    room.players = room.players.filter((p) => p !== player);
    this.tell(room);
  }

  private tell(room: Room): void {
    const members = room.players.map(({ id, name, weapon, worn }) => ({ id, name, weapon, worn }));
    const [host] = room.players;
    if (!host) return;
    const busy = Boolean(room.boss || room.harvest);
    if (!busy && !host.open.includes(room.foe)) room.foe = FIRST_FOE; // le premier est parti, le suivant n'a pas ce rang
    for (const p of room.players) p.send({ t: 'room', code: room.code, you: p.id, members, foe: room.foe, fighting: busy, host: host.id, open: host.open });
  }
  private toAll(room: Room, m: ToClient, except?: Player): void { for (const p of room.players) if (p !== except) p.send(m); }

  private launch(room: Room, player: Player): void {
    const i = room.players.indexOf(player);
    const angle = Math.PI / 2 + (i - (room.players.length - 1) / 2) * 0.16; // côte à côte, face au monstre
    Object.assign(player, { walk: null, pose: null, silent: 0, down: 0, lift: 0, rising: 0, tally: newTally() });
    player.send({ t: 'go', foe: room.foe, hp: room.boss!.hp, x: Math.cos(angle) * (safeDistance(room.boss!) - 1), y: Math.sin(angle) * (safeDistance(room.boss!) - 1) });
  }

  /** Toute l'équipe part en chasse. */
  private depart(room: Room): void {
    room.leaving = null;
    const n = room.players.length;
    room.boss = createBoss(BOSSES[room.foe], (this.random.seed = (this.random.seed * 31 + room.nextId + 1) | 0), n, HP_SCALE[n - 1]);
    room.lives = COOP.lives;
    room.wiped = room.tick = 0;
    this.tell(room);
    for (const p of room.players) this.launch(room, p);
  }

  receive({ room, player }: Seat, message: unknown): void {
    const m = message as Record<string, unknown>;
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ping' && finite(m.at)) player.send({ t: 'pong', at: m.at as number });
    else if (m.t === 'choose') {
      if (room.boss || room.harvest) return; // pas en plein combat
      if (Object.hasOwn(ARMS, String(m.weapon))) player.weapon = String(m.weapon);
      if (m.worn) player.worn = armorOf(m.worn);
      if (m.open) player.open = openOf(m.open);
      if (room.players[0].open.includes(String(m.foe))) room.foe = String(m.foe);
      this.tell(room);
    } else if (m.t === 'start') {
      if (!room.boss && !room.harvest) this.depart(room);
    } else if (m.t === 'walk' && validWalk(m.p)) {
      if (room.boss || room.harvest) return; // parti avant qu'il sache que la chasse commence
      player.silent = 0;
      player.walk = m.p;
    } else if (m.t === 'pose' && validPose(m.p)) {
      player.silent = 0;
      if (player.rising > 0) return; // message parti avant qu'il sache qu'il est debout
      if (isDown(m.p) && !player.down && player.pose && room.boss) {
        Object.assign(player, { down: COOP.downMs, lift: 0 });
        player.tally.falls++;
      }
      player.pose = m.p;
    } else if (m.t === 'own') {
      if (room.boss) takeOwn(player.tally, m.own);
    } else if (m.t === 'done') {
      room.harvest?.votes.add(player.id);
    } else if (m.t === 'hit' && room.boss && player.pose && finite(m.damage, m.x, m.y, m.h)) {
      const part = m.part === 'tête' || room.boss.sheet.parts.some((p) => p.id === m.part) ? String(m.part) : 'corps';
      const { wounds, sheet } = room.boss;
      const burst = m.burst === true && wounds.open?.zone === part;
      const late = m.burst === true && !burst ? sheet.wound?.burst ?? 1 : 1; // un allié l'a fait éclater juste avant : ce n'est plus qu'un coup ordinaire
      const damage = Math.max(0, Math.min(MOST_DAMAGE, Math.round((m.damage as number) / late)));
      const { boss } = room;
      strike(player.tally, boss, part, burst, () => { hurtBoss(boss, damage, player.id, { part, back: m.back === true, burst, charge: ARMS[player.weapon].charge, sure: ARMS[player.weapon].kind === 'arc', coat: coatOf(m.dose, player.weapon) }); });
      this.toAll(room, { t: 'hit', by: player.id, damage, part, x: m.x as number, y: m.y as number, h: m.h as number, burst }, player);
      if (room.boss.hp <= 0) this.end(room, true);
    } else if (m.t === 'parry' && room.boss && player.pose && !player.down) {
      if (m.serial === room.boss.serial) parry(room.boss, player.pose[0], player.pose[1]);
      this.toAll(room, { t: 'parry', by: player.id }, player);
    } else if (m.t === 'duel' && room.boss && player.pose && !player.down) {
      if (WEAPONS[ARMS[player.weapon].kind].clash && m.serial === room.boss.serial && beginDuel(room.boss, player.id)) this.toAll(room, { t: 'duel', by: player.id }, player);
    } else if (m.t === 'settle' && room.boss) {
      if (settleDuel(room.boss, player.id, m.won === true)) this.toAll(room, { t: 'settle', by: player.id, won: m.won === true }, player);
    } else if (m.t === 'roar' && room.boss && player.pose && !player.down) {
      this.toAll(room, { t: 'roar', by: player.id, heard: hearRoar(room.boss, player.pose[0], player.pose[1]) });
    } else if (m.t === 'trap' && room.boss && player.pose && !player.down && finite(m.x, m.y) && Object.hasOwn(TRAPS, String(m.kind))) {
      if (Math.hypot((m.x as number) - player.pose[0], (m.y as number) - player.pose[1]) < TRAP.ahead + 3) setTrap(room.boss, m.kind as TrapKind, m.x as number, m.y as number);
    } else if (m.t === 'smoke' && room.boss && player.pose && !player.down && finite(m.x, m.y)) {
      if (Math.hypot((m.x as number) - player.pose[0], (m.y as number) - player.pose[1]) > SMOKE.range + 3) return;
      throwSmoke(room.boss, m.x as number, m.y as number);
      this.toAll(room, { t: 'smoke', by: player.id, x: m.x as number, y: m.y as number }, player);
    } else if (m.t === 'shove' && room.boss && finite(m.x, m.y)) {
      const other = room.players.find((p) => p.id === m.to && p !== player);
      const k = Math.min(1, 5 / (Math.hypot(m.x as number, m.y as number) || 1));
      other?.send({ t: 'shove', by: player.id, x: (m.x as number) * k, y: (m.y as number) * k });
    }
  }

  private end(room: Room, won: boolean): void {
    this.snapshot(room); // les derniers points de vie
    const { caught } = room.boss!;
    room.boss = null;
    if (won) {
      room.harvest = { left: HARVEST.ms, votes: new Set() };
      for (const p of room.players) { // plus de danger : ceux qui étaient à terre se relèvent
        if (p.down) p.send({ t: 'up', hp: COOP.liftHp, x: p.pose![0], y: p.pose![1], lifted: true });
        Object.assign(p, { down: 0, lift: 0 });
      }
    }
    this.toAll(room, { t: 'end', won, caught, team: room.players.map(({ id, name, tally }) => ({ id, name, tally })) });
    this.tell(room);
  }

  /** Il se relève : sur place si un allié l'a aidé, sinon loin du monstre et en pleine forme. */
  private raise(room: Room, p: Player, lifted: boolean): void {
    const b = room.boss!;
    let [x, y] = [p.pose![0], p.pose![1]];
    if (!lifted) {
      const far = Math.hypot(b.x, b.y);
      const angle = (far > 1 ? Math.atan2(-b.y, -b.x) : Math.PI / 2) + (p.id % 4) * 0.12;
      [x, y] = [b.x + Math.cos(angle) * safeDistance(b), b.y + Math.sin(angle) * safeDistance(b)];
      const k = Math.min(1, (ARENA - 1) / Math.hypot(x, y));
      [x, y] = [x * k, y * k];
    }
    Object.assign(p, { down: 0, lift: 0, rising: 400 });
    p.pose![6] = 0; // debout tout de suite pour les autres
    p.send({ t: 'up', hp: lifted ? COOP.liftHp : SLAYER.hp, x, y, lifted });
  }

  /** Un pas de 1/60 s pour tous les salons. */
  step(): void {
    for (const room of this.all.values()) {
      if (!room.players.length) {
        room.empty += TICK;
        if (room.empty > EMPTY_MS) this.all.delete(room.code);
        if (room.empty > 5000) room.boss = room.harvest = null;
        continue;
      }
      if (room.boss) this.fight(room, room.boss);
      else if (room.harvest) this.gather(room, room.harvest);
      else this.stroll(room);
    }
  }

  /** Au bourg : chacun voit les autres ; quand tous attendent au portail, la chasse part. */
  private stroll(room: Room): void {
    for (const p of room.players) p.silent += TICK;
    if (!room.players.some((p) => p.walk)) return; // tout le monde est au menu
    const here = room.players.filter((p) => p.silent < (p.walk ? AWAY_MS : LOADING_MS));
    const set = here.filter((p) => p.walk?.[7] && atGate(BOURG, p.walk[0], p.walk[1], p.walk[2]));
    room.leaving = set.length && set.length === here.length ? (room.leaving ?? (here.length > 1 ? DEPART_MS : 0)) - TICK : null;
    if (room.leaving !== null && room.leaving <= 0) this.depart(room);
    else if (++room.tick % 3 === 0) {
      this.toAll(room, { t: 'town', walks: here.filter((p) => p.walk).map((p) => [p.id, p.walk!]), ready: set.map((p) => p.id), waiting: here.filter((p) => !set.includes(p)).map((p) => p.id), left: room.leaving && Math.ceil(room.leaving) });
    }
  }

  /** Une minute pour dépecer. Elle finit plus tôt quand tous ceux qui sont là ont voté. */
  private gather(room: Room, harvest: NonNullable<Room['harvest']>): void {
    harvest.left -= TICK;
    for (const p of room.players) p.silent += TICK;
    const here = room.players.filter((p) => p.pose && p.silent < AWAY_MS);
    if (harvest.left <= 0 || (here.length > 0 && here.every((p) => harvest.votes.has(p.id)))) {
      room.harvest = null;
      this.toAll(room, { t: 'over' });
      this.tell(room);
    } else if (++room.tick % 2 === 0) this.toAll(room, { t: 'harvest', left: Math.ceil(harvest.left), votes: [...harvest.votes], players: room.players.filter((p) => p.pose).map((p) => [p.id, p.pose!, 0, 0]) });
  }

  private fight(room: Room, boss: Boss): void {
    const here: Player[] = [];
    for (const p of room.players) {
      p.silent += TICK;
      p.rising = Math.max(0, p.rising - TICK);
      if (p.pose && p.silent < AWAY_MS) here.push(p);
    }
    const prey: Prey[] = here.map((p) => ({ id: p.id, x: p.pose![0], y: p.pose![1], alive: !p.down, drinks: isDrinking(p.pose!), struck: wasStruck(p.pose!), reeling: isReeling(p.pose!) }));
    tickShots(boss, TICK);
    moveBoss(boss, prey, TICK);
    if (!boss.hp || tickGear(boss, TICK)) { this.end(room, true); return; } // le poison l'a achevé, ou il est capturé
    tickAttack(boss, TICK, prey);

    for (const p of here) {
      if (!p.down) continue;
      const helped = here.some((q) => q !== p && !q.down && q.pose![18] === p.id && Math.hypot(q.pose![0] - p.pose![0], q.pose![1] - p.pose![1]) < COOP.liftRange + 0.5);
      p.lift = Math.max(0, p.lift + (helped ? TICK / COOP.liftMs : -TICK / 1000));
      if (p.lift >= 1) { this.raise(room, p, true); continue; }
      if (!helped) p.down = Math.max(1, p.down - TICK); // le compte à rebours s'arrête pendant qu'on le relève
      if (p.down <= 1) { if (this.loseLife(room)) return; this.raise(room, p, false); }
    }
    const allDown = here.length > 0 && here.every((p) => p.down);
    room.wiped = allDown ? room.wiped + TICK : 0;
    if (room.wiped > COOP.respawnMs) { // tous à terre : une vie pour tout le monde
      room.wiped = 0;
      if (this.loseLife(room)) return;
      for (const p of here) this.raise(room, p, false);
    }
    if (++room.tick % 2 === 0) this.snapshot(room);
  }

  /** Vrai si c'était la dernière. */
  private loseLife(room: Room): boolean {
    if (--room.lives > 0) return false;
    this.end(room, false);
    return true;
  }

  private snapshot(room: Room): void {
    const b = room.boss!;
    const r = (v: number) => Math.round(v * 1000) / 1000;
    const gash = woundView(b.wounds);
    const players = room.players.filter((p) => p.pose).map((p): [number, Pose, number, number] => [p.id, p.pose!, Math.round(p.down), r(p.lift)]);
    this.toAll(room, { t: 'world', clock: Math.round(room.tick * TICK), boss: [r(b.x), r(b.y), r(b.facing), b.hp, b.attack?.id ?? '', b.serial, Math.round(b.time), r(b.near), r(b.walking), b.target, Math.round(b.stagger.left), r(gauge(b.stagger, b.rules)), b.stagger.whole, b.sheet.parts.map((p) => r(Math.floor(b.wear[p.id] * 1000) / 1000)), b.pivot ? [r(b.pivot.by), Math.round(b.pivot.t), b.pivot.ms] : 0, b.rage ? 1 : b.tired ? 2 : 0, b.keep, [gash.zone, Math.round(gash.left), r(gash.sore)], b.reel ? [Math.round(b.reel.t), b.reel.ms] : 0, ailingView(b.ailing, (k) => b.sheet.frail[k], toughness(b))],
      shots: b.shots.map(packShot), traps: b.traps.map((t) => [t.id, t.kind, r(t.x), r(t.y)]), players, lives: room.lives, duel: [b.duel?.by ?? 0, b.duels] });
  }
}
