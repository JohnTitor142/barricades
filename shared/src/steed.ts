// La monture d'un chasseur : où elle est, où elle va. PUR. Qui monte, descend ou en tombe : slayer.ts.
import { STEED } from './content/steed.ts';
import { DT, angleDiff, msOf, turnToward } from './math.ts';

export type Stage = 'come' | 'wait' | 'ride' | 'leave';
const STAGES: Stage[] = ['come', 'wait', 'ride', 'leave'];
export interface Steed {
  stage: Stage;
  t: number; // ticks dans l'étape
  x: number;
  y: number;
  facing: number;
  speed: number; // m/s
  start: [number, number]; // d'où elle est partie, vu de son cavalier
  stop: [number, number]; // où elle s'arrête, vu de lui
  wants: boolean; // il montera dès que possible
}

/** Appelée : elle part de derrière lui (aim : là où il regarde). from, aside : raccourcis là où la place manque. */
export function comeTo(x: number, y: number, aim: number, from: number = STEED.from, aside: number = STEED.aside): Steed {
  const [c, s] = [Math.cos(aim), Math.sin(aim)];
  const start: [number, number] = [-c * from - s * aside, -s * from + c * aside];
  return { stage: 'come', t: 0, x: x + start[0], y: y + start[1], facing: aim, speed: 0, start, stop: [-s * aside, c * aside], wants: true };
}
/** Elle repart de là où elle est, vers lui. */
export function comeBack(s: Steed, x: number, y: number): void {
  const [dx, dy] = [s.x - x, s.y - y];
  const d = Math.hypot(dx, dy) || 1;
  Object.assign(s, { stage: 'come', t: 0, start: [dx, dy], stop: [(dx / d) * STEED.aside, (dy / d) * STEED.aside], wants: true });
}
/** Elle s'en va, sur sa lancée. */
export function release(s: Steed): void { Object.assign(s, { stage: 'leave', t: 0, wants: false, speed: Math.max(s.speed, 7) }); }

function goTo(s: Steed, x: number, y: number): void {
  const [dx, dy] = [x - s.x, y - s.y];
  const d = Math.hypot(dx, dy);
  s.speed = d / DT;
  if (s.speed > 1) s.facing = turnToward(s.facing, Math.atan2(dy, dx), 10 * DT);
  s.x = x;
  s.y = y;
}
/** Un tick sans cavalier ; (x, y) : la place de son maître. Faux quand elle a disparu. */
export function stepLoose(s: Steed, x: number, y: number): boolean {
  s.t++;
  const goal = [x + s.stop[0], y + s.stop[1]] as const;
  if (s.stage === 'come') {
    const k = Math.min(1, msOf(s.t) / STEED.comeMs);
    const left = (1 - k) ** 1.4; // elle ralentit en arrivant ; elle le suit s'il bouge
    goTo(s, goal[0] + (s.start[0] - s.stop[0]) * left, goal[1] + (s.start[1] - s.stop[1]) * left);
    if (k === 1) Object.assign(s, { stage: 'wait', t: 0 });
  } else if (s.stage === 'wait') {
    const [dx, dy] = [goal[0] - s.x, goal[1] - s.y];
    const d = Math.hypot(dx, dy);
    const step = s.wants && d > 0.6 ? Math.min(d, STEED.gallop * DT) : 0; // il a roulé, un coup l'a projeté : elle le rejoint
    goTo(s, s.x + (dx / (d || 1)) * step, s.y + (dy / (d || 1)) * step);
    if (msOf(s.t) >= STEED.waitMs || d > STEED.strayed) release(s);
  } else if (s.stage === 'leave') {
    s.x += Math.cos(s.facing) * s.speed * DT;
    s.y += Math.sin(s.facing) * s.speed * DT;
    return msOf(s.t) < STEED.leaveMs;
  }
  return true;
}
/** Un tick en selle : elle prend de la vitesse et vire, plus large au galop. L'appelant avance de speed vers facing. */
export function steer(s: Steed, mx: number, my: number, sprint: boolean): void {
  s.t++;
  const pushed = mx !== 0 || my !== 0;
  let goal = pushed ? (sprint ? STEED.gallop : STEED.trot) : 0;
  if (pushed) {
    const want = Math.atan2(my, mx);
    const [slow, fast] = STEED.turn;
    const off = Math.abs(angleDiff(want, s.facing));
    s.facing = turnToward(s.facing, want, (slow + (fast - slow) * Math.min(1, s.speed / STEED.gallop)) * DT);
    if (off > 1) goal *= Math.max(0.25, Math.cos(off)); // demi-tour : elle ralentit pour virer court
  }
  s.speed = goal > s.speed ? Math.min(goal, s.speed + STEED.start * DT) : Math.max(goal, s.speed - STEED.brake * DT);
}

/** Pour les autres joueurs : étape (0 : pas de monture), place, orientation, vitesse. */
export type SteedView = [stage: number, x: number, y: number, facing: number, speed: number];
const round = (v: number) => Math.round(v * 100) / 100;
export const packSteed = (s: Steed | null): SteedView => (s ? [STAGES.indexOf(s.stage) + 1, round(s.x), round(s.y), round(s.facing), round(s.speed)] : [0, 0, 0, 0, 0]);
export const unpackSteed = ([stage, x, y, facing, speed]: SteedView): Steed | null => (stage ? { stage: STAGES[stage - 1], t: 0, x, y, facing, speed, start: [0, 0], stop: [0, 0], wants: false } : null);
export const validSteed = (p: unknown[]): boolean => p.length === 5 && p.every((v) => Number.isFinite(v) && Math.abs(v as number) < 600) && [0, 1, 2, 3, 4].includes(p[0] as number);
