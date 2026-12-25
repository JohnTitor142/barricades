// Tous les monstres à fichier unique. Ajouter le sien ici, et dans client/src/maquette3d/monstres/index.ts.
import type { Monstre } from './base.ts';
import { ASTRE } from './astre.ts';
import { BASILIC } from './basilic.ts';
import { COCATRIX } from './cocatrix.ts';
import { GRIFFON } from './griffon.ts';
import { LONG } from './long.ts';
import { MEDUSE } from './meduse.ts';
import { SCORPION } from './scorpion.ts';

export const MONSTRES: Monstre[] = [
  ASTRE,
  BASILIC,
  COCATRIX,
  GRIFFON,
  LONG,
  MEDUSE,
  SCORPION,
];
