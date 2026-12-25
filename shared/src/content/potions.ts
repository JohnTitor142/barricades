// Les potions : bues arme rangée, elles soignent petit à petit pendant qu'on boit. Refaites à chaque combat.
export const DRINK = { ms: 2000, speed: 2.5 }; // on marche lentement en buvant (m/s)
export interface Potion { name: string; heal: number; count: number } // heal : part des points de vie maximum
export const POTIONS = {
  petite: { name: 'Petite potion', heal: 0.2, count: 10 },
  grande: { name: 'Grande potion', heal: 0.35, count: 10 },
} satisfies Record<string, Potion>;
export type Flask = keyof typeof POTIONS;
export const FLASKS = Object.keys(POTIONS) as Flask[];
