import { BOSS_SIZE, CRY, GAIT, type Monstre, NEVER, WOUND, attack, rage } from './base.ts';

export const CRAPAUD: Monstre = {
  materials: {
    crapaud_nenuphar: { name: 'Couronne de nénuphars', from: 'Arrache la couronne du Crapaud', look: { shape: 'fourrure', tint: '#4fa864', rank: 3 } },
    crapaud_pustule: { name: 'Glande à venin violet', from: 'Crève les pustules du Crapaud', look: { shape: 'poche', tint: '#b45ae6', rank: 3 } },
    crapaud_cuir: { name: 'Cuir de Crapaud', from: 'Terrasse le Crapaud', look: { shape: 'ecaille', tint: '#6c8a3a', rank: 2 } },
    crapaud_gemme: { name: 'Crapaudine', from: 'Dépèce le Crapaud (rare)', look: { shape: 'gemme', tint: '#86dc62', rank: 3 } },
  },
  sheet: {
    id: 'crapaud', rank: 1, hp: 10700, size: 1.4 * BOSS_SIZE, girth: 2.1, pace: 1.2, turn: 2.2, walkSpeed: 2.4, run: 8, stopAt: 7, pauseMs: 1000,
    parry: { ms: 1600, push: 1 },
    weak: { feu: 2, eau: 0, foudre: 3, glace: 2, dragon: 1 },
    frail: { poison: 0, paralysie: 2, sommeil: 3, explosion: 1 },
    gait: { ...GAIT, jerkMs: 400, pause: [60, 420] }, wound: WOUND, rage: { ...rage(), pauseMs: 750 },
    combos: {
      max: [2, 4],
      after: {
        tete: [{ to: 'ruade', chance: 0.3, angry: 0.4, d: [0, 9], a: [1.7, Math.PI] }, { to: 'saut', chance: 0.2, d: [0, 8] }, { to: 'gifle', chance: 0.35, angry: 0.4, d: [2, 9], a: [0, 1.5] }, { to: 'gobe', chance: 0.1, angry: 0.2, d: [3, 10], a: [0, 0.9] }, { to: 'retenue', chance: 0.1, angry: 0.2, d: [3, 10], a: [0, 0.9] }],
        gifle: [{ to: 'ruade', chance: 0.3, angry: 0.4, d: [0, 9], a: [1.7, Math.PI] }, { to: 'gobe', chance: 0.2, angry: 0.35, d: [3, 10], a: [0, 0.9] }, { to: 'retenue', chance: 0.15, angry: 0.3, d: [3, 10], a: [0, 0.9] }],
        gobe: [{ to: 'ruade', chance: 0.3, angry: 0.5, d: [0, 9], a: [1.7, Math.PI] }, { to: 'tete', chance: 0, angry: 0.25, d: [2, 9], a: [0, 0.8] }],
        retenue: [{ to: 'ruade', chance: 0.3, angry: 0.4, d: [0, 9], a: [1.7, Math.PI] }, { to: 'saut', chance: 0, angry: 0.3, d: [0, 8] }],
        ruade: [{ to: 'saut', chance: 0.4, angry: 0.5, d: [0, 9] }],
        saut: [{ to: 'langue', chance: 0.65, d: [6, 19], a: [0, 1] }, { to: 'tete', chance: 0.35, d: [2, 9], a: [0, 0.9] }], // il se dégage pour tirer la langue
        langue: [{ to: 'gobe', chance: 0.65, d: [3, 11], a: [0, 0.9], caught: true }, { to: 'retenue', chance: 0.35, d: [3, 11], a: [0, 0.9], caught: true }], // il t'a : il te mange
        balaie: [{ to: 'langue', chance: 0.25, angry: 0.45, d: [6, 19], a: [0, 0.7] }],
        plat: [{ to: 'ruade', chance: 0.4, angry: 0.6, d: [0, 9], a: [1.7, Math.PI] }, { to: 'balaie', chance: 0, angry: 0.4, d: [5, 13], a: [0, 1] }],
        crachat: [{ to: 'plat', chance: 0, angry: 0.4, d: [8, 42] }],
      },
    },
    parts: [
      { id: 'tête', name: 'Couronne', share: 0.14, gives: { crapaud_nenuphar: 2 } },
      { id: 'dos', name: 'Pustules', share: 0.15, gives: { crapaud_pustule: 2 } },
    ],
    trophy: { crapaud_cuir: 3 },
    attacks: [
      // le coup de tous les jours : il se jette d'un appui, le front en avant
      attack('tete', 2250, 14, [[800, 880]], 400, { d: [2, 9], a: [0, 0.8] }, { weight: 1.5, push: 3, rest: { at: 1200, ms: 400, sway: 180 }, flow: 1100, hops: { spans: [[580, 790]], reach: 6, max: 12 } }),
      attack('gifle', 3100, 16, [[850, 950], [1500, 1600]], [450, 970, 1110], { d: [2, 9], a: [0, 1.5] }, { weight: 1.4, rest: { at: 1950, ms: 500, sway: 220 }, flow: 1850 }),
      attack('gobe', 3300, 26, [[1000, 1090]], 600, { d: [3, 11], a: [0, 1] }, { weight: 1.6, fells: 4, rest: { at: 1700, ms: 900, sway: 400 }, flow: 1550 }),
      // le même départ, mais il garde la gueule ouverte : qui roule d'instinct est debout quand elle tombe
      attack('retenue', 4100, 30, [[1700, 1790]], 1300, { d: [3, 11], a: [0, 1] }, { weight: 1.8, fells: 5, broken: { part: 'tête', within: 0 }, rest: { at: 2400, ms: 1000, sway: 400 }, flow: 2300 }),
      attack('ruade', 2600, 20, [[800, 910]], 0, { d: [0, 9], a: [1.5, Math.PI] }, { weight: 6, fells: 6, rest: { at: 1400, ms: 450, sway: 200 }, flow: 1300 }),
      // elle ne repousse pas : elle ramène à portée de gueule
      attack('langue', 3400, 20, [[1100, 1250]], 700, { d: [6, 19], a: [0, 0.6] }, { weight: 0.8, grabs: 6.8, rest: { at: 2100, ms: 800, sway: 350 }, flow: 1700 }),
      attack('balaie', 3500, 20, [[1200, 1440]], 750, { d: [5, 13], a: [0, 1] }, { weight: 1.5, fells: 5, low: true, rest: { at: 2150, ms: 800, sway: 350 }, flow: 1950 }),
      attack('saut', 1000, 0, [], 660, { d: [0, 8], often: 0.4 }, { flow: 680, leap: { from: 180, to: 560, by: 7, aside: true } }),
      // deux secondes pour le crever ; sinon le nuage part, et laisse des nappes partout sauf devant sa gueule
      attack('gonfle', 5000, 18, [[2400, 2520]], 700, { d: [0, 9], often: 0.8 }, {
        weight: 1.5,
        fells: 5, push: 4, rest: { at: 3400, ms: 700, sway: 350 }, swell: { from: 400, to: 2380, share: 0.008, into: 'creve', weak: 'dos' }, dry: 'dos',
        pools: [1.1, -1.1, 2.1, -2.1, Math.PI].map((a) => ({ at: 2480, d: 7.5, a })),
      }),
      attack('plat', 5000, 34, [[2400, 2500]], 1850, { d: [8, 42] }, { fells: 8, low: true, rest: { at: 3100, ms: 1100, sway: 450 }, flow: 2950, flight: { from: 700, lock: 1850, to: 2400, speed: 20, ahead: 0 } }),
      // trois boules, puis des crachats en cloche qui laissent une nappe là où ils tombent
      attack('crachat', 4200, 16, [], 1700, { d: [10, 50], a: [0, 0.9] }, { spill: true, dry: 'dos', rest: { at: 2800, ms: 700, sway: 350 }, flow: 2650, shoots: { muzzle: 3, volleys: [{ at: 1100, kind: 'ball', fan: 3 }, { at: 1800, kind: 'drop', extra: 2 }] } }),
      // après sa première rage : trois écrasements à la suite
      attack('bonds', 5600, 22, [[1300, 1400], [2100, 2200], [2900, 3000]], [800, 1420, 1690, 2220, 2490], { d: [5, 25], a: [0, 0.9] }, {
        after: 1, weight: 2, fells: 5, low: true, rest: { at: 3700, ms: 1000, sway: 400 }, hops: { spans: [[850, 1290], [1650, 2090], [2450, 2890]], reach: 4.5, max: 32 },
      }),
      attack('creve', 3200, 0, [], 0, NEVER), // dégonflé, à plat : `swell` y mène
      CRY,
    ],
  },
};
