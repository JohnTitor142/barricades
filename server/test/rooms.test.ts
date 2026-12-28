import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { WebSocket } from 'ws';
import { beginAttack, createBoss } from '../../shared/src/boss.ts';
import { LENGTH, BOSSES, FIRST_FOE } from '../../shared/src/content/bosses.ts';
import { BOURG } from '../../shared/src/content/bourg.ts';
import { spawn } from '../../shared/src/ville.ts';
import { COOP } from '../../shared/src/coop.ts';
import { HARVEST } from '../../shared/src/content/harvest.ts';
import { GREATSWORD } from '../../shared/src/content/greatsword.ts';
import { PROTOCOL, type ToClient, type World, pack, packWalk } from '../../shared/src/protocol.ts';
import { createSlayer } from '../../shared/src/slayer.ts';
import { createApp } from '../src/app.ts';
import { SLAYER } from '../../shared/src/content/weapon.ts';
import { WEAPONS } from '../../shared/src/content/weapons.ts';
import { ARMS } from '../../shared/src/content/arsenal.ts';
import { LEATHER, kitOf } from '../../shared/src/content/armor.ts';
import { DEPART_MS, MOST_DAMAGE, Rooms, type Seat } from '../src/rooms.ts';

const hello = (code = '', name = 'Ana') => ({ t: 'join', v: PROTOCOL, code, name, weapon: 'lames' });

class Bot {
  readonly inbox: ToClient[] = [];
  readonly h = createSlayer(GREATSWORD, 0, 15);
  readonly seat: Seat;
  lifting = 0;
  private readonly rooms: Rooms;
  constructor(rooms: Rooms, code = '') { this.rooms = rooms; this.seat = rooms.join(hello(code), (m) => this.inbox.push(JSON.parse(JSON.stringify(m))))!; }
  get code(): string { return this.seat.room.code; }
  say(m: unknown): void { this.rooms.receive(this.seat, m); }
  pose(): void { this.say({ t: 'pose', p: pack(this.h, 0, 0, false, this.lifting) }); }
  last<K extends ToClient['t']>(t: K): Extract<ToClient, { t: K }> | undefined { return this.inbox.findLast((m) => m.t === t) as never; }
}
/** Deux joueurs loin l'un de l'autre, combat lancé. */
function fight(n = 2) {
  const rooms = new Rooms(4);
  const bots = [new Bot(rooms)];
  while (bots.length < n) bots.push(new Bot(rooms, bots[0].code));
  bots[0].say({ t: 'start' });
  bots.forEach((b, i) => { b.h.x = i * 6; });
  const run = (ms: number, still = () => true) => { for (let t = 0; t < ms && still(); t += 1000 / 60) { bots.forEach((b) => b.pose()); rooms.step(); } };
  run(50);
  return { rooms, bots, run, room: bots[0].seat.room };
}

test('le plafond de dégâts laisse passer le plus gros coup : arme de niveau 5, charge pleine, armure et anneau célestes, corne cassée, plaie ouverte ou Rupture', () => {
  const wound = (bursts = false) => Math.max(...Object.values(BOSSES).map((b) => (bursts ? b.wound?.burst : b.wound?.factor) ?? 1));
  const most = Object.values(WEAPONS).flatMap((w) => Object.values(w.moves).flatMap((m) => m.hits.map((h) =>
    SLAYER.power * m.damage * h.power * (m.charges ? Math.max(...w.charge!.power) : 1) * (m.arrows?.sweet ?? 1) * wound(m.bursts))));
  const strongest = Math.max(...Object.values(ARMS).map((a) => a.power));
  const worn = kitOf({ casque: 'astre_casque', plastron: 'astre_plastron', bottes: 'astre_bottes', anneau: 'force_astre' }).power;
  assert.ok(Math.max(...most) * strongest * 1.75 * worn < MOST_DAMAGE, `${Math.max(...most) * strongest * 1.75 * worn}`); // 1,75 : tête aux cornes cassées (client, foes.ts)
});

