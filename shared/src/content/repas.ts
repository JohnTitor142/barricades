// Les repas de la taverne : un seul à la fois, il vaut pour la prochaine chasse, gagnée ou perdue, et s'ajoute à l'équipement.
// Ou un plat cuisiné : une viande, un légume, une épice (vivres.ts). Même prix, plus fort, mais il faut avoir chassé la bonne bête.
import type { Kit } from './armor.ts';
import { FOODS, type Stat } from './vivres.ts';

export interface Meal { name: string; help: string; blurb: string; price: number; gives: (k: Kit) => void }
export const MEALS: Record<string, Meal> = {
  ragout: { name: 'Ragoût du chasseur', help: '+5 % d’attaque', blurb: 'Il a mijoté toute la nuit.', price: 30, gives: (k) => { k.power *= 1.05; } },
  tourte: { name: 'Tourte de l’armurière', help: '8 % de dégâts reçus en moins', blurb: 'La croûte arrêterait une flèche.', price: 30, gives: (k) => { k.taken *= 0.92; } },
  brochette: { name: 'Brochettes du coureur', help: '+15 d’endurance', blurb: 'Se mange en marchant.', price: 30, gives: (k) => { k.stamina += 15; } },
  soupe: { name: 'Soupe au miel', help: 'les potions rendent 20 % de plus', blurb: 'Douce, et elle tient chaud.', price: 30, gives: (k) => { k.heal *= 1.2; } },
  tisane: { name: 'Tisane du mage', help: 'les sorts reviennent 12 % plus vite', blurb: 'Amère. Ne sert qu’avec une armure qui donne un sort.', price: 30, gives: (k) => { k.rest *= 0.88; } },
};

/** Les effets possibles d'un plat : comment ça se dit, et ce que ça change. */
export const STATS: Record<Stat, { says: (n: number) => string; gives: (k: Kit, n: number) => void }> = {
  power: { says: (n) => `+${n} % d’attaque`, gives: (k, n) => { k.power *= 1 + n / 100; } },
  taken: { says: (n) => `${n} % de dégâts reçus en moins`, gives: (k, n) => { k.taken *= 1 - n / 100; } },
  stamina: { says: (n) => `+${n} d’endurance`, gives: (k, n) => { k.stamina += n; } },
  heal: { says: (n) => `les potions rendent ${n} % de plus`, gives: (k, n) => { k.heal *= 1 + n / 100; } },
  rest: { says: (n) => `les sorts reviennent ${n} % plus vite`, gives: (k, n) => { k.rest *= 1 - n / 100; } },
};
/** Le nom gardé dans la sauvegarde : « rouge+chou+piment ». */
export const dishId = (viande: string, legume: string, epice: string): string => `${viande}+${legume}+${epice}`;
function dishOf(id: string): Meal | null {
  const parts = id.split('+');
  if (parts.length !== 3 || parts.some((x, i) => !Object.hasOwn(FOODS, x) || FOODS[x].kind !== (['viande', 'legume', 'epice'] as const)[i])) return null;
  const [meat, veg, spice] = parts.map((x) => FOODS[x]);
  const sum = new Map<Stat, number>(); // le même effet deux fois : il s'additionne
  for (const [i, { gives }] of [meat, veg].entries()) sum.set(gives![0], (sum.get(gives![0]) ?? 0) + Math.round(gives![1] * spice.boost![i]));
  return {
    name: `${meat.dish} ${veg.dish} et ${spice.dish}`, help: [...sum].map(([stat, n]) => STATS[stat].says(n)).join(', '), blurb: 'Cuisiné par toi.',
    price: veg.price! + spice.price!, gives: (k) => { for (const [stat, n] of sum) STATS[stat].gives(k, n); },
  };
}
/** Un repas de la taverne ou un plat cuisiné ; null : inconnu. */
export const mealOf = (id: string): Meal | null => (Object.hasOwn(MEALS, id) ? MEALS[id] : dishOf(id));
