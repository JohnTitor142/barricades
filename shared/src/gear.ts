// Les pièges au sol, le gaz soporifique et la capture. PUR : appelé par la page seule, par le serveur à plusieurs.
import { type Boss, ARENA, bodyRadius, endAttack, fill, flying, helpless, leaping } from './boss.ts';
import { CAPTURE, SMOKE, TRAP, TRAPS, type TrapKind } from './content/traps.ts';

export interface SetTrap { id: number; kind: TrapKind; x: number; y: number; age: number }
export interface Smoke { x: number; y: number; age: number } // en l'air, vers (x, y)

/** Un piège le tient en ce moment. */
export const trapped = (b: Boss): boolean => b.ailing.held?.kind === 'fosse' || b.ailing.held?.kind === 'foudre';
/** Assez affaibli pour être capturé. */
export const weakened = (b: Boss): boolean => b.hp > 0 && b.hp <= CAPTURE.below * b.full;
/** Temps que tiendra ce piège la prochaine fois. */
export const holdMs = (b: Boss, kind: TrapKind): number => Math.round(TRAPS[kind].holdMs * Math.max(TRAP.least, TRAP.wear ** b.caughtBy[kind]));

/** Un chasseur pose un piège en (x, y), ramené dans l'arène. */
export function setTrap(b: Boss, kind: TrapKind, x: number, y: number): void {
  const k = Math.min(1, (ARENA - 1) / (Math.hypot(x, y) || 1));
  b.traps.push({ id: ++b.trapId, kind, x: x * k, y: y * k, age: 0 });
}
/** Où tombe une fumigène lancée de (x, y) vers `angle` : à bout de bras, ou contre le monstre s'il est sur le chemin. */
export function smokeSpot(b: Boss, x: number, y: number, angle: number): { x: number; y: number } {
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const along = (b.x - x) * dx + (b.y - y) * dy;
  const aside = Math.abs((b.x - x) * dy - (b.y - y) * dx);
  const r = bodyRadius(b);
  const far = along > 0 && aside < r ? Math.max(1, Math.min(SMOKE.range, along - Math.sqrt(r * r - aside * aside))) : SMOKE.range;
  return { x: x + dx * far, y: y + dy * far };
}
export function throwSmoke(b: Boss, x: number, y: number): void { b.smokes.push({ x, y, age: 0 }); }

/** Un pas : la fumée retombe, les pièges s'arment et se déclenchent. Vrai s'il vient d'être capturé. */
export function tickGear(b: Boss, ms: number): boolean {
  if (!b.hp || b.caught) return false;
  b.drugged = Math.max(0, b.drugged - ms);
  for (const s of b.smokes) if ((s.age += ms) >= SMOKE.flyMs && Math.hypot(s.x - b.x, s.y - b.y) < SMOKE.r + bodyRadius(b)) b.drugged = SMOKE.drugMs;
  b.smokes = b.smokes.filter((s) => s.age < SMOKE.flyMs);
  for (const t of b.traps) t.age += ms;
  b.traps = b.traps.filter((t) => t.age < TRAP.lifeMs);
  if (!flying(b) && !leaping(b) && !helpless(b) && !b.duel) {
    const under = b.traps.find((t) => t.age >= TRAP.armMs && Math.hypot(t.x - b.x, t.y - b.y) < TRAPS[t.kind].r + 0.5 * bodyRadius(b)); // le bord de sa patte ne suffit pas
    if (under) spring(b, under);
  }
  return (b.caught = trapped(b) && b.drugged > 0 && weakened(b));
}
/** Le piège le prend : il lâche ce qu'il faisait. */
function spring(b: Boss, trap: SetTrap): void {
  const { kind } = trap;
  const ms = holdMs(b, kind);
  b.traps = b.traps.filter((t) => t !== trap);
  b.caughtBy[kind]++;
  endAttack(b);
  Object.assign(b, { walking: 0, eager: null, repeats: 0, reel: null });
  b.ailing.held = { kind, left: ms, whole: ms };
  fill(b, TRAPS[kind].daze);
}
