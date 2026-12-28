// Le cerveau d'un monstre : à qui il s'en prend, comment il s'approche, quelle attaque il lance. PUR.
// Seul, il tourne dans la page ; à plusieurs, sur le serveur. Il ne sait pas qui est touché : voir coop.ts.
import { DUEL } from './content/duel.ts';
import { type BossAttack, type BossSheet, type Gait, LENGTH, type Link, type Volley } from './content/bosses.ts';
import { SLAYER } from './content/weapon.ts';
import { ROAR } from './content/spells.ts';
import { BLOCK, DROP, type Shot, hidden, planted, shotAt, shotOver } from './shots.ts';
import { type Stagger, type StaggerRules, createStagger, hitStagger, needed, staggerRules, stunned, tickStagger, topple } from './stagger.ts';
import { type Wounds, bruise, createWounds, tickWounds } from './wound.ts';
import { type Ailing, type Charge, afflict, ailmentNeed, blastDamage, createAiling, flareUp, tickAiling, wakeFactor } from './ailments.ts';
import { type Ailment, isElement } from './content/elements.ts';
import type { SetTrap, Smoke } from './gear.ts';
import type { TrapKind } from './content/traps.ts';
import { angleDiff, clamp, nextRandom, turnToward } from './math.ts';

// Rayon de l'arène : la traverser en sprintant prend 20 secondes.
export const ARENA = (SLAYER.sprint * 20) / 2 + 1;
const REST_MS = 1200; // pause entre deux attaques
const FIRST_MS = 1500;
const FAR = 14; // au-delà (m), il attaque à distance sans attendre d'être arrivé
const BREAK_MS = 2600; // il chancelle quand une partie casse
const ASIDE = 0.7; // au-delà de cet angle, sa cible n'est plus devant lui
const STRAY = 0.3; // chances de changer de cible au hasard après une attaque

/** Un chasseur vu par le monstre. `y` = profondeur (z dans l'affichage 3D). */
export interface Prey { id: number; x: number; y: number; alive: boolean; drinks?: boolean; struck?: boolean; reeling?: boolean } // drinks : il boit une potion ; struck : il vient de prendre un coup, ou de le bloquer ; reeling : un coup le fait broncher en ce moment

/** Il chancelle depuis `t`, sur `ms`, et recule de (dx, dy) mètres en tout. */
export interface Reel { t: number; ms: number; dx: number; dy: number }
const PARRY_FILL = 0.15; // part de la jauge d'étourdissement que remplit une garde parfaite
const DUEL_TURN = 7; // rad/s
const PARRY_EXTRA = 1100; // une garde parfaite ouvre au moins d'autant (ms) plus longtemps que le repos de l'attaque
const CRASH = 0.6; // de biais (plus de 53°), il glisse le long du mur au lieu de s'y assommer
const PROFILE = 1; // rad : quand il rôde, son corps s'écarte d'autant de sa cible
const GAZE = { half: 1.4, eyes: 1.4 }; // rad : de part et d'autre de sa tête, et du regard du chasseur
const REEL_SLIDE = 380; // ms pendant lesquelles il glisse en arrière

export interface Boss {
  sheet: BossSheet;
  x: number;
  y: number;
  facing: number; // 0 = vers +y, comme l'affichage 3D (et non comme les chasseurs)
  hp: number;
  attack: BossAttack | null;
  serial: number; // change à chaque nouvelle attaque
  time: number; // ms dans l'attaque
  near: number; // 0 = version de loin, 1 = version de près
  cooldown: number;
  lastTwo: string[];
  walking: number; // vitesse de marche (m/s), 0 = immobile
  target: number;
  threat: Record<number, number>; // dégâts récents de chaque joueur
  size: number;
  seed: number;
  stagger: Stagger;
  rules: StaggerRules;
  full: number; // points de vie de départ
  wear: Record<string, number>; // usure de chaque partie cassable, de 0 à 1 = cassée
  shots: Shot[]; // en l'air ; ils survivent à l'attaque qui les a lancés
  shotId: number;
  dash: number; // vitesse de la ruée (m/s)
  repeats: number; // ruées déjà enchaînées
  scored: boolean; // son dernier coup a touché quelqu'un
  swollen: number; // dégâts reçus pendant qu'il enfle (`swell`)
  noticed: number[]; // ceux qu'il a déjà vus boire cette potion-là
  eager: string | null; // attaque qu'il va relancer dès qu'il fait face
  pivot: Pivot | null; // à-coup en cours
  still: number; // ms avant le prochain à-coup
  held: number; // orientation autour de laquelle il corrige sa visée
  wounds: Wounds;
  ailing: Ailing;
  traps: SetTrap[]; // au sol, voir gear.ts
  trapId: number;
  smokes: Smoke[]; // fumigènes en l'air
  drugged: number; // ms : il a respiré la fumée
  caughtBy: Record<TrapKind, number>; // combien de fois chaque piège l'a pris
  caught: boolean; // capturé : la chasse est gagnée
  duel: { by: number; left: number } | null; // il pousse contre la lame de ce chasseur ; left : ms avant de renoncer, si on ne lui dit rien
  duels: number; // duels de force déjà perdus
  reel: Reel | null; // il chancelle : garde parfaite ou plaie éclatée
  rage: boolean;
  tired: boolean; // après une rage : épuisé
  mood: number; // ms qui restent à cette rage ou à cette fatigue
  bouts: number; // seuils de rage déjà passés
  step: number; // coups déjà enchaînés dans cette suite
  keep: number; // part gardée du repos de l'attaque en cours : 1 calme, moins en rage, 0 = il enchaîne
}
/** Un à-coup : il part de `from` et tourne de `by`. */
export interface Pivot { from: number; by: number; t: number; ms: number }

