import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const KARKINOS: Monstre = {
  materials: {
    karkinos_pince: { name: 'Pince-bélier', from: 'Brise la grande pince du Karkinos', look: { shape: 'pince', tint: '#b0422e', rank: 3 } },
    karkinos_corail: { name: 'Corail de rempart', from: 'Abats la tour sur la carapace du Karkinos', look: { shape: 'cristal', tint: '#f47c8e', rank: 3 } },
    karkinos_chitine: { name: 'Chitine de Karkinos', from: 'Terrasse le Karkinos', look: { shape: 'carapace', tint: '#a84232', rank: 2 } },
    karkinos_gemme: { name: 'Perle de rempart', from: 'Dépèce le Karkinos (rare)', look: { shape: 'gemme', tint: '#f6b4c4', rank: 4 } },
  },
  sheet: {
    id: 'karkinos', rank: 2, hp: 11000, size: 1.1 * BOSS_SIZE, girth: 2.4, pace: 1, turn: 1.5, walkSpeed: 2.6, stopAt: 8,
    parry: { ms: 1400, push: 0.8 },
    weak: { feu: 1, eau: 0, foudre: 3, glace: 2, dragon: 1 },
    frail: { poison: 1, paralysie: 2, sommeil: 1, explosion: 3 },
    gait: GAIT, wound: WOUND, rage: rage({ cisaille: { to: 'ecrasement', chance: 0.6 }, ecrasement: { to: 'toupie', chance: 0.35 } }),
    parts: [
      { id: 'pinces', name: 'Grande pince', share: 0.16, gives: { karkinos_pince: 1 } },
      { id: 'carapace', name: 'Forteresse', share: 0.15, gives: { karkinos_corail: 2 } },
    ],
    trophy: { karkinos_chitine: 3 },
    attacks: [
      attack('ecrasement', 3800, 36, [[1150, 1250]], 720, { d: [3, 13], a: [0, 0.8] }, { fells: 7, rest: { at: 2300, ms: 900, sway: 400 } }),
      attack('cisaille', 3700, 22, [[900, 1080], [1700, 1880]], [500, 1140, 1300], { d: [4, 12], a: [0, 1.2] }, { fells: 4, rest: { at: 2450, ms: 700, sway: 350 } }),
      attack('crabe', 4300, 26, [[1100, 1230], [1950, 2080]], 650, { d: [5, 14], a: [0, 2] }, { fells: 6, push: 2, low: true, rest: { at: 3000, ms: 700, sway: 350 } }),
      attack('toupie', 3600, 24, [[1400, 1500]], 700, { d: [0, 10], a: [0.5, Math.PI] }, { fells: 6, push: 3, rest: { at: 2500, ms: 600, sway: 300 } }),
      attack('bulles', 4800, 24, [[1500, 2600]], 1100, { d: [8, 22], a: [0, 1.2] }, { fells: 4, rest: { at: 3300, ms: 800, sway: 400 } }),
      attack('geyser', 5200, 20, [], 800, { d: [9, 50], often: 0.7 }, { rest: { at: 3400, ms: 900, sway: 500 }, shoots: { muzzle: 1.6, volleys: [1000, 1500, 2000, 2500].map((at) => ({ at, kind: 'drop' as const, extra: 1 })) } }),
      CRY,
    ],
  },
};
