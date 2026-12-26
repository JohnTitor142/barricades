import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const MAMMOUTH: Monstre = {
  materials: {
    mammouth_defense: { name: 'Défense de givre', from: 'Brise les défenses du Mammouth', look: { shape: 'corne', tint: '#a9e2f5', rank: 4 } },
    mammouth_trompe: { name: 'Anneau de trompe', from: 'Tranche la trompe du Mammouth', look: { shape: 'racine', tint: '#8fa3c0', rank: 3 } },
    mammouth_toison: { name: 'Toison blanche', from: 'Terrasse le Mammouth', look: { shape: 'fourrure', tint: '#e8eef8', rank: 3 } },
    mammouth_gemme: { name: 'Diamant de givre', from: 'Dépèce le Mammouth (rare)', look: { shape: 'gemme', tint: '#dcf6ff', rank: 5 } },
  },
  sheet: {
    id: 'mammouth', rank: 3, hp: 7200, size: 1.9 * BOSS_SIZE, girth: 2.3, pace: 1, turn: 1.1, walkSpeed: 2.2, stopAt: 11,
    parry: { ms: 1100, push: 0.5 },
    weak: { feu: 3, eau: 1, foudre: 2, glace: 0, dragon: 1 },
    frail: { poison: 3, paralysie: 1, sommeil: 2, explosion: 2 },
    gait: { ...GAIT, jerkMs: 760, pause: [120, 420], arc: 0.45 }, wound: WOUND, rage: rage({ defenses: { to: 'trompe', chance: 0.5 }, charge: { to: 'pietine', chance: 0.6 } }),
    parts: [
      { id: 'tête', name: 'Défenses', share: 0.17, gives: { mammouth_defense: 2 } },
      { id: 'trompe', name: 'Trompe', share: 0.12, gives: { mammouth_trompe: 2 } },
    ],
    trophy: { mammouth_toison: 3 },
    attacks: [
      attack('defenses', 4200, 34, [[1350, 1480]], 900, { d: [5, 16], a: [0, 1] }, { weight: 2, fells: 7, rest: { at: 2700, ms: 900, sway: 450 } }),
      attack('trompe', 3900, 24, [[1250, 1450]], 800, { d: [3, 15], a: [0, 1.4] }, { fells: 6, low: true, rest: { at: 2500, ms: 700, sway: 350 } }),
      attack('cabre', 4600, 40, [[1900, 2000]], 1200, { d: [4, 16], a: [0, 1] }, { fells: 8, low: true, rest: { at: 2900, ms: 1100, sway: 500 } }),
      attack('pietine', 3900, 22, [[950, 1050], [1650, 1750]], 500, { d: [0, 9], often: 0.7 }, { fells: 4, push: 3, low: true, rest: { at: 2600, ms: 600, sway: 300 } }),
      attack('blizzard', 5000, 18, [[1700, 3100]], 900, { d: [11, 32], a: [0, 0.8] }, { steady: true, rest: { at: 3600, ms: 700, sway: 350 } }),
      attack('charge', 5200, 36, [[1300, 2900]], 850, { d: [15, 50], a: [0, 0.7] }, { weight: 1.5, fells: 8, low: true, rush: { from: 1300, to: 2600, skid: 500, past: 6, min: 9, max: 24 } }),
      CRY,
    ],
  },
};