export function createBoss(sheet: BossSheet, seed: number, players = 1, hpScale = 1): Boss {
  const hp = Math.round(sheet.hp * LENGTH * hpScale);
  return { sheet, x: 0, y: -4, facing: 0, hp, attack: null, serial: 0, time: 0, near: 0, cooldown: FIRST_MS + (players - 1) * 500,
    lastTwo: [], walking: 0, target: 0, threat: {}, size: sheet.size, seed, stagger: createStagger(), rules: staggerRules(hp),
    full: hp, wear: Object.fromEntries(sheet.parts.map((p) => [p.id, 0])), shots: [], shotId: 0, dash: 0, repeats: 0, scored: false, swollen: 0, noticed: [], eager: null, pivot: null, still: sheet.gait?.lookMs ?? 0, held: 0, rage: false, tired: false, mood: 0, bouts: 0, step: 0, keep: 1, traps: [], trapId: 0, smokes: [], drugged: 0, caughtBy: { fosse: 0, foudre: 0 }, caught: false, duel: null, duels: 0, wounds: createWounds(), ailing: createAiling(), reel: null };
}

/** Avancée (0 à 1) d'un geste de `ms`, doux au départ et à l'arrivée. */
const smooth = (k: number): number => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
/** Où en est l'à-coup : la même courbe que les pattes de l'animation (tools/blender/vouivre.py, `ease`). */
const pivoted = (p: Pivot): number => p.by * smooth((p.t / p.ms - 0.1) / 0.8);
/** De combien le geste en cours l'a déjà fait tourner. À plusieurs, la page s'en sert pour rattraper la latence. */
export function twist(b: Pick<Boss, 'attack' | 'time' | 'pivot'>): number {
  const spin = b.attack?.spin;
  return spin ? spin.by * smooth((b.time - spin.from) / (spin.to - spin.from)) : b.pivot ? pivoted(b.pivot) : 0;
}
const PACED = new WeakMap<BossAttack, Map<number, BossAttack>>();
/** La même attaque avec un repos plus court. Toujours le même objet pour les mêmes valeurs. */
export function paced<A extends BossAttack>(attack: A, keep: number): A {
  const { rest, flow } = attack;
  const cut = keep === 0 && flow !== undefined; // il enchaîne : son geste s'arrête là
  if (keep === 1 || (!rest && !cut)) return attack;
  const made = PACED.get(attack) ?? new Map<number, BossAttack>();
  PACED.set(attack, made);
  if (!made.has(keep)) made.set(keep, cut || !rest ? { ...attack, total: flow!, rest: undefined } : { ...attack, total: attack.total - rest.ms * (1 - keep), rest: { ...rest, ms: rest.ms * keep, sway: rest.sway * keep } });
  return made.get(keep) as A;
}
/** Pause avant l'attaque suivante. */
export const pauseOf = (b: Boss): number => (b.rage ? b.sheet.rage!.pauseMs : b.tired ? b.sheet.rage!.tired.pauseMs : b.sheet.pauseMs ?? REST_MS);
/** Il enrage, pour un temps ; ou il se calme d'un coup, sans fatigue. */
export function enrage(b: Boss, on = true): void { Object.assign(b, { rage: on, tired: false, mood: on ? b.sheet.rage!.ms : 0 }); }
/** Sa rage retombe en fatigue, puis il se reprend. */
function tickMood(b: Boss, ms: number): void {
  if ((!b.rage && !b.tired) || (b.mood -= ms) > 0) return;
  Object.assign(b, { rage: false, tired: b.rage, mood: b.rage ? b.sheet.rage!.tired.ms : 0 });
}
/** Instant de l'animation à montrer : elle s'attarde pendant qu'il se remet de son coup. */
export function clipTime(attack: BossAttack, time: number): number {
  const rest = attack.rest;
  if (!rest || time <= rest.at) return time;
  const t = time - rest.at;
  if (t >= rest.ms) return time - rest.ms;
  return rest.at - rest.sway * (0.5 - 0.5 * Math.cos((2 * Math.PI * t) / rest.ms));
}

export const flying = (b: Boss): boolean => Boolean(b.attack?.flight && b.time >= b.attack.flight.from && b.time < b.attack.flight.to);
/** Il fonce : son corps ne repousse plus, il passe. */
export const rushing = (b: Boss): boolean => Boolean(b.attack?.rush && b.time >= b.attack.rush.from && b.time < b.attack.rush.to + b.attack.rush.skid) || leaping(b)
  || Boolean(b.attack?.hops?.through && b.attack.hops.spans.some(([from, to]) => b.time >= from && b.time < to));
/** Il bondit d'un appui à l'autre. */
export const leaping = (b: Boss): boolean => Boolean(b.attack?.leap && b.time >= b.attack.leap.from && b.time < b.attack.leap.to);
/** Numéro du passage qui touche en ce moment, ou -1. */
export const activePass = (b: Boss): number => b.attack?.active.findIndex(([from, to]) => b.time >= from && b.time < to) ?? -1;
/** Distance en dessous de laquelle on est repoussé par son corps. */
export const bodyRadius = (b: Boss): number => (b.sheet.girth ?? 1.7) * b.size;
/** Son centre reste à cette distance du mur. */
const margin = (b: Boss): number => Math.max(6, 3 * b.size);
/** Où un chasseur arrive ou revient : hors de son museau, même devant un colosse. */
export const safeDistance = (b: Boss): number => Math.max(16, 8 * b.size);

