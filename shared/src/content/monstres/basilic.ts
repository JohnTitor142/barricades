import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const BASILIC: Monstre = {
  materials: {
    basilic_couronne: { name: 'Couronne d’os', from: 'Brise la couronne du Basilic', look: { shape: 'corne', tint: '#e2d6b4', rank: 3 } },
    basilic_epine: { name: 'Épine de Basilic', from: 'Brise les épines de son dos', look: { shape: 'os', tint: '#cfc29c', rank: 3 } },
    basilic_oeil: { name: 'Œil hypnotique', from: 'Terrasse le Basilic', look: { shape: 'oeil', tint: '#9fdcff', rank: 4 } },
    basilic_gemme: { name: 'Prisme hypnotique', from: 'Dépèce le Basilic (rare)', look: { shape: 'gemme', tint: '#a4e4ff', rank: 4 } },
  },
  sheet: {
    id: 'basilic', rank: 2, hp: 10500, size: 1.1 * BOSS_SIZE, girth: 1.7, pace: 1, turn: 1.7, walkSpeed: 2.8, stopAt: 8,
    parry: { ms: 1500, push: 1 },
    weak: { feu: 1, eau: 2, foudre: 0, glace: 3, dragon: 1 },
    frail: { poison: 3, paralysie: 2, sommeil: 0, explosion: 1 },
    gait: GAIT, wound: WOUND, rage: rage({ happe: { to: 'tonneau', chance: 0.4 }, regard: { to: 'happe', chance: 0.5 } }),
    parts: [
      { id: 'tête', name: 'Couronne', share: 0.16, gives: { basilic_couronne: 1 } },
      { id: 'dos', name: 'Épines', share: 0.15, gives: { basilic_epine: 3 } },
    ],
    trophy: { basilic_oeil: 2 },
    attacks: [
      attack('happe', 3300, 28, [[1000, 1130]], 560, { d: [3, 11], a: [0, 1.1] }, { fells: 5, rest: { at: 2100, ms: 800, sway: 350 } }),
      attack('regard', 4400, 18, [[1350, 2350]], 900, { d: [6, 15], a: [0, 0.8] }, { rest: { at: 3000, ms: 800, sway: 350 } }),
      attack('tonneau', 3500, 26, [[1200, 1320]], 700, { d: [0, 10], often: 0.75 }, { fells: 7, push: 4, low: true, rest: { at: 2350, ms: 600, sway: 300 } }),
      attack('crachat', 4200, 18, [], 1800, { d: [9, 45], a: [0, 1.4] }, { fells: 3, rest: { at: 2700, ms: 700, sway: 350 }, shoots: { muzzle: 4.6, volleys: [{ at: 1100, kind: 'ball' }, { at: 1900, kind: 'ball', fan: 3 }] } }),
      attack('ondulation', 4600, 32, [[1100, 2500]], 700, { d: [11, 45], a: [0, 1.2], often: 0.8 }, { fells: 8, rush: { from: 1100, to: 2300, skid: 400, past: 6, min: 9, max: 26 } }),
      CRY,
    ],
  },
};
