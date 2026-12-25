// Les monstres à fichier unique. Leur modèle n'est téléchargé qu'au moment où on les choisit.
import { MONSTRES } from '../../../../shared/src/content/monstres/index.ts';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { type Foe, dress } from '../foes.ts';
import type { Bete } from './gestes.ts';
import { griffon } from './griffon.ts';
import { meduse } from './meduse.ts';
import { scorpion } from './scorpion.ts';
import { strige } from './strige.ts';
import { spectre } from './spectre.ts';
import { tortue } from './tortue.ts';
import { phenix } from './phenix.ts';

export const BETES: Record<string, Bete> = {
  griffon,
  meduse,
  scorpion,
  strige,
  spectre,
  tortue,
  phenix,
};

const files = import.meta.glob<string>('../assets/monstres/*.glb', { query: '?gz', import: 'default' });
export const modelOf = (id: string): Promise<string> => {
  const file = files[`../assets/monstres/${id}.glb`];
  if (!file) throw new Error(`modèle absent : ${id}`);
  return file();
};

/** Réunit la fiche, l'apparence et le modèle ; refuse un monstre incomplet. */
export function foeOf(id: string, model: GLTF): Foe {
  const { sheet } = MONSTRES.find((m) => m.sheet.id === id)!;
  const { looks, ...bete } = BETES[id];
  const lacks = [...sheet.parts.map((p) => p.id).filter((p) => !bete.breaks[p]).map((p) => `cassure ${p}`), ...[...sheet.parts.map((p) => p.id), 'corps'].filter((p) => !bete.sores[p]).map((p) => `plaie ${p}`)];
  if (lacks.length) throw new Error(`${id} : il manque ${lacks.join(', ')}`);
  return { ...bete, sheet, model, attacks: dress(sheet, looks) };
}