export function beginAttack(b: Boss, id: string, chained = false): void {
  const attack = b.sheet.attacks.find((a) => a.id === id);
  if (!attack) throw new Error(`attaque inconnue : ${id}`);
  const { rage, combos } = b.sheet;
  b.step = chained ? b.step + Number(attack.damage > 0) : 0; // un pas de côté n'est pas un coup
  const links = combos?.after[id];
  const chain = links ? (b.step + 1 < combos!.max[Number(b.rage)] ? { chance: links.reduce((sum, x) => sum + odds(b, x), 0) } : undefined)
    : b.rage && !chained ? rage!.chains[id] : undefined; // sans suites à lui, deux coups au plus, et en rage
  if (id === rage?.cry) enrage(b);
  b.keep = chain && nextRandom(b) < chain.chance ? 0 : b.rage ? rage!.calm : 1;
  Object.assign(b, { attack: paced(attack, b.keep), time: 0, scored: false, swollen: 0, walking: 0, serial: b.serial + 1, pivot: null, held: b.facing, reel: null, duel: null });
}
const odds = (b: Boss, x: Link): number => (b.rage ? x.angry ?? x.chance : x.chance);
/** Le coup qui suit celui-ci, s'il y en a un à portée de sa cible. */
function follow(b: Boss, id: string, distance: number, angle: number): BossAttack | undefined {
  const named = (to: string) => b.sheet.attacks.find((x) => x.id === to)!;
  const links = b.sheet.combos?.after[id];
  if (!links) { const next = named(b.sheet.rage!.chains[id].to); return canUse(b, next, distance) && next.range(distance, angle, () => 0) ? next : undefined; }
  const able = links.filter(({ to, d, a = [0, Math.PI], caught }) => (!caught || b.scored) && distance >= d[0] && distance < d[1] && angle >= a[0] && angle <= a[1] && canUse(b, named(to), distance));
  let pick = nextRandom(b) * able.reduce((sum, x) => sum + odds(b, x), 0);
  const link = able.find((x) => (pick -= odds(b, x)) < 0);
  return link && named(link.to);
}
export function endAttack(b: Boss): void { Object.assign(b, { attack: null, duel: null, time: 0, cooldown: pauseOf(b), pivot: null, still: b.sheet.gait?.lookMs ?? 0 }); }

export const isBroken = (b: Boss, part: string): boolean => b.wear[part] >= 1;

/** Zone frappée, si c'est dans le dos, et si c'est une Rupture. */
export interface Blow { part: string; back: boolean; burst?: boolean; charge?: Charge | null; sure?: boolean; coat?: Charge | null } // coat : ce que dépose l'enduit d'une flèche ; charge : ce que porte l'arme ; sure : une flèche
/** Il ne peut rien faire : à terre, figé ou endormi. */
export const helpless = (b: Boss): boolean => stunned(b.stagger) || b.ailing.held !== null;
/** Points de vie de départ, par rapport à un joueur seul : ses altérations tiennent d'autant plus longtemps. */
export const toughness = (b: Boss): number => b.full / (b.sheet.hp * LENGTH);
export const ailmentShare = (b: Boss, kind: Ailment): number => Math.min(1, (b.ailing.gauges[kind] ?? 0) / ailmentNeed(b.ailing, kind, b.sheet.frail[kind], toughness(b)));
/** Son attaque est coupée, il chancelle. Sans effet en vol ou à terre. */
function recoil(b: Boss, ms: number, dx = 0, dy = 0): boolean {
  if (!b.hp || flying(b) || helpless(b)) return false;
  endAttack(b);
  Object.assign(b, { reel: { t: 0, ms, dx, dy }, walking: 0, eager: null, repeats: 0 });
  return true;
}
/** Remplit sa jauge d'étourdissement d'autant, sans dépasser le plein. */
export function fill(b: Boss, share: number): void {
  const full = needed(b.stagger, b.rules);
  b.stagger.buildup = Math.max(b.stagger.buildup, Math.min(full, b.stagger.buildup + share * full));
}
/** Son attaque du moment se repousse-t-elle ? Ni un tir, ni un jet de flammes, ni un piqué. */
export const repels = (b: Boss): boolean => Boolean(b.attack?.active.length && !b.attack.steady && b.hp && !flying(b) && !helpless(b));
/** Un chasseur en (x, y) vient de réussir une garde parfaite contre son corps : il est repoussé, toutes les fois. Vrai s'il chancelle. */
export function parry(b: Boss, x: number, y: number): boolean {
  if (!repels(b) || b.duel) return false;
  const { ms, push } = b.sheet.parry;
  const l = Math.hypot(b.x - x, b.y - y) || 1;
  fill(b, PARRY_FILL);
  const lost = b.attack!.total - b.attack!.active.at(-1)![1]; // le repos qu'il aurait pris : le couper sans le rendre desservirait le chasseur
  return recoil(b, Math.max(ms, lost + PARRY_EXTRA), ((b.x - x) / l) * push, ((b.y - y) / l) * push);
}

/** Le chasseur `by` a jeté sa charge dans son attaque : elle s'arrête là, ils poussent l'un contre l'autre. Un seul duel à la fois. */
export function beginDuel(b: Boss, by: number): boolean {
  if (!repels(b) || b.duel) return false;
  Object.assign(b, { duel: { by, left: DUEL.maxMs + 1500 }, walking: 0, pivot: null, eager: null, repeats: 0 });
  return true;
}
/** Fin du duel : vaincu, il est renversé ; vainqueur, il reprend son souffle. Faux si ce duel n'est plus le sien. */
export function settleDuel(b: Boss, by: number, won: boolean): boolean {
  if (b.duel?.by !== by) return false;
  endAttack(b);
  if (!won) return true;
  b.duels++;
  fill(b, PARRY_FILL);
  topple(b.stagger, DUEL.downMs);
  return true;
}

