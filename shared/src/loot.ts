// Le butin, la fabrication et ce qu'on porte. PUR : pas de hasard, pas d'accès au navigateur (la page lit et écrit le texte).
import { LEATHER, PIECES, SETS, type Worn } from './content/armor.ts';
import { BOSSES, type BossSheet, HUNTED } from './content/bosses.ts';
import { CARVE } from './content/harvest.ts';
import { MATERIALS, gemOf } from './content/materials.ts';
import { SLOTS, type Slot } from './content/spells.ts';
import { ARMS } from './content/arsenal.ts';
import { ARM_PRICE, CHARM_SHARE, MOST_GOLD, PAY, PIECE_SHARE, START_GOLD } from './content/monnaie.ts';
import { MEALS, dishId, mealOf } from './content/repas.ts';
import { FLESH, FOODS, ofKind } from './content/vivres.ts';
import { type Orders, mergeOrders, readOrders } from './primes.ts';
import { MOST_XP, xpFor } from './rank.ts';
import { CHARMS, type Charms, TRINKETS, type Trinket } from './content/trinkets.ts';

/** Combien de chaque matériau. */
export type Bag = Record<string, number>;
const MOST = 999;

export function addLoot(bag: Bag, loot: Bag): Bag {
  const sum = { ...bag };
  for (const [id, n] of Object.entries(loot)) sum[id] = Math.min(MOST, (sum[id] ?? 0) + n);
  return sum;
}

/** Ce qu'on gagne maintenant : les parties cassées pas encore payées, et le trophée s'il est mort ou capturé. `paid` retient ce qui est payé. */
export function claim(sheet: BossSheet, broken: (part: string) => boolean, won: boolean, paid: Set<string>): Bag {
  let loot: Bag = {};
  const pay = (key: string, gives: Bag) => { if (!paid.has(key)) { paid.add(key); loot = addLoot(loot, gives); } };
  for (const p of sheet.parts) if (broken(p.id)) pay(p.id, p.gives);
  if (won) pay('trophée', sheet.trophy);
  return loot;
}

/** Ses gemmes : la sienne, puis celle d'un monstre mis de côté. */
export const gemsOf = (sheet: BossSheet): string[] => [sheet.id, ...(sheet.keeps ? [sheet.keeps] : [])].map(gemOf);
/** Le monstre qui laisse ce matériau. */
export const sourceOf = (material: string): string => HUNTED.map((id) => BOSSES[id]).find((b) => gemsOf(b).includes(material) || [b.trophy, ...b.parts.map((p) => p.gives)].some((bag) => material in bag))!.id;

export type Cut = 'corps' | 'queue';
/** Ce que ce monstre laisse au couteau : le matériau principal, puis les autres. */
export function meat(sheet: BossSheet, cut: Cut): { main: string; others: string[] } {
  const [trophy] = Object.keys(sheet.trophy);
  const from = (tail: boolean) => sheet.parts.filter((p) => (p.id === 'queue') === tail).flatMap((p) => Object.keys(p.gives));
  return cut === 'queue' ? { main: from(true)[0], others: [trophy] } : { main: trophy, others: sheet.parts.length ? [...from(false), ...from(true)] : [trophy] }; // le Béhémoth n'a rien à casser
}
/** Un coup de couteau : un matériau. roll : hasard de 0 à 1, fourni par l'appelant ; sure : la gemme est due. */
export function carve(sheet: BossSheet, cut: Cut, roll: number, sure = false): string {
  if (sure || roll < CARVE.gem) return gemOf(sheet.id);
  const { main, others } = meat(sheet, cut);
  if (sheet.keeps && roll >= 1 - CARVE.kept) return gemOf(sheet.keeps);
  const rest = (roll - CARVE.gem - CARVE.main) / (1 - CARVE.gem - CARVE.main - (sheet.keeps ? CARVE.kept : 0));
  return rest < 0 ? main : others[Math.min(others.length - 1, Math.floor(rest * others.length))];
}
/** Capturé : tout ce que donnerait le couteau, d'un coup. rolls : un tirage par morceau ; sure : la gemme est due. */
export const haul = (sheet: BossSheet, rolls: number[], sure = false): string[] => rolls.map((roll, i) => carve(sheet, 'corps', roll, sure && !i));
/** La viande que donne chaque coup de couteau, sur le corps comme sur la queue. */
export function fleshOf(foe: string): Bag { const id = FLESH[foe]; return id ? { [id]: 1 } : {}; }
/** La gemme est due : assez de victoires d'affilée sans elle, celle-ci comprise (record l'a déjà comptée). */
export const owed = (s: Save, foe: string): boolean => (s.dry[foe] ?? 0) >= CARVE.sure;
/** Il vient de trouver sa gemme : on recompte à partir de zéro. */
export function lucky(s: Save, foe: string): Save { const dry = { ...s.dry }; delete dry[foe]; return { ...s, dry }; }

