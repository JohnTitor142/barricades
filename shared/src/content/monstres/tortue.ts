import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const TORTUE: Monstre = {
  materials: {
    tortue_basalte: { name: 'Écaille de basalte', from: 'Fends le cratère de la Tortue-volcan', look: { shape: 'carapace', tint: '#6a5a62', rank: 4 } },
    tortue_bec: { name: 'Bec de braise', from: 'Brise le bec de la Tortue-volcan', look: { shape: 'corne', tint: '#e8a050', rank: 4 } },
    tortue_coeur: { name: 'Cœur de lave', from: 'Terrasse la Tortue-volcan', look: { shape: 'noyau', tint: '#ff7a2a', rank: 4 } },
    tortue_gemme: { name: 'Obsidienne vive', from: 'Dépèce la Tortue-volcan (rare)', look: { shape: 'gemme', tint: '#d6502e', rank: 5 } },
  },
  sheet: {
    id: 'tortue', rank: 4, hp: 10700, size: 2.1 * BOSS_SIZE, girth: 2.1, pace: 0.8, turn: 1, walkSpeed: 1.1, stopAt: 12.5,
    parry: { ms: 1500, push: 0.5 },
    weak: { feu: 0, eau: 2, foudre: 1, glace: 3, dragon: 1 },
    frail: { poison: 1, paralysie: 1, sommeil: 3, explosion: 2 },
    gait: { ...GAIT, jerkMs: 820, pause: [150, 500], arc: 0.4 }, wound: WOUND, rage: rage({ bec: { to: 'seisme', chance: 0.5 }, souffle: { to: 'toupie', chance: 0.5 } }),
    parts: [
      { id: 'carapace', name: 'Cratère', share: 0.18, gives: { tortue_basalte: 3 } },
      { id: 'tête', name: 'Bec', share: 0.15, gives: { tortue_bec: 1 } },
    ],
    trophy: { tortue_coeur: 2 },
    attacks: [
      attack('bec', 3900, 32, [[1350, 1470]], 900, { d: [0, 18], a: [0, 0.6] }, { fells: 6, push: 3, rest: { at: 2300, ms: 1100, sway: 500 } }),
      attack('toupie', 4800, 28, [[1600, 1700], [2350, 2450]], 500, { d: [0, 11] }, { fells: 6, push: 4, low: true, rest: { at: 3300, ms: 900, sway: 450 } }),
      attack('seisme', 4300, 34, [[1750, 1850]], 700, { d: [0, 13] }, { fells: 8, push: 4, low: true, rest: { at: 2900, ms: 800, sway: 400 } }),
      attack('souffle', 5200, 24, [[1500, 2600]], 1100, { d: [11, 30], a: [0, 0.8] }, { fells: 4, steady: true, rest: { at: 3400, ms: 900, sway: 450 } }),
      attack('eruption', 5400, 22, [], 900, { d: [9, 60], often: 0.7 }, { rest: { at: 3600, ms: 900, sway: 500 }, shoots: { muzzle: 0.2, volleys: [1300, 1900, 2500].map((at) => ({ at, kind: 'drop' as const, extra: 3 })) } }),
      CRY,
    ],
  },
};
