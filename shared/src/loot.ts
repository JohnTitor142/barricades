// Le butin, la fabrication et ce qu'on porte. PUR : pas de hasard, pas d'accès au navigateur (la page lit et écrit le texte).
import { LEATHER, PIECES, type Worn } from './content/armor.ts';
import type { BossSheet } from './content/bosses.ts';
import { MATERIALS } from './content/materials.ts';
import { SLOTS, type Slot } from './content/spells.ts';
import { ARMS } from './content/arsenal.ts';
import { CHARMS, type Charms, TRINKETS, type Trinket } from './content/trinkets.ts';

/** Combien de chaque matériau. */
export type Bag = Record<string, number>;
const MOST = 999;

export function addLoot(bag: Bag, loot: Bag): Bag {
  const sum = { ...bag };
  for (const [id, n] of Object.entries(loot)) sum[id] = Math.min(MOST, (sum[id] ?? 0) + n);
  return sum;
}

/** Ce qu'on gagne maintenant : les parties cassées pas encore payées, et le trophée s'il est mort. `paid` retient ce qui est payé. */
export function claim(sheet: BossSheet, broken: (part: string) => boolean, dead: boolean, paid: Set<string>): Bag {
  let loot: Bag = {};
  const pay = (key: string, gives: Bag) => { if (!paid.has(key)) { paid.add(key); loot = addLoot(loot, gives); } };
  for (const p of sheet.parts) if (broken(p.id)) pay(p.id, p.gives);
  if (dead) pay('trophée', sheet.trophy);
  return loot;
}

/** Tout ce qu'un joueur possède. made : tout ce qu'il a fabriqué ; worn : armure, et accessoires s'il en porte ; weapon : l'arme en main (arsenal.ts). */
export interface Save { bag: Bag; made: string[]; worn: Worn & Charms; weapon: string }
/** Un emplacement du chasseur. */
export type Place = 'arme' | Slot | Trinket;
export const placeOf = (id: string): Place => (Object.hasOwn(ARMS, id) ? 'arme' : Object.hasOwn(CHARMS, id) ? CHARMS[id].place : PIECES[id].slot);
/** Son prix en matériaux ; null : on l'a dès le départ ; undefined : inconnu. */
export const costOf = (id: string): Bag | null | undefined => (Object.hasOwn(ARMS, id) ? ARMS[id].cost : Object.hasOwn(PIECES, id) ? PIECES[id].cost : Object.hasOwn(CHARMS, id) ? CHARMS[id].cost : undefined);
export const owns = (s: Save, id: string): boolean => costOf(id) === null || s.made.includes(id);
/** Un de ses matériaux vient d'un monstre qui n'existe pas encore : personne ne peut la fabriquer. */
export const comingSoon = (id: string): boolean => Object.keys(costOf(id) ?? {}).some((m) => MATERIALS[m].soon);
export const canMake = (s: Save, id: string): boolean => !owns(s, id) && Object.entries(costOf(id)!).every(([m, n]) => (s.bag[m] ?? 0) >= n);
/** Fabrique et enfile. Rend la même sauvegarde si ce n'est pas possible. */
export function make(s: Save, id: string): Save {
  if (!canMake(s, id)) return s;
  const bag = { ...s.bag };
  for (const [m, n] of Object.entries(costOf(id)!)) if (!(bag[m] -= n)) delete bag[m];
  return wear({ ...s, bag, made: [...s.made, id] }, id);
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
  const bag = Object.fromEntries(Object.entries(Object(saved.bag)).filter((x): x is [string, number] => Object.hasOwn(MATERIALS, x[0]) && Number.isInteger(x[1]) && (x[1] as number) > 0).map(([id, n]) => [id, Math.min(MOST, n)]));
  const made = [...new Set(Array.isArray(saved.made) ? saved.made : [])].filter((id): id is string => typeof id === 'string' && Boolean(costOf(id)));
  const s: Save = { bag, made, worn: { ...LEATHER }, weapon: 'epee' };
  if (typeof saved.weapon === 'string' && Object.hasOwn(ARMS, saved.weapon) && owns(s, saved.weapon)) s.weapon = saved.weapon;
  for (const place of [...SLOTS, ...TRINKETS]) {
    const id = Object(saved.worn)[place];
    if (typeof id === 'string' && owns(s, id) && placeOf(id) === place) s.worn[place] = id;
  }
  return s;
}

/** Deux appareils ont avancé depuis `base` : on garde les gains des deux. Ce que j'ai changé moi (armure, arme) l'emporte. */
export function merge(base: Save, mine: Save, theirs: Save): Save {
  const bag: Bag = {};
  for (const id of Object.keys({ ...mine.bag, ...theirs.bag })) {
    const n = Math.min(MOST, (theirs.bag[id] ?? 0) + (mine.bag[id] ?? 0) - (base.bag[id] ?? 0));
    if (n > 0) bag[id] = n;
  }
  const worn = { ...theirs.worn };
  for (const slot of SLOTS) if (mine.worn[slot] !== base.worn[slot]) worn[slot] = mine.worn[slot];
  for (const t of TRINKETS) if (mine.worn[t] !== base.worn[t]) { if (mine.worn[t]) worn[t] = mine.worn[t]; else delete worn[t]; }
  return { bag, made: [...new Set([...theirs.made, ...mine.made])], worn, weapon: mine.weapon !== base.weapon ? mine.weapon : theirs.weapon };
}

/** Mêmes contenus, quel que soit l'ordre dans lequel on les a gagnés. */
export function same(a: Save, b: Save): boolean {
  const flat = (s: Save) => JSON.stringify([Object.entries(s.bag).sort(([x], [y]) => (x < y ? -1 : 1)), [...s.made].sort(), [...SLOTS, ...TRINKETS].map((place) => s.worn[place]), s.weapon]);
  return flat(a) === flat(b);
}