/** Tout ce qu'un joueur possède. made : tout ce qu'il a fabriqué ; worn : armure, et accessoires s'il en porte ; weapon : l'arme en main (arsenal.ts). */
export interface Save {
  bag: Bag; made: string[]; worn: Worn & Charms; weapon: string;
  xp: number; // expérience du compte (rank.ts)
  kills: Bag; // victoires, par monstre
  best: Record<string, number>; // meilleur temps (ms), par monstre
  dry: Bag; // victoires d'affilée sans sa gemme, par monstre
  taught: string[]; // leçons déjà proposées ou finies : un type d'arme, ou « vu »
  gold: number; // écus (monnaie.ts)
  meal: string | null; // repas pris à la taverne, pour la prochaine chasse (repas.ts)
  food: Bag; // viandes (vivres.ts)
  grocery: Bag; // légumes et épices
  orders: Orders; // ses commandes au panneau (primes.ts)
}
/** Ce qu'une page d'une version d'avant n'envoie pas : le serveur garde alors ce qu'il avait. */
export const LATER = ['xp', 'kills', 'best', 'dry', 'taught', 'gold', 'meal', 'food', 'grocery', 'orders'] as const;
/** Un emplacement du chasseur. */
export type Place = 'arme' | Slot | Trinket;
export const placeOf = (id: string): Place => (Object.hasOwn(ARMS, id) ? 'arme' : Object.hasOwn(CHARMS, id) ? CHARMS[id].place : PIECES[id].slot);
/** Son prix en écus ; 0 : on l'a dès le départ. */
export function priceOf(id: string): number {
  if (!costOf(id)) return 0;
  if (Object.hasOwn(ARMS, id)) return ARM_PRICE[ARMS[id].level - 1];
  const [level, share] = Object.hasOwn(PIECES, id) ? [SETS[PIECES[id].set].level, PIECE_SHARE] : [CHARMS[id].level, CHARM_SHARE];
  return Math.round((ARM_PRICE[level - 1] * share) / 5) * 5;
}
/** Son prix en matériaux ; null : on l'a dès le départ ; undefined : inconnu. */
export const costOf = (id: string): Bag | null | undefined => (Object.hasOwn(ARMS, id) ? ARMS[id].cost : Object.hasOwn(PIECES, id) ? PIECES[id].cost : Object.hasOwn(CHARMS, id) ? CHARMS[id].cost : undefined);
export const owns = (s: Save, id: string): boolean => costOf(id) === null || s.made.includes(id);
/** Un de ses matériaux vient d'un monstre qui n'existe pas encore : personne ne peut la fabriquer. */
export const comingSoon = (id: string): boolean => Object.keys(costOf(id) ?? {}).some((m) => MATERIALS[m].soon);
export const canMake = (s: Save, id: string): boolean => !owns(s, id) && s.gold >= priceOf(id) && Object.entries(costOf(id)!).every(([m, n]) => (s.bag[m] ?? 0) >= n);
/** Fabrique et enfile. Rend la même sauvegarde si ce n'est pas possible. */
export function make(s: Save, id: string): Save {
  if (!canMake(s, id)) return s;
  const bag = { ...s.bag };
  for (const [m, n] of Object.entries(costOf(id)!)) if (!(bag[m] -= n)) delete bag[m];
  return wear({ ...s, bag, gold: s.gold - priceOf(id), made: [...s.made, id] }, id);
}
/** Commande un repas, qui remplace celui qu'on avait. Rend la même sauvegarde si ce n'est pas possible. */
export const order = (s: Save, id: string): Save => (s.meal === id || s.gold < MEALS[id].price ? s : { ...s, gold: s.gold - MEALS[id].price, meal: id });
/** Tous ses vivres. */
export const larder = (s: Save): Bag => ({ ...s.food, ...s.grocery });
/** Achète un légume ou une épice. Rend la même sauvegarde si ce n'est pas possible. */
export function buy(s: Save, id: string): Save {
  const { price } = FOODS[id];
  return !price || s.gold < price || (s.grocery[id] ?? 0) >= MOST ? s : { ...s, gold: s.gold - price, grocery: addLoot(s.grocery, { [id]: 1 }) };
}
/** Cuisine un plat, qui remplace le repas qu'on avait. Rend la même sauvegarde s'il manque quelque chose, ou si c'est déjà ce repas. */
export function cook(s: Save, viande: string, legume: string, epice: string): Save {
  const meal = dishId(viande, legume, epice);
  if (!mealOf(meal) || s.meal === meal || !s.food[viande] || !s.grocery[legume] || !s.grocery[epice]) return s;
  const less = (from: Bag, ...ids: string[]) => { const rest = { ...from }; for (const id of ids) if (!(rest[id] -= 1)) delete rest[id]; return rest; };
  return { ...s, meal, food: less(s.food, viande), grocery: less(s.grocery, legume, epice) };
}
export const wear = (s: Save, id: string): Save => (!owns(s, id) ? s : placeOf(id) === 'arme' ? { ...s, weapon: id } : { ...s, worn: { ...s.worn, [placeOf(id)]: id } });
/** Retire un accessoire. Une arme ou une pièce d'armure ne s'enlève pas : elle se remplace. */
export function takeOff(s: Save, place: Trinket): Save { const worn = { ...s.worn }; delete worn[place]; return { ...s, worn }; }
/** L'armure qu'on peut montrer aux autres : ce qui n'existe pas devient du cuir. */
export function armorOf(from: unknown): Worn {
  const worn = { ...LEATHER };
  for (const slot of SLOTS) { const id = Object(from)[slot]; if (typeof id === 'string' && Object.hasOwn(PIECES, id) && PIECES[id].slot === slot) worn[slot] = id; }
  return worn;
}