test('on annonce le modèle de son arme ; un inconnu devient l’épée de départ', () => {
  const rooms = new Rooms(4);
  const join = (weapon: unknown) => rooms.join({ ...hello(), weapon }, () => {})!;
  assert.deepEqual(['arc_vouivre', 'epee', 'toString', 7].map((w) => join(w).player.weapon), ['arc_vouivre', 'epee', 'epee', 'epee']);
  const seat = join('lames');
  rooms.receive(seat, { t: 'choose', weapon: 'lance_astre' });
  rooms.receive(seat, { t: 'choose', weapon: 'zut' });
  assert.equal(seat.player.weapon, 'lance_astre');
  assert.deepEqual(seat.player.worn, LEATHER);
  rooms.receive(seat, { t: 'choose', worn: { casque: 'long_casque', plastron: 'long_casque', bottes: '__proto__' } });
  assert.deepEqual(seat.player.worn, { ...LEATHER, casque: 'long_casque' });
});

test('salon : créer, rejoindre avec le code, plein à 4, refus clairs', () => {
  const rooms = new Rooms(1);
  const a = new Bot(rooms);
  const others = [1, 2, 3].map(() => new Bot(rooms, a.code.toLowerCase()));
  assert.equal(a.last('room')!.members.length, 4);
  const refused = (m: unknown) => { let why = ''; assert.equal(rooms.join(m, (x) => { if (x.t === 'refused') why = x.why; }), null); return why; };
  assert.match(refused(hello(a.code)), /complet/);
  assert.match(refused(hello('ZZZZ')), /existe pas/);
  assert.match(refused({ ...hello(), v: 0 }), /recharge/);
  rooms.leave(others[0].seat);
  assert.equal(a.last('room')!.members.length, 3);
});

test('salon : à plusieurs le monstre a plus de points de vie ; les coups de chacun comptent jusqu’à la victoire', () => {
  const { bots: [a, b], room, run } = fight();
  assert.equal(a.last('go')!.hp, Math.round(BOSSES[FIRST_FOE].hp * LENGTH * 1.7));
  a.say({ t: 'hit', damage: 300, part: 'tête', x: 0, y: 0, h: 1 });
  assert.equal(room.boss!.hp, a.last('go')!.hp - 300);
  assert.equal(b.last('hit')!.damage, 300);
  assert.equal(a.last('hit'), undefined); // il l'a déjà affiché lui-même
  for (let i = 0; i < 120 && room.boss; i++) b.say({ t: 'hit', damage: 300, part: 'corps', x: 0, y: 0, h: 1 });
  assert.deepEqual([a.last('end')!.won, room.boss, a.last('room')!.fighting], [true, null, true]);
  a.say({ t: 'start' });
  assert.equal(room.boss, null, 'pas pendant la récolte');
  for (const bot of [a, b]) bot.say({ t: 'done' });
  run(50);
  assert.ok(a.last('over') && !a.last('room')!.fighting);
  a.say({ t: 'start' });
  assert.ok(room.boss); // on peut recommencer
});

test('récolte : une minute au plus, plus tôt si tous ceux qui sont là ont voté ; les alliés à terre se relèvent', () => {
  const win = (n = 2) => {
    const f = fight(n);
    f.bots[1].h.action = 'dead';
    f.run(50);
    f.room.boss!.hp = 10;
    f.bots[0].say({ t: 'hit', damage: 300, part: 'corps', x: 0, y: 0, h: 1 });
    f.bots[1].h.action = 'idle';
    return f;
  };
  const { bots: [a, b], room, run } = win();
  assert.deepEqual([b.last('up')!.lifted, a.last('end')!.won], [true, true]);
  const { team } = a.last('end')!;
  assert.deepEqual(team.map((p) => [p.tally.dealt, p.tally.falls]), [[10, 0], [0, 1]]); // il ne lui restait que 10 points de vie
  run(1000);
  a.say({ t: 'done' });
  run(50);
  assert.deepEqual([a.last('harvest')!.votes, a.last('harvest')!.players.length, a.last('over')], [[1], 2, undefined]);
  b.say({ t: 'done' });
  run(50);
  assert.deepEqual([room.harvest, Boolean(b.last('over')), b.last('room')!.fighting], [null, true, false]);

  const slow = win();
  slow.run(HARVEST.ms - 500);
  assert.ok(slow.room.harvest && !slow.bots[0].last('over'));
  slow.run(600);
  assert.ok(!slow.room.harvest && slow.bots[0].last('over'));

  const gone = win(); // le second est parti sans voter : il ne bloque personne
  gone.rooms.leave(gone.bots[1].seat);
  gone.bots[0].say({ t: 'done' });
  gone.run(50);
  assert.equal(gone.room.harvest, null);

  const lost = fight();
  lost.room.lives = 1;
  for (const bot of lost.bots) bot.h.action = 'dead';
  lost.run(COOP.respawnMs + 200);
  assert.deepEqual([lost.bots[0].last('end')!.won, lost.room.harvest, lost.bots[0].last('room')!.fighting], [false, null, false]);
});

