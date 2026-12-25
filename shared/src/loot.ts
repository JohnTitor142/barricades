// Le butin, la fabrication et ce qu'on porte. PUR : pas de hasard, pas d'accès au navigateur (la page lit et écrit le texte).
import { LEATHER, PIECES, type Worn } from './content/armor.ts';
import type { BossSheet } from './content/bosses.ts';
import { MATERIALS } from './content/materials.ts';
import { SLOTS } from './content/spells.ts';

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

/** Tout ce qu'un joueur possède. made : les pièces fabriquées. */
export interface Save { bag: Bag; made: string[]; worn: Worn }
export const owns = (s: Save, id: string): boolean => PIECES[id]?.cost === null || s.made.includes(id);
export const canMake = (s: Save, id: string): boolean => !owns(s, id) && Object.entries(PIECES[id].cost!).every(([m, n]) => (s.bag[m] ?? 0) >= n);
/** Fabrique et enfile. Rend la même sauvegarde si ce n'est pas possible. */
export function make(s: Save, id: string): Save {
  if (!canMake(s, id)) return s;
  const bag = { ...s.bag };
  for (const [m, n] of Object.entries(PIECES[id].cost!)) if (!(bag[m] -= n)) delete bag[m];
  return wear({ ...s, bag, made: [...s.made, id] }, id);
}
export const wear = (s: Save, id: string): Save => (owns(s, id) ? { ...s, worn: { ...s.worn, [PIECES[id].slot]: id } } : s);

/** Texte à garder dans le navigateur. `v` : version du format, pour pouvoir le changer sans rien perdre. */
export const writeSave = (s: Save): string => JSON.stringify({ v: 1, ...s });
/** Ce qui est illisible ou inconnu est ignoré : une sauvegarde abîmée ne doit jamais empêcher de jouer. */
export function readSave(text: string | null): Save {
  let saved: Record<string, unknown> = {};
  try { saved = Object(JSON.parse(text ?? '')); } catch { /* rien de lisible */ }
  const bag = Object.fromEntries(Object.entries(Object(saved.bag)).filter((x): x is [string, number] => Object.hasOwn(MATERIALS, x[0]) && Number.isInteger(x[1]) && (x[1] as number) > 0).map(([id, n]) => [id, Math.min(MOST, n)]));
  const made = [...new Set(Array.isArray(saved.made) ? saved.made : [])].filter((id): id is string => typeof id === 'string' && Object.hasOwn(PIECES, id) && PIECES[id].cost !== null);
  const s: Save = { bag, made, worn: { ...LEATHER } };
  for (const slot of SLOTS) {
    const id = Object(saved.worn)[slot];
    if (typeof id === 'string' && Object.hasOwn(PIECES, id) && PIECES[id].slot === slot && owns(s, id)) s.worn[slot] = id;
  }
  return s;
}
