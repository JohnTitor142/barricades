import { BOSS_SIZE, CRY, GAIT, type Monstre, NEVER, WOUND, attack, rage } from './base.ts';

export const MINOTAURE: Monstre = {
  materials: {
    minotaure_corne: { name: 'Corne de taureau antique', from: 'Brise les cornes du Minotaure', look: { shape: 'corne', tint: '#e8dcb4', rank: 3 } },
    minotaure_hache: { name: 'Éclat de hache', from: 'Brise la hache du Minotaure', look: { shape: 'pierre', tint: '#8f8a8c', rank: 3 } },
    minotaure_cuir: { name: 'Cuir roux', from: 'Terrasse le Minotaure', look: { shape: 'fourrure', tint: '#9e502a', rank: 3 } },
    minotaure_gemme: { name: 'Cornaline du labyrinthe', from: 'Dépèce le Minotaure (rare)', look: { shape: 'gemme', tint: '#d0602c', rank: 3 } },
  },
  // Un bourreau qui traque : il colle ceux qui reculent, retient sa hache pour ceux qui roulent trop tôt, et laisse son ouverture au bout de sa suite.
  sheet: {
    id: 'minotaure', rank: 1, hp: 8000, size: 1.3 * BOSS_SIZE, girth: 1.5, pace: 1.2, turn: 2.2, walkSpeed: 2.8, run: 9, stopAt: 7, pauseMs: 800,
    parry: { ms: 1500, push: 1.5 },
    weak: { feu: 0, eau: 2, foudre: 1, glace: 3, dragon: 1 },
    frail: { poison: 3, paralysie: 2, sommeil: 1, explosion: 1 },
    gait: { ...GAIT, jerk: [0.6, 0.85], jerkMs: 420, pause: [30, 200], lookMs: 180, arc: 0.85 }, wound: WOUND, rage: { ...rage(), pauseMs: 500 },
    greed: { attack: 'charge', beyond: 11, chance: 0.65 },
    combos: {
      max: [2, 4],
      after: {
        manche: [{ to: 'fauche', chance: 0.35, angry: 0.5, d: [2, 10.5], a: [0, 1.2] }, { to: 'retenue', chance: 0, angry: 0.2, d: [3, 11], a: [0, 0.7] }],
        fauche: [{ to: 'revers', chance: 0.45, angry: 0.75, d: [0, 11], a: [0, 1.7] }],
        revers: [{ to: 'hache', chance: 0, angry: 0.35, d: [3, 11], a: [0, 0.7] }, { to: 'retenue', chance: 0, angry: 0.35, d: [3, 11], a: [0, 0.7] }],
        cornes: [{ to: 'bond', chance: 0.35, angry: 0.6, d: [7, 28] }], // il te projette, puis te retombe dessus
        recul: [{ to: 'charge', chance: 0.55, d: [10, 45], a: [0, 0.7] }, { to: 'gerbe', chance: 0.4, d: [12, 50], a: [0, 0.7] }], // il ne recule que pour mieux charger
        charge: [{ to: 'ruade', chance: 0.45, angry: 0.6, d: [0, 9], a: [2.1, Math.PI] }, { to: 'fauche', chance: 0.25, angry: 0.35, d: [2, 10.5], a: [0, 1.2] }],
        gerbe: [{ to: 'charge', chance: 0, angry: 0.5, d: [10, 45], a: [0, 0.7] }],
      },
    },
    parts: [
      { id: 'tête', name: 'Cornes', share: 0.17, gives: { minotaure_corne: 2 } },
      { id: 'hache', name: 'Hache', share: 0.14, gives: { minotaure_hache: 2 } },
    ],
    trophy: { minotaure_cuir: 3, cuir: 3 }, keeps: 'behemoth',
    attacks: [
      // le coup de tous les jours : un coup de pommeau, il ne fait pas tomber
      attack('manche', 2150, 15, [[750, 840]], 360, { d: [3, 9.5], a: [0, 0.8] }, { weight: 1.5, rest: { at: 1150, ms: 350, sway: 150 }, flow: 1000 }),
      attack('fauche', 3100, 26, [[850, 1000]], 460, { d: [3, 10.5], a: [0, 1.2] }, { fells: 5, rest: { at: 1500, ms: 700, sway: 300 }, flow: 1200 }),
      attack('revers', 3000, 26, [[750, 900]], 360, NEVER, { fells: 5, rest: { at: 1400, ms: 800, sway: 300 }, flow: 1150 }),
      attack('hache', 3800, 40, [[1200, 1290]], 800, { d: [3, 10.5], a: [0, 0.6] }, { fells: 7, low: true, rest: { at: 1800, ms: 1100, sway: 400 } }),
      // le même départ, mais il suspend son geste : qui roule d'instinct est debout quand elle tombe
      attack('retenue', 4500, 42, [[1900, 1990]], 1500, { d: [3, 10.5], a: [0, 0.6], often: 0.5 }, { fells: 8, low: true, rest: { at: 2500, ms: 1100, sway: 400 } }),
      attack('cornes', 2700, 24, [[850, 960]], 460, { d: [0, 7.5], a: [0, 0.8] }, { fells: 8, broken: { part: 'tête', within: 0 }, rest: { at: 1400, ms: 500, sway: 250 }, flow: 1250 }),
      attack('ruade', 2700, 22, [[800, 910]], 0, { d: [0, 9], a: [1.7, Math.PI] }, { weight: 1.5, fells: 6, rest: { at: 1350, ms: 500, sway: 200 }, leap: { from: 600, to: 860, by: -4 } }),
      attack('tournoiement', 3300, 28, [[1100, 1220]], 600, { d: [0, 8], a: [0.7, Math.PI] }, { fells: 6, push: 3, rest: { at: 1900, ms: 700, sway: 350 } }), // pour ceux qui l'entourent
      attack('charge', 4700, 32, [[900, 1950]], 500, { d: [10, 45], a: [0, 0.7] }, {
        weight: 1.5, fells: 8, rest: { at: 2750, ms: 1000, sway: 500 }, flow: 2100, rush: { from: 900, to: 1750, skid: 400, past: 6, min: 14, max: 34 },
        crash: 'coince', again: { max: 2, beyond: 9, chance: 0.75, angry: true, part: 'tête' },
      }),
      attack('bond', 4300, 36, [[1950, 2050]], 1480, { d: [9, 30], often: 0.6 }, { fells: 7, low: true, rest: { at: 2650, ms: 900, sway: 400 }, flight: { from: 700, lock: 1480, to: 1950, speed: 22, ahead: 3 } }),
      attack('gerbe', 3300, 17, [], 640, { d: [13, 50], a: [0, 0.7] }, { broken: { part: 'hache', within: 0 }, rest: { at: 1700, ms: 500, sway: 250 }, flow: 1500, shoots: { muzzle: 2.6, volleys: [{ at: 1000, kind: 'ball', fan: 3 }] } }),
      attack('recul', 1000, 0, [], 200, { d: [0, 7.5], a: [0, 1.6], often: 0.35 }, { flow: 640, leap: { from: 200, to: 560, by: -10 } }),
      // après sa première rage : trois tours en avançant, puis il titube
      attack('tourbillon', 6400, 28, [[1300, 1420], [1950, 2070], [2600, 2720]], 800, { d: [4, 20], a: [0, 0.7] }, {
        after: 1, weight: 1.3, fells: 6, push: 3, broken: { part: 'hache', within: 0 }, rest: { at: 3500, ms: 1900, sway: 700 }, rush: { from: 1150, to: 2700, skid: 250, past: 1, min: 3, max: 8 },
      }),
      attack('coince', 3400, 0, [], 0, NEVER), // les cornes dans le mur : la charge y mène (`crash`)
      CRY,
    ],
  },
};
