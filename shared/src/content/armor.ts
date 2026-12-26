// L'armure : trois pièces par monstre. Chacune a une défense et un petit atout ; porter les trois du même monstre donne un bonus en plus.
// À partir de la Vouivre, chaque pièce donne aussi le sort de son emplacement (spells.ts). Au départ, du cuir : aucun sort.
import { SLOTS, SPELLS, type Slot } from './spells.ts';
import { TRINKETS, type Charms, CHARMS } from './trinkets.ts';

/** Ce que l'équipement porté change au chasseur. */
export interface Kit {
  stamina: number; // endurance maximale
  taken: number; // part des dégâts reçus (1 = tous)
  speed: number; // vitesse de marche et de course
  spells: Slot[]; // sorts disponibles
  power: number; // multiplie ses dégâts : arme en main (arsenal.ts), anneaux, armure
  recover: number; // multiplie la vitesse à laquelle l'endurance revient
  heal: number; // multiplie ce que rend une potion
  rest: number; // multiplie l'attente entre deux sorts
}
export const BARE: Kit = { stamina: 80, taken: 1, speed: 1, spells: [], power: 1, recover: 1, heal: 1, rest: 1 };

export interface Piece {
  slot: Slot;
  set: string; // panoplie : une clé de SETS
  name: string;
  help: string;
  defense: number; // points : 1 = 1 % de dégâts reçus en moins. Ils s'ajoutent d'une pièce à l'autre
  cost: Record<string, number> | null; // matériaux ; null : on l'a dès le départ
  gives: (k: Kit) => void;
}
export interface Panoply { name: string; level: number; help: string; gives: (k: Kit) => void } // help : le bonus des trois pièces ensemble

export const SETS: Record<string, Panoply> = {
  cuir: { name: 'Tenue de départ', level: 1, help: '', gives: () => {} },
  behemoth: { name: 'Armure du Béhémoth', level: 2, help: 'l’endurance revient 15 % plus vite', gives: (k) => { k.recover *= 1.15; } },
  vouivre: { name: 'Armure de la Vouivre', level: 3, help: 'les potions rendent 20 % de plus', gives: (k) => { k.heal *= 1.2; } },
  long: { name: 'Armure du Long', level: 4, help: '+6 % de vitesse', gives: (k) => { k.speed *= 1.06; } },
  astre: { name: 'Armure céleste', level: 5, help: '+6 % d’attaque', gives: (k) => { k.power *= 1.06; } },
};

type Row = Omit<Piece, 'slot' | 'set'>;
const spell = (slot: Slot) => `${SPELLS[slot].name} : ${SPELLS[slot].help}`;
const cast = (slot: Slot, extra = '', more: (k: Kit) => void = () => {}) => ({ help: extra ? `${extra} ${spell(slot)}` : spell(slot), gives: (k: Kit) => { k.spells.push(slot); more(k); } });
const tough = (n: number) => ({ help: `+${n} d’endurance.`, gives: (k: Kit) => { k.stamina += n; } });
const quick = (slot: Slot) => cast(slot, 'Tes sorts reviennent 8 % plus vite.', (k) => { k.rest *= 0.92; });
const fierce = (slot: Slot) => cast(slot, '+3 % d’attaque.', (k) => { k.power *= 1.03; });

const ROWS: Record<string, Record<Slot, Row>> = {
  cuir: {
    casque: { name: 'Capuche de cuir', defense: 0, cost: null, ...tough(10) },
    plastron: { name: 'Veste de cuir', defense: 10, cost: null, help: 'Simple et solide.', gives: () => {} },
    bottes: { name: 'Bottes de cuir', defense: 0, cost: null, help: '+5 % de vitesse.', gives: (k) => { k.speed *= 1.05; } },
  },
  behemoth: {
    casque: { name: 'Crâne du colosse', defense: 6, cost: { cuir: 3 }, ...tough(10) },
    plastron: { name: 'Carapace du colosse', defense: 12, cost: { cuir: 5, behemoth_gemme: 1 }, ...tough(10) },
    bottes: { name: 'Pattes du colosse', defense: 6, cost: { cuir: 3 }, ...tough(5) },
  },
  vouivre: {
    casque: { name: 'Heaume à cornes', defense: 4, cost: { corne: 2, ecaille: 2 }, ...cast('casque') },
    plastron: { name: 'Cuirasse d’écailles', defense: 9, cost: { ecaille: 4, aiguillon: 1, cuir: 2, vouivre_gemme: 1 }, ...cast('plastron') },
    bottes: { name: 'Grèves ailées', defense: 4, cost: { membrane: 2, cuir: 2 }, ...cast('bottes') },
  },
  long: {
    casque: { name: 'Coiffe du fleuve', defense: 6, cost: { jade: 3, perle: 1 }, ...quick('casque') },
    plastron: { name: 'Plastron de jade', defense: 13, cost: { jade: 6, perle: 1, long_gemme: 1 }, ...quick('plastron') },
    bottes: { name: 'Bottes du courant', defense: 6, cost: { jade: 4 }, ...quick('bottes') },
  },
  astre: {
    casque: { name: 'Couronne de nuit', defense: 8, cost: { eclat: 4, coeur: 1 }, ...fierce('casque') },
    plastron: { name: 'Cuirasse céleste', defense: 16, cost: { eclat: 7, coeur: 1, astre_gemme: 1 }, ...fierce('plastron') },
    bottes: { name: 'Pas de l’éclipse', defense: 8, cost: { eclat: 5 }, ...fierce('bottes') },
  },
};
export const PIECES: Record<string, Piece> = Object.fromEntries(Object.entries(ROWS).flatMap(([set, rows]) => SLOTS.map((slot) => [`${set}_${slot}`, { slot, set, ...rows[slot] }])));

export type Worn = Record<Slot, string>;
export const LEATHER: Worn = { casque: 'cuir_casque', plastron: 'cuir_plastron', bottes: 'cuir_bottes' };
/** Les trois pièces sont du même monstre : laquelle des panoplies ? */
export const fullSet = (worn: Worn): Panoply | null => (SLOTS.every((s) => PIECES[worn[s]].set === PIECES[worn.casque].set) ? SETS[PIECES[worn.casque].set] : null);
export const defenseOf = (worn: Worn): number => SLOTS.reduce((sum, slot) => sum + PIECES[worn[slot]].defense, 0);

export function kitOf(worn: Worn & Charms, power = 1): Kit {
  const kit: Kit = { ...BARE, spells: [], power, taken: 1 - defenseOf(worn) / 100 };
  for (const slot of SLOTS) PIECES[worn[slot]].gives(kit);
  fullSet(worn)?.gives(kit);
  for (const t of TRINKETS) { const id = worn[t]; if (id) CHARMS[id].gives(kit); }
  return kit;
}
