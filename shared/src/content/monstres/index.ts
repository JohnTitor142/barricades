// Tous les monstres à fichier unique. Ajouter le sien ici, et dans client/src/maquette3d/monstres/index.ts.
import type { Monstre } from './base.ts';
import { GOLEM } from './golem.ts';
import { GRIFFON } from './griffon.ts';
import { MEDUSE } from './meduse.ts';
import { MINOTAURE } from './minotaure.ts';
import { SCORPION } from './scorpion.ts';
import { TREANT } from './treant.ts';

export const MONSTRES: Monstre[] = [
  GOLEM,
  GRIFFON,
  MEDUSE,
  MINOTAURE,
  SCORPION,
  TREANT,
];
