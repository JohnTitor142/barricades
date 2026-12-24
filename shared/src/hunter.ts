// Le personnage : déplacement, roulade, attaques engagées, endurance, mémoire d'entrée.
import { BRUTE } from './content/brute.ts';
import { COMBOS, HUNTER, MOVES, ROLL, type MoveId } from './content/hunter.ts';
import { DT, msOf, ticks, turnToward } from './math.ts';
import { type Shape, hits } from './shapes.ts';
import { type GameEvent, type World, isAirborne } from './world.ts';

/** Intentions du joueur pour un tick. roll / light / heavy = « vient d'être appuyé ». */
export interface Input {
  mx: number;
  my: number;
  aim: number; // angle vers la souris
  roll: boolean;
  light: boolean;
  heavy: boolean;
  heavyHeld: boolean;
}

export const idleInput = (aim = 0): Input => ({ mx: 0, my: 0, aim, roll: false, light: false, heavy: false, heavyHeld: false });

export type Press = 'roll' | 'light' | 'heavy';

export interface Hunter {
  x: number;
  y: number;
  facing: number;
  hp: number;
  stamina: number;
  staminaWait: number; // ticks avant que l'endurance remonte
  action: 'idle' | 'roll' | 'attack' | 'hurt' | 'dead';
  t: number; // ticks dans l'action
  move: MoveId | null;
  charge: number; // ticks de charge du coup lourd
  struck: boolean; // ce coup a déjà touché
  dirX: number; // direction de la roulade ou du recul
  dirY: number;
  grace: number; // ticks intouchables (après un coup ou une réapparition)
  buffer: { press: Press; left: number } | null;
  lastIframeTick: number | null;
}

export function createHunter(x: number, y: number): Hunter {
  return { x, y, facing: 0, hp: HUNTER.hp, stamina: HUNTER.stamina, staminaWait: 0, action: 'idle', t: 0, move: null,
    charge: 0, struck: false, dirX: 1, dirY: 0, grace: 0, buffer: null, lastIframeTick: null };
}

export function inRollIframes(h: Hunter): boolean {
  const ms = msOf(h.t);
  return h.action === 'roll' && ms >= ROLL.iframeFrom && ms < ROLL.iframeTo;
}

export const isInvincible = (h: Hunter): boolean => h.grace > 0 || h.action === 'hurt' || inRollIframes(h);

export type Phase = 'windup' | 'charge' | 'active' | 'recovery';

export function attackPhase(h: Hunter): Phase | null {
  if (h.action !== 'attack' || !h.move) return null;
  const m = MOVES[h.move];
  if (h.charge > 0 && h.t === ticks(m.windup)) return 'charge';
  if (h.t < ticks(m.windup)) return 'windup';
  return h.t < ticks(m.windup) + ticks(m.active) ? 'active' : 'recovery';
}

export const chargeRatio = (h: Hunter): number => {
  const max = h.move ? MOVES[h.move].chargeMs : undefined;
  return max ? Math.min(1, h.charge / ticks(max)) : 0;
};

function spend(h: Hunter, cost: number): void {
  h.stamina = Math.max(0, h.stamina - cost);
  h.staminaWait = ticks(HUNTER.staminaDelay);
}

function startRoll(h: Hunter, input: Input, events: GameEvent[]): void {
  const len = Math.hypot(input.mx, input.my);
  h.dirX = len ? input.mx / len : Math.cos(input.aim); // sans direction tenue : vers la souris
  h.dirY = len ? input.my / len : Math.sin(input.aim);
  h.facing = Math.atan2(h.dirY, h.dirX);
  h.action = 'roll';
  h.t = 0;
  h.move = null;
  spend(h, ROLL.stamina);
  events.push({ type: 'roll' });
}

function startMove(h: Hunter, id: MoveId, input: Input, events: GameEvent[]): void {
  h.action = 'attack';
  h.move = id;
  h.t = 0;
  h.charge = 0;
  h.struck = false;
  h.facing = input.aim; // la direction est choisie au départ : le coup engage
  spend(h, MOVES[id].stamina);
  events.push({ type: 'swing', move: id });
}

/** Peut-on lancer une nouvelle action maintenant ? (Sinon l'appui reste en mémoire.) */
function ready(h: Hunter): boolean {
  if (h.action === 'idle') return true;
  if (h.action === 'roll') return msOf(h.t) >= ROLL.chain;
  if (h.action === 'attack' && h.move) {
    const m = MOVES[h.move];
    return msOf(h.t) >= m.windup + m.active + m.chain;
  }
  return false;
}

function consume(h: Hunter, input: Input, events: GameEvent[]): void {
  const press = h.buffer?.press;
  if (!press || !ready(h) || h.stamina <= 0) return;
  if (press === 'roll') {
    if (h.action === 'roll') return; // pas deux roulades soudées
    startRoll(h, input, events);
  } else {
    const prev = h.action === 'attack' ? h.move : null;
    startMove(h, prev ? COMBOS[prev][press] : press === 'light' ? 'light1' : 'heavy', input, events);
  }
  h.buffer = null;
}

