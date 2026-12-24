// Outils de géométrie et de temps. La simulation avance par « ticks » : un pas de calcul fixe, 60 par seconde.
export const TICK_RATE = 60;
export const DT = 1 / TICK_RATE;

/** Durée en millisecondes -> nombre de ticks. */
export const ticks = (ms: number): number => Math.round((ms * TICK_RATE) / 1000);
export const msOf = (t: number): number => (t * 1000) / TICK_RATE;

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
export const dist = (ax: number, ay: number, bx: number, by: number): number => Math.hypot(bx - ax, by - ay);

/** Écart d'angle ramené dans [-PI, PI]. */
export const angleDiff = (a: number, b: number): number => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export const turnToward = (from: number, to: number, maxStep: number): number =>
  from + clamp(angleDiff(to, from), -maxStep, maxStep);

/** Générateur aléatoire à graine (mulberry32) : même graine = même combat, donc rejouable. */
export function nextRandom(state: { seed: number }): number {
  state.seed = (state.seed + 0x6d2b79f5) | 0;
  let t = state.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
