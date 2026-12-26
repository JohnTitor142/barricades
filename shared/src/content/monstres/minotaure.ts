import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const MINOTAURE: Monstre = {
  materials: {
    minotaure_corne: { name: 'Corne de taureau antique', from: 'Brise les cornes du Minotaure', look: { shape: 'corne', tint: '#e8dcb4', rank: 3 } },
    minotaure_hache: { name: 'Éclat de hache', from: 'Brise la hache du Minotaure', look: { shape: 'pierre', tint: '#8f8a8c', rank: 3 } },
    minotaure_cuir: { name: 'Cuir roux', from: 'Terrasse le Minotaure', look: { shape: 'fourrure', tint: '#9e502a', rank: 3 } },
    minotaure_gemme: { name: 'Cornaline du labyrinthe', from: 'Dépèce le Minotaure (rare)', look: { shape: 'gemme', tint: '#d0602c', rank: 3 } },
  },
  sheet: {
    id: 'minotaure', rank: 1, hp: 7800, size: 1.3 * BOSS_SIZE, girth: 1.5, pace: 1, turn: 2, walkSpeed: 2.8, stopAt: 7,
    parry: { ms: 1500, push: 1.5 },
    weak: { feu: 0, eau: 2, foudre: 1, glace: 3, dragon: 1 },
    frail: { poison: 3, paralysie: 2, sommeil: 1, explosion: 1 },
    gait: GAIT, wound: WOUND, rage: rage({ fauche: { to: 'tournoiement', chance: 0.4 }, charge: { to: 'hache', chance: 0.4 } }),
    parts: [
      { id: 'tête', name: 'Cornes', share: 0.17, gives: { minotaure_corne: 2 } },
      { id: 'hache', name: 'Hache', share: 0.14, gives: { minotaure_hache: 2 } },
    ],
    trophy: { minotaure_cuir: 3, cuir: 3 }, keeps: 'behemoth',
    attacks: [
      attack('hache', 4400, 40, [[1400, 1500]], 900, { d: [3, 10], a: [0, 0.6] }, { fells: 7, low: true, rest: { at: 2100, ms: 1000, sway: 400 } }),
      attack('fauche', 4200, 26, [[900, 1080], [1750, 1930]], [480, 1150, 1360], { d: [3, 10], a: [0, 1.2] }, { fells: 5, rest: { at: 2700, ms: 700, sway: 350 } }),
      attack('tournoiement', 3900, 28, [[1350, 1470]], 700, { d: [0, 8], often: 0.6 }, { fells: 6, push: 3, rest: { at: 2500, ms: 700, sway: 350 } }),
      attack('charge', 5600, 32, [[1100, 2400]], 700, { d: [9, 45], a: [0, 0.7] }, { fells: 8, rest: { at: 3300, ms: 1300, sway: 700 }, rush: { from: 1100, to: 2200, skid: 450, past: 5, min: 9, max: 28 } }),
      attack('bond', 5200, 36, [[2450, 2550]], 2000, { d: [9, 30], often: 0.6 }, { fells: 7, low: true, rest: { at: 3200, ms: 900, sway: 400 }, flight: { from: 800, lock: 2000, to: 2450, speed: 16, ahead: 3 } }),
      CRY,
    ],
  },
};
