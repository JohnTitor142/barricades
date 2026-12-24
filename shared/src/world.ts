// État du combat et un pas de simulation. PUR : aucune entrée-sortie, aucun affichage, aucune horloge.
import { ATTACKS, BRUTE, CHARGE, type AttackId, type AttackRun, activeMs, activeZones } from './content/brute.ts';
import { HUNTER } from './content/hunter.ts';
import { clamp, dist, msOf, nextRandom, ticks, turnToward, DT } from './math.ts';
import { createHunter, type Hunter, type Input, stepHunter, hurtHunter, isInvincible } from './hunter.ts';
import { hits } from './shapes.ts';

export const ARENA = { w: 1200, h: 800 };
export const LIVES = 3;

export interface Boss {
  x: number;
  y: number;
  facing: number;
  hp: number;
  state: 'idle' | 'attack' | 'stunned';
  t: number; // ticks dans l'état
  rest: number; // ticks avant la prochaine attaque
  run: AttackRun | null;
  done: string[]; // parties de l'attaque qui ont déjà touché
  dodged: string[];
  last: AttackId[];
}

export type GameEvent =
  | { type: 'swing'; move: string }
  | { type: 'roll' }
  | { type: 'bossHit'; damage: number; heavy: boolean; x: number; y: number }
  | { type: 'warn'; attack: AttackId }
  | { type: 'impact'; attack: AttackId }
  | { type: 'hurt'; damage: number; attack: string; ms: number; sinceIframes: number | null }
  | { type: 'dodged'; attack: string }
  | { type: 'wall' }
  | { type: 'death' }
  | { type: 'won' }
  | { type: 'lost' };

export interface World {
  tick: number;
  seed: number;
  status: 'fight' | 'won' | 'lost';
  lives: number;
  hunter: Hunter;
  boss: Boss;
  passive: boolean; // débogage : le boss ne bouge ni n'attaque de lui-même
}

const SPAWN = { x: 300, y: ARENA.h / 2 };

export function createWorld(seed = 1): World {
  return {
    tick: 0,
    seed,
    status: 'fight',
    lives: LIVES,
    hunter: createHunter(SPAWN.x, SPAWN.y),
    boss: { x: 850, y: ARENA.h / 2, facing: Math.PI, hp: BRUTE.hp, state: 'idle', t: 0, rest: ticks(1500), run: null, done: [], dodged: [], last: [] },
    passive: false,
  };
}

/** Le boss est en l'air (saut) : ni touchable ni solide. */
export function isAirborne(b: Boss): boolean {
  if (b.state !== 'attack' || b.run?.id !== 'slam') return false;
  const ms = msOf(b.t);
  return ms >= ATTACKS.slam.lock && ms < ATTACKS.slam.warn;
}

/** Longueur d'une charge depuis (x, y) : jusqu'au mur ou à la distance maximale. */
function chargeRun(x: number, y: number, angle: number): { length: number; wall: boolean } {
  const max = (CHARGE.speed * ATTACKS.charge.active) / 1000;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const toX = c > 1e-6 ? (ARENA.w - BRUTE.radius - x) / c : c < -1e-6 ? (BRUTE.radius - x) / c : Infinity;
  const toY = s > 1e-6 ? (ARENA.h - BRUTE.radius - y) / s : s < -1e-6 ? (BRUTE.radius - y) / s : Infinity;
  const toWall = Math.max(0, Math.min(toX, toY));
  return toWall <= max ? { length: toWall, wall: true } : { length: max, wall: false };
}

export function startAttack(w: World, id: AttackId): void {
  const b = w.boss;
  const angle = Math.atan2(w.hunter.y - b.y, w.hunter.x - b.x);
  b.state = 'attack';
  b.t = 0;
  b.facing = angle;
  b.done = [];
  b.dodged = [];
  b.last = [...b.last, id].slice(-2);
  b.run = { id, x: b.x, y: b.y, angle, tx: w.hunter.x, ty: w.hunter.y, length: 0, wall: false };
  if (id === 'charge') Object.assign(b.run, chargeRun(b.x, b.y, angle));
}

function chooseAttack(w: World): AttackId | null {
  const b = w.boss;
  const gap = dist(b.x, b.y, w.hunter.x, w.hunter.y) - BRUTE.radius - HUNTER.radius;
  const [a, z] = b.last;
  const options = (Object.keys(ATTACKS) as AttackId[]).filter((id) => {
    const [lo, hi] = ATTACKS[id].range;
    return gap >= lo - 20 && gap <= hi && !(a === id && z === id); // jamais 3 fois de suite
  });
  return options.length ? options[Math.floor(nextRandom(w) * options.length)] : null;
}

function endAttack(w: World, stunned: boolean): void {
  const b = w.boss;
  b.state = stunned ? 'stunned' : 'idle';
  b.t = 0;
  b.run = null;
  const [lo, hi] = BRUTE.restMs;
  b.rest = ticks(lo + (hi - lo) * nextRandom(w));
}

