import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const COCATRIX: Monstre = {
  materials: {
    cocatrix_crete: { name: 'Crête écarlate', from: 'Brise la crête du Cocatrix', look: { shape: 'corne', tint: '#e8262c', rank: 3 } },
    cocatrix_queue: { name: 'Queue vipérine', from: 'Tranche la queue du Cocatrix', look: { shape: 'queue', tint: '#2f8c55', rank: 3 } },
    cocatrix_eperon: { name: 'Éperon doré', from: 'Terrasse le Cocatrix', look: { shape: 'griffe', tint: '#e8b42e', rank: 3 } },
    cocatrix_gemme: { name: 'Agate du Cocatrix', from: 'Dépèce le Cocatrix (rare)', look: { shape: 'gemme', tint: '#e2706a', rank: 3 } },
  },
  sheet: {
    id: 'cocatrix', rank: 1, hp: 4400, size: 1.1 * BOSS_SIZE, girth: 1.4, pace: 1, turn: 2.2, walkSpeed: 3.4, stopAt: 7,
    parry: { ms: 1400, push: 1 },
    weak: { feu: 2, eau: 0, foudre: 3, glace: 1, dragon: 1 },
    frail: { poison: 0, paralysie: 3, sommeil: 2, explosion: 1 },
    gait: GAIT, wound: WOUND, rage: rage({ picorage: { to: 'battement', chance: 0.4 }, eperons: { to: 'picorage', chance: 0.5 } }),
    parts: [
      { id: 'tête', name: 'Crête', share: 0.17, gives: { cocatrix_crete: 1 } },
      { id: 'queue', name: 'Queue', share: 0.14, gives: { cocatrix_queue: 2 } },
    ],
    trophy: { cocatrix_eperon: 3 },
    attacks: [
      attack('picorage', 3900, 18, [[900, 970], [1550, 1620], [2200, 2270]], [520, 1020, 1180, 1670, 1830], { d: [3, 10], a: [0, 0.8] }, { fells: 4, rest: { at: 2850, ms: 700, sway: 350 } }),
      attack('eperons', 4400, 32, [[1900, 1990]], 1400, { d: [6.5, 34] }, { fells: 7, rest: { at: 2600, ms: 900, sway: 400 }, flight: { from: 850, lock: 1400, to: 1900, speed: 22, ahead: 1.5 } }),
      attack('souffle', 4200, 20, [[1200, 2300]], 800, { d: [6, 15], a: [0, 0.9] }, { rest: { at: 2900, ms: 700, sway: 350 } }),
      attack('fouet', 3500, 24, [[1150, 1350]], 700, { d: [3, 13], a: [0, 1.3] }, { fells: 6, low: true, rest: { at: 2100, ms: 800, sway: 350 }, spin: { from: 850, to: 1450, by: Math.PI, behind: 0.6 } }),
      attack('battement', 3200, 16, [[1150, 1250]], 700, { d: [0, 7.5], often: 0.7 }, { fells: 6, push: 6, rest: { at: 2000, ms: 500, sway: 250 } }),
      CRY,
    ],
  },
};
