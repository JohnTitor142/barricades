// Toutes les armes du jeu, par identifiant.
import { BOW } from './bow.ts';
import { GREATSWORD } from './greatsword.ts';
import { LANCE } from './lance.ts';
import { TWINBLADES } from './twinblades.ts';
import type { Weapon } from './weapon.ts';

export const WEAPONS: Record<string, Weapon> = { epee: GREATSWORD, lames: TWINBLADES, lance: LANCE, arc: BOW };
