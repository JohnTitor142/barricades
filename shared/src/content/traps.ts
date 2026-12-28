// La sacoche du chasseur : deux pièges et la bombe fumigène, refaits à chaque chasse. Les règles sont dans gear.ts, les gestes dans slayer.ts.
// La fosse tient longtemps mais demande du temps ; le piège électrique se pose vite, tient moins, et entame son équilibre.
export type TrapKind = 'fosse' | 'foudre';
export type Tool = TrapKind | 'fumi';
export const TOOLS: Tool[] = ['fosse', 'foudre', 'fumi'];
export const TRAP_KINDS: TrapKind[] = ['fosse', 'foudre'];

export interface Trap {
  name: string; count: number;
  ms: number; atMs: number; // le geste, et l'instant où le piège est posé
  holdMs: number; // temps où il tient le monstre, la première fois
  r: number; // rayon (m)
  daze: number; // part de la jauge d'étourdissement qu'il remplit
}
export const TRAPS: Record<TrapKind, Trap> = {
  fosse: { name: 'Fosse', count: 1, ms: 2400, atMs: 2100, holdMs: 7000, r: 2.4, daze: 0 },
  foudre: { name: 'Piège électrique', count: 1, ms: 1300, atMs: 1050, holdMs: 4500, r: 2, daze: 0.3 },
};
export const TRAP = {
  armMs: 500, // une fois posé, avant de pouvoir se déclencher
  lifeMs: 120_000,
  ahead: 1.1, // posé devant lui (m)
  wear: 0.7, // chaque fois que ce piège-là le prend, il s'en dégage plus vite…
  least: 0.4, // …mais jamais en dessous de cette part
};
export const SMOKE = {
  name: 'Bombe fumigène', count: 3,
  ms: 700, atMs: 330, // le geste, et l'instant où elle part
  flyMs: 450, range: 8, // elle tombe à cette distance, ou contre le monstre s'il est sur le chemin
  r: 3.5, // le nuage
  drugMs: 12_000, // il reste engourdi tout ce temps : on peut la lancer juste avant que le piège le prenne
};
export const CAPTURE = {
  below: 0.25, // part de ses points de vie sous laquelle on peut le capturer
  cuts: 4, // tirages au dépeçage gagnés d'un coup, un de plus qu'au couteau
};
export const toolName = (t: Tool): string => (t === 'fumi' ? SMOKE.name : TRAPS[t].name);
export const toolCount = (t: Tool): number => (t === 'fumi' ? SMOKE.count : TRAPS[t].count);
export const fullGear = (): Record<Tool, number> => ({ fosse: TRAPS.fosse.count, foudre: TRAPS.foudre.count, fumi: SMOKE.count });