test('étourdissement et projectiles : le serveur les tient, tout le monde les reçoit', () => {
  const { bots: [a, b], room, run } = fight();
  room.boss = createBoss(BOSSES.behemoth, 2); // rien à casser, pas de plaie : seulement l'étourdissement
  const full = room.boss!.rules.threshold;
  a.say({ t: 'hit', damage: Math.ceil(full / 3), part: 'corps', back: true, x: 0, y: 0, h: 1 }); // dans le dos : compte 1,5 fois
  run(50);
  assert.ok(Math.abs(b.last('world')!.boss[11] - 0.5) < 0.01);
  a.say({ t: 'hit', damage: full, part: 'corps', x: 0, y: 0, h: 1 });
  run(50);
  assert.deepEqual(b.last('world')!.boss.slice(10), [0, 1, 0, [], 0, 0, 1, ['', 0, 0], 0, { gauges: [], held: 0, poison: 0, flare: [0, '', 'corps'] }]);
  b.say({ t: 'hit', damage: 20, part: 'tête', back: false, x: 0, y: 0, h: 1 });
  run(50);
  assert.ok(a.last('world')!.boss[10] > 4500 && b.last('world')!.boss[10] > 4500);

  const other = fight();
  other.bots[0].say({ t: 'choose', foe: 'vouivre' }); // ignoré en plein combat
  const boss = createBoss(BOSSES.vouivre, 1, 2);
  other.room.boss = boss;
  beginAttack(boss, 'rain');
  other.bots[0].say({ t: 'hit', damage: Math.ceil(boss.full * boss.sheet.parts[2].share) - 1, part: 'queue', back: false, x: 0, y: 0, h: 1 });
  other.run(1100);
  const wear = other.bots[1].last('world')!.boss[13];
  assert.ok(wear[0] === 0 && wear[2] > 0.99 && wear[2] < 1, 'presque coupée : jamais arrondi à 1');
  assert.equal(other.bots[1].last('world')!.shots.length, 4); // une par joueur, deux au hasard
  assert.deepEqual(other.bots[0].last('world')!.shots, other.bots[1].last('world')!.shots);
});

test('altération : le serveur la tient d’après l’arme de chacun, tout le monde la voit, et le poison peut achever le monstre', () => {
  const { bots: [a, b], room, run } = fight();
  a.seat.player.weapon = 'arc';
  const boss = room.boss!;
  const strike = () => a.say({ t: 'hit', damage: 1, part: 'corps', x: 0, y: 0, h: 1 });
  strike();
  assert.deepEqual(boss.ailing.gauges, {}, 'arme ordinaire');
  Object.assign(ARMS.arc, { charge: { kind: 'poison', value: 200 } });
  try { for (let i = 0; i < 60 && !boss.ailing.poison; i++) strike(); } finally { Object.assign(ARMS.arc, { charge: null }); }
  run(50);
  const { poison, flare } = b.last('world')!.boss[19];
  assert.ok(poison > 0 && flare[1] === 'poison');
  boss.hp = 1;
  run(2000, () => Boolean(room.boss));
  assert.equal(b.last('end')?.won, true);
});

