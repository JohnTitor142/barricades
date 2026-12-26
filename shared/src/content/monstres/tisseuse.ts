import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const TISSEUSE: Monstre = {
  materials: {
    tisseuse_crochet: { name: 'Crochet doré', from: 'Brise les crochets de la Tisseuse', look: { shape: 'croc', tint: '#e8b42c', rank: 4 } },
    tisseuse_fil: { name: 'Fil d’or', from: 'Déchire l’abdomen de la Tisseuse', look: { shape: 'soie', tint: '#f4e2a0', rank: 4 } },
    tisseuse_rubis: { name: 'Œil rubis', from: 'Terrasse la Tisseuse', look: { shape: 'oeil', tint: '#e8243c', rank: 4 } },
    tisseuse_gemme: { name: 'Cocon d’or', from: 'Dépèce la Tisseuse (rare)', look: { shape: 'gemme', tint: '#f6cc52', rank: 5 } },
  },
  sheet: {
    id: 'tisseuse', rank: 3, hp: 11900, size: 1.05 * BOSS_SIZE, girth: 1.6, pace: 1, turn: 2, walkSpeed: 3.2, stopAt: 8,
    parry: { ms: 1300, push: 1.2 },
    weak: { feu: 3, eau: 1, foudre: 2, glace: 0, dragon: 1 },
    frail: { poison: 3, paralysie: 0, sommeil: 2, explosion: 1 },
    gait: GAIT, wound: WOUND, rage: rage({ lances: { to: 'crochets', chance: 0.5 }, crochets: { to: 'toupie', chance: 0.4 } }),
    parts: [
      { id: 'tête', name: 'Crochets', share: 0.12, gives: { tisseuse_crochet: 2 } },
      { id: 'abdomen', name: 'Abdomen', share: 0.16, gives: { tisseuse_fil: 3 } },
    ],
    trophy: { tisseuse_rubis: 2 },
    attacks: [
      attack('lances', 3700, 24, [[1050, 1170], [1800, 1920]], [620, 1220, 1420], { d: [4, 12], a: [0, 1] }, { fells: 4, rest: { at: 2600, ms: 700, sway: 350 } }),
      attack('crochets', 3300, 28, [[950, 1070]], 560, { d: [3, 11], a: [0, 0.7] }, { fells: 5, rest: { at: 1900, ms: 700, sway: 350 } }),
      attack('masse', 3700, 30, [[1300, 1400]], 500, { d: [5, 11], a: [0, 1.3] }, { fells: 6, push: 2, low: true, rest: { at: 2100, ms: 800, sway: 400 } }),
      attack('toupie', 3500, 22, [[1300, 1400]], 700, { d: [0, 10], a: [0.5, Math.PI] }, { fells: 6, push: 3, rest: { at: 2300, ms: 600, sway: 300 } }),
      attack('soie', 4400, 16, [], 1400, { d: [9, 45], a: [0, 1.3] }, { fells: 3, rest: { at: 2700, ms: 700, sway: 400 }, shoots: { muzzle: 2.2, volleys: [{ at: 1000, kind: 'ball', fan: 3 }, { at: 1750, kind: 'ball', fan: 5 }] } }),
      attack('bond', 5000, 34, [[2500, 2600]], 2000, { d: [9, 40], often: 0.7 }, { fells: 8, low: true, rest: { at: 3300, ms: 1000, sway: 400 }, flight: { from: 800, lock: 2000, to: 2500, speed: 17, ahead: 0 } }),
      CRY,
    ],
  },
};
