import { BOSS_SIZE, CRY, GAIT, type Monstre, WOUND, attack, rage } from './base.ts';

export const GOLEM: Monstre = {
  materials: {
    golem_phalange: { name: 'Phalange de basalte', from: 'Brise les poings du Golem', look: { shape: 'pierre', tint: '#6e697c', rank: 4 } },
    golem_eclat: { name: 'Éclat de plastron', from: 'Fais sauter la plaque du Golem', look: { shape: 'cristal', tint: '#ffb040', rank: 4 } },
    golem_noyau: { name: 'Noyau tiède', from: 'Terrasse le Golem', look: { shape: 'noyau', tint: '#ff8020', rank: 4 } },
    golem_gemme: { name: 'Géode du gardien', from: 'Dépèce le Golem (rare)', look: { shape: 'gemme', tint: '#c08aff', rank: 5 } },
  },
  sheet: {
    id: 'golem', rank: 3, hp: 7600, size: 1.7 * BOSS_SIZE, girth: 1.5, pace: 0.85, turn: 1.2, walkSpeed: 2.1, stopAt: 8.5,
    parry: { ms: 1500, push: 0.3 },
    weak: { feu: 1, eau: 2, foudre: 0, glace: 1, dragon: 3 },
    frail: { poison: 0, paralysie: 1, sommeil: 1, explosion: 3 },
    gait: GAIT, wound: WOUND, rage: rage({ poings: { to: 'eclatement', chance: 0.4 }, revers: { to: 'poings', chance: 0.4 } }),
    parts: [
      { id: 'poings', name: 'Poings', share: 0.15, gives: { golem_phalange: 2 } },
      { id: 'noyau', name: 'Plastron', share: 0.14, gives: { golem_eclat: 1 } },
    ],
    trophy: { golem_noyau: 2 },
    attacks: [
      attack('jet', 4600, 22, [], 1900, { d: [9, 50] }, { fells: 5, rest: { at: 3100, ms: 700, sway: 350 }, shoots: { muzzle: 1.9, volleys: [{ at: 1200, kind: 'ball' }, { at: 2200, kind: 'ball', fan: 3 }] } }),
      attack('poings', 4700, 40, [[1500, 1600]], 960, { d: [3, 11], a: [0, 0.7] }, { fells: 8, low: true, rest: { at: 2350, ms: 1100, sway: 500 } }),
      attack('revers', 4200, 30, [[1250, 1420]], 760, { d: [3, 12], a: [0, 1.4] }, { fells: 7, rest: { at: 2300, ms: 900, sway: 400 } }),
      attack('eclatement', 4300, 28, [[1900, 2020]], 700, { d: [0, 9], often: 0.6 }, { fells: 6, push: 4, rest: { at: 2800, ms: 700, sway: 350 } }),
      attack('surchauffe', 6400, 42, [[2800, 2920]], 700, { d: [0, 11], often: 0.4 }, { fells: 8, rest: { at: 4200, ms: 1500, sway: 600 } }),
      CRY,
    ],
  },
};
