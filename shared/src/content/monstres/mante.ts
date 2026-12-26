import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const MANTE: Monstre = {
  materials: {
    mante_faux: { name: 'Faux draconique', from: 'Brise les faux de la Mante', look: { shape: 'griffe', tint: '#d97cff', rank: 4 } },
    mante_elytre: { name: 'Élytre violet', from: 'Déchire les ailes de la Mante', look: { shape: 'aile', tint: '#9a6ad8', rank: 4 } },
    mante_chitine: { name: 'Chitine de Mante', from: 'Terrasse la Mante', look: { shape: 'ecaille', tint: '#9eda80', rank: 4 } },
    mante_gemme: { name: 'Améthyste dentelée', from: 'Dépèce la Mante (rare)', look: { shape: 'gemme', tint: '#c46cff', rank: 5 } },
  },
  sheet: {
    id: 'mante', rank: 3, hp: 6800, size: 1.05 * BOSS_SIZE, girth: 1.4, pace: 1, turn: 2.1, walkSpeed: 3.2, stopAt: 7.5,
    parry: { ms: 1300, push: 1 },
    weak: { feu: 3, eau: 1, foudre: 2, glace: 2, dragon: 0 },
    frail: { poison: 1, paralysie: 3, sommeil: 1, explosion: 2 },
    gait: GAIT, wound: WOUND, rage: rage({ fauchage: { to: 'guillotine', chance: 0.5 }, onde: { to: 'bond', chance: 0.4 }, guillotine: { to: 'tourbillon', chance: 0.3 } }),
    parts: [
      { id: 'faux', name: 'Faux', share: 0.15, gives: { mante_faux: 2 } },
      { id: 'ailes', name: 'Élytres', share: 0.12, gives: { mante_elytre: 2 } },
    ],
    trophy: { mante_chitine: 3 },
    attacks: [
      attack('fauchage', 3900, 26, [[1000, 1150], [1750, 1900]], [620, 1200, 1350], { d: [3, 11], a: [0, 1.1] }, { fells: 4, rest: { at: 2350, ms: 800, sway: 350 } }),
      attack('guillotine', 4100, 36, [[1350, 1450]], 880, { d: [3, 12], a: [0, 0.8] }, { fells: 7, rest: { at: 2150, ms: 1000, sway: 400 } }),
      attack('bond', 5400, 30, [[2300, 2400], [3000, 3130]], 1800, { d: [9, 36], often: 0.8 }, { fells: 6, low: true, rest: { at: 3500, ms: 900, sway: 400 }, flight: { from: 700, lock: 1800, to: 2300, speed: 18, ahead: 0 } }),
      attack('onde', 4600, 18, [], 1900, { d: [9, 50] }, { fells: 3, rest: { at: 3000, ms: 700, sway: 400 }, shoots: { muzzle: 2.6, volleys: [{ at: 950, kind: 'ball' }, { at: 1550, kind: 'ball' }, { at: 2300, kind: 'ball', fan: 5 }] } }),
      attack('tourbillon', 3500, 24, [[1300, 1400]], 700, { d: [0, 10], a: [0.5, Math.PI] }, { fells: 6, push: 3, rest: { at: 2300, ms: 600, sway: 300 } }),
      CRY,
    ],
  },
};
