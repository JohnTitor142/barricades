import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const CERBERE: Monstre = {
  materials: {
    cerbere_collier: { name: 'Maillon de la chaîne', from: 'Brise les colliers du Cerbère', look: { shape: 'corne', tint: '#8a8f9c', rank: 4 } },
    cerbere_serpent: { name: 'Crochet du serpent', from: 'Tranche la queue du Cerbère', look: { shape: 'croc', tint: '#7ac25a', rank: 4 } },
    cerbere_braise: { name: 'Cœur de braise', from: 'Terrasse le Cerbère', look: { shape: 'noyau', tint: '#ff7a2a', rank: 4 } },
    cerbere_gemme: { name: 'Grenat du gardien', from: 'Dépèce le Cerbère (rare)', look: { shape: 'gemme', tint: '#d8283a', rank: 5 } },
  },
  sheet: {
    id: 'cerbere', rank: 3, hp: 6000, size: 1.5 * BOSS_SIZE, girth: 2, pace: 1, turn: 2, walkSpeed: 3.2, stopAt: 9.5,
    parry: { ms: 1400, push: 1 },
    weak: { feu: 0, eau: 3, foudre: 1, glace: 2, dragon: 2 },
    frail: { poison: 1, paralysie: 3, sommeil: 2, explosion: 1 },
    gait: GAIT, wound: WOUND, rage: rage({ morsures: { to: 'brasier', chance: 0.5 }, ruee: { to: 'queue', chance: 0.6 } }),
    parts: [
      { id: 'tête', name: 'Colliers', share: 0.17, gives: { cerbere_collier: 2 } },
      { id: 'queue', name: 'Queue', share: 0.12, gives: { cerbere_serpent: 1 } },
    ],
    trophy: { cerbere_braise: 3 },
    attacks: [
      attack('morsures', 4000, 24, [[900, 990], [1550, 1640], [2200, 2290]], [450, 1000, 1150, 1650, 1800], { d: [4, 13], a: [0, 0.9] }, { fells: 4, rest: { at: 2900, ms: 600, sway: 300 } }),
      attack('boules', 4400, 18, [], 1900, { d: [10, 50], a: [0, 0.8] }, { rest: { at: 3000, ms: 700, sway: 350 }, shoots: { muzzle: 3.4, volleys: [{ at: 1000, kind: 'ball' }, { at: 1500, kind: 'ball' }, { at: 2100, kind: 'ball', fan: 3 }] } }),
      attack('souffle', 4800, 20, [[1400, 2800]], 750, { d: [6, 17], a: [0, 1.1] }, { steady: true, rest: { at: 3400, ms: 800, sway: 400 } }),
      attack('brasier', 3900, 28, [[1350, 1460]], 600, { d: [0, 9], often: 0.6 }, { fells: 6, push: 3, rest: { at: 2500, ms: 800, sway: 400 } }),
      attack('queue', 3200, 20, [[1050, 1250]], 600, { d: [0, 11], a: [0.9, Math.PI] }, { fells: 5, rest: { at: 2000, ms: 600, sway: 300 } }),
      attack('ruee', 3900, 32, [[900, 2200]], 550, { d: [14, 50], a: [0, 0.7] }, { weight: 1.5, fells: 7, low: true, rush: { from: 900, to: 1900, skid: 450, past: 7, min: 10, max: 30 }, again: { max: 1, beyond: 8, chance: 0.8 } }),
      CRY,
    ],
  },
};