/** Texte à garder dans le navigateur. `v` : version du format, pour pouvoir le changer sans rien perdre. */
export const writeSave = (s: Save): string => JSON.stringify({ v: 1, ...s });
/** Ce qui est illisible ou inconnu est ignoré : une sauvegarde abîmée ne doit jamais empêcher de jouer. */
export function readSave(text: string | null): Save {
  let saved: Record<string, unknown> = {};
  try { saved = Object(JSON.parse(text ?? '')); } catch { /* rien de lisible */ }
  const stock = (from: unknown, known: object): Bag => Object.fromEntries(Object.entries(Object(from)).filter((x): x is [string, number] => Object.hasOwn(known, x[0]) && Number.isInteger(x[1]) && (x[1] as number) > 0).map(([id, n]) => [id, Math.min(MOST, n)]));
  const bag = stock(saved.bag, MATERIALS);
  const pick = (...kinds: Parameters<typeof ofKind>[0][]) => Object.fromEntries(kinds.flatMap(ofKind).map((id) => [id, 1]));
  const made = [...new Set(Array.isArray(saved.made) ? saved.made : [])].filter((id): id is string => typeof id === 'string' && Boolean(costOf(id)));
  const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0;
  const byFoe = (from: unknown, most: number) => Object.fromEntries(Object.entries(Object(from)).filter((x): x is [string, number] => Object.hasOwn(BOSSES, x[0]) && whole(x[1])).map(([id, n]) => [id, Math.min(most, n)]));
  const s: Save = {
    bag, made, worn: { ...LEATHER }, weapon: 'epee',
    xp: whole(saved.xp) || saved.xp === 0 ? Math.min(MOST_XP, saved.xp as number) : xpFor([...Object.keys(bag), ...made.flatMap((id) => Object.keys(costOf(id)!))]),
    kills: byFoe(saved.kills, MOST), best: byFoe(saved.best, 86_400_000), dry: byFoe(saved.dry, MOST),
    taught: [...new Set(Array.isArray(saved.taught) ? saved.taught : [])].filter((x): x is string => typeof x === 'string' && x.length < 12).slice(0, 12),
    gold: START_GOLD, meal: typeof saved.meal === 'string' && mealOf(saved.meal) ? saved.meal : null,
    food: stock(saved.food, pick('viande')), grocery: stock(saved.grocery, pick('legume', 'epice')), orders: readOrders(saved.orders),
  };
  // Une sauvegarde d'avant les écus : la prime de chaque victoire déjà comptée.
  s.gold = Math.min(MOST_GOLD, whole(saved.gold) || saved.gold === 0 ? saved.gold as number : START_GOLD + Object.entries(s.kills).reduce((sum, [id, n]) => sum + n * PAY[BOSSES[id].rank - 1], 0));
  if (typeof saved.weapon === 'string' && Object.hasOwn(ARMS, saved.weapon) && owns(s, saved.weapon)) s.weapon = saved.weapon;
  for (const place of [...SLOTS, ...TRINKETS]) {
    const id = Object(saved.worn)[place];
    if (typeof id === 'string' && owns(s, id) && placeOf(id) === place) s.worn[place] = id;
  }
  return s;
}

