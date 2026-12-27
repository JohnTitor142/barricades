// Enduits de l'arc : ce que portent les flèches du carquois. On les choisit en rechargeant ; un carquois enduit coûte une dose de la réserve.
import type { Ailment } from './elements.ts';
import type { ArrowSheet } from './weapon.ts';

export type Coat = 'simple' | 'puissance' | 'perforant' | 'proche' | 'poison' | 'paralysie';
export interface CoatSheet {
  name: string;
  short: string; // sur la roue
  color: string;
  help: string;
  power?: number; // dégâts multipliés d'autant
  pierce?: number; // touches en plus, en traversant ; une flèche qui ne traversait pas y perd en force (`thin`)
  thin?: number;
  best?: [number, number]; // autre bonne distance…
  sweet?: number; // …où elle vaut d'autant plus
  afflicts?: Ailment;
  dose?: number; // altération déposée par un tir bandé au niveau 2 (unité : elements.ts, AILMENT_RULES)
}
export const COATS: Record<Coat, CoatSheet> = {
  simple: { name: 'Flèches simples', short: 'Simples', color: '#e8dcc0', help: 'sans enduit, toujours disponibles' },
  puissance: { name: 'Enduit de puissance', short: 'Puissance', color: '#ff6a4a', help: '+25 % de dégâts', power: 1.25 },
  perforant: { name: 'Enduit perforant', short: 'Perforant', color: '#ffc93a', help: 'jusqu’à 3 touches en traversant : pour les corps longs', pierce: 2, thin: 0.6 },
  proche: { name: 'Enduit de contact', short: 'Contact', color: '#7fe08a', help: 'forte de près (0 à 10 m), faible de loin', best: [0, 10], sweet: 1.3 },
  poison: { name: 'Enduit de poison', short: 'Poison', color: '#b05cff', help: 's’accumule, puis ronge le monstre', afflicts: 'poison', dose: 25 },
  paralysie: { name: 'Enduit paralysant', short: 'Paralysie', color: '#8fb4ff', help: 's’accumule, puis fige le monstre', afflicts: 'paralysie', dose: 25 },
};
export const COAT_IDS = Object.keys(COATS) as Coat[];

/** La fiche d'une flèche ordinaire, enduite. */
export function coated(sheet: ArrowSheet, coat: Coat): ArrowSheet {
  const { pierce = 0, best, sweet = 1 } = COATS[coat];
  return coat === 'simple' ? sheet : { ...sheet, pierce: sheet.pierce + pierce, best: best ?? sheet.best, sweet: sheet.sweet * sweet };
}
/** Dégâts d'une touche, enduite ou non. */
export const coatPower = (sheet: ArrowSheet, coat: Coat): number => (COATS[coat].power ?? 1) * (sheet.pierce > 1 ? 1 : COATS[coat].thin ?? 1);
/** Balise, baliste et Rupture ne viennent pas du carquois : ni enduit, ni flèche en moins. */
export const fromQuiver = (sheet: ArrowSheet): boolean => !sheet.marks && !sheet.bore && !sheet.bursts;
