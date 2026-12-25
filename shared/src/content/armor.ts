// Les pièces d'armure. Au départ, du cuir : de petits bonus, aucun sort. Une pièce de monstre remplace le bonus par son sort.
import { SLOTS, SPELLS, type Slot } from './spells.ts';

/** Ce que l'équipement porté change au chasseur. */
export interface Kit {
  stamina: number; // endurance maximale
  taken: number; // part des dégâts reçus (1 = tous)
  speed: number; // vitesse de marche et de course
  spells: Slot[]; // sorts disponibles
  power: number; // force de l'arme en main (arsenal.ts) : multiplie ses dégâts
}
export const BARE: Kit = { stamina: 80, taken: 1, speed: 1, spells: [], power: 1 };

export interface Piece {
  slot: Slot;
  name: string;
  help: string;
  cost: Record<string, number> | null; // matériaux ; null : on l'a dès le départ
  gives: (k: Kit) => void;
}
const spell = (slot: Slot) => ({ slot, help: `${SPELLS[slot].name} : ${SPELLS[slot].help}`, gives: (k: Kit) => { k.spells.push(slot); } });

export const PIECES: Record<string, Piece> = {
  cuir_casque: { slot: 'casque', name: 'Capuche de cuir', help: '+10 d’endurance.', cost: null, gives: (k) => { k.stamina += 10; } },
  vouivre_casque: { ...spell('casque'), name: 'Heaume à cornes', cost: { corne: 2, ecaille: 2 } },
  cuir_plastron: { slot: 'plastron', name: 'Veste de cuir', help: '−10 % de dégâts reçus.', cost: null, gives: (k) => { k.taken *= 0.9; } },
  vouivre_plastron: { ...spell('plastron'), name: 'Cuirasse d’écailles', cost: { ecaille: 4, aiguillon: 1, cuir: 2 } },
  cuir_bottes: { slot: 'bottes', name: 'Bottes de cuir', help: '+5 % de vitesse.', cost: null, gives: (k) => { k.speed *= 1.05; } },
  vouivre_bottes: { ...spell('bottes'), name: 'Grèves ailées', cost: { membrane: 2, cuir: 2 } },
};
export type Worn = Record<Slot, string>;
export const LEATHER: Worn = { casque: 'cuir_casque', plastron: 'cuir_plastron', bottes: 'cuir_bottes' };

export function kitOf(worn: Worn, power = 1): Kit {
  const kit = { ...BARE, spells: [], power };
  for (const slot of SLOTS) PIECES[worn[slot]].gives(kit);
  return kit;
}
