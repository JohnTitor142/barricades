// Éléments et altérations des armes, façon Monster Hunter (docs/MONSTER_HUNTER.md). Les chiffres d'une arme sont ceux de sa fiche :
// comme dans Monster Hunter, le dixième seulement compte à chaque coup.

export type Element = 'feu' | 'eau' | 'foudre' | 'glace' | 'dragon';
export type Ailment = 'poison' | 'paralysie' | 'sommeil' | 'explosion';
/** De 0 (immunisé) à 3 (très sensible) : les étoiles du menu. */
export type Stars = 0 | 1 | 2 | 3;

export interface Aura { name: string; color: string; help: string }
export const ELEMENTS: Record<Element, Aura> = {
  feu: { name: 'Feu', color: '#ff7a2f', help: 'Des dégâts en plus à chaque coup, selon la faiblesse du monstre.' },
  eau: { name: 'Eau', color: '#4aa8ff', help: 'Des dégâts en plus à chaque coup, selon la faiblesse du monstre.' },
  foudre: { name: 'Foudre', color: '#ffe14a', help: 'Des dégâts en plus à chaque coup, selon la faiblesse du monstre.' },
  glace: { name: 'Glace', color: '#9fe8ff', help: 'Des dégâts en plus à chaque coup, selon la faiblesse du monstre.' },
  dragon: { name: 'Dragon', color: '#c65bff', help: 'Des dégâts en plus à chaque coup, selon la faiblesse du monstre.' },
};
export const AILMENTS: Record<Ailment, Aura> = {
  poison: { name: 'Poison', color: '#b05cff', help: 'S’accumule au fil des coups, puis le ronge pendant un moment.' },
  paralysie: { name: 'Paralysie', color: '#ffd23a', help: 'S’accumule au fil des coups, puis le fige sur place.' },
  sommeil: { name: 'Sommeil', color: '#8fb4ff', help: 'S’accumule au fil des coups, puis l’endort : le coup qui le réveille fait double.' },
  explosion: { name: 'Explosion', color: '#ff9a2f', help: 'S’accumule au fil des coups, puis explose et abîme la partie touchée.' },
};
export const isElement = (id: string): id is Element => Object.hasOwn(ELEMENTS, id);
export const auraOf = (id: Element | Ailment): Aura => (isElement(id) ? ELEMENTS[id] : AILMENTS[id]);

/** Part de l'élément qui passe, selon les étoiles de faiblesse : les zones de Monster Hunter vont de 0 à 30 %. */
export const ELEMENT_ZONE: Record<Stars, number> = { 0: 0, 1: 0.1, 2: 0.2, 3: 0.3 };
/** La tête laisse mieux passer l'élément. */
export const ELEMENT_HEAD = 1.25;

export interface AilmentRules {
  need: number; // accumulation pour la première fois, à trois étoiles
  growth: number; // en plus à chaque fois…
  most: number; // …jusqu'à ce total
  fade: number; // perdu par seconde quand on ne frappe plus
}
export const AILMENT_RULES: Record<Ailment, AilmentRules> = {
  poison: { need: 150, growth: 100, most: 650, fade: 1 },
  paralysie: { need: 180, growth: 130, most: 700, fade: 1 },
  sommeil: { need: 150, growth: 100, most: 650, fade: 1 },
  explosion: { need: 70, growth: 30, most: 370, fade: 0 },
};
/** Moins il y est sensible, plus il en faut. */
export const AILMENT_STARS: Record<Stars, number> = { 0: Infinity, 1: 2.2, 2: 1.5, 3: 1 };
export const AILMENT_CHANCE = 1 / 3; // un coup de lame sur trois dépose son altération ; une flèche, toujours
/** Poison : part de ses points de vie de départ perdue en tout, et durée, selon les étoiles (130 en 25 s, 80 en 18 s, 40 en 15 s dans World). */
export const POISON: Record<Stars, { ms: number; share: number }> = { 0: { ms: 0, share: 0 }, 1: { ms: 15_000, share: 0.015 }, 2: { ms: 18_000, share: 0.03 }, 3: { ms: 25_000, share: 0.045 } };
export const POISON_EVERY = 500; // il le mord à ce rythme (ms)
export const PARALYSIS_MS = 5000; // 7 s dans World ; ici les combats sont plus courts, comme pour l'étourdissement
export const SLEEP = { ms: 40_000, wake: 2 }; // le coup qui le réveille est multiplié d'autant
export const BLAST_SHARE = 0.022; // part de ses points de vie de départ (120 dans World) ; la partie touchée s'use d'autant
/** Une flèche porte plus ou moins l'élément selon la charge de l'arc ; à la lame, tous les coups se valent. */
export const ELEMENT_DRAW = [0.4, 0.7, 1, 1.15];
