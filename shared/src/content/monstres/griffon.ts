import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const GRIFFON: Monstre = {
  materials: {
    griffon_bec: { name: 'Bec fendu', from: 'Brise le bec du Griffon', look: { shape: 'corne', tint: '#e8a33a', rank: 3 } },
    griffon_plume: { name: 'Plume d’orage', from: 'Déchire les ailes du Griffon', look: { shape: 'plume', tint: '#e9dcc0', rank: 3 } },
    griffon_serre: { name: 'Serre de Griffon', from: 'Terrasse le Griffon', look: { shape: 'griffe', tint: '#3a3230', rank: 3 } },
    griffon_gemme: { name: 'Citrine des cimes', from: 'Dépèce le Griffon (rare)', look: { shape: 'gemme', tint: '#f6e05a', rank: 4 } },
  },
  sheet: {
    id: 'griffon', rank: 2, hp: 5600, size: 1.25 * BOSS_SIZE, pace: 1, turn: 1.8, walkSpeed: 2.6, stopAt: 8.5,
    parry: { ms: 1500, push: 1 },
    weak: { feu: 1, eau: 1, foudre: 0, glace: 3, dragon: 1 },
    frail: { poison: 2, paralysie: 1, sommeil: 3, explosion: 2 },
    gait: GAIT, wound: WOUND, rage: rage({ serres: { to: 'bec', chance: 0.5 }, plongeon: { to: 'bourrasque', chance: 0.5 } }),
    parts: [
      { id: 'tête', name: 'Bec', share: 0.18, gives: { griffon_bec: 1 } },
      { id: 'ailes', name: 'Ailes', share: 0.12, gives: { griffon_plume: 3 } },
    ],
    trophy: { griffon_serre: 3 },
    attacks: [
      attack('bec', 3400, 26, [[880, 960], [1520, 1600]], [480, 1000, 1130], { d: [4, 11], a: [0, 0.7] }, { fells: 4, rest: { at: 2300, ms: 700, sway: 350 } }),
      attack('serres', 3600, 32, [[1150, 1230]], 780, { d: [3, 12], a: [0, 0.8] }, { fells: 7, low: true, rest: { at: 2300, ms: 900, sway: 400 } }),
      attack('bourrasque', 3300, 14, [[1200, 1260]], 700, { d: [0, 6.5], often: 0.8 }, { fells: 8, push: 7, low: true, rest: { at: 2000, ms: 500, sway: 250 } }),
      attack('plongeon', 5600, 38, [[2900, 3000]], 2350, { d: [12, 40] }, { fells: 7, rest: { at: 3700, ms: 1200, sway: 500 }, flight: { from: 650, lock: 2350, to: 2950, speed: 17, ahead: 1 } }),
      attack('eclairs', 4300, 18, [], 1900, { d: [11, 50], a: [0, 0.8] }, { rest: { at: 2900, ms: 600, sway: 300 }, shoots: { muzzle: 3.6, volleys: [{ at: 1100, kind: 'ball', fan: 3 }, { at: 2000, kind: 'ball', fan: 5 }] } }),
      CRY,
    ],
  },
};
