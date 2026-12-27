import { BOSS_SIZE, CRY, GAIT, type Monstre, NEVER, WOUND, attack, rage } from './base.ts';

export const COCATRIX: Monstre = {
  materials: {
    cocatrix_crete: { name: 'Crête écarlate', from: 'Brise la crête du Cocatrix', look: { shape: 'corne', tint: '#e8262c', rank: 3 } },
    cocatrix_queue: { name: 'Queue vipérine', from: 'Tranche la queue du Cocatrix', look: { shape: 'queue', tint: '#2f8c55', rank: 3 } },
    cocatrix_eperon: { name: 'Éperon doré', from: 'Terrasse le Cocatrix', look: { shape: 'griffe', tint: '#e8b42e', rank: 3 } },
    cocatrix_gemme: { name: 'Agate du Cocatrix', from: 'Dépèce le Cocatrix (rare)', look: { shape: 'gemme', tint: '#e2706a', rank: 3 } },
  },
  sheet: {
    id: 'cocatrix', rank: 1, hp: 7000, size: 1.1 * BOSS_SIZE, girth: 1.4, pace: 1.1, turn: 2.8, walkSpeed: 3.4, run: 10, stopAt: 6.5, pauseMs: 700,
    parry: { ms: 1400, push: 1 },
    weak: { feu: 2, eau: 0, foudre: 3, glace: 1, dragon: 1 },
    frail: { poison: 0, paralysie: 3, sommeil: 2, explosion: 1 },
    gait: { ...GAIT, jerk: [0.6, 0.9], jerkMs: 360, pause: [20, 170], lookMs: 150, arc: 1 }, wound: WOUND, rage: { ...rage(), pauseMs: 450 },
    combos: {
      max: [2, 4],
      after: {
        bec: [{ to: 'pas', chance: 0.4, angry: 0.45, d: [0, 8] }, { to: 'ergot', chance: 0.15, angry: 0.35, d: [0, 7.5], a: [0, 0.9] }],
        pas: [{ to: 'bec', chance: 0.45, d: [2, 9], a: [0, 0.9] }, { to: 'retenu', chance: 0.35, d: [2, 9], a: [0, 0.9] }, { to: 'ergot', chance: 0.2, d: [0, 7.5], a: [0, 0.9] }], // il ne tourne que pour piquer
        ergot: [{ to: 'bec', chance: 0.2, angry: 0.4, d: [2, 9], a: [0, 0.9] }],
        retenu: [{ to: 'ergot', chance: 0, angry: 0.4, d: [0, 7.5], a: [0, 0.9] }],
        aile: [{ to: 'pas', chance: 0.35, angry: 0.5, d: [0, 8] }],
        picorage: [{ to: 'battement', chance: 0.3, angry: 0.5, d: [0, 6] }], // il t'a eu : il t'envoie promener
        battement: [{ to: 'eperons', chance: 0.5, angry: 0.75, d: [6.5, 22] }], // …et te retombe dessus
        fouet: [{ to: 'ergot', chance: 0.35, angry: 0.35, d: [0, 7.5], a: [0, 1] }, { to: 'picorage', chance: 0, angry: 0.4, d: [2, 10], a: [0, 0.9] }],
        course: [{ to: 'fouet', chance: 0.4, angry: 0.7, d: [6, 13] }],
        eperons: [{ to: 'bec', chance: 0.2, angry: 0.2, d: [2, 9], a: [0, 0.9] }, { to: 'picorage', chance: 0, angry: 0.35, d: [2, 10], a: [0, 0.9] }],
        souffle: [{ to: 'course', chance: 0, angry: 0.45, d: [10, 30], a: [0, 0.7] }],
      },
    },
    parts: [
      { id: 'tête', name: 'Crête', share: 0.17, gives: { cocatrix_crete: 1 } },
      { id: 'queue', name: 'Queue', share: 0.14, gives: { cocatrix_queue: 2 } },
    ],
    trophy: { cocatrix_eperon: 3 },
    attacks: [
      // le coup de tous les jours : il pique et se replace
      attack('bec', 2100, 12, [[800, 880]], 400, { d: [2, 9], a: [0, 0.9] }, { weight: 1.5, rest: { at: 1150, ms: 350, sway: 150 }, flow: 1040, hops: { spans: [[560, 790]], reach: 5, max: 12 } }),
      // le même départ, mais il suspend son coup de bec : qui roule d'instinct est debout quand il tombe
      attack('retenu', 3000, 20, [[1500, 1580]], 1100, { d: [2, 9], a: [0, 0.8], often: 0.4 }, { fells: 4, rest: { at: 1850, ms: 500, sway: 200 }, flow: 1780, hops: { spans: [[1240, 1490]], reach: 5, max: 14 } }),
      attack('picorage', 3700, 14, [[900, 970], [1550, 1620], [2200, 2270]], [500, 1020, 1140, 1670, 1790], { d: [2, 10], a: [0, 0.8] }, {
        rest: { at: 2650, ms: 450, sway: 200 }, flow: 2600, hops: { spans: [[640, 890], [1290, 1540], [1940, 2190]], reach: 5, max: 12 }, plants: { at: 2480, to: 'plante' },
      }),
      attack('ergot', 2500, 20, [[850, 950]], 450, { d: [0, 8], a: [0, 0.9] }, { fells: 6, rest: { at: 1350, ms: 450, sway: 200 }, flow: 1250, hops: { spans: [[560, 840]], reach: 3.6, max: 9 } }),
      attack('aile', 2300, 14, [[800, 920]], 0, { d: [0, 7], a: [0.7, 2.4] }, { weight: 1.5, push: 4, rest: { at: 1250, ms: 350, sway: 150 }, flow: 1150 }), // pour qui reste collé à son flanc
      attack('pas', 960, 0, [], 640, { d: [0, 7], often: 0.3 }, { flow: 620, leap: { from: 170, to: 540, by: 6.5, aside: true } }),
      attack('eperons', 4100, 28, [[1900, 1990]], 1400, { d: [7, 34], often: 0.7 }, { fells: 7, rest: { at: 2600, ms: 700, sway: 300 }, flow: 2500, flight: { from: 850, lock: 1400, to: 1900, speed: 22, ahead: 1.5 } }),
      // trois nappes, là où passe le jet : on ne revient pas se battre au même endroit
      attack('souffle', 4100, 16, [[1200, 2300]], 800, { d: [6, 16], a: [0, 0.9] }, {
        steady: true, broken: { part: 'tête', within: 0 }, rest: { at: 2900, ms: 600, sway: 300 }, flow: 2750, pools: [{ at: 1390, d: 10, a: 0.55 }, { at: 1750, d: 10, a: 0 }, { at: 2110, d: 10, a: -0.55 }],
      }),
      attack('fouet', 3300, 22, [[1150, 1350]], 700, { d: [3, 13], a: [0, 1.3] }, { fells: 6, low: true, broken: { part: 'queue', within: 6 }, rest: { at: 2100, ms: 600, sway: 300 }, flow: 1850, spin: { from: 850, to: 1450, by: Math.PI, behind: 0.6 } }),
      attack('battement', 2900, 12, [[1150, 1250]], 700, { d: [0, 6.5], often: 0.3 }, { push: 7, rest: { at: 1900, ms: 350, sway: 200 }, flow: 1600 }),
      attack('course', 4200, 24, [[1100, 2200]], 700, { d: [10, 30], a: [0, 0.7] }, { fells: 6, rest: { at: 2850, ms: 700, sway: 300 }, flow: 2350, rush: { from: 1100, to: 1950, skid: 350, past: 6, min: 13, max: 30 } }),
      // après sa première rage : trois petits bonds, ergots en avant
      attack('danse', 5200, 20, [[1200, 1300], [2000, 2100], [2800, 2900]], [700, 1320, 1590, 2120, 2390], { d: [4, 20], a: [0, 0.8] }, {
        after: 1, weight: 1.4, fells: 5, rest: { at: 3600, ms: 900, sway: 400 }, hops: { spans: [[850, 1190], [1650, 1990], [2450, 2790]], reach: 4, max: 36 },
      }),
      attack('plante', 2500, 0, [], 0, NEVER), // le bec dans le sol : le picorage y mène (`plants`)
      CRY,
    ],
  },
};
