// Le chasseur à la grande épée : coups engagés, charge à niveaux, charge d'épaule, arme rangée ou sortie.
// PUR : il ne connaît pas le monstre. L'appelant demande la zone de la lame (blade) et signale les touches.
import { AFTER_TACKLE, CHARGE, DODGE, MOVES, NEXT, SLAYER, type Hit, type MoveId } from './content/greatsword.ts';
import { DT, msOf, ticks, turnToward } from './math.ts';
import type { Shape } from './shapes.ts';

/** roll / left / right = « vient d'être appuyé ». */
export interface SlayerInput {
  mx: number;
  my: number;
  aim: number;
  roll: boolean;
  left: boolean;
  right: boolean;
  leftHeld: boolean;
  sprint: boolean;
}
export const noInput = (aim = 0): SlayerInput => ({ mx: 0, my: 0, aim, roll: false, left: false, right: false, leftHeld: false, sprint: false });

type Press = 'roll' | 'left' | 'right';

export interface Slayer {
  x: number;
  y: number;
  facing: number;
  hp: number;
  stamina: number;
  staminaWait: number;
  drawn: boolean;
  action: 'idle' | 'roll' | 'attack' | 'sheathe' | 'hurt' | 'dead';
  t: number; // ticks dans l'action (la charge n'y compte pas)
  move: MoveId | null;
  charge: number; // ticks de charge
  after: MoveId; // coup qui suivra une charge d'épaule
  struck: number[]; // frappes de ce coup qui ont déjà touché
  dirX: number;
  dirY: number;
  grace: number;
  buffer: { press: Press; left: number } | null;
}

export function createSlayer(x: number, y: number, facing = 0): Slayer {
  return { x, y, facing, hp: SLAYER.hp, stamina: SLAYER.stamina, staminaWait: 0, drawn: false, action: 'idle', t: 0, move: null, charge: 0,
    after: 'strong', struck: [], dirX: 1, dirY: 0, grace: 0, buffer: null };
}

export type SlayerPhase = 'windup' | 'charge' | 'strike' | 'recovery';

const lastHit = (id: MoveId): Hit => MOVES[id].hits.at(-1)!;

export function slayerPhase(s: Slayer): SlayerPhase | null {
  if (s.action !== 'attack' || !s.move) return null;
  const start = ticks(MOVES[s.move].windup);
  if (s.t < start) return 'windup';
  if (s.t === start && MOVES[s.move].charges) return 'charge'; // armé : la lame ne part qu'une fois le bouton relâché
  return s.t < start + ticks(lastHit(s.move).to) ? 'strike' : 'recovery';
}

export function chargeLevel(s: Slayer): number {
  const ms = msOf(s.charge);
  return ms >= CHARGE.max ? CHARGE.overLevel : CHARGE.at.filter((at) => ms >= at).length - 1;
}

/** Numéro de la frappe en cours, ou -1. */
export function currentHit(s: Slayer): number {
  const phase = slayerPhase(s);
  if (phase !== 'strike') return -1;
  const since = s.t - ticks(MOVES[s.move!].windup);
  return MOVES[s.move!].hits.findIndex((h) => since >= ticks(h.from) && since < ticks(h.to));
}

/** Zone de la lame et dégâts, tant que la frappe en cours n'a pas déjà touché. */
export function blade(s: Slayer): { hit: number; shape: Shape; damage: number } | null {
  const hit = currentHit(s);
  if (hit < 0 || s.struck.includes(hit)) return null;
  const m = MOVES[s.move!];
  return { hit, shape: { kind: 'sector', x: s.x, y: s.y, r: m.reach, angle: s.facing, half: m.half },
    damage: Math.round(m.damage * m.hits[hit].power * CHARGE.power[chargeLevel(s)]) };
}

export const armored = (s: Slayer): boolean => {
  const phase = slayerPhase(s);
  return Boolean(s.move && MOVES[s.move].armor) && (phase === 'windup' || phase === 'strike');
};

export const slayerInvincible = (s: Slayer): boolean =>
  s.grace > 0 || s.action === 'hurt' || s.action === 'dead' || (s.action === 'roll' && msOf(s.t) >= DODGE.iframeFrom && msOf(s.t) < DODGE.iframeTo);

function start(s: Slayer, id: MoveId, aim: number): void {
  if (id === 'tackle') s.after = AFTER_TACKLE[s.move!] ?? 'strong';
  else s.facing = aim; // la charge d'épaule part droit devant
  Object.assign(s, { action: 'attack', move: id, t: 0, charge: 0, struck: [], drawn: true });
}

/** Coup que donnerait cet appui maintenant, ou null s'il faut encore attendre. */
function answer(s: Slayer, press: 'left' | 'right'): MoveId | null {
  if (s.action === 'idle' || s.action === 'sheathe') return s.drawn ? (press === 'left' ? 'chop' : 'sweep') : press === 'left' ? 'draw' : 'sweep';
  if (s.action === 'roll') return msOf(s.t) >= DODGE.chain ? (press === 'left' ? 'chop' : 'sweep') : null;
  if (s.action !== 'attack' || !s.move) return null;
  if (slayerPhase(s) === 'charge') return press === 'right' && s.charge > 0 ? 'tackle' : null;
  const m = MOVES[s.move];
  if (s.t < ticks(m.windup) + ticks(lastHit(s.move).to + m.chain)) return null;
  return s.move === 'tackle' ? (press === 'left' ? s.after : 'sweep') : NEXT[s.move][press];
}

