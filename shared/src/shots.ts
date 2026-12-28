// Ce qu'un monstre lance : boules de feu qui filent droit, braises qui retombent, nappes qui restent au sol. PUR.
// Un projectile est entièrement décrit par son départ et son âge : serveur et pages le voient donc au même endroit.
import type { BossAttack } from './content/bosses.ts';

export const BALL = { speed: 17, r: 0.95, range: 60 }; // m/s, m, m
export const DROP = { fallMs: 1300, r: 2.3, burnMs: 120 }; // l'ombre au sol prévient pendant toute la chute

/** Une nappe s'étale (`riseMs`, sans danger), puis ronge ceux qui y restent : `damage` toutes les `everyMs`, en laissant toujours 1 point de vie. */
export const POOL = { r: 2.6, riseMs: 500, lifeMs: 5500, fadeMs: 500, damage: 3, everyMs: 500, firstMs: 250 };

/** L'éclair en retard : le sol est marqué là où le monstre a frappé, la foudre y tombe `waitMs` plus tard. */
export const BOLT = { waitMs: 1000, r: 2.3, burnMs: 100, damage: 14 };

export interface Shot {
  id: number;
  from: BossAttack['id']; // attaque qui l'a lancé : elle donne les dégâts
  kind: 'ball' | 'drop' | 'pool' | 'bolt';
  x: number; // départ (la gueule)
  y: number;
  tx: number; // ball : direction (longueur 1) ; drop, pool, bolt : point de chute
  ty: number;
  age: number; // ms
}

/** Où il est, vu de dessus, et s'il blesse en ce moment. */
export function shotAt(s: Shot): { x: number; y: number; r: number; live: boolean } {
  if (s.kind === 'drop') return { x: s.tx, y: s.ty, r: DROP.r, live: s.age >= DROP.fallMs && s.age < DROP.fallMs + DROP.burnMs };
  if (s.kind === 'bolt') return { x: s.tx, y: s.ty, r: BOLT.r, live: s.age >= BOLT.waitMs && s.age < BOLT.waitMs + BOLT.burnMs };
  if (s.kind === 'pool') return { x: s.tx, y: s.ty, r: POOL.r * Math.min(1, s.age / POOL.riseMs), live: s.age >= POOL.riseMs && s.age < POOL.lifeMs - POOL.fadeMs };
  const d = (BALL.speed * s.age) / 1000;
  return { x: s.x + s.tx * d, y: s.y + s.ty * d, r: BALL.r, live: d < BALL.range };
}
export const shotOver = (s: Shot): boolean => s.age >= (s.kind === 'pool' ? POOL.lifeMs : s.kind === 'bolt' ? BOLT.waitMs + BOLT.burnMs : s.kind === 'drop' ? DROP.fallMs + DROP.burnMs : (BALL.range / BALL.speed) * 1000);
