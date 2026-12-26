import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const VER: Monstre = {
  materials: {
    ver_machoire: { name: 'Mâchoire annelée', from: 'Brise les mâchoires du Ver des sables', look: { shape: 'croc', tint: '#d69c46', rank: 3 } },
    ver_dard: { name: 'Dard de pierre', from: 'Tranche la queue du Ver des sables', look: { shape: 'pierre', tint: '#a08c74', rank: 4 } },
    ver_anneau: { name: 'Anneau du désert', from: 'Terrasse le Ver des sables', look: { shape: 'ecaille', tint: '#88303c', rank: 3 } },
    ver_gemme: { name: 'Rose des sables', from: 'Dépèce le Ver des sables (rare)', look: { shape: 'gemme', tint: '#e2ac7c', rank: 5 } },
  },
  sheet: {
    id: 'ver', rank: 3, hp: 6800, size: 1.8 * BOSS_SIZE, girth: 1.8, pace: 1, turn: 1.6, walkSpeed: 2.2, stopAt: 11,
    parry: { ms: 1500, push: 0.6 },
    weak: { feu: 0, eau: 3, foudre: 1, glace: 2, dragon: 1 },
    frail: { poison: 2, paralysie: 1, sommeil: 1, explosion: 3 },
    gait: GAIT, wound: WOUND, rage: rage({ morsure: { to: 'queue', chance: 0.4 }, rochers: { to: 'plongee', chance: 0.4 } }),
    parts: [
      { id: 'tête', name: 'Mâchoires', share: 0.15, gives: { ver_machoire: 2 } },
      { id: 'queue', name: 'Queue', share: 0.13, gives: { ver_dard: 1 } },
    ],
    trophy: { ver_anneau: 3 },
    attacks: [
      attack('morsure', 3600, 30, [[1000, 1130]], 600, { d: [5, 17], a: [0, 0.8] }, { fells: 5, rest: { at: 2100, ms: 800, sway: 400 } }),
      attack('abat', 4600, 40, [[1600, 1700]], 1100, { d: [6, 22], a: [0, 0.7] }, { fells: 8, low: true, rest: { at: 2500, ms: 1200, sway: 500 } }),
      attack('plongee', 6000, 36, [[3100, 3220]], 2500, { d: [12, 45] }, { fells: 8, low: true, rest: { at: 4300, ms: 900, sway: 400 }, flight: { from: 1000, lock: 2500, to: 3100, speed: 17, ahead: 0 } }),
      attack('rochers', 5000, 20, [], 2200, { d: [10, 50] }, { fells: 4, rest: { at: 3400, ms: 800, sway: 400 }, shoots: { muzzle: 3.6, volleys: [{ at: 1500, kind: 'ball', fan: 3 }, { at: 2100, kind: 'ball' }, { at: 2700, kind: 'ball', fan: 5 }] } }),
      attack('queue', 3900, 26, [[1300, 1520]], 600, { d: [0, 17], a: [0.5, Math.PI] }, { fells: 7, push: 3, low: true, rest: { at: 2400, ms: 800, sway: 350 } }),
      CRY,
    ],
  },
};
