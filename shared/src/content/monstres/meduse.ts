import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const MEDUSE: Monstre = {
  materials: {
    meduse_ombrelle: { name: 'Voile d’abysse', from: 'Perce l’ombrelle de la Méduse', look: { shape: 'poche', tint: '#7fd8e8', rank: 4 } },
    meduse_filament: { name: 'Filament pétrifiant', from: 'Tranche les bras de la Méduse', look: { shape: 'soie', tint: '#f2d24a', rank: 4 } },
    meduse_coeur: { name: 'Cœur translucide', from: 'Terrasse la Méduse', look: { shape: 'noyau', tint: '#d46ad0', rank: 4 } },
    meduse_gemme: { name: 'Opale d’abysse', from: 'Dépèce la Méduse (rare)', look: { shape: 'gemme', tint: '#a8f2e6', rank: 5 } },
  },
  sheet: {
    id: 'meduse', rank: 3, hp: 8300, size: 1.35 * BOSS_SIZE, girth: 1.5, pace: 1, turn: 1.6, walkSpeed: 2.2, stopAt: 7.5,
    parry: { ms: 1500, push: 2 },
    weak: { feu: 3, eau: 0, foudre: 2, glace: 1, dragon: 2 },
    frail: { poison: 1, paralysie: 0, sommeil: 3, explosion: 2 },
    gait: GAIT, wound: WOUND, rage: rage({ fouet: { to: 'decharge', chance: 0.5 } }),
    parts: [
      { id: 'tête', name: 'Ombrelle', share: 0.16, gives: { meduse_ombrelle: 2 } },
      { id: 'bras', name: 'Filaments', share: 0.13, gives: { meduse_filament: 3 } },
    ],
    trophy: { meduse_coeur: 2 },
    attacks: [
      attack('fouet', 3500, 26, [[950, 1130]], 540, { d: [4, 12], a: [0, 1] }, { fells: 5, rest: { at: 2100, ms: 700, sway: 400 } }),
      attack('decharge', 3700, 24, [[1300, 1420], [1900, 2020]], 600, { d: [0, 8] }, { fells: 5, push: 3, low: true, rest: { at: 2500, ms: 700, sway: 400 } }),
      attack('chute', 5200, 36, [[2700, 2800]], 2200, { d: [8, 34], often: 0.7 }, { fells: 8, low: true, rest: { at: 3500, ms: 1100, sway: 500 }, flight: { from: 700, lock: 2200, to: 2700, speed: 15, ahead: 0 } }),
      attack('bulles', 4600, 16, [], 1900, { d: [8, 50] }, { fells: 3, rest: { at: 3000, ms: 700, sway: 400 }, shoots: { muzzle: 1.6, volleys: [{ at: 1000, kind: 'ball', fan: 3 }, { at: 1500, kind: 'ball' }, { at: 2000, kind: 'ball', fan: 3 }] } }),
      attack('orage', 5200, 20, [], 800, { d: [5, 50], often: 0.6 }, { rest: { at: 3400, ms: 900, sway: 500 }, shoots: { muzzle: 0.5, volleys: [1000, 1500, 2000, 2500].map((at) => ({ at, kind: 'drop' as const, extra: 1 })) } }),
      CRY,
    ],
  },
};
