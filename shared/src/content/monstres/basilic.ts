import { BOSS_SIZE, CRY, GAIT, type Monstre, NEVER, WOUND, attack, rage } from './base.ts';

export const BASILIC: Monstre = {
  materials: {
    basilic_couronne: { name: 'Couronne d’os', from: 'Brise la couronne du Basilic', look: { shape: 'corne', tint: '#e2d6b4', rank: 3 } },
    basilic_epine: { name: 'Épine de Basilic', from: 'Brise les épines de son dos', look: { shape: 'os', tint: '#cfc29c', rank: 3 } },
    basilic_oeil: { name: 'Œil hypnotique', from: 'Terrasse le Basilic', look: { shape: 'oeil', tint: '#9fdcff', rank: 4 } },
    basilic_gemme: { name: 'Prisme hypnotique', from: 'Dépèce le Basilic (rare)', look: { shape: 'gemme', tint: '#a4e4ff', rank: 4 } },
  },
  sheet: {
    id: 'basilic', rank: 2, hp: 8200, size: 1.1 * BOSS_SIZE, girth: 1.7, pace: 1, turn: 1.9, walkSpeed: 2.8, run: 8, stopAt: 7.5, pauseMs: 1000,
    parry: { ms: 1500, push: 1 },
    weak: { feu: 1, eau: 2, foudre: 0, glace: 3, dragon: 1 },
    frail: { poison: 3, paralysie: 2, sommeil: 0, explosion: 1 },
    gait: GAIT, wound: WOUND, rage: { ...rage(), pauseMs: 900 },
    combos: {
      max: [2, 4],
      after: {
        croc: [{ to: 'happe', chance: 0.3, angry: 0.4, d: [3, 11], a: [0, 1.1] }, { to: 'retenue', chance: 0.15, angry: 0.25, d: [3, 11], a: [0, 1] }, { to: 'pietine', chance: 0.45, d: [0, 8], a: [0.6, 2.4] }, { to: 'fouet', chance: 0.4, d: [0, 13], a: [1.6, Math.PI] }],
        happe: [{ to: 'fouet', chance: 0.4, angry: 0.6, d: [0, 13], a: [1.6, Math.PI] }, { to: 'pietine', chance: 0.45, d: [0, 8], a: [0.6, 2.4] }, { to: 'croc', chance: 0.25, angry: 0.45, d: [3, 9.5], a: [0, 0.9] }],
        double: [{ to: 'fouet', chance: 0.35, angry: 0.6, d: [0, 13], a: [1.6, Math.PI] }, { to: 'pietine', chance: 0.45, d: [0, 8], a: [0.6, 2.4] }, { to: 'tonneau', chance: 0, angry: 0.2, d: [0, 8] }],
        retenue: [{ to: 'fouet', chance: 0.35, angry: 0.6, d: [0, 13], a: [1.6, Math.PI] }, { to: 'pietine', chance: 0.45, d: [0, 8], a: [0.6, 2.4] }, { to: 'croc', chance: 0, angry: 0.35, d: [3, 9.5], a: [0, 0.9] }],
        pietine: [{ to: 'volte', chance: 0.35, angry: 0.5, d: [0, 10], a: [1.5, Math.PI] }, { to: 'tonneau', chance: 0.15, angry: 0.3, d: [0, 8] }],
        fouet: [{ to: 'croc', chance: 0.35, angry: 0.5, d: [3, 9.5], a: [0, 0.9] }, { to: 'happe', chance: 0, angry: 0.35, d: [3, 11], a: [0, 1.1] }], // sa queue l'a retourné : il se retrouve de face
        volte: [{ to: 'croc', chance: 0.5, d: [3, 9.5], a: [0, 0.9] }, { to: 'happe', chance: 0.4, d: [3, 11], a: [0, 1.1] }],
        crachat: [{ to: 'regard', chance: 0.4, angry: 0.55, d: [5, 25], a: [0, 1.1] }, { to: 'ondulation', chance: 0.25, angry: 0.4, d: [12.5, 45], a: [0, 1.2] }], // les blocs sont là : à toi de t'en servir
        regard: [{ to: 'ondulation', chance: 0.35, angry: 0.5, d: [12.5, 45], a: [0, 1.2] }, { to: 'happe', chance: 0.4, angry: 0.6, d: [3, 11], a: [0, 1.1] }],
        ondulation: [{ to: 'fouet', chance: 0.5, angry: 0.5, d: [0, 13], a: [1.6, Math.PI] }, { to: 'volte', chance: 0.4, angry: 0.5, d: [0, 26], a: [1.5, Math.PI] }],
      },
    },
    parts: [
      { id: 'tête', name: 'Couronne', share: 0.16, gives: { basilic_couronne: 1 } },
      { id: 'dos', name: 'Épines', share: 0.15, gives: { basilic_epine: 3 } },
    ],
    trophy: { basilic_oeil: 2 },
    attacks: [
      // le coup de tous les jours : droit devant, sans élan
      attack('croc', 2500, 16, [[800, 890]], 420, { d: [3, 9.5], a: [0, 0.9] }, { weight: 1.7, rest: { at: 1300, ms: 450, sway: 200 }, flow: 1150, hops: { spans: [[560, 780]], reach: 6.2, max: 10 } }),
      attack('happe', 3300, 26, [[1000, 1130]], 560, { d: [3, 11], a: [0, 1.1] }, { fells: 5, rest: { at: 2000, ms: 750, sway: 350 }, flow: 1700 }),
      attack('double', 4200, 20, [[1000, 1130], [1850, 1980]], [560, 1180, 1400], { d: [3, 11], a: [0, 1.1] }, { weight: 1.2, fells: 5, rest: { at: 2800, ms: 800, sway: 350 }, flow: 2550 }),
      // le même départ, mais il reste tordu : qui roule d'instinct est debout quand il fauche
      attack('retenue', 4200, 30, [[1700, 1830]], 1250, { d: [3, 11], a: [0, 1] }, { weight: 1, fells: 6, broken: { part: 'tête', within: 0 }, rest: { at: 2700, ms: 850, sway: 350 }, flow: 2400 }),
      attack('pietine', 2700, 18, [[900, 1000]], 0, { d: [0, 8.5], a: [0.6, 2.4] }, { weight: 9, fells: 3, low: true, rest: { at: 1500, ms: 500, sway: 250 }, flow: 1350 }),
      attack('fouet', 3000, 20, [[1000, 1200]], 450, { d: [0, 14], a: [1.4, Math.PI] }, { weight: 6, fells: 5, low: true, rest: { at: 1950, ms: 500, sway: 200 }, flow: 1700, spin: { from: 900, to: 1300, by: Math.PI, behind: 0.6 } }),
      attack('tonneau', 3500, 26, [[1200, 1320]], 700, { d: [0, 9], often: 0.4 }, { weight: 0.7, fells: 7, push: 4, low: true, softer: { part: 'dos', by: 0.6 }, rest: { at: 2350, ms: 600, sway: 300 } }),
      attack('volte', 1500, 0, [], [0, 150, 950], { d: [0, 26], a: [1.5, Math.PI] }, { weight: 3, flow: 980, hops: { spans: [], reach: 0, max: 0, turn: 4.4 } }),
      attack('crachat', 4200, 18, [], [780, 1200, 1700], { d: [11, 45], a: [0, 1.4] }, { weight: 2, fells: 3, rest: { at: 2850, ms: 600, sway: 300 }, flow: 2600, shoots: { muzzle: 4.6, volleys: [{ at: 1100, kind: 'ball', straight: true, blocks: 'middle' }, { at: 2050, kind: 'ball', straight: true, fan: 3, spread: 0.3, blocks: 'side' }] } }),
      attack('ondulation', 4400, 32, [[1100, 2500]], 640, { d: [12.5, 45], a: [0, 1.2] }, { fells: 8, rest: { at: 3000, ms: 700, sway: 300 }, flow: 2800, smash: 'sonne', rush: { from: 1100, to: 2300, skid: 400, past: 6, min: 9, max: 26 } }),
      attack('sonne', 3000, 0, [], 0, NEVER), // un bloc en pleine tête : la ruée y mène (`smash`)
      attack('regard', 3500, 0, [], 1200, { d: [6, 25], a: [0, 1.1] }, { weight: 0.7, flow: 2050, rest: { at: 2300, ms: 700, sway: 300 }, gaze: { at: 1600, reach: 25, broken: { part: 'tête', within: 10 } } }),
      // après sa première rage : il frappe le sol, les pierres retombent en trois vagues
      attack('avalanche', 5700, 20, [], 1900, { d: [0, 45] }, { after: 1, weight: 1.4, fells: 4, rest: { at: 3800, ms: 1100, sway: 400 }, shoots: { muzzle: 0, volleys: [{ at: 800, kind: 'drop', extra: 2 }, { at: 1750, kind: 'drop', extra: 2, whole: 'dos' }, { at: 2700, kind: 'drop', extra: 3, whole: 'dos' }] } }),
      CRY,
    ],
  },
};
