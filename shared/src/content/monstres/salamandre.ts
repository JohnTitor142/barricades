import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const SALAMANDRE: Monstre = {
  materials: {
    salamandre_braise: { name: 'Braise vivace', from: 'Tranche la crête de la Salamandre', look: { shape: 'queue', tint: '#ff7a1f', rank: 4 } },
    salamandre_poche: { name: 'Poche ardente', from: 'Crève les poches de son dos', look: { shape: 'poche', tint: '#ffb02a', rank: 4 } },
    salamandre_peau: { name: 'Peau ignifuge', from: 'Terrasse la Salamandre', look: { shape: 'fourrure', tint: '#33282c', rank: 4 } },
    salamandre_gemme: { name: 'Pyrope vivace', from: 'Dépèce la Salamandre (rare)', look: { shape: 'gemme', tint: '#f03c1e', rank: 5 } },
  },
  sheet: {
    id: 'salamandre', rank: 3, hp: 10300, size: 1.2 * BOSS_SIZE, girth: 1.8, pace: 1, turn: 1.6, walkSpeed: 2.4, stopAt: 8.5,
    parry: { ms: 1500, push: 2 },
    weak: { feu: 0, eau: 3, foudre: 1, glace: 2, dragon: 1 },
    frail: { poison: 2, paralysie: 2, sommeil: 3, explosion: 0 },
    gait: GAIT, wound: WOUND, rage: rage({ gueule: { to: 'demitour', chance: 0.5 }, glissade: { to: 'eruption', chance: 0.4 } }),
    parts: [
      { id: 'queue', name: 'Crête de flammes', share: 0.14, gives: { salamandre_braise: 2 } },
      { id: 'dos', name: 'Poches', share: 0.16, gives: { salamandre_poche: 2 } },
    ],
    trophy: { salamandre_peau: 3 },
    attacks: [
      attack('gueule', 3400, 32, [[1000, 1090]], 600, { d: [3, 11], a: [0, 1] }, { fells: 6, rest: { at: 2100, ms: 900, sway: 400 } }),
      attack('souffle', 4500, 22, [[1350, 2450]], 900, { d: [6, 15], a: [0, 0.9] }, { low: true, rest: { at: 3100, ms: 800, sway: 400 } }),
      attack('demitour', 3800, 28, [[1250, 1450]], 700, { d: [3, 15], a: [0, 1.6] }, { fells: 7, weight: 2, rest: { at: 2300, ms: 800, sway: 400 }, spin: { from: 950, to: 1550, by: Math.PI, behind: 0.8 } }),
      attack('glissade', 4600, 30, [[1150, 2500]], 700, { d: [11, 45], a: [0, 1], often: 0.8 }, { fells: 7, low: true, rush: { from: 1150, to: 2200, skid: 600, past: 7, min: 10, max: 27 } }),
      // ses poches crevées, plus rien n'éclate autour d'elle
      attack('eruption', 3700, 30, [[1500, 1610]], 500, { d: [0, 8.5], often: 0.6 }, { fells: 8, push: 4, broken: { part: 'dos', within: 0 }, rest: { at: 2400, ms: 900, sway: 400 } }),
      attack('braises', 5000, 20, [], 800, { d: [8, 50], often: 0.7 }, { rest: { at: 3400, ms: 900, sway: 500 }, shoots: { muzzle: 1.5, volleys: [1100, 1600, 2100, 2600].map((at) => ({ at, kind: 'drop' as const, extra: 1 })) } }),
      CRY,
    ],
  },
};