test('duel de force : une grande épée fige le monstre pour tous, et l’issue annoncée vaut pour tous', () => {
  const duel = (weapon: string) => {
    const all = fight();
    const { bots: [a], room } = all;
    a.seat.player.weapon = weapon;
    beginAttack(room.boss!, room.boss!.sheet.attacks.find((x) => x.active.length && !x.flight && !x.steady)!.id);
    a.h.x = room.boss!.x; a.h.y = room.boss!.y + 8;
    a.pose();
    a.say({ t: 'duel', serial: room.boss!.serial });
    all.run(100);
    return all;
  };
  assert.equal(duel('lance').room.boss!.duel, null);
  for (const won of [true, false]) {
    const { bots: [a, b], run, room } = duel('epee_vouivre');
    assert.deepEqual([b.last('duel')?.by, b.last('world')!.duel], [a.seat.player.id, [a.seat.player.id, 0]]);
    b.say({ t: 'settle', won: true }); // pas le sien
    assert.ok(room.boss!.duel);
    a.say({ t: 'settle', won });
    run(50);
    assert.deepEqual([b.last('settle')?.won, b.last('world')!.duel, room.boss!.stagger.left > 0], [won, [0, Number(won)], won]);
  }
});

test('à terre : un allié le relève sur place, sans perdre de vie', () => {
  const { bots: [a, b], run, room } = fight();
  a.h.action = 'dead';
  run(1000);
  assert.ok((a.last('world')! as World).players[0][2] > 0);
  assert.equal(a.last('up'), undefined);
  b.lifting = a.seat.player.id;
  run(COOP.liftMs + 200); // trop loin : rien
  assert.equal(a.last('up'), undefined);
  b.h.x = a.h.x + 1;
  run(COOP.liftMs + 200, () => !a.last('up'));
  assert.deepEqual([a.last('up')!.lifted, a.last('up')!.hp, room.lives], [true, COOP.liftHp, 3]);
});

test('à terre : sans aide, une vie de moins ; tous à terre trois fois, c’est perdu', () => {
  const { bots, bots: [a, b], run, room } = fight();
  a.h.action = 'dead';
  run(COOP.downMs + 100, () => !a.last('up'));
  assert.deepEqual([a.last('up')!.lifted, room.lives], [false, 2]);
  a.h.action = 'idle';
  run(600);
  for (let i = 0; i < 2; i++) {
    bots.forEach((x) => { x.h.action = 'dead'; });
    run(COOP.respawnMs + 100, () => Boolean(room.boss));
    bots.forEach((x) => { x.h.action = 'idle'; });
    run(600, () => Boolean(room.boss));
  }
  assert.equal(b.last('end')!.won, false);
});

test('pousser un allié : transmis à lui seul, limité, jamais à soi', () => {
  const { bots: [a, b, c] } = fight(3);
  a.say({ t: 'shove', to: b.seat.player.id, x: 300, y: 0 });
  a.say({ t: 'shove', to: a.seat.player.id, x: 3, y: 0 });
  assert.deepEqual(b.last('shove'), { t: 'shove', by: a.seat.player.id, x: 5, y: 0 });
  assert.equal(a.last('shove') ?? c.last('shove'), undefined);
});

test('onglet caché : le monstre ne vise plus ce joueur ; salon vide : effacé', () => {
  const { rooms, bots: [a, b], room } = fight();
  for (let t = 0; t < 8000; t += 1000 / 60) { b.pose(); rooms.step(); }
  assert.equal(room.boss!.target, b.seat.player.id);
  rooms.leave(a.seat);
  rooms.leave(b.seat);
  for (let t = 0; t < 125_000; t += 1000 / 60) rooms.step();
  assert.equal(rooms.all.size, 0);
});

test('messages abîmés : ignorés', () => {
  const { bots: [a], room, run } = fight();
  const hp = room.boss!.hp;
  for (const m of [null, 5, 'x', [], { t: 'hit', damage: 'NaN' }, { t: 'hit', damage: -50, x: 0, y: 0, h: 0 }, { t: 'pose', p: [1] }, { t: 'shove', to: 2 }, { t: 'choose', foe: '__proto__' }, { t: 'zut' }]) a.say(m);
  run(100);
  assert.equal(room.boss!.hp, hp);
});

