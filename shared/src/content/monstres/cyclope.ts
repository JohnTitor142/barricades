import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const CYCLOPE: Monstre = {
  materials: {
    cyclope_casque: { name: 'Fer du casque', from: 'Brise le casque du Cyclope', look: { shape: 'carapace', tint: '#5a5862', rank: 4 } },
    cyclope_brassard: { name: 'Brassard de géant', from: 'Arrache le fer de son gros bras', look: { shape: 'os', tint: '#c49a4a', rank: 4 } },
    cyclope_oeil: { name: 'Œil d’ambre', from: 'Terrasse le Cyclope', look: { shape: 'oeil', tint: '#ff961e', rank: 4 } },
    cyclope_gemme: { name: 'Ambre d’orage', from: 'Dépèce le Cyclope (rare)', look: { shape: 'gemme', tint: '#ffb22e', rank: 5 } },
  },
  sheet: {
    id: 'cyclope', rank: 4, hp: 8700, size: 2.1 * BOSS_SIZE, girth: 1.3, pace: 0.85, turn: 1.1, walkSpeed: 1.8, stopAt: 10,
    parry: { ms: 1500, push: 0.3 },
    weak: { feu: 2, eau: 1, foudre: 0, glace: 1, dragon: 3 },
    frail: { poison: 2, paralysie: 1, sommeil: 3, explosion: 1 },
    gait: GAIT, wound: WOUND, rage: rage({ pied: { to: 'fauche', chance: 0.4 }, fauche: { to: 'massue', chance: 0.4 } }),
    parts: [
      { id: 'tête', name: 'Casque', share: 0.17, gives: { cyclope_casque: 1 } },
      { id: 'bras', name: 'Gros bras', share: 0.15, gives: { cyclope_brassard: 2 } },
    ],
    trophy: { cyclope_oeil: 1 },
    attacks: [
      attack('massue', 5400, 38, [[1700, 1820]], 1050, { d: [5, 45], a: [0, 0.8], often: 0.7 }, { fells: 8, low: true, rest: { at: 2700, ms: 1200, sway: 500 }, shoots: { muzzle: 1.5, volleys: [{ at: 1800, kind: 'drop', extra: 3 }, { at: 2350, kind: 'drop', extra: 3 }] } }),
      attack('fauche', 4600, 32, [[1350, 1600]], 850, { d: [4, 15], a: [0, 1.4] }, { fells: 7, low: true, rest: { at: 2500, ms: 900, sway: 400 } }),
      attack('pied', 3500, 24, [[1100, 1220]], 620, { d: [3, 11], a: [0, 1] }, { fells: 6, push: 3, rest: { at: 2100, ms: 600, sway: 300 } }),
      // Derrière lui, ou collé à ses jambes : il s'assoit.
      { ...attack('assise', 5400, 34, [[1550, 1660]], 650, { d: [0, 11], a: [0, Math.PI] }, { fells: 7, weight: 1.5, rest: { at: 2300, ms: 1200, sway: 500 } }), range: (d, a, random) => (d < 11 && a > 1.1) || (d < 6 && random() < 0.6) },
      attack('oeil', 5800, 30, [[1800, 3200]], 1400, { d: [9, 45], a: [0, 1] }, { fells: 5, steady: true, rest: { at: 4100, ms: 800, sway: 400 } }),
      CRY,
    ],
  },
};
