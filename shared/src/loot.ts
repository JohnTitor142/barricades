// Le butin. PUR : pas de hasard, pas d'accès au navigateur (la page lit et écrit le texte de sauvegarde).
import type { BossSheet } from './content/bosses.ts';
import { MATERIALS } from './content/materials.ts';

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

/** Texte à garder dans le navigateur. `v` : version du format, pour pouvoir le changer sans perdre les sacs. */
export const writeBag = (bag: Bag): string => JSON.stringify({ v: 1, bag });
/** Ce qui est illisible ou inconnu est ignoré : un sac abîmé ne doit jamais empêcher de jouer. */
export function readBag(text: string | null): Bag {
  let saved: unknown;
  try { saved = JSON.parse(text ?? '')?.bag; } catch { return {}; }
  if (!saved || typeof saved !== 'object') return {};
  return Object.fromEntries(Object.entries(saved).filter(([id, n]) => Object.hasOwn(MATERIALS, id) && Number.isInteger(n) && n > 0).map(([id, n]) => [id, Math.min(MOST, n)]));
}