const CRAMPED_MS = 1800;
const WAKE_MS = 1100;
/** Une altération se déclenche, s'il y a lieu. Figé ou endormi, il lâche ce qu'il faisait. */
function flare(b: Boss, part: string): Ailment | null {
  const kind = flareUp(b.ailing, (k) => b.sheet.frail[k], toughness(b), !flying(b) && !rushing(b) && !stunned(b.stagger), part);
  if (b.ailing.held && (kind === 'paralysie' || kind === 'sommeil')) {
    endAttack(b);
    Object.assign(b, { walking: 0, eager: null, repeats: 0, reel: null });
  }
  return kind;
}
/** Part de ses points de vie de départ qu'il faut encore pour le crever, 0 à 1 ; null : il n'enfle pas. */
export function swelling(b: Boss): number | null {
  const s = b.attack?.swell;
  if (!s || b.time < s.from || b.time >= s.to) return null;
  return Math.min(1, b.swollen / (s.share * b.full * (s.weak && isBroken(b, s.weak) ? 0.5 : 1)));
}
/** Frappé pendant qu'il enfle : vrai s'il crève. */
function deflates(b: Boss, damage: number): boolean {
  if (swelling(b) === null) return false;
  b.swollen += damage;
  if (swelling(b)! < 1) return false;
  beginAttack(b, b.attack!.swell!.into);
  return true;
}
/** Vrai si ce coup coupe son attaque : étourdi, partie cassée ou plaie éclatée. */
export function hurtBoss(b: Boss, damage: number, by: number, hit: Blow = { part: 'corps', back: false }): boolean {
  damage *= wakeFactor(b.ailing);
  const woke = b.ailing.held?.kind === 'sommeil';
  if (woke) b.ailing.held = null;
  const part = b.sheet.parts.find((p) => p.id === hit.part);
  for (const load of [hit.charge, hit.coat]) if (load && !isElement(load.kind) && b.hp > damage) {
    const { kind, value } = load;
    afflict(b.ailing, kind, value, b.sheet.frail[kind], hit.sure ? 0 : nextRandom(b), hit.sure);
    if (flare(b, hit.part) === 'explosion') damage += blastDamage(b.full);
  }
  b.hp = Math.max(0, b.hp - damage);
  b.threat[by] = (b.threat[by] ?? 0) + damage;
  const { wound } = b.sheet;
  const burst = wound !== undefined && bruise(b.wounds, hit.part, damage, b.full, wound, hit.burst) === 'burst';
  const breaks = part && !isBroken(b, part.id) && (b.wear[part.id] = Math.min(1, b.wear[part.id] + damage / (part.share * b.full) + (burst ? wound!.tear : 0))) >= 1;
  if (!b.hp) return false;
  const air = flying(b); // en vol, il ne peut pas tomber
  const down = helpless(b);
  const pinned = b.ailing.held?.kind === 'fosse' || b.ailing.held?.kind === 'foudre'; // un piège le tient debout : l'étourdissement attendra
  if (!hitStagger(b.stagger, damage, { back: hit.back, head: hit.part === 'tête' && !air && !pinned }, b.rules)) {
    if (!breaks || air || down) {
      if (deflates(b, damage)) return true;
      return (burst || woke) && recoil(b, burst ? wound!.reelMs : WAKE_MS); // réveillé en sursaut
    }
    topple(b.stagger, BREAK_MS);
  }
  b.ailing.held = null; // il s'écroule : plus rien ne le tient debout
  endAttack(b);
  Object.assign(b, { walking: 0, eager: null, repeats: 0, reel: null });
  return true;
}

/** Un chasseur rugit depuis (x, y). Vrai si le monstre l'entend : sa jauge monte. Pleine, il faut toujours le frapper à la tête. */
export function hearRoar(b: Boss, x: number, y: number): boolean {
  if (!b.hp || helpless(b) || Math.hypot(x - b.x, y - b.y) > ROAR.range + bodyRadius(b)) return false;
  fill(b, ROAR.fill);
  return true;
}

