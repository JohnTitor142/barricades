import { BOSS_SIZE, CRY, GAIT, type Monstre, NEVER, WOUND, attack, rage } from './base.ts';

export const TIGRE: Monstre = {
  materials: {
    tigre_sabre: { name: 'Sabre d’ivoire', from: 'Brise les sabres du Tigre-foudre', look: { shape: 'croc', tint: '#f2e8c8', rank: 4 } },
    tigre_queue: { name: 'Queue à étincelles', from: 'Tranche la queue du Tigre-foudre', look: { shape: 'queue', tint: '#f2d22a', rank: 3 } },
    tigre_fourrure: { name: 'Fourrure d’orage', from: 'Terrasse le Tigre-foudre', look: { shape: 'fourrure', tint: '#35488c', rank: 3 } },
    tigre_gemme: { name: 'Pierre de foudre', from: 'Dépèce le Tigre-foudre (rare)', look: { shape: 'gemme', tint: '#ffe640', rank: 4 } },
  },
  sheet: {
    id: 'tigre', rank: 2, hp: 7200, size: 1.15 * BOSS_SIZE, girth: 1.4, pace: 1, turn: 2.8, walkSpeed: 3.6, run: 11, stopAt: 6.5, pauseMs: 1150,
    parry: { ms: 1300, push: 2 },
    weak: { feu: 1, eau: 3, foudre: 0, glace: 2, dragon: 1 },
    frail: { poison: 3, paralysie: 0, sommeil: 1, explosion: 2 },
    gait: { ...GAIT, jerk: [0.6, 0.9], jerkMs: 360, pause: [20, 160], lookMs: 150, arc: 1.1 }, wound: WOUND, rage: { ...rage(), pauseMs: 900 },
    combos: {
      max: [2, 4],
      after: {
        patte: [{ to: 'griffes', chance: 0.3, d: [2, 10], a: [0, 1] }, { to: 'sabres', chance: 0.15, angry: 0.25, d: [3, 10], a: [0, 0.8] }, { to: 'retenus', chance: 0.1, angry: 0.15, d: [3, 10], a: [0, 0.8] }, { to: 'fouet', chance: 0.3, angry: 0.4, d: [0, 10], a: [1.8, Math.PI] }, { to: 'recule', chance: 0.15, d: [0, 7] }],
        griffes: [{ to: 'sabres', chance: 0.3, angry: 0.45, d: [3, 10], a: [0, 0.8] }, { to: 'retenus', chance: 0.25, angry: 0.35, d: [3, 10], a: [0, 0.8] }, { to: 'fouet', chance: 0.3, angry: 0.4, d: [0, 10], a: [1.8, Math.PI] }],
        sabres: [{ to: 'fouet', chance: 0.3, angry: 0.5, d: [0, 10], a: [1.8, Math.PI] }, { to: 'recule', chance: 0, angry: 0.35, d: [0, 7] }],
        retenus: [{ to: 'fouet', chance: 0.3, angry: 0.5, d: [0, 10], a: [1.8, Math.PI] }, { to: 'patte', chance: 0, angry: 0.3, d: [2, 8.5], a: [0, 1] }],
        flanc: [{ to: 'griffes', chance: 0.2, angry: 0.4, d: [2, 10], a: [0, 1] }, { to: 'fouet', chance: 0.3, angry: 0.4, d: [0, 10], a: [1.8, Math.PI] }],
        fouet: [{ to: 'sabres', chance: 0.3, angry: 0.5, d: [3, 10], a: [0, 0.8] }, { to: 'recule', chance: 0.15, angry: 0.25, d: [0, 7] }], // sa queue l'a retourné : il se retrouve de face
        bond: [{ to: 'fouet', chance: 0.45, angry: 0.7, d: [0, 10], a: [1.8, Math.PI] }, { to: 'patte', chance: 0.2, angry: 0.3, d: [2, 8.5], a: [0, 1] }],
        recule: [{ to: 'rodeur', chance: 0.45, d: [8, 18] }, { to: 'bond', chance: 0.25, d: [8, 40] }, { to: 'ruee', chance: 0.3, d: [11, 35], a: [0, 0.7] }], // il ne recule que pour mieux chasser
        rodeur: [{ to: 'ruee', chance: 0.5, d: [9.5, 35], a: [0, 0.7] }, { to: 'flanc', chance: 0.4, d: [5, 14], a: [0, 0.9] }, { to: 'bond', chance: 0.15, d: [8, 40] }],
        ruee: [{ to: 'fouet', chance: 0.4, angry: 0.7, d: [0, 11], a: [1.8, Math.PI] }], // il t'a dépassé : la queue suit
        decharge: [{ to: 'recule', chance: 0, angry: 0.5, d: [0, 7] }],
      },
    },
    parts: [
      { id: 'tête', name: 'Sabres', share: 0.16, gives: { tigre_sabre: 2 } },
      { id: 'queue', name: 'Queue', share: 0.12, gives: { tigre_queue: 1 } },
    ],
    trophy: { tigre_fourrure: 3 },
    attacks: [
      // le coup de tous les jours : une patte, d'un appui
      attack('patte', 2100, 14, [[750, 840]], 370, { d: [2, 8.5], a: [0, 1] }, { weight: 1.6, rest: { at: 1150, ms: 350, sway: 150 }, flow: 1020, hops: { spans: [[540, 740]], reach: 4.8, max: 12 } }),
      attack('griffes', 3050, 18, [[850, 950], [1500, 1600]], [450, 970, 1090], { d: [2, 10], a: [0, 1] }, { fells: 4, rest: { at: 1950, ms: 500, sway: 250 }, flow: 1830, hops: { spans: [[600, 840], [1250, 1490]], reach: 4.8, max: 12 } }),
      attack('sabres', 3300, 28, [[1000, 1090]], 620, { d: [3, 10], a: [0, 0.8] }, { fells: 6, rest: { at: 1650, ms: 900, sway: 400 }, flow: 1500, hops: { spans: [[800, 990]], reach: 5.5, max: 14 }, bolts: [{ at: 1060, d: 6, a: 0 }], dry: 'queue' }),
      // le même départ, mais il gronde, gueule ouverte : qui roule d'instinct est debout quand il mord
      attack('retenus', 4100, 30, [[1700, 1790]], 1300, { d: [3, 10], a: [0, 0.8] }, { fells: 6, broken: { part: 'tête', within: 0 }, rest: { at: 2350, ms: 900, sway: 400 }, flow: 2200, hops: { spans: [[1500, 1690]], reach: 5.5, max: 16 }, bolts: [{ at: 1760, d: 6, a: 0 }], dry: 'queue' }),
      attack('flanc', 3400, 26, [[1200, 1290]], 780, { d: [5, 14], a: [0, 0.9] }, { fells: 5, rest: { at: 2050, ms: 650, sway: 300 }, flow: 1850, bolts: [{ at: 1260, d: 5, a: 0 }], dry: 'queue' }),
      attack('fouet', 2900, 18, [[1000, 1200]], 450, { d: [0, 10], a: [1.2, Math.PI] }, { weight: 2.5, fells: 5, low: true, broken: { part: 'queue', within: 5 }, rest: { at: 1900, ms: 450, sway: 200 }, flow: 1650, spin: { from: 900, to: 1280, by: Math.PI, behind: 0.6 } }),
      attack('recule', 1050, 0, [], 700, { d: [0, 7], often: 0.3 }, { flow: 700, leap: { from: 180, to: 580, by: -8 } }),
      // assez frappé pendant qu'il tourne, il trébuche
      attack('rodeur', 2400, 0, [], 2400, { d: [8, 18] }, { weight: 1.3, flow: 2100, prowl: { from: 250, to: 1750, keep: [8, 13], speed: 8.5 }, swell: { from: 250, to: 1900, share: 0.008, into: 'trebuche' } }),
      attack('trebuche', 2700, 0, [], 0, NEVER),
      attack('ruee', 3700, 24, [[1000, 1650]], 600, { d: [12, 35], a: [0, 0.7] }, { weight: 1.3, fells: 6, rest: { at: 2250, ms: 700, sway: 300 }, flow: 1950, rush: { from: 1000, to: 1400, skid: 300, past: 6, min: 22, max: 70 }, bolts: [{ at: 1160, d: 0, a: 0 }, { at: 1400, d: 0, a: 0 }], dry: 'queue' }),
      attack('bond', 4300, 32, [[1700, 1800]], 1200, { d: [8, 40] }, { fells: 7, low: true, rest: { at: 2500, ms: 900, sway: 400 }, flow: 2350, flight: { from: 600, lock: 1200, to: 1700, speed: 26, ahead: -1.8 }, bolts: [{ at: 1740, d: 2.5, a: Math.PI }, { at: 1740, d: 5.5, a: 0.9 }, { at: 1740, d: 5.5, a: -0.9 }], dry: 'queue' }),
      attack('decharge', 3700, 24, [[1500, 1600]], 600, { d: [0, 9], often: 0.4 }, { fells: 5, push: 4, rest: { at: 2500, ms: 700, sway: 350 }, flow: 2300 }),
      // après sa première rage : trois ruées croisées, il te traverse et se retourne aussitôt
      attack('orage', 5800, 20, [[1200, 1500], [2350, 2650], [3500, 3800]], [800, 1560, 1940, 2710, 3090], { d: [5, 30], a: [0, 0.9] }, {
        after: 1, weight: 1.6, rest: { at: 4500, ms: 900, sway: 400 }, hops: { spans: [[1200, 1500], [2350, 2650], [3500, 3800]], reach: -6, max: 80, through: true, turn: 9 }, bolts: [1350, 2500, 3650].map((at) => ({ at, d: 0, a: 0 })), dry: 'queue',
      }),
      CRY,
    ],
  },
};
