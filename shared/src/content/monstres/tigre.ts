import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const TIGRE: Monstre = {
  materials: {
    tigre_sabre: { name: 'Sabre d’ivoire', from: 'Brise les sabres du Tigre-foudre', look: { shape: 'croc', tint: '#f2e8c8', rank: 4 } },
    tigre_queue: { name: 'Queue à étincelles', from: 'Tranche la queue du Tigre-foudre', look: { shape: 'queue', tint: '#f2d22a', rank: 3 } },
    tigre_fourrure: { name: 'Fourrure d’orage', from: 'Terrasse le Tigre-foudre', look: { shape: 'fourrure', tint: '#35488c', rank: 3 } },
    tigre_gemme: { name: 'Pierre de foudre', from: 'Dépèce le Tigre-foudre (rare)', look: { shape: 'gemme', tint: '#ffe640', rank: 4 } },
  },
  sheet: {
    id: 'tigre', rank: 2, hp: 6000, size: 1.15 * BOSS_SIZE, girth: 1.4, pace: 1, turn: 2.4, walkSpeed: 3.6, stopAt: 8,
    parry: { ms: 1300, push: 2 },
    weak: { feu: 1, eau: 3, foudre: 0, glace: 2, dragon: 1 },
    frail: { poison: 3, paralysie: 0, sommeil: 1, explosion: 2 },
    gait: { ...GAIT, jerkMs: 420, pause: [40, 220], arc: 0.9 }, wound: WOUND, rage: rage({ griffes: { to: 'flanc', chance: 0.55 }, bond: { to: 'fouet', chance: 0.6 } }),
    parts: [
      { id: 'tête', name: 'Sabres', share: 0.16, gives: { tigre_sabre: 2 } },
      { id: 'queue', name: 'Queue', share: 0.12, gives: { tigre_queue: 1 } },
    ],
    trophy: { tigre_fourrure: 3 },
    attacks: [
      attack('griffes', 3200, 22, [[850, 960], [1450, 1560]], [440, 1000, 1060], { d: [3, 11], a: [0, 0.9] }, { fells: 4, rest: { at: 2200, ms: 600, sway: 300 } }),
      attack('flanc', 3500, 30, [[1350, 1450]], 900, { d: [5, 14], a: [0, 0.8] }, { fells: 6, rest: { at: 2300, ms: 700, sway: 350 } }),
      attack('bond', 4300, 34, [[1900, 2000]], 1400, { d: [10, 40] }, { fells: 7, low: true, rest: { at: 2600, ms: 900, sway: 400 }, flight: { from: 650, lock: 1400, to: 1900, speed: 24, ahead: -1.8 } }),
      attack('decharge', 3700, 26, [[1500, 1600]], 600, { d: [0, 9], often: 0.7 }, { fells: 6, push: 4, rest: { at: 2500, ms: 700, sway: 350 } }),
      attack('fouet', 3200, 20, [[1050, 1250]], 600, { d: [0, 11], a: [0.9, Math.PI] }, { fells: 5, low: true, rest: { at: 2000, ms: 600, sway: 300 } }),
      CRY,
    ],
  },
};
