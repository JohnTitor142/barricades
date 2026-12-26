import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const LONG: Monstre = {
  materials: { // leurs images sont dans tools/blender/armes.py, avec l'armure et les armes du Long
    jade: { name: 'Écaille de jade', from: 'Terrasse le Long, ou tranche sa queue' },
    perle: { name: 'Perle du Long', from: 'Brise les bois du Long' },
    long_gemme: { name: 'Émeraude du fleuve', from: 'Dépèce le Long (rare)', look: { shape: 'gemme', tint: '#3fd69a', rank: 5 } },
  },
  sheet: {
    id: 'long', rank: 3, hp: 6600, size: 1.6 * BOSS_SIZE, girth: 1.5, pace: 1, turn: 1.7, walkSpeed: 2.4, stopAt: 11,
    parry: { ms: 1500, push: 1.5 },
    weak: { feu: 1, eau: 0, foudre: 3, glace: 2, dragon: 2 },
    frail: { poison: 2, paralysie: 3, sommeil: 1, explosion: 1 },
    gait: GAIT, wound: WOUND, rage: rage({ gueule: { to: 'anneau', chance: 0.5 }, traverse: { to: 'gueule', chance: 0.5 } }),
    parts: [
      { id: 'tête', name: 'Bois', share: 0.16, gives: { perle: 1 } },
      { id: 'queue', name: 'Queue', share: 0.12, gives: { jade: 3 } },
    ],
    trophy: { jade: 3 },
    attacks: [
      attack('gueule', 3500, 30, [[1050, 1140]], 660, { d: [5, 15], a: [0, 0.8] }, { fells: 5, rest: { at: 2100, ms: 800, sway: 400 } }),
      attack('anneau', 3500, 24, [[1250, 1350]], 700, { d: [0, 9] }, { fells: 7, push: 5, low: true, rest: { at: 2100, ms: 700, sway: 350 } }),
      attack('fouet', 3600, 28, [[1150, 1330]], 720, { d: [3, 18], a: [0.55, Math.PI] }, { fells: 6, low: true, rest: { at: 2200, ms: 700, sway: 350 } }),
      attack('jet', 5000, 24, [[1400, 2700]], 900, { d: [8, 26], a: [0, 0.8] }, { fells: 4, low: true, rest: { at: 3200, ms: 1100, sway: 450 } }),
      attack('traverse', 4800, 34, [[1200, 2300]], 780, { d: [12, 45], a: [0, 0.7] }, { fells: 7, rest: { at: 3000, ms: 1000, sway: 450 }, rush: { from: 1150, to: 2150, skid: 450, past: 8, min: 14, max: 34 } }),
      attack('deluge', 5200, 20, [], 900, { d: [9, 50], often: 0.7 }, { fells: 3, rest: { at: 3500, ms: 900, sway: 400 }, shoots: { muzzle: 3, volleys: [1100, 1550, 2000, 2450, 2900].map((at) => ({ at, kind: 'drop' as const, extra: 2 })) } }),
      CRY,
    ],
  },
};