/** Il lance ce que dit la fiche. Chaque boule part vers un joueur différent, la braise tombe sur tout le monde. */
function launch(b: Boss, from: BossAttack, volley: Volley, prey: Prey[]): void {
  const alive = prey.filter((p) => p.alive).sort((p, q) => Number(q.id === b.target) - Number(p.id === b.target)); // sa cible d'abord
  if (!alive.length) return;
  const reach = from.shoots!.muzzle * b.size;
  const [x, y] = [b.x + Math.sin(b.facing) * reach, b.y + Math.cos(b.facing) * reach];
  const add = (kind: Shot['kind'], tx: number, ty: number) => { b.shots.push({ id: ++b.shotId, from: from.id, kind, x, y, tx, ty, age: 0 }); };
  if (volley.kind === 'ball') {
    const fan = volley.fan ?? 1;
    const at = alive[fan > 1 ? 0 : from.shoots!.volleys.indexOf(volley) % alive.length];
    const angle = volley.straight ? b.facing : b.facing + clamp(angleDiff(Math.atan2(at.x - x, at.y - y), b.facing), -1, 1); // il ne crache pas derrière lui
    const stone = !volley.blocks ? -1 : volley.blocks === 'middle' ? (fan - 1) / 2 : b.serial % 2 ? 0 : fan - 1;
    for (let i = 0; i < fan; i++) {
      const a = angle + (i - (fan - 1) / 2) * (volley.spread ?? 0.2);
      if (i !== stone) { add('ball', Math.sin(a), Math.cos(a)); continue; }
      const far = Math.max(4, Math.hypot(at.x - x, at.y - y)) + BLOCK.past;
      const [px, py] = [x + Math.sin(a) * far, y + Math.cos(a) * far];
      const k = Math.min(1, (ARENA - 2) / (Math.hypot(px, py) || 1));
      add('block', px * k, py * k);
    }
    return;
  }
  const drop = (px: number, py: number) => { const k = Math.min(1, (ARENA - 1) / (Math.hypot(px, py) || 1)); add('drop', px * k, py * k); };
  for (const p of alive) drop(p.x, p.y);
  for (let i = 0; i < (volley.extra ?? 0); i++) {
    const p = alive[Math.floor(nextRandom(b) * alive.length)];
    const [a, d] = [nextRandom(b) * 2 * Math.PI, 5 + 5 * nextRandom(b)];
    drop(p.x + Math.sin(a) * d, p.y + Math.cos(a) * d);
  }
}
/** Une nappe au sol, ou la marque d'un éclair, dans l'arène. */
function lay(b: Boss, kind: 'pool' | 'bolt', from: string, x: number, y: number): void {
  const k = Math.min(1, (ARENA - 1) / (Math.hypot(x, y) || 1));
  b.shots.push({ id: ++b.shotId, from, kind, x: b.x, y: b.y, tx: x * k, ty: y * k, age: 0 });
}
/** Fait avancer ce qui est en l'air. */
export function tickShots(b: Boss, ms: number): void {
  for (const s of [...b.shots]) {
    s.age += ms;
    if (s.kind !== 'drop' || s.age < DROP.fallMs || s.age - ms >= DROP.fallMs) continue;
    const from = b.sheet.attacks.find((a) => a.id === s.from);
    if (from?.spill && !(from.dry && isBroken(b, from.dry))) lay(b, 'pool', from.id, s.tx, s.ty);
  }
  b.shots = b.shots.filter((s) => !shotOver(s));
  if (b.shots.some((s) => s.kind === 'block')) tickBlocks(b);
}
/** Les blocs arrêtent ses tirs ; il écrase ceux sur lesquels il marche, et s'assomme sur celui qu'il heurte en pleine ruée. */
function tickBlocks(b: Boss): void {
  const up = b.shots.filter(planted);
  const near = (s: Shot, x: number, y: number, r: number) => Math.hypot(s.tx - x, s.ty - y) < r;
  const gone = new Set<Shot>(up.slice(0, -BLOCK.max));
  for (const s of b.shots) {
    if ((s.kind !== 'ball' && s.kind !== 'block') || planted(s)) continue;
    const at = shotAt(s);
    if (up.some((o) => near(o, at.x, at.y, BLOCK.r + 0.3))) gone.add(s);
  }
  up.forEach((s, i) => { if (up.slice(i + 1).some((o) => near(s, o.tx, o.ty, 2 * BLOCK.r))) gone.add(s); }); // un bloc tombé sur un autre le remplace
  const smash = rushing(b) && b.hp > 0 && !helpless(b) && !b.reel ? b.attack?.smash : undefined;
  const [fx, fy] = [Math.sin(b.facing), Math.cos(b.facing)];
  for (const s of up) {
    const [dx, dy] = [s.tx - b.x, s.ty - b.y];
    const ahead = dx * fx + dy * fy;
    if (smash && ahead > 0 && ahead < 3 * b.size + BLOCK.r && Math.abs(dx * fy - dy * fx) < BLOCK.r + 1) {
      gone.add(s);
      Object.assign(b, { eager: null, repeats: 0 });
      beginAttack(b, smash);
      break;
    }
    if (near(s, b.x, b.y, bodyRadius(b) + 0.4 * BLOCK.r)) gone.add(s);
  }
  if (gone.size) b.shots = b.shots.filter((s) => !gone.has(s));
}
/** Son regard porte-t-il sur ce chasseur ? `facing` : son cap, comme les chasseurs. De dos, de côté ou derrière un bloc, il ne risque rien. */
export function gazed(b: Boss, p: { x: number; y: number; facing: number }): boolean {
  const g = b.attack?.gaze;
  if (!g) return false;
  const [dx, dy] = [p.x - b.x, p.y - b.y];
  const reach = g.broken && isBroken(b, g.broken.part) ? g.broken.within : g.reach;
  if (Math.hypot(dx, dy) > reach || Math.abs(angleDiff(Math.atan2(dx, dy), b.facing)) > GAZE.half) return false;
  if (Math.abs(angleDiff(Math.atan2(-dy, -dx), p.facing)) > GAZE.eyes) return false;
  const nose = 2.5 * b.size;
  return !hidden(b.shots, b.x + Math.sin(b.facing) * nose, b.y + Math.cos(b.facing) * nose, p.x, p.y);
}
/** Dégâts de cette attaque, moindres une fois certaine partie cassée. */
export const damageOf = (b: Boss, a: Pick<BossAttack, 'damage' | 'softer'>): number => (a.softer && isBroken(b, a.softer.part) ? Math.round(a.damage * a.softer.by) : a.damage);