function canRoll(s: Slayer): boolean {
  if (s.stamina <= 0) return false;
  if (s.action === 'idle' || s.action === 'sheathe') return true;
  return s.action === 'attack' && s.move !== null && s.t >= ticks(MOVES[s.move].windup) + ticks(lastHit(s.move).to + MOVES[s.move].chain);
}

function consume(s: Slayer, input: SlayerInput): void {
  const press = s.buffer?.press;
  if (!press) return;
  if (press === 'roll') {
    if (!canRoll(s)) return;
    const len = Math.hypot(input.mx, input.my);
    s.dirX = len ? input.mx / len : Math.cos(input.aim);
    s.dirY = len ? input.my / len : Math.sin(input.aim);
    s.stamina = Math.max(0, s.stamina - DODGE.stamina);
    s.staminaWait = ticks(SLAYER.staminaDelay);
    Object.assign(s, { action: 'roll', t: 0, move: null, charge: 0, facing: Math.atan2(s.dirY, s.dirX) });
  } else {
    const id = answer(s, press);
    if (!id) return;
    start(s, id, input.aim);
  }
  s.buffer = null;
}

function walk(s: Slayer, input: SlayerInput, speed: number): void {
  const len = Math.hypot(input.mx, input.my);
  if (!len) return;
  s.x += (input.mx / len) * speed * DT;
  s.y += (input.my / len) * speed * DT;
}

/** Un tick de 1/60 s. */
export function stepSlayer(s: Slayer, input: SlayerInput): void {
  if (s.action === 'dead') { s.t++; return; }
  if (s.buffer && --s.buffer.left < 0) s.buffer = null;
  const press: Press | null = input.roll ? 'roll' : input.right ? 'right' : input.left ? 'left' : null;
  if (press) s.buffer = { press, left: ticks(SLAYER.bufferMs) };
  if (s.grace > 0) s.grace--;
  if (s.staminaWait > 0) s.staminaWait--;
  else if (s.action !== 'roll') s.stamina = Math.min(SLAYER.stamina, s.stamina + SLAYER.staminaRegen * DT);

  consume(s, input);

  if (s.action === 'idle') {
    const sprint = input.sprint && (input.mx !== 0 || input.my !== 0);
    if (sprint && s.drawn) Object.assign(s, { action: 'sheathe', t: 0 }); // pour sprinter, il range d'abord son arme
    walk(s, input, s.drawn ? SLAYER.drawn : sprint ? SLAYER.sprint : SLAYER.run);
    s.facing = input.aim;
    return;
  }
  if (s.action === 'sheathe') {
    walk(s, input, SLAYER.drawn);
    s.facing = input.aim;
    if (++s.t >= ticks(SLAYER.sheatheMs)) Object.assign(s, { action: 'idle', t: 0, drawn: false });
    return;
  }
  if (s.action === 'roll') {
    const speed = DODGE.distance / (DODGE.ms / 1000);
    s.x += s.dirX * speed * DT;
    s.y += s.dirY * speed * DT;
    if (++s.t >= ticks(DODGE.ms)) Object.assign(s, { action: 'idle', t: 0 });
    return;
  }
  if (s.action === 'hurt') {
    const left = 1 - msOf(s.t) / SLAYER.hurtMs;
    s.x += s.dirX * SLAYER.hurtPush * left * DT;
    s.y += s.dirY * SLAYER.hurtPush * left * DT;
    if (++s.t >= ticks(SLAYER.hurtMs)) Object.assign(s, { action: 'idle', t: 0, grace: ticks(SLAYER.graceMs) });
    return;
  }

  const m = MOVES[s.move!];
  const begin = ticks(m.windup);
  if (s.t <= begin) s.facing = turnToward(s.facing, input.aim, m.turn * DT);
  if (m.charges && s.t === begin && input.leftHeld && msOf(s.charge) < CHARGE.max) { s.charge++; return; }
  const end = begin + ticks(lastHit(s.move!).to);
  if (s.t >= begin && s.t < end) {
    s.x += (Math.cos(s.facing) * m.lunge) / (end - begin);
    s.y += (Math.sin(s.facing) * m.lunge) / (end - begin);
  }
  if (++s.t >= end + ticks(m.recovery)) Object.assign(s, { action: 'idle', t: 0, move: null, charge: 0 });
}

/** Il est touché. La charge d'épaule encaisse : moins de dégâts et le coup continue. */
export function hurtSlayer(s: Slayer, damage: number, away: number): 'armor' | 'hurt' | 'dead' {
  const armor = armored(s);
  s.hp = Math.max(0, s.hp - Math.round(damage * (armor ? SLAYER.armorFactor : 1)));
  if (s.hp > 0 && armor) return 'armor';
  Object.assign(s, { action: s.hp > 0 ? 'hurt' : 'dead', t: 0, move: null, charge: 0, buffer: null, dirX: Math.cos(away), dirY: Math.sin(away) });
  return s.hp > 0 ? 'hurt' : 'dead';
}
