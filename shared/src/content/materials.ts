// Les matériaux que laissent les monstres. Ce que chacun donne est dans sa fiche (bosses.ts) ; les règles sont dans loot.ts.
import { MONSTRES } from './monstres/index.ts';

/** from : comment l'obtenir, en clair. soon : son monstre n'est pas encore dans le jeu, personne ne peut en avoir. */
export interface Material { name: string; from: string; soon?: true; look?: MaterialLook }
/** Son image : une forme de tools/blender/formes.py teintée aux couleurs du monstre. */
export interface MaterialLook { shape: Shape; tint: string; rank: number }
export type Shape = 'corne' | 'croc' | 'griffe' | 'aile' | 'plume' | 'ecaille' | 'carapace' | 'queue' | 'dard' | 'pince' | 'fourrure' | 'pierre' | 'cristal' | 'oeil' | 'poche' | 'racine' | 'soie' | 'os' | 'noyau' | 'gemme';

export const MATERIALS: Record<string, Material> = {
  ...Object.assign({}, ...MONSTRES.map((m) => m.materials)),
  corne: { name: 'Corne de Vouivre', from: 'Casse ses cornes' },
  membrane: { name: 'Membrane d’aile', from: 'Casse ses ailes' },
  aiguillon: { name: 'Aiguillon de Vouivre', from: 'Tranche sa queue' },
  ecaille: { name: 'Écaille de Vouivre', from: 'Terrasse la Vouivre' },
  cuir: { name: 'Cuir de colosse', from: 'Terrasse le Minotaure' },
  vouivre_gemme: { name: 'Rubis de Vouivre', from: 'Dépèce la Vouivre (rare)', look: { shape: 'gemme', tint: '#e8322c', rank: 4 } },
  behemoth_gemme: { name: 'Topaze du colosse', from: 'Dépèce le Minotaure (rare)', look: { shape: 'gemme', tint: '#dca23c', rank: 3 } },
};
/** Sa gemme : le matériau le plus rare de chaque monstre, qu'on ne trouve qu'en le dépeçant. */
export const gemOf = (foe: string): string => `${foe}_gemme`;
