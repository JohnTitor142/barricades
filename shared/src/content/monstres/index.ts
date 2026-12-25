// Tous les monstres à fichier unique. Ajouter le sien ici, et dans client/src/maquette3d/monstres/index.ts.
import type { Monstre } from './base.ts';
import { GRIFFON } from './griffon.ts';
import { KARKINOS } from './karkinos.ts';
import { MEDUSE } from './meduse.ts';
import { SCORPION } from './scorpion.ts';
import { TISSEUSE } from './tisseuse.ts';

export const MONSTRES: Monstre[] = [
  GRIFFON,
  KARKINOS,
  MEDUSE,
  SCORPION,
  TISSEUSE,
];