/** Deux appareils ont avancé depuis `base` : on garde les gains des deux. Ce que j'ai changé moi (armure, arme) l'emporte. */
export function merge(base: Save, mine: Save, theirs: Save): Save {
  const both = (key: 'bag' | 'kills' | 'food' | 'grocery'): Bag => {
    const sum: Bag = {};
    for (const id of Object.keys({ ...mine[key], ...theirs[key] })) {
      const n = Math.min(MOST, (theirs[key][id] ?? 0) + (mine[key][id] ?? 0) - (base[key][id] ?? 0));
      if (n > 0) sum[id] = n;
    }
    return sum;
  };
  const best = { ...theirs.best };
  for (const [id, ms] of Object.entries(mine.best)) best[id] = Math.min(ms, best[id] ?? ms);
  const dry = { ...theirs.dry };
  for (const id of Object.keys({ ...base.dry, ...mine.dry })) if (mine.dry[id] !== base.dry[id]) { if (mine.dry[id]) dry[id] = mine.dry[id]; else delete dry[id]; }
  const worn = { ...theirs.worn };
  for (const slot of SLOTS) if (mine.worn[slot] !== base.worn[slot]) worn[slot] = mine.worn[slot];
  for (const t of TRINKETS) if (mine.worn[t] !== base.worn[t]) { if (mine.worn[t]) worn[t] = mine.worn[t]; else delete worn[t]; }
  return {
    bag: both('bag'), made: [...new Set([...theirs.made, ...mine.made])], worn, weapon: mine.weapon !== base.weapon ? mine.weapon : theirs.weapon,
    xp: Math.max(0, Math.min(MOST_XP, theirs.xp + mine.xp - base.xp)), kills: both('kills'), best, dry, taught: [...new Set([...theirs.taught, ...mine.taught])],
    gold: Math.max(0, Math.min(MOST_GOLD, theirs.gold + mine.gold - base.gold)), meal: mine.meal !== base.meal ? mine.meal : theirs.meal, food: both('food'), grocery: both('grocery'),
    orders: mergeOrders(base.orders, mine.orders, theirs.orders),
  };
}

/** Mêmes contenus, quel que soit l'ordre dans lequel on les a gagnés. */
export function same(a: Save, b: Save): boolean {
  const sorted = (table: Bag) => Object.entries(table).sort(([x], [y]) => (x < y ? -1 : 1));
  const flat = (s: Save) => JSON.stringify([sorted(s.bag), [...s.made].sort(), [...SLOTS, ...TRINKETS].map((place) => s.worn[place]), s.weapon, s.xp, sorted(s.kills), sorted(s.best), sorted(s.dry), [...s.taught].sort(), s.gold, s.meal, sorted(s.food), sorted(s.grocery), [s.orders.day, s.orders.list, s.orders.done, s.orders.swaps]]);
  return flat(a) === flat(b);
}
