// Tous les monstres à fichier unique. Ajouter le sien ici, et dans client/src/maquette3d/monstres/index.ts.
import type { Monstre } from './base.ts';
import { BASILIC } from './basilic.ts';
import { COCATRIX } from './cocatrix.ts';
import { GRIFFON } from './griffon.ts';
import { MEDUSE } from './meduse.ts';
import { SCORPION } from './scorpion.ts';

export const MONSTRES: Monstre[] = [
  BASILIC,
  COCATRIX,
  GRIFFON,
  MEDUSE,
  SCORPION,
];
