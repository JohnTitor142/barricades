// Tous les monstres à fichier unique. Ajouter le sien ici, et dans client/src/maquette3d/monstres/index.ts.
import type { Monstre } from './base.ts';
import { CRAPAUD } from './crapaud.ts';
import { GRIFFON } from './griffon.ts';
import { MAMMOUTH } from './mammouth.ts';
import { MEDUSE } from './meduse.ts';
import { SCORPION } from './scorpion.ts';
import { TIGRE } from './tigre.ts';

export const MONSTRES: Monstre[] = [
  GRIFFON,
  MEDUSE,
  SCORPION,
  CRAPAUD,
  TIGRE,
  MAMMOUTH,
];