/** Il s'en prend plutôt à qui est près et à qui frappe fort, avec un peu de hasard pour que chacun y passe. */
function pickTarget(b: Boss, prey: Prey[]): void {
  // De temps en temps, il s'en prend à un autre, même loin : personne n'est à l'abri, et ses attaques à distance servent.
  const others = prey.filter((p) => p.id !== b.target);
  if (others.length && prey.length > 1 && nextRandom(b) < STRAY) { b.target = others[Math.floor(nextRandom(b) * others.length)].id; return; }
  let best = -1;
  for (const p of prey) {
    const score = ((1 + (b.threat[p.id] ?? 0) / 400) / (Math.hypot(p.x - b.x, p.y - b.y) + 6)) * (p.id === b.target ? 0.75 : 1) * (0.7 + 0.6 * nextRandom(b));
    if (score > best) { best = score; b.target = p.id; }
  }
}

/** Quelqu'un boit loin de lui : il laisse là sa pause et le charge, une fois tourné vers lui. */
function notice(b: Boss, alive: Prey[]): void {
  const { greed } = b.sheet;
  if (!greed) return;
  b.noticed = b.noticed.filter((id) => alive.some((p) => p.id === id && p.drinks));
  if (b.eager || b.tired) return;
  for (const p of alive) {
    if (!p.drinks || b.noticed.includes(p.id) || Math.hypot(p.x - b.x, p.y - b.y) < greed.beyond) continue;
    b.noticed.push(p.id);
    if (nextRandom(b) < greed.chance) { Object.assign(b, { target: p.id, eager: greed.attack }); return; }
  }
}

/** Le mur l'arrête. */
function hem(b: Boss): void {
  const k = Math.min(1, (ARENA - margin(b)) / (Math.hypot(b.x, b.y) || 1));
  b.x *= k;
  b.y *= k;
}

