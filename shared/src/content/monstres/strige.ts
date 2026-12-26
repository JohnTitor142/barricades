import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const STRIGE: Monstre = {
  materials: {
    strige_aigrette: { name: 'Aigrette de Strige', from: 'Brise les aigrettes de la Strige', look: { shape: 'corne', tint: '#e8b848', rank: 3 } },
    strige_plume: { name: 'Plume de nuit', from: 'Déchire les ailes de la Strige', look: { shape: 'plume', tint: '#5a4a9a', rank: 3 } },
    strige_oeil: { name: 'Prunelle d’or', from: 'Terrasse la Strige', look: { shape: 'oeil', tint: '#ffc233', rank: 3 } },
    strige_gemme: { name: 'Pierre de lune', from: 'Dépèce la Strige (rare)', look: { shape: 'gemme', tint: '#d6d0ff', rank: 4 } },
  },
  sheet: {
    id: 'strige', rank: 2, hp: 8000, size: 1.4 * BOSS_SIZE, girth: 1.5, pace: 1, turn: 1.8, walkSpeed: 2.2, stopAt: 7,
    parry: { ms: 1500, push: 1.5 },
    weak: { feu: 2, eau: 1, foudre: 3, glace: 0, dragon: 1 },
    frail: { poison: 3, paralysie: 2, sommeil: 0, explosion: 1 },
    gait: GAIT, wound: WOUND, rage: rage({ serres: { to: 'cape', chance: 0.5 }, pique: { to: 'hululement', chance: 0.5 } }),
    parts: [
      { id: 'tête', name: 'Aigrettes', share: 0.17, gives: { strige_aigrette: 2 } },
      { id: 'ailes', name: 'Ailes', share: 0.13, gives: { strige_plume: 3 } },
    ],
    trophy: { strige_oeil: 2 },
    attacks: [
      attack('cape', 3500, 28, [[1250, 1400]], 850, { d: [0, 12], a: [0, 1] }, { fells: 6, push: 4, rest: { at: 2300, ms: 800, sway: 400 } }),
      attack('serres', 3800, 25, [[1000, 1090], [1700, 1790]], [600, 1150, 1300], { d: [4, 13], a: [0, 0.8] }, { fells: 4, rest: { at: 2600, ms: 700, sway: 350 } }),
      attack('hululement', 3900, 18, [[1500, 1600]], 600, { d: [0, 8.5] }, { fells: 5, push: 3, rest: { at: 2500, ms: 800, sway: 400 } }),
      attack('plumes', 4200, 16, [], 1500, { d: [10, 50], a: [0, 0.9] }, { rest: { at: 2700, ms: 700, sway: 300 }, shoots: { muzzle: 1.9, volleys: [{ at: 1100, kind: 'ball', fan: 3 }, { at: 1800, kind: 'ball', fan: 5 }] } }),
      attack('pique', 5400, 36, [[2800, 2900]], 2250, { d: [11, 40] }, { fells: 7, rest: { at: 3700, ms: 1100, sway: 500 }, flight: { from: 700, lock: 2250, to: 2800, speed: 17, ahead: 1 } }),
      CRY,
    ],
  },
};
