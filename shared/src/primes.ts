// Le panneau des primes : trois commandes PERSONNELLES. Chacune demande des parties d'un monstre ; on les rapporte, le panneau les achète.
// Une commande livrée ou refusée laisse sa place vide jusqu'à la prochaine victoire : on ne vide pas ses réserves d'un coup. PUR.
import { BOSSES } from './content/bosses.ts';
import { MOST_GOLD, ORDER_SHARE, PAY } from './content/monnaie.ts';
import type { Save } from './loot.ts';
import { nextRandom } from './math.ts';

/** Ce que chacun a au panneau : le matériau voulu, ou null, place vide. Quantité et prix s'en déduisent. */
export type Orders = (string | null)[];
export const BOARD = 3;
export interface Order { foe: string; n: number; pay: number }
/** Tout ce qu'on peut commander : ce que donnent les parties cassées (le trophée si rien ne se casse), jamais une gemme. Un de plus qu'une casse n'en donne. */
export const ORDERS: Record<string, Order> = Object.fromEntries(Object.values(BOSSES).flatMap(({ id, rank, parts, trophy }) =>
  (parts.length ? parts.map((p) => p.gives) : [trophy]).flatMap((gives) => Object.entries(gives).map(([material, n]) => [material, { foe: id, n: n + 1, pay: Math.round((PAY[rank - 1] * ORDER_SHARE) / 10) * 10 }]))));

/** Remplit les places vides, avec des monstres ouverts et pas encore au panneau. seed : le hasard, fourni par l'appelant. */
export function pin(held: Orders, open: string[], seed: number): Orders {
  const random = { seed };
  const next = [...held];
  for (let i = 0; i < BOARD; i++) {
    if (next[i]) continue;
    const taken = new Set(next.flatMap((m) => (m ? [ORDERS[m].foe] : [])));
    const foes = open.filter((id) => !taken.has(id));
    const wanted = foes[Math.floor(nextRandom(random) * foes.length)];
    const parts = Object.keys(ORDERS).filter((m) => ORDERS[m].foe === wanted);
    next[i] = parts[Math.floor(nextRandom(random) * parts.length)] ?? null;
  }
  return next;
}
const clear = (s: Save, material: string): Orders => s.orders.map((m) => (m === material ? null : m));
export const ready = (s: Save, material: string): boolean => (s.bag[material] ?? 0) >= ORDERS[material].n;
/** Livre une commande. Rend la même sauvegarde si ce n'est pas possible. */
export function deliver(s: Save, material: string): Save {
  if (!s.orders.includes(material) || !ready(s, material)) return s;
  const { n, pay } = ORDERS[material];
  const bag = { ...s.bag };
  if (!(bag[material] -= n)) delete bag[material];
  return { ...s, bag, gold: Math.min(MOST_GOLD, s.gold + pay), orders: clear(s, material) };
}
export const refuse = (s: Save, material: string): Save => (s.orders.includes(material) ? { ...s, orders: clear(s, material) } : s);
