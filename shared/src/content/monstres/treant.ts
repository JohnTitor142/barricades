import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const TREANT: Monstre = {
  materials: {
    treant_branche: { name: 'Branche millénaire', from: 'Brise les bras du Tréant', look: { shape: 'racine', tint: '#8a6440', rank: 3 } },
    treant_feuille: { name: 'Feuille d’ambre', from: 'Dépouille la couronne du Tréant', look: { shape: 'plume', tint: '#e2742a', rank: 3 } },
    treant_seve: { name: 'Sève luisante', from: 'Terrasse le Tréant', look: { shape: 'poche', tint: '#5affd7', rank: 3 } },
    treant_gemme: { name: 'Goutte d’ambre', from: 'Dépèce le Tréant (rare)', look: { shape: 'gemme', tint: '#f29c30', rank: 4 } },
  },
  sheet: {
    id: 'treant', rank: 2, hp: 5400, size: 1.7 * BOSS_SIZE, girth: 1.3, pace: 0.85, turn: 1.2, walkSpeed: 2, stopAt: 8.5,
    parry: { ms: 1500, push: 0.5 },
    weak: { feu: 3, eau: 0, foudre: 1, glace: 1, dragon: 2 },
    frail: { poison: 1, paralysie: 2, sommeil: 0, explosion: 3 },
    gait: GAIT, wound: WOUND, rage: rage({ gifle: { to: 'secousse', chance: 0.4 }, abattre: { to: 'racines', chance: 0.4 } }),
    parts: [
      { id: 'bras', name: 'Branches', share: 0.14, gives: { treant_branche: 2 } },
      { id: 'tête', name: 'Couronne', share: 0.16, gives: { treant_feuille: 3 } },
    ],
    trophy: { treant_seve: 2 },
    attacks: [
      attack('gifle', 4300, 30, [[1200, 1380]], 720, { d: [4, 13], a: [0, 1.3] }, { fells: 7, rest: { at: 2300, ms: 900, sway: 400 } }),
      attack('racines', 5000, 28, [[1550, 1670], [2400, 2520]], 900, { d: [5, 16], a: [0, 1.2] }, { fells: 5, weight: 1.4, rest: { at: 3000, ms: 900, sway: 400 } }),
      attack('abattre', 4600, 36, [[1500, 1600]], 960, { d: [2, 13], a: [0, 1.1] }, { fells: 8, low: true, rest: { at: 2300, ms: 1100, sway: 500 } }),
      attack('secousse', 4200, 26, [[1900, 2020]], 700, { d: [0, 9], often: 0.6 }, { fells: 6, push: 4, rest: { at: 2800, ms: 700, sway: 350 } }),
      attack('spores', 5200, 16, [], 900, { d: [9, 50] }, { rest: { at: 3600, ms: 700, sway: 400 }, shoots: { muzzle: 1.1, volleys: [1300, 1900, 2500].map((at) => ({ at, kind: 'drop' as const, extra: 2 })) } }),
      CRY,
    ],
  },
};
