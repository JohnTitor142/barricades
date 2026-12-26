import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const SCORPION: Monstre = {
  materials: {
    scorpion_pince: { name: 'Pince d’obsidienne', from: 'Brise les pinces du Scorpion', look: { shape: 'pince', tint: '#5a4a78', rank: 3 } },
    scorpion_dard: { name: 'Dard paralysant', from: 'Tranche la queue du Scorpion', look: { shape: 'dard', tint: '#e6c23a', rank: 4 } },
    scorpion_plaque: { name: 'Plaque de Scorpion', from: 'Terrasse le Scorpion', look: { shape: 'carapace', tint: '#4a3d66', rank: 3 } },
    scorpion_gemme: { name: 'Onyx venimeux', from: 'Dépèce le Scorpion (rare)', look: { shape: 'gemme', tint: '#8a62dc', rank: 4 } },
  },
  sheet: {
    id: 'scorpion', rank: 2, hp: 8600, size: 1.2 * BOSS_SIZE, girth: 1.9, pace: 1, turn: 2, walkSpeed: 3, stopAt: 8,
    parry: { ms: 1400, push: 1 },
    weak: { feu: 2, eau: 1, foudre: 0, glace: 3, dragon: 1 },
    frail: { poison: 1, paralysie: 0, sommeil: 2, explosion: 3 },
    gait: GAIT, wound: WOUND, rage: rage({ pinces: { to: 'dard', chance: 0.6 }, dard: { to: 'toupie', chance: 0.4 } }),
    parts: [
      { id: 'pinces', name: 'Pinces', share: 0.14, gives: { scorpion_pince: 2 } },
      { id: 'queue', name: 'Queue', share: 0.13, gives: { scorpion_dard: 1 } },
    ],
    trophy: { scorpion_plaque: 3 },
    attacks: [
      attack('pinces', 3500, 24, [[850, 1000], [1550, 1700]], [460, 1060, 1160], { d: [3, 11], a: [0, 0.9] }, { fells: 4, rest: { at: 2300, ms: 700, sway: 350 } }),
      attack('dard', 3700, 36, [[1200, 1290]], 780, { d: [5, 13], a: [0, 0.6] }, { fells: 7, low: true, rest: { at: 2300, ms: 900, sway: 400 } }),
      attack('toupie', 3600, 22, [[1400, 1500]], 700, { d: [0, 9], a: [0.9, Math.PI] }, { fells: 6, push: 3, rest: { at: 2300, ms: 600, sway: 300 } }),
      attack('galerie', 5600, 34, [[2950, 3060]], 2400, { d: [12, 45] }, { fells: 8, low: true, rest: { at: 3800, ms: 1000, sway: 400 }, flight: { from: 900, lock: 2400, to: 2950, speed: 16, ahead: 0 } }),
      attack('ruee', 4300, 28, [[1000, 2300]], 620, { d: [13, 45], a: [0, 0.7], often: 0.7 }, { fells: 7, rush: { from: 1000, to: 2100, skid: 400, past: 5, min: 9, max: 26 } }),
      CRY,
    ],
  },
};