/** Zone balayée par la lame du coup en cours. */
export function bladeShape(h: Hunter): Shape {
  const m = MOVES[h.move!];
  return { kind: 'sector', x: h.x, y: h.y, r: m.reach, angle: h.facing, half: m.halfAngle };
}

export function strikeDamage(h: Hunter): number {
  const m = MOVES[h.move!];
  return Math.round(m.damage * (1 + (m.chargeBonus ?? 0) * chargeRatio(h)));
}

function strike(w: World, events: GameEvent[]): void {
  const h = w.hunter;
  const b = w.boss;
  if (h.struck || isAirborne(b)) return;
  if (!hits(bladeShape(h), b.x, b.y, BRUTE.radius)) return;
  h.struck = true;
  const damage = strikeDamage(h);
  b.hp = Math.max(0, b.hp - damage);
  const a = Math.atan2(h.y - b.y, h.x - b.x);
  events.push({ type: 'bossHit', damage, heavy: h.move === 'heavy' || h.move === 'finisher', x: b.x + Math.cos(a) * BRUTE.radius, y: b.y + Math.sin(a) * BRUTE.radius });
}

export function stepHunter(w: World, input: Input, events: GameEvent[]): void {
  const h = w.hunter;
  if (h.buffer && --h.buffer.left < 0) h.buffer = null;
  const press: Press | null = input.roll ? 'roll' : input.heavy ? 'heavy' : input.light ? 'light' : null;
  if (press) h.buffer = { press, left: ticks(HUNTER.bufferMs) };
  if (h.grace > 0) h.grace--;
  if (h.staminaWait > 0) h.staminaWait--;
  else if (h.action === 'idle') h.stamina = Math.min(HUNTER.stamina, h.stamina + HUNTER.staminaRegen * DT);

  consume(h, input, events);

  if (h.action === 'idle') {
    const len = Math.hypot(input.mx, input.my);
    if (len) {
      h.x += (input.mx / len) * HUNTER.speed * DT;
      h.y += (input.my / len) * HUNTER.speed * DT;
    }
    h.facing = input.aim;
    return;
  }

  if (h.action === 'roll') {
    if (inRollIframes(h)) h.lastIframeTick = w.tick;
    const speed = ROLL.distance / (ROLL.ms / 1000);
    h.x += h.dirX * speed * DT;
    h.y += h.dirY * speed * DT;
    if (++h.t >= ticks(ROLL.ms)) { h.action = 'idle'; h.t = 0; }
    return;
  }

  if (h.action === 'hurt') {
    const left = 1 - msOf(h.t) / HUNTER.hurtMs;
    h.x += h.dirX * HUNTER.hurtPush * left * DT;
    h.y += h.dirY * HUNTER.hurtPush * left * DT;
    if (++h.t >= ticks(HUNTER.hurtMs)) { h.action = 'idle'; h.t = 0; h.grace = ticks(HUNTER.graceMs); }
    return;
  }

  const m = MOVES[h.move!];
  // Coup chargé : tant que le bouton est tenu à la fin de la préparation, on attend (et on peut se réorienter un peu).
  if (m.chargeMs && h.t === ticks(m.windup) && input.heavyHeld && h.charge < ticks(m.chargeMs)) {
    h.charge++;
    h.facing = turnToward(h.facing, input.aim, 2 * DT);
    return;
  }
  const swing = ticks(m.windup) + ticks(m.active);
  if (h.t < swing) {
    h.x += Math.cos(h.facing) * (m.lunge / swing);
    h.y += Math.sin(h.facing) * (m.lunge / swing);
  }
  if (attackPhase(h) === 'active') strike(w, events);
  if (++h.t >= swing + ticks(m.recovery)) { h.action = 'idle'; h.t = 0; h.move = null; h.charge = 0; }
}

export function hurtHunter(w: World, damage: number, away: number, attack: string, ms: number, events: GameEvent[]): void {
  const h = w.hunter;
  const since = h.lastIframeTick === null ? null : msOf(w.tick - h.lastIframeTick);
  h.hp = Math.max(0, h.hp - damage);
  h.move = null;
  h.charge = 0;
  h.buffer = null;
  h.t = 0;
  h.dirX = Math.cos(away);
  h.dirY = Math.sin(away);
  events.push({ type: 'hurt', damage, attack, ms: Math.round(ms), sinceIframes: since !== null && since < 1000 ? Math.round(since) : null });
  if (h.hp > 0) { h.action = 'hurt'; return; }
  h.action = 'dead';
  w.lives--;
  events.push({ type: 'death' });
}