test('vrai serveur : deux connexions, même salon, états 30 fois par seconde', async () => {
  const server = createApp('').listen(0);
  const url = `ws://localhost:${(server.address() as AddressInfo).port}/ws`;
  const open = async (code: string) => {
    const ws = new WebSocket(url);
    const inbox: ToClient[] = [];
    ws.on('message', (d) => inbox.push(JSON.parse(String(d))));
    await new Promise((ok) => ws.once('open', ok));
    ws.send(JSON.stringify(hello(code)));
    const until = async (t: string) => { for (let i = 0; i < 200; i++) { const m = inbox.findLast((x) => x.t === t); if (m) return m; await new Promise((ok) => setTimeout(ok, 10)); } throw new Error(`pas de message ${t}`); };
    return { ws, inbox, until };
  };
  const a = await open('');
  const room = await a.until('room') as Extract<ToClient, { t: 'room' }>;
  const b = await open(room.code);
  await b.until('room');
  b.ws.send('pas du JSON');
  b.ws.send(JSON.stringify({ t: 'start' }));
  await a.until('go');
  const pose = () => a.ws.send(JSON.stringify({ t: 'pose', p: pack(createSlayer(GREATSWORD, 0, 12), 0, 0, false, 0) }));
  pose();
  a.inbox.length = 0;
  await new Promise((ok) => setTimeout(ok, 1000));
  const worlds = a.inbox.filter((m) => m.t === 'world').length;
  assert.ok(worlds > 22 && worlds < 36, `${worlds} états en 1 s`);
  a.ws.close();
  b.ws.close();
  server.close();
});

test('salon : le niveau du premier décide des monstres ; les invités suivent, et s’il part le choix est revu', () => {
  const rooms = new Rooms(4);
  const [mine, theirs]: ToClient[][] = [[], []];
  const host = rooms.join({ ...hello(), open: ['tigre', 'zut', 'behemoth', 3] }, (m) => mine.push(m))!;
  const guest = rooms.join({ ...hello(host.room.code), open: 'phenix' }, (m) => theirs.push(m))!;
  const last = () => theirs.findLast((m) => m.t === 'room') as Extract<ToClient, { t: 'room' }>;
  assert.deepEqual([last().host, last().open.sort()], [1, ['cocatrix', 'crapaud', 'minotaure', 'tigre']]);
  rooms.receive(guest, { t: 'choose', foe: 'phenix' });
  assert.equal(last().foe, FIRST_FOE, 'fermé');
  rooms.receive(guest, { t: 'choose', foe: 'tigre' });
  assert.equal(last().foe, 'tigre', 'l’invité peut choisir parmi les monstres du premier');
  rooms.receive(host, { t: 'choose', open: ['tigre', 'phenix'] }); // il vient de passer un niveau
  rooms.receive(guest, { t: 'choose', foe: 'phenix' });
  assert.equal(last().foe, 'phenix');
  rooms.leave(host);
  assert.deepEqual([last().host, last().foe, last().open.length], [2, FIRST_FOE, 3]);
});

/** Des joueurs au bourg : `where` dit où est chacun (vrai : au portail) et `ready` s'il est prêt. */
function village(n: number) {
  const rooms = new Rooms(4);
  const bots = [new Bot(rooms)];
  while (bots.length < n) bots.push(new Bot(rooms, bots[0].code));
  const who = bots.map(() => ({ gate: true, ready: false, here: true }));
  const run = (ms: number) => {
    for (let t = 0; t < ms; t += 1000 / 60) {
      bots.forEach((b, i) => { if (who[i].here) b.say({ t: 'walk', p: packWalk(spawn(BOURG, who[i].gate, i), 1, 0, 0, false, who[i].ready) }); });
      rooms.step();
    }
  };
  return { rooms, bots, who, run, room: bots[0].seat.room };
}

test('au bourg : chacun voit les autres marcher ; une place impossible est ignorée', () => {
  const { bots, run } = village(2);
  run(100);
  const { walks } = bots[1].last('town')!;
  assert.deepEqual(walks.map(([id]) => id), [1, 2]);
  assert.ok(Math.abs(walks[0][1][0] - spawn(BOURG, true, 0).x) < 0.01);
  for (const p of [null, [1, 2], [NaN, 0, 0, 0, 0, 0, 0, 1], [9999, 0, 0, 0, 0, 0, 0, 1], ['a', 0, 0, 0, 0, 0, 0, 1]]) bots[0].say({ t: 'walk', p });
  assert.deepEqual(bots[0].seat.player.walk, walks[0][1]);
});

