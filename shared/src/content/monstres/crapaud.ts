import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const CRAPAUD: Monstre = {
  materials: {
    crapaud_nenuphar: { name: 'Couronne de nénuphars', from: 'Arrache la couronne du Crapaud', look: { shape: 'fourrure', tint: '#4fa864', rank: 3 } },
    crapaud_pustule: { name: 'Glande à venin violet', from: 'Crève les pustules du Crapaud', look: { shape: 'poche', tint: '#b45ae6', rank: 3 } },
    crapaud_cuir: { name: 'Cuir de Crapaud', from: 'Terrasse le Crapaud', look: { shape: 'ecaille', tint: '#6c8a3a', rank: 2 } },
    crapaud_gemme: { name: 'Crapaudine', from: 'Dépèce le Crapaud (rare)', look: { shape: 'gemme', tint: '#86dc62', rank: 3 } },
  },
  sheet: {
    id: 'crapaud', rank: 1, hp: 11600, size: 1.4 * BOSS_SIZE, girth: 2.1, pace: 1, turn: 1.6, walkSpeed: 2.4, stopAt: 8,
    parry: { ms: 1600, push: 1 },
    weak: { feu: 2, eau: 0, foudre: 3, glace: 2, dragon: 1 },
    frail: { poison: 0, paralysie: 2, sommeil: 3, explosion: 1 },
    gait: GAIT, wound: WOUND, rage: rage({ langue: { to: 'gobe', chance: 0.5 }, plat: { to: 'gonfle', chance: 0.6 } }),
    parts: [
      { id: 'tête', name: 'Couronne', share: 0.14, gives: { crapaud_nenuphar: 2 } },
      { id: 'dos', name: 'Pustules', share: 0.15, gives: { crapaud_pustule: 2 } },
    ],
    trophy: { crapaud_cuir: 3 },
    attacks: [
      attack('gobe', 3300, 28, [[1000, 1090]], 600, { d: [3, 11], a: [0, 0.9] }, { fells: 4, rest: { at: 2100, ms: 900, sway: 400 } }),
      attack('langue', 3500, 24, [[1150, 1300]], 700, { d: [8, 19], a: [0, 0.6] }, { fells: 5, rest: { at: 2200, ms: 900, sway: 400 } }),
      attack('gonfle', 3800, 18, [[1600, 1720]], 700, { d: [0, 9], often: 0.7 }, { fells: 5, push: 4, rest: { at: 2600, ms: 700, sway: 350 } }),
      attack('plat', 5400, 38, [[2800, 2900]], 2250, { d: [12, 42] }, { fells: 8, low: true, rest: { at: 3500, ms: 1200, sway: 500 }, flight: { from: 800, lock: 2250, to: 2800, speed: 16, ahead: 0 } }),
      attack('crachat', 4200, 16, [], 1700, { d: [10, 50], a: [0, 0.9] }, { rest: { at: 2800, ms: 700, sway: 350 }, shoots: { muzzle: 3, volleys: [{ at: 1100, kind: 'ball', fan: 3 }, { at: 1800, kind: 'ball', fan: 4 }] } }),
      CRY,
    ],
  },
};
