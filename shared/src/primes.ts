// Le panneau des primes : six commandes PERSONNELLES par jour. Chacune demande des parties d'un monstre ; on les rapporte, le panneau les achète.
// Une commande livrée ne revient pas avant le lendemain. Une commande en attente peut être changée, de plus en plus cher dans la journée.
// PUR : le jour et le hasard sont fournis par l'appelant.
import { BOSSES, HUNTED } from './content/bosses.ts';
import { MOST_GOLD, ORDER_SHARE, PAY, SWAP_PRICE, TROPHY_SHARE } from './content/monnaie.ts';
import type { Save } from './loot.ts';
import { nextRandom } from './math.ts';

/** day : le jour du tirage (0 : jamais) ; list : les matériaux voulus ; done : ceux qui sont livrés ; swaps : changements payés ce jour-là. Quantités et prix se déduisent du matériau. */
export interface Orders { day: number; list: string[]; done: string[]; swaps: number }
export const BOARD = 6;
export const NO_ORDERS: Orders = { day: 0, list: [], done: [], swaps: 0 };
export interface Order { foe: string; n: number; pay: number }
/** Tout ce qu'on peut commander : ce que donnent ses parties cassées, et son trophée, moins payé car sûr à chaque victoire. Jamais une gemme. Un de plus qu'il n'en donne d'un coup. */
export const ORDERS: Record<string, Order> = Object.fromEntries(HUNTED.map((id) => BOSSES[id]).flatMap(({ id, rank, parts, trophy }) => {
  const order = (share: number) => ([material, n]: [string, number]) => [material, { foe: id, n: n + 1, pay: Math.round((PAY[rank - 1] * share) / 10) * 10 }] as const;
  return [...parts.flatMap((p) => Object.entries(p.gives)).map(order(ORDER_SHARE)), ...Object.entries(trophy).map(order(TROPHY_SHARE))];
}));

/** Une commande de plus, sans doublon : d'abord les monstres les moins demandés. */
function draw(list: string[], banned: string[], open: string[], random: { seed: number }): string | undefined {
  const pick = <T>(from: T[]) => from[Math.floor(nextRandom(random) * from.length)];
  const free = Object.keys(ORDERS).filter((m) => open.includes(ORDERS[m].foe) && !list.includes(m) && !banned.includes(m));
  const load = (foe: string) => list.filter((m) => ORDERS[m].foe === foe).length;
  const foes = [...new Set(free.map((m) => ORDERS[m].foe))];
  const least = Math.min(...foes.map(load));
  const foe = pick(foes.filter((f) => load(f) === least));
  return pick(free.filter((m) => ORDERS[m].foe === foe));
}
/** Le panneau du jour : tout neuf si le jour a changé, sinon la même sauvegarde. */
export function daily(s: Save, day: number, open: string[], seed: number): Save {
  if (s.orders.day === day) return s;
  const random = { seed };
  const list: string[] = [];
  while (list.length < BOARD) list.push(draw(list, [], open, random)!);
  return { ...s, orders: { day, list, done: [], swaps: 0 } };
}

/** Les commandes encore à livrer. */
export const pending = (s: Save): string[] => s.orders.list.filter((m) => !s.orders.done.includes(m));
export const ready = (s: Save, material: string): boolean => (s.bag[material] ?? 0) >= ORDERS[material].n;
/** Livre une commande. Rend la même sauvegarde si ce n'est pas possible. */
export function deliver(s: Save, material: string): Save {
  if (!pending(s).includes(material) || !ready(s, material)) return s;
  const { n, pay } = ORDERS[material];
  const bag = { ...s.bag };
  if (!(bag[material] -= n)) delete bag[material];
  return { ...s, bag, gold: Math.min(MOST_GOLD, s.gold + pay), orders: { ...s.orders, done: [...s.orders.done, material] } };
}
/** Ce que coûte le prochain changement : 10 écus, puis 20, 30… jusqu'au lendemain. */
export const swapPrice = (s: Save): number => SWAP_PRICE * (s.orders.swaps + 1);
/** Paie pour changer une commande en attente. Rend la même sauvegarde si ce n'est pas possible. */
export function swap(s: Save, material: string, open: string[], seed: number): Save {
  const price = swapPrice(s);
  if (!pending(s).includes(material) || s.gold < price) return s;
  const other = draw(s.orders.list, [], open, { seed });
  return other ? { ...s, gold: s.gold - price, orders: { ...s.orders, swaps: s.orders.swaps + 1, list: s.orders.list.map((m) => (m === material ? other : m)) } } : s;
}

/** Ce que dit une sauvegarde, sans s'y fier : au moindre doute, le panneau sera retiré au sort. */
export function readOrders(from: unknown): Orders {
  const { day, list, done, swaps } = Object(from) as Record<string, unknown>;
  const whole = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
  if (!whole(day) || !whole(swaps) || !Array.isArray(list) || !Array.isArray(done) || list.length !== BOARD || new Set(list).size !== BOARD) return NO_ORDERS;
  if (!list.every((m) => typeof m === 'string' && Object.hasOwn(ORDERS, m))) return NO_ORDERS;
  return { day, list, done: list.filter((m) => done.includes(m)), swaps };
}
/** Deux appareils. Le jour le plus récent l'emporte ; le même jour, chacun garde ses changements, et ce qui est livré quelque part l'est partout. */
export function mergeOrders(base: Orders, mine: Orders, theirs: Orders): Orders {
  if (mine.day !== theirs.day) return mine.day > theirs.day ? mine : theirs;
  if (base.day !== mine.day) return theirs; // tiré au sort des deux côtés : le premier arrivé au serveur vaut pour tous
  const list = theirs.list.map((m, i) => (mine.list[i] !== base.list[i] ? mine.list[i] : m));
  if (new Set(list).size !== list.length) return theirs;
  return { day: mine.day, list, done: list.filter((m) => mine.done.includes(m) || theirs.done.includes(m)), swaps: theirs.swaps + mine.swaps - base.swaps };
}