function stepBoss(w: World, events: GameEvent[]): void {
  const b = w.boss;
  const h = w.hunter;
  b.t++;
  if (b.state === 'stunned') {
    if (msOf(b.t) >= CHARGE.stunMs) { b.state = 'idle'; b.t = 0; }
    return;
  }
  if (b.state === 'idle') {
    if (w.passive || h.action === 'dead') return;
    const want = Math.atan2(h.y - b.y, h.x - b.x);
    b.facing = turnToward(b.facing, want, BRUTE.turn * DT);
    if (dist(b.x, b.y, h.x, h.y) > BRUTE.radius + HUNTER.radius + 40) {
      b.x += Math.cos(b.facing) * BRUTE.speed * DT;
      b.y += Math.sin(b.facing) * BRUTE.speed * DT;
    }
    if (b.rest > 0) b.rest--;
    else {
      const id = chooseAttack(w);
      if (id) { startAttack(w, id); events.push({ type: 'warn', attack: id }); }
    }
    return;
  }

  const run = b.run!;
  const def = ATTACKS[run.id];
  const ms = msOf(b.t);
  if (ms <= def.lock) { // le boss suit encore sa cible
    const angle = Math.atan2(h.y - b.y, h.x - b.x);
    if (run.id === 'slam') { run.tx = h.x; run.ty = h.y; }
    else run.angle = angle;
    b.facing = run.angle;
    if (run.id === 'charge') Object.assign(run, chargeRun(run.x, run.y, run.angle));
  }
  if (b.t === ticks(def.warn)) events.push({ type: 'impact', attack: run.id });

  const since = ms - def.warn;
  if (run.id === 'slam') {
    const k = clamp((ms - def.lock) / (def.warn - def.lock), 0, 1);
    b.x = run.x + (clamp(run.tx, BRUTE.radius, ARENA.w - BRUTE.radius) - run.x) * k;
    b.y = run.y + (clamp(run.ty, BRUTE.radius, ARENA.h - BRUTE.radius) - run.y) * k;
  } else if (run.id === 'charge' && since > 0) {
    const d = Math.min(run.length, (since / 1000) * CHARGE.speed);
    b.x = run.x + Math.cos(run.angle) * d;
    b.y = run.y + Math.sin(run.angle) * d;
  }

  for (const zone of activeZones(run, ms)) {
    if (b.done.includes(zone.part) || h.action === 'dead' || !hits(zone.shape, h.x, h.y, HUNTER.radius)) continue;
    if (isInvincible(h)) {
      if (h.action === 'roll' && !b.dodged.includes(zone.part)) { b.dodged.push(zone.part); events.push({ type: 'dodged', attack: def.name }); }
      continue;
    }
    b.done.push(zone.part);
    const from = zone.shape.kind === 'rect' ? b : zone.shape;
    hurtHunter(w, zone.damage, Math.atan2(h.y - from.y, h.x - from.x), def.name, ms, events);
  }

  if (since >= activeMs(run)) {
    if (run.id === 'charge' && run.wall) { events.push({ type: 'wall' }); endAttack(w, true); }
    else if (since >= activeMs(run) + def.recovery) endAttack(w, false);
  }
}

const isCharging = (b: Boss): boolean =>
  b.run?.id === 'charge' && msOf(b.t) >= ATTACKS.charge.warn && msOf(b.t) < ATTACKS.charge.warn + activeMs(b.run);

/** Sépare le joueur du corps du boss (la roulade passe à travers). */
function collide(w: World): void {
  const h = w.hunter;
  const b = w.boss;
  h.x = clamp(h.x, HUNTER.radius, ARENA.w - HUNTER.radius);
  h.y = clamp(h.y, HUNTER.radius, ARENA.h - HUNTER.radius);
  if (h.action === 'roll' || h.action === 'dead' || isAirborne(b) || isCharging(b)) return;
  const d = dist(b.x, b.y, h.x, h.y);
  const min = BRUTE.radius + HUNTER.radius;
  if (d >= min) return;
  const a = d > 0.01 ? Math.atan2(h.y - b.y, h.x - b.x) : b.facing;
  h.x = clamp(b.x + Math.cos(a) * min, HUNTER.radius, ARENA.w - HUNTER.radius);
  h.y = clamp(b.y + Math.sin(a) * min, HUNTER.radius, ARENA.h - HUNTER.radius);
}

/** Un pas (1/60 s). Modifie le monde et renvoie ce qui s'est passé (pour le son et les effets). */
export function step(w: World, input: Input): GameEvent[] {
  const events: GameEvent[] = [];
  if (w.status !== 'fight') return events;
  w.tick++;
  const h = w.hunter;
  if (h.action === 'dead') {
    h.t++;
    if (msOf(h.t) >= HUNTER.respawnMs) {
      w.hunter = createHunter(SPAWN.x, SPAWN.y);
      w.hunter.grace = ticks(HUNTER.respawnGraceMs);
    }
  } else stepHunter(w, input, events);
  stepBoss(w, events);
  collide(w);
  if (w.boss.hp <= 0) { w.status = 'won'; events.push({ type: 'won' }); }
  else if (w.lives <= 0) { w.status = 'lost'; events.push({ type: 'lost' }); }
  return events;
}
