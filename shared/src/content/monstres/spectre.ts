import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const SPECTRE: Monstre = {
  materials: {
    spectre_couronne: { name: 'Éclat de couronne', from: 'Brise la couronne du Spectre', look: { shape: 'cristal', tint: '#bfeaff', rank: 4 } },
    spectre_lame: { name: 'Lame de givre', from: 'Brise la faux du Spectre', look: { shape: 'pince', tint: '#8fd4f4', rank: 4 } },
    spectre_flamme: { name: 'Flamme sans corps', from: 'Terrasse le Spectre', look: { shape: 'noyau', tint: '#4fb0ff', rank: 4 } },
    spectre_gemme: { name: 'Larme gelée', from: 'Dépèce le Spectre (rare)', look: { shape: 'gemme', tint: '#8ed8ff', rank: 5 } },
  },
  sheet: {
    id: 'spectre', rank: 4, hp: 6600, size: 1.4 * BOSS_SIZE, girth: 1.4, pace: 1, turn: 1.6, walkSpeed: 2.2, stopAt: 8,
    parry: { ms: 1500, push: 1.5 },
    weak: { feu: 2, eau: 1, foudre: 1, glace: 0, dragon: 3 },
    frail: { poison: 0, paralysie: 2, sommeil: 1, explosion: 3 },
    gait: GAIT, wound: WOUND, rage: rage({ fauche: { to: 'givre', chance: 0.5 }, estoc: { to: 'fauche', chance: 0.5 } }),
    parts: [
      { id: 'tête', name: 'Couronne', share: 0.16, gives: { spectre_couronne: 2 } },
      { id: 'faux', name: 'Faux', share: 0.14, gives: { spectre_lame: 1 } },
    ],
    trophy: { spectre_flamme: 2 },
    attacks: [
      attack('fauche', 3700, 32, [[1200, 1400]], 800, { d: [0, 12], a: [0, 1.2] }, { fells: 7, push: 3, low: true, rest: { at: 2400, ms: 900, sway: 400 } }),
      attack('givre', 4000, 22, [[1350, 1450], [2150, 2250]], 700, { d: [0, 8] }, { fells: 4, push: 2, low: true, rest: { at: 2750, ms: 700, sway: 350 } }),
      attack('estoc', 4100, 30, [[1150, 2000]], 750, { d: [11, 34], a: [0, 0.7] }, { fells: 7, rest: { at: 2800, ms: 800, sway: 400 }, rush: { from: 1100, to: 1900, skid: 350, past: 4, min: 12, max: 32 } }),
      attack('linceul', 5400, 34, [[2750, 2850]], 2150, { d: [7, 32], often: 0.7 }, { fells: 7, rest: { at: 3750, ms: 1000, sway: 450 }, flight: { from: 900, lock: 2150, to: 2750, speed: 18, ahead: -1.7 } }),
      attack('stalactites', 4800, 18, [], 800, { d: [8, 50] }, { rest: { at: 3100, ms: 800, sway: 400 }, shoots: { muzzle: 0.5, volleys: [1100, 1600, 2100].map((at) => ({ at, kind: 'drop' as const, extra: 2 })) } }),
      CRY,
    ],
  },
};
