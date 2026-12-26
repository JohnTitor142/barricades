import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const HYDRE: Monstre = {
  materials: {
    hydre_crete: { name: 'Crête des profondeurs', from: 'Brise la crête de l’Hydre', look: { shape: 'aile', tint: '#f2c83a', rank: 4 } },
    hydre_croc: { name: 'Croc d’Hydre', from: 'Tranche ses deux cous de côté', look: { shape: 'croc', tint: '#e8e0c8', rank: 4 } },
    hydre_ecaille: { name: 'Écaille abyssale', from: 'Terrasse l’Hydre', look: { shape: 'ecaille', tint: '#2a55b0', rank: 4 } },
    hydre_gemme: { name: 'Saphir des abysses', from: 'Dépèce l’Hydre (rare)', look: { shape: 'gemme', tint: '#2f6cf4', rank: 5 } },
  },
  sheet: {
    id: 'hydre', rank: 4, hp: 7200, size: 2 * BOSS_SIZE, girth: 1.4, pace: 1, turn: 1.3, walkSpeed: 1.9, stopAt: 11,
    parry: { ms: 1600, push: 2 },
    weak: { feu: 1, eau: 0, foudre: 3, glace: 2, dragon: 1 },
    frail: { poison: 1, paralysie: 2, sommeil: 3, explosion: 1 },
    gait: GAIT, wound: WOUND, rage: rage({ triple: { to: 'fauchage', chance: 0.4 }, fauchage: { to: 'triple', chance: 0.5 } }),
    parts: [
      { id: 'tête', name: 'Crête', share: 0.15, gives: { hydre_crete: 1 } },
      { id: 'cous', name: 'Cous de côté', share: 0.18, gives: { hydre_croc: 3 } },
    ],
    trophy: { hydre_ecaille: 3 },
    attacks: [
      // sans ses cous de côté, il n'a plus trois têtes à lancer
      attack('triple', 4200, 24, [[1000, 1080], [1650, 1730], [2300, 2380]], [620, 1120, 1280, 1770, 1930], { d: [5, 17], a: [0, 0.9] }, { fells: 4, broken: { part: 'cous', within: 0 }, rest: { at: 2950, ms: 800, sway: 400 } }),
      attack('fauchage', 4000, 30, [[1300, 1500]], 800, { d: [4, 15], a: [0, 1.5] }, { fells: 7, low: true, rest: { at: 2400, ms: 900, sway: 450 } }),
      attack('pietine', 3800, 26, [[1350, 1450]], 600, { d: [0, 9.5] }, { fells: 7, push: 4, low: true, rest: { at: 2300, ms: 800, sway: 400 } }),
      attack('crachat', 4600, 20, [], 1800, { d: [14, 50], a: [0, 0.9] }, { fells: 4, rest: { at: 3000, ms: 800, sway: 400 }, shoots: { muzzle: 4, volleys: [{ at: 1100, kind: 'ball', fan: 3 }, { at: 1950, kind: 'ball', fan: 5 }] } }),
      attack('deluge', 5200, 18, [], 800, { d: [8, 50], often: 0.6 }, { rest: { at: 3500, ms: 900, sway: 500 }, shoots: { muzzle: 2, volleys: [1100, 1600, 2100, 2600].map((at) => ({ at, kind: 'drop' as const, extra: 1 })) } }),
      CRY,
    ],
  },
};