/** Se tourner, marcher, voler, choisir. `auto` = faux : il ne lance rien de lui-même. */
export function moveBoss(b: Boss, prey: Prey[], ms: number, auto = true): void {
  const dt = ms / 1000;
  for (const id in b.threat) b.threat[id] *= Math.exp(-dt / 12);
  if (b.sheet.wound) tickWounds(b.wounds, ms, b.sheet.wound);
  if (b.hp > 0) b.hp = Math.max(0, b.hp - tickAiling(b.ailing, ms, b.full)); // le poison peut l'achever
  if (!b.hp) return;
  tickMood(b, ms);
  flare(b, b.ailing.flare.part); // ce qui attendait qu'il se pose
  if (stunned(b.stagger)) { tickStagger(b.stagger, ms); return; }
  if (b.ailing.held) { b.walking = 0; return; }
  if (b.reel) {
    const { t, dx, dy } = b.reel;
    const gone = (x: number) => 1 - (1 - Math.min(1, x / REEL_SLIDE)) ** 2; // vite, puis de moins en moins
    const k = gone(t + ms) - gone(t);
    b.x += dx * k;
    b.y += dy * k;
    const wall = Math.min(1, (ARENA - margin(b)) / (Math.hypot(b.x, b.y) || 1));
    b.x *= wall;
    b.y *= wall;
    b.walking = 0;
    if ((b.reel.t += ms) >= b.reel.ms) b.reel = null;
    return;
  }
  if (b.duel) { // il fait face à qui le tient, et n'écoute que lui
    b.walking = 0;
    const foe = prey.find((p) => p.id === b.duel!.by);
    if (foe) { const off = angleDiff(Math.atan2(foe.x - b.x, foe.y - b.y), b.facing); b.facing += Math.sign(off) * Math.min(Math.abs(off), DUEL_TURN * dt); }
    if ((b.duel.left -= ms) <= 0) settleDuel(b, b.duel.by, false);
    return;
  }
  const alive = prey.filter((p) => p.alive);
  let target = alive.find((p) => p.id === b.target);
  if (!target && alive.length) { pickTarget(b, alive); target = alive.find((p) => p.id === b.target); }
  const seen = target ?? prey.find((p) => p.id === b.target) ?? prey[0];
  b.walking = 0;
  if (!seen) return;
  const [dx, dy] = [seen.x - b.x, seen.y - b.y];
  const distance = Math.hypot(dx, dy);
  const want = Math.atan2(dx, dy);
  const a = b.attack;
  if (a) {
    if (a.leap && b.time < a.leap.to) {
      const { from, to, by } = a.leap;
      const k = by * (smooth((b.time + ms - from) / (to - from)) - smooth((b.time - from) / (to - from)));
      const way = b.facing + (a.leap.aside ? (b.serial % 2 ? 1 : -1) * (Math.PI / 2) : 0);
      b.x += Math.sin(way) * k;
      b.y += Math.cos(way) * k;
      hem(b);
    }
    const hop = a.hops?.spans.find(([from, to]) => b.time >= from && b.time < to);
    if (hop) {
      if (b.time - ms < hop[0]) b.dash = clamp((distance - a.hops!.reach) / ((hop[1] - hop[0]) / 1000), 0, a.hops!.max); // il mesure son bond en partant
      b.x += Math.sin(b.facing) * b.dash * dt;
      b.y += Math.cos(b.facing) * b.dash * dt;
      if (a.hops!.through) b.walking = b.dash;
      hem(b);
    }
    if (a.prowl && target && b.time >= a.prowl.from && b.time < a.prowl.to) { // le corps presque de profil, la tête sur sa cible
      const { from, to, keep: [near, far], speed } = a.prowl;
      const side = b.serial % 2 ? 1 : -1;
      const drift = clamp((distance - (near + far) / 2) / ((far - near) / 2), -1, 1); // trop loin, il se rapproche en tournant ; trop près, l'inverse
      const way = want + side * (Math.PI / 2 - 0.7 * drift);
      const pace = speed * Math.min(1, (b.time - from) / 200, (to - b.time) / 200) * dt;
      b.x += Math.sin(way) * pace;
      b.y += Math.cos(way) * pace;
      hem(b);
      b.facing = turnToward(b.facing, want + side * PROFILE, 1.375 * b.sheet.turn * dt);
      return;
    }
    if (a.rush && rushing(b)) {
      const { to, skid } = a.rush;
      b.walking = b.dash * (b.time < to ? 1 : 1 - (b.time - to) / skid);
      b.x += Math.sin(b.facing) * b.walking * dt;
      b.y += Math.cos(b.facing) * b.walking * dt;
      const far = Math.hypot(b.x, b.y) || 1;
      const k = Math.min(1, (ARENA - margin(b)) / far); // il longe le mur
      const head = (b.x * Math.sin(b.facing) + b.y * Math.cos(b.facing)) / far; // 1 : de plein fouet
      b.x *= k;
      b.y *= k;
      if (a.crash && k < 1 && head > CRASH && b.time < to + skid / 2) {
        Object.assign(b, { eager: null, repeats: 0 });
        beginAttack(b, a.crash);
        return;
      }
    }
    if (!a.aims(b.time) || !target) return;
    if (a.rush) { // en dérapant, il parcourt encore la moitié
      const { from, to, skid, past, min, max } = a.rush;
      b.dash = clamp((distance + past) / ((to - from + skid / 2) / 1000), min, max);
    }
    const flight = flying(b) ? a.flight : undefined;
    const quick = a.hops?.turn;
    const cap = flight || a.prowl || quick ? undefined : b.sheet.gait?.aim; // au sol, il ne peut pas suivre plus loin sans bouger les pattes
    const aim = cap ? b.held + clamp(angleDiff(want, b.held), -cap, cap) : want;
    if (!flight || distance > 4) b.facing = turnToward(b.facing, aim, (quick ?? 1.375 * b.sheet.turn) * dt); // presque à la verticale : il ne pivote plus
    if (flight && b.time < flight.lock) {
      const gx = seen.x - Math.sin(b.facing) * flight.ahead * b.size - b.x;
      const gy = seen.y - Math.cos(b.facing) * flight.ahead * b.size - b.y;
      const k = Math.min(1, (flight.speed * dt) / (Math.hypot(gx, gy) || 1));
      b.x += gx * k;
      b.y += gy * k;
    }
    b.near = clamp((11 * (b.size / b.sheet.size) - distance) / 2.3, 0, 1); // morsure : du museau à 11 m jusqu'à 8,7 m
    return;
  }
  const { gait, rage } = b.sheet;
  if (rage && !b.rage && !b.tired && auto && target && b.hp > 0 && b.hp <= (rage.below[b.bouts] ?? 0) * b.full) {
    b.bouts = rage.below.filter((x) => b.hp <= x * b.full).length; // deux seuils passés d'un coup : une seule rage
    Object.assign(b, { eager: null, repeats: 0 });
    beginAttack(b, rage.cry);
    return;
  }
  if (auto) notice(b, alive);
  const haste = b.rage ? rage!.haste : b.tired ? rage!.tired.haste : 1;
  if (b.eager && target && auto) { // il pivote sur place et repart
    if (gait) shift(b, gait, want, ms, Math.min(0.6, haste)); // plus vif que d'habitude
    else { b.facing = turnToward(b.facing, want, 4 * dt); b.walking = 3; }
    if (b.pivot || Math.abs(angleDiff(want, b.facing)) > (gait ? gait.slack : 0.3)) return;
    beginAttack(b, b.eager);
    b.eager = null;
    return;
  }
  const off = angleDiff(want, b.facing);
  const goes = distance > b.sheet.stopAt && target && (!gait || (!b.pivot && Math.abs(off) < 1)); // une bête se met d'abord à peu près dans l'axe
  if (!gait) b.facing = turnToward(b.facing, want, b.sheet.turn * dt);
  else if (goes) { b.facing = turnToward(b.facing, want, gait.arc * dt); b.still = gait.lookMs; }
  else shift(b, gait, want, ms, haste);
  if (goes) { // loin de sa cible, il accélère : sinon il ne la rattrape jamais dans une si grande arène
    b.walking = Math.min(b.sheet.run ?? 6.5, Math.max(b.sheet.walkSpeed * b.size * b.sheet.pace, (distance - b.sheet.stopAt + 3) / 2));
    const way = gait ? b.facing : want; // une bête ne marche pas en crabe
    b.x += Math.sin(way) * b.walking * dt;
    b.y += Math.cos(way) * b.walking * dt;
  }
  const far = Math.hypot(b.x, b.y);
  const out = far - (ARENA - margin(b)); // un piqué le long du mur peut finir trop près : il s'en écarte sans sauter
  if (out > 0) { const k = 1 - Math.min(out, 7 * dt) / far; b.x *= k; b.y *= k; }
  b.cooldown -= ms * (distance > Math.max(FAR, b.sheet.stopAt + 3) ? 2.5 : 1); // la pause est là pour qu'on le frappe : de loin, il n'attend pas
  if (!auto || b.cooldown > 0 || !target || b.pivot) return;
  const angle = Math.abs(angleDiff(want, b.facing));
  if (gait && angle > ASIDE && nextRandom(b) < (distance > FAR - 1 ? 0.85 : 0.5)) { b.cooldown = 0.75 * pauseOf(b); return; } // il se retourne plutôt que de frapper derrière lui, mais pas toujours
  const able = b.sheet.attacks.filter((x) => canUse(b, x, distance));
  let options = able.filter((x) => x.range(distance, angle, () => nextRandom(b)));
  // Collé à lui, de face, certains n'avaient rien à lancer et attendaient sans fin : il se dégage avec ce qu'il ferait à quelqu'un dans son dos.
  if (!options.length && b.cooldown < -CRAMPED_MS && distance < bodyRadius(b) + 2.5) options = able.filter((x) => x.range(distance, Math.PI, () => nextRandom(b)));
  const fresh = options.filter((x) => b.lastTwo.length < 2 || b.lastTwo.some((id) => id !== x.id)); // pas trois fois de suite…
  const from = fresh.length ? fresh : options; // …sauf s'il n'a rien d'autre
  if (!from.length) return;
  let pick = nextRandom(b) * from.reduce((sum, x) => sum + (x.weight ?? 1), 0);
  const next = from.find((x) => (pick -= x.weight ?? 1) < 0) ?? from.at(-1)!;
  b.lastTwo = [...b.lastTwo, next.id].slice(-2);
  beginAttack(b, next.id);
}

