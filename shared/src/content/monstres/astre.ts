import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const ASTRE: Monstre = {
  materials: { // leurs images sont dans tools/blender/armes.py, avec l'armure et les armes célestes
    eclat: { name: 'Éclat d’astre', from: 'Terrasse la Bête céleste, ou brise ses sabots' },
    coeur: { name: 'Cœur d’astre', from: 'Brise les bois de la Bête céleste' },
    astre_gemme: { name: 'Larme d’éclipse', from: 'Dépèce la Bête céleste (rare)', look: { shape: 'gemme', tint: '#9a6af2', rank: 5 } },
  },
  sheet: {
    id: 'astre', rank: 4, hp: 8300, size: 1.45 * BOSS_SIZE, girth: 1.4, pace: 1.1, turn: 2, walkSpeed: 3, stopAt: 9,
    parry: { ms: 1500, push: 1.5 },
    weak: { feu: 2, eau: 1, foudre: 1, glace: 3, dragon: 0 },
    frail: { poison: 1, paralysie: 1, sommeil: 1, explosion: 3 },
    gait: GAIT, wound: WOUND, rage: rage({ bois: { to: 'sabots', chance: 0.5 }, eclipse: { to: 'bois', chance: 0.4 } }),
    parts: [
      { id: 'tête', name: 'Bois de lune', share: 0.16, gives: { coeur: 1 } },
      { id: 'pattes', name: 'Sabots', share: 0.12, gives: { eclat: 3 } },
    ],
    trophy: { eclat: 3 },
    attacks: [
      attack('bois', 3900, 32, [[950, 1080], [1700, 1830]], [560, 1150, 1310], { d: [3, 12], a: [0, 0.8] }, { fells: 6, rest: { at: 2500, ms: 800, sway: 400 } }),
      attack('sabots', 3600, 30, [[1200, 1290]], 780, { d: [0, 9] }, { fells: 7, push: 4, low: true, rest: { at: 2100, ms: 800, sway: 400 } }),
      attack('comete', 4700, 38, [[1150, 2050]], 760, { d: [11, 45], a: [0, 0.7] }, { fells: 8, rest: { at: 2800, ms: 1100, sway: 500 }, rush: { from: 1100, to: 1950, skid: 400, past: 7, min: 16, max: 38 } }),
      attack('eclipse', 5400, 40, [[2700, 2800]], 2150, { d: [9, 40], often: 0.7 }, { fells: 8, low: true, rest: { at: 3600, ms: 1100, sway: 500 }, flight: { from: 700, lock: 2150, to: 2700, speed: 18, ahead: 0.5 } }),
      attack('rayon', 5000, 26, [[1500, 2700]], 950, { d: [9, 28], a: [0, 0.8] }, { fells: 5, low: true, rest: { at: 3200, ms: 1100, sway: 500 } }),
      attack('constellation', 5400, 22, [], 900, { d: [8, 50], often: 0.7 }, { fells: 3, rest: { at: 3600, ms: 1000, sway: 450 }, shoots: { muzzle: 2.4, volleys: [1100, 1700, 2300, 2900].map((at) => ({ at, kind: 'drop' as const, extra: 3 })) } }),
      CRY,
    ],
  },
};