test('au portail : la chasse part 3 s après que tous sont prêts, et on peut se raviser', () => {
  const { bots, who, run, room } = village(2);
  who[0].ready = true;
  run(DEPART_MS + 1000);
  assert.equal(room.boss, null, 'un seul prêt : on attend');
  assert.deepEqual([bots[0].last('town')!.ready, bots[0].last('town')!.waiting, bots[0].last('town')!.left], [[1], [2], null]);
  Object.assign(who[1], { ready: true, gate: false });
  run(DEPART_MS + 1000);
  assert.equal(room.boss, null, 'prêt, mais loin du portail : on attend');
  who[1].gate = true;
  run(DEPART_MS - 500);
  assert.ok(bots[0].last('town')!.left! < 700);
  who[1].ready = false;
  run(1000);
  assert.equal(room.boss, null, 'il s’est ravisé');
  who[1].ready = true;
  run(DEPART_MS - 500);
  assert.equal(room.boss, null, 'le décompte est reparti de zéro');
  run(600);
  assert.ok(room.boss);
  assert.ok(bots.every((b) => b.last('go')));
});

test('au portail : un onglet caché ne bloque pas les autres, une page qui charge est attendue 20 s, et seul on part tout de suite', () => {
  const away = village(2);
  away.run(100);
  away.who[1].here = false;
  away.who[0].ready = true;
  away.run(2000);
  assert.equal(away.room.boss, null);
  away.run(DEPART_MS + 1000);
  assert.ok(away.room.boss, 'onglet caché');
  const slow = village(2);
  slow.who[1].here = false;
  slow.who[0].ready = true;
  slow.run(19_000);
  assert.equal(slow.room.boss, null, 'sa page charge');
  slow.run(5000);
  assert.ok(slow.room.boss);
  const alone = village(1);
  alone.who[0].ready = true;
  alone.run(100);
  assert.ok(alone.room.boss);
});

test('une promenade envoyée pendant un combat ou la récolte ne compte pas ; après, tout le monde se retrouve', () => {
  const { bots, who, run, room } = village(2);
  for (const w of who) w.ready = true;
  run(DEPART_MS + 200);
  assert.ok(room.boss);
  assert.ok(bots.every((b) => b.seat.player.walk === null));
  room.boss!.hp = 1;
  bots[0].pose();
  bots[0].say({ t: 'hit', damage: 5, part: 'corps', back: false, x: 0, y: 0, h: 1 });
  assert.ok(room.harvest);
  run(200);
  assert.ok(room.harvest && bots.every((b) => b.seat.player.walk === null));
  for (const w of who) w.ready = false;
  room.harvest!.left = 0;
  run(300);
  assert.equal(room.harvest, null);
  assert.equal(bots[0].last('town')!.walks.length, 2);
});

test('pièges à plusieurs : l’un le pose, tous le voient, le monstre y tombe, et la fumigène d’un autre le capture', () => {
  const { bots: [a, b], run, room } = fight();
  const boss = room.boss!;
  boss.cooldown = 1e6;
  const spot = { x: a.h.x + 1, y: a.h.y };
  a.say({ t: 'trap', kind: 'fosse', ...spot });
  a.say({ t: 'trap', kind: 'fosse', x: a.h.x + 40, y: a.h.y }); // bien trop loin de lui
  a.say({ t: 'trap', kind: 'toString', ...spot });
  run(100);
  assert.deepEqual(b.last('world')!.traps.map(([, kind, x]) => [kind, x]), [['fosse', spot.x]]);
  Object.assign(boss, { ...spot, hp: Math.floor(boss.full / 5) });
  run(600);
  const { held } = b.last('world')!.boss[19];
  assert.equal(held && held[0], 'fosse');
  b.say({ t: 'smoke', x: b.h.x + 60, y: b.h.y });
  run(600);
  assert.ok(room.boss, 'lancée trop loin : ignorée');
  b.say({ t: 'smoke', ...spot });
  assert.equal(a.last('smoke')!.by, b.seat.player.id);
  run(600, () => Boolean(room.boss));
  for (const p of [a, b]) assert.deepEqual([p.last('end')!.won, p.last('end')!.caught], [true, true]);
  assert.ok(room.harvest);
});
