// Les monstres à fichier unique. Leur modèle n'est téléchargé qu'au moment où on les choisit.
import { MONSTRES } from '../../../../shared/src/content/monstres/index.ts';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { type Foe, dress } from '../foes.ts';
import type { Bete } from './gestes.ts';
import { astre } from './astre.ts';
import { basilic } from './basilic.ts';
import { cerbere } from './cerbere.ts';
import { cocatrix } from './cocatrix.ts';
import { crapaud } from './crapaud.ts';
import { cyclope } from './cyclope.ts';
import { golem } from './golem.ts';
import { griffon } from './griffon.ts';
import { hydre } from './hydre.ts';
import { karkinos } from './karkinos.ts';
import { long } from './long.ts';
import { mammouth } from './mammouth.ts';
import { mante } from './mante.ts';
import { meduse } from './meduse.ts';
import { minotaure } from './minotaure.ts';
import { phenix } from './phenix.ts';
import { salamandre } from './salamandre.ts';
import { scorpion } from './scorpion.ts';
import { spectre } from './spectre.ts';
import { strige } from './strige.ts';
import { tigre } from './tigre.ts';
import { tisseuse } from './tisseuse.ts';
import { tortue } from './tortue.ts';
import { treant } from './treant.ts';
import { ver } from './ver.ts';

export const BETES: Record<string, Bete> = {
  astre,
  basilic,
  cerbere,
  cocatrix,
  crapaud,
  cyclope,
  golem,
  griffon,
  hydre,
  karkinos,
  long,
  mammouth,
  mante,
  meduse,
  minotaure,
  phenix,
  salamandre,
  scorpion,
  spectre,
  strige,
  tigre,
  tisseuse,
  tortue,
  treant,
  ver,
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
  // Une plaie peut s'ouvrir sur toute zone frappée, même incassable : chacune doit savoir où la montrer. La tête va de soi.
  const zones = [...new Set([...bete.parts(model.scene, 1, () => false).map((p) => p.name), ...sheet.parts.map((p) => p.id), 'corps'])];
  const sores: typeof bete.sores = { ...(zones.includes('tête') && { tête: { name: 'tête', bones: ['head'] } }), ...bete.sores };
  const lacks = [...sheet.parts.map((p) => p.id).filter((p) => !bete.breaks[p]).map((p) => `cassure ${p}`), ...zones.filter((p) => !sores[p]).map((p) => `plaie ${p}`)];
  if (lacks.length) throw new Error(`${id} : il manque ${lacks.join(', ')}`);
  // Son de la cassure : celui de sa couche s'il existe, sinon celui des cornes (dur et sec). Un nom inconnu arrêterait le jeu.
  const breaks = Object.fromEntries(Object.entries(bete.breaks).map(([part, b]) => [part, { ...b, sound: b.sound ?? (['cornes', 'ailes', 'queue'].includes(b.layer) ? `casse_${b.layer}` : 'casse_cornes') }]));
  return { ...bete, breaks, sores, sheet, model, attacks: dress(sheet, looks) };
}