/** Une partie cassée le prive de certaines attaques. */
const canUse = (b: Boss, x: BossAttack, distance: number): boolean => b.bouts >= (x.after ?? 0) && (!x.broken || !isBroken(b, x.broken.part) || distance < x.broken.within);

/** Se tourner vers `want` patte après patte : un à-coup, un arrêt, un autre. */
function shift(b: Boss, gait: Gait, want: number, ms: number, haste = 1): void {
  if (b.pivot) {
    b.pivot.t += ms;
    b.facing = b.pivot.from + pivoted(b.pivot);
    if (b.pivot.t < b.pivot.ms) return;
    b.pivot = null;
    b.still = haste * (gait.pause[0] + (gait.pause[1] - gait.pause[0]) * nextRandom(b) ** 2); // le plus souvent bref, parfois long
    return;
  }
  const off = angleDiff(want, b.facing);
  if (Math.abs(off) < gait.slack) { b.still = Math.max(b.still, haste * gait.lookMs); return; } // la tête suffit
  if ((b.still -= ms) > 0) return;
  const jerk = gait.jerk[0] + (gait.jerk[1] - gait.jerk[0]) * nextRandom(b);
  b.pivot = { from: b.facing, by: clamp(off, -jerk, jerk), t: 0, ms: gait.jerkMs * haste };
}

/** Avance l'attaque en cours. Vrai quand elle vient de finir. */
export function tickAttack(b: Boss, ms: number, prey: Prey[] = []): boolean {
  if (!b.attack || b.duel) return false;
  const before = b.time;
  const turned = twist(b);
  b.time += ms;
  const turn = twist(b) - turned;
  if (turn) {
    const arm = b.attack.spin!.behind * b.size;
    b.x += arm * (Math.sin(b.facing + turn) - Math.sin(b.facing));
    b.y += arm * (Math.cos(b.facing + turn) - Math.cos(b.facing));
    b.facing += turn;
  }
  if (b.attack.active.some(([, to]) => before < to && b.time >= to)) b.held = b.facing; // il se replace entre deux morsures
  for (const v of b.attack.shoots?.volleys ?? []) if (before < v.at && b.time >= v.at && !(v.whole && isBroken(b, v.whole))) launch(b, b.attack, v, prey);
  const { plants, grabs, dry } = b.attack;
  for (const kind of ['pool', 'bolt'] as const) for (const { at, d, a } of b.attack[`${kind}s`] ?? []) if (before < at && b.time >= at && !(dry && isBroken(b, dry))) lay(b, kind, b.attack.id, b.x + Math.sin(b.facing + a) * d, b.y + Math.cos(b.facing + a) * d);
  if (grabs && b.time >= b.attack.active.at(-1)![0]) { // il s'en prend à celui qu'il a attrapé
    const caught = prey.find((p) => p.alive && p.reeling);
    if (caught && !b.scored) Object.assign(b, { scored: true, target: caught.id });
  }
  if (plants && b.time >= b.attack.active.at(-1)![0] && before < plants.at) {
    b.scored ||= prey.some((p) => p.struck || !p.alive);
    if (b.time >= plants.at && !b.scored) { beginAttack(b, plants.to); return true; }
  }
  if (b.time < b.attack.total) return false;
  const { id, again, flow } = b.attack;
  const same = b.keep === 0 && prey.find((p) => p.id === b.target && p.alive); // il enchaîne sur la même cible, si elle est encore à portée
  const next = same && follow(b, id, Math.hypot(same.x - b.x, same.y - b.y), Math.abs(angleDiff(Math.atan2(same.x - b.x, same.y - b.y), b.facing)));
  if (!next && b.keep === 0 && flow !== undefined) { // personne à portée : il finit son geste, et laisse son ouverture
    b.keep = b.rage ? b.sheet.rage!.calm : 1;
    b.attack = paced(b.sheet.attacks.find((x) => x.id === id)!, b.keep);
    if (b.time < b.attack.total) return false;
  }
  endAttack(b);
  if (next) {
    Object.assign(b, { eager: null, repeats: 0, lastTwo: [...b.lastTwo, next.id].slice(-2) });
    beginAttack(b, next.id, true);
    return true;
  }
  pickTarget(b, prey.filter((p) => p.alive));
  const at = prey.find((p) => p.id === b.target && p.alive);
  const more = again && at && (!again.angry || b.rage) && !(again.part && isBroken(b, again.part)) && b.repeats < again.max && Math.hypot(at.x - b.x, at.y - b.y) > again.beyond && nextRandom(b) < again.chance;
  Object.assign(b, more ? { eager: id, repeats: b.repeats + 1 } : { repeats: 0 });
  return true;
}
