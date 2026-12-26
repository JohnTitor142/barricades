import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const PHENIX: Monstre = {
  materials: {
    phenix_plume: { name: 'Plume ardente', from: 'Déchire les ailes du Phénix', look: { shape: 'plume', tint: '#ff8a1f', rank: 4 } },
    phenix_queue: { name: 'Œil de braise', from: 'Tranche la traîne du Phénix', look: { shape: 'queue', tint: '#ffc233', rank: 4 } },
    phenix_cendre: { name: 'Cendre qui respire', from: 'Terrasse le Phénix', look: { shape: 'noyau', tint: '#e2451a', rank: 4 } },
    phenix_gemme: { name: 'Escarboucle', from: 'Dépèce le Phénix (rare)', look: { shape: 'gemme', tint: '#ff5a26', rank: 5 } },
  },
  sheet: {
    id: 'phenix', rank: 4, hp: 7000, size: 1.5 * BOSS_SIZE, girth: 1.2, pace: 1, turn: 1.9, walkSpeed: 2.4, stopAt: 8.5,
    parry: { ms: 1500, push: 1.5 },
    weak: { feu: 0, eau: 3, foudre: 2, glace: 2, dragon: 1 },
    frail: { poison: 2, paralysie: 3, sommeil: 1, explosion: 0 },
    gait: GAIT, wound: WOUND, rage: rage({ bec: { to: 'brasier', chance: 0.5 }, pique: { to: 'brasier', chance: 0.4 } }),
    parts: [
      { id: 'ailes', name: 'Ailes', share: 0.14, gives: { phenix_plume: 3 } },
      { id: 'queue', name: 'Traîne', share: 0.12, gives: { phenix_queue: 2 } },
    ],
    trophy: { phenix_cendre: 2 },
    attacks: [
      attack('bec', 3500, 24, [[1000, 1100], [1700, 1800]], [550, 1150, 1300], { d: [4, 13], a: [0, 0.8] }, { fells: 4, rest: { at: 2400, ms: 800, sway: 400 } }),
      attack('brasier', 4200, 34, [[1700, 1800]], 700, { d: [0, 10] }, { fells: 8, push: 5, rest: { at: 2800, ms: 900, sway: 450 } }),
      attack('rasemottes', 4300, 32, [[1200, 2250]], 800, { d: [10, 40], a: [0, 0.7] }, { fells: 7, rest: { at: 3000, ms: 900, sway: 450 }, rush: { from: 1150, to: 2150, skid: 350, past: 10, min: 22, max: 40 } }),
      attack('eventail', 4600, 16, [], 1700, { d: [9, 50], a: [0, 0.9] }, { rest: { at: 3000, ms: 800, sway: 400 }, shoots: { muzzle: 2.6, volleys: [{ at: 1200, kind: 'ball', fan: 5 }, { at: 2100, kind: 'ball', fan: 7 }] } }),
      attack('pique', 5400, 36, [[2850, 2950]], 2300, { d: [12, 40] }, { fells: 7, rest: { at: 3800, ms: 1000, sway: 500 }, flight: { from: 750, lock: 2300, to: 2850, speed: 18, ahead: 1 } }),
      CRY,
    ],
  },
};
