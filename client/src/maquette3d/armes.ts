// Ce que porte le modèle d'un chasseur : son arme et ses trois pièces d'armure. Chaque modèle n'a qu'un seul maillage : on le découpe
// une fois par endroit du corps, puis on accroche n'importe quelle pièce aux mêmes os. Niveau 1 : les morceaux d'origine de chaque
// chasseur ; les autres viennent de tools/blender/armes.py et armures.py.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ARMS } from '../../../shared/src/content/arsenal.ts';
import type { Worn } from '../../../shared/src/content/armor.ts';
import { SLOTS, type Slot } from '../../../shared/src/content/spells.ts';

type Spot = 'arme' | Slot;
/** Os de chaque endroit. La corde et la flèche de l'arc n'y sont pas : elles vont avec tous les arcs. */
const BONES: Record<string, Spot> = Object.fromEntries((Object.entries({
  arme: ['sword', 'blade_R', 'blade_L', 'lance', 'shield', 'bow'], casque: ['head'], plastron: ['chest', 'upperarm_L', 'upperarm_R'], bottes: ['shin_L', 'shin_R', 'foot_L', 'foot_R'],
}) as [Spot, string[]][]).flatMap(([spot, names]) => names.map((name) => [name, spot])));
const BACK = -0.2; // ce qui pend plus loin que ça derrière le torse (carquois, cape) reste, quel que soit le plastron
interface Part { geometry: THREE.BufferGeometry; material: THREE.Material; bones?: string }
/** Les morceaux de chaque arme et pièce, par identifiant. Ceux de niveau 1 sont propres à un chasseur : « epee:casque ». */
export type Wardrobe = Record<string, Part[]>;
export interface Look { weapon: string; worn: Worn }
export const keyOf = (l: Look): string => [l.weapon, ...SLOTS.map((s) => l.worn[s])].join(' ');

/** Découpe un chasseur : range ses morceaux d'origine, et ne lui laisse que ce qui ne se change pas. */
function cutUp(root: THREE.Object3D, kind: string, wardrobe: Wardrobe): void {
  for (const spot of ['arme', ...SLOTS]) wardrobe[`${kind}:${spot}`] = [];
  root.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    const { geometry, skeleton } = o;
    const [at, bones, weights, index] = [geometry.getAttribute('position'), geometry.getAttribute('skinIndex'), geometry.getAttribute('skinWeight'), geometry.index!];
    const spotOf = (i: number): Spot | undefined => {
      let best = 0;
      for (let k = 1; k < 4; k++) if (weights.getComponent(i, k) > weights.getComponent(i, best)) best = k;
      const spot = BONES[skeleton.bones[bones.getComponent(i, best)].name];
      return spot === 'plastron' && at.getZ(i) < BACK ? undefined : spot;
    };
    const lists: Record<string, number[]> = { reste: [] };
    for (let i = 0; i < index.count; i += 3) {
      const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      const [a, b, c] = triangle.map(spotOf);
      (lists[a && a === b && b === c ? a : 'reste'] ??= []).push(...triangle);
    }
    const pick = (list: number[]) => { const g = new THREE.BufferGeometry(); for (const name of Object.keys(geometry.attributes)) g.setAttribute(name, geometry.getAttribute(name)); return g.setIndex(list); };
    for (const [spot, list] of Object.entries(lists)) if (spot !== 'reste') wardrobe[`${kind}:${spot}`].push({ geometry: pick(list), material: o.material as THREE.Material });
    o.geometry = pick(lists.reste);
  });
}

const skeletonOf = (root: THREE.Object3D): THREE.SkinnedMesh => {
  let found: THREE.SkinnedMesh | undefined;
  root.traverse((o) => { if (o instanceof THREE.SkinnedMesh) found ??= o; });
  return found!;
};

/** Tout ce qui se porte. Modifie les modèles : ils sont incomplets jusqu'à `wear`. */
export function readWardrobe(hunters: Record<string, THREE.Object3D>, extras: THREE.Object3D[]): Wardrobe {
  const wardrobe: Wardrobe = {};
  for (const [kind, root] of Object.entries(hunters)) cutUp(root, kind, wardrobe);
  for (const extra of extras) extra.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const [id, bone] = (o.name.includes('__') ? o.name : o.parent!.name).replace(/_\d+$/, '').split('__'); // une matière de plus : three.js ajoute un numéro
    const material = o.material as THREE.Material;
    material.name = material.name.replace(/\.\d+$/, '');
    (wardrobe[id] ??= []).push({ geometry: o.geometry, material, bones: bone });
  });
  for (const id of Object.keys(ARMS)) if (!wardrobe[id] && ARMS[id].level > 1) throw new Error(`arme sans modèle : ${id}`);
  return wardrobe;
}

/** Attachée tout entière à un seul os de ce squelette. */
function pinned({ geometry, bones }: Part, skeleton: THREE.Skeleton): THREE.BufferGeometry {
  const at = skeleton.bones.findIndex((b) => b.name === bones);
  if (at < 0) throw new Error(`os absent : ${bones}`);
  const n = geometry.getAttribute('position').count;
  const g = new THREE.BufferGeometry().setIndex(geometry.index);
  for (const name of ['position', 'normal']) g.setAttribute(name, geometry.getAttribute(name));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(4 * n).map((_, i) => (i % 4 ? 0 : at)), 4));
  return g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(4 * n).map((_, i) => (i % 4 ? 0 : 1)), 4));
}
/** Une seule forme par matière, pour dessiner en moins d'ordres. L'ordre des os change d'un chasseur à l'autre : une version pour chacun. */
const fits = new Map<string, Part[]>();
function fitted(kind: string, id: string, parts: Part[], skeleton: THREE.Skeleton): Part[] {
  if (!parts.every((p) => p.bones)) return parts; // un morceau d'origine : déjà attaché
  const key = `${kind} ${id}`;
  let found = fits.get(key);
  if (!found) {
    const names = [...new Set(parts.map((p) => p.material.name))];
    found = names.map((name) => parts.filter((p) => p.material.name === name)).map((same) => ({ geometry: mergeGeometries(same.map((p) => pinned(p, skeleton))), material: same[0].material }));
    fits.set(key, found);
  }
  return found;
}

/** Les morceaux de ce que montre `id` à cet endroit, sur ce type de chasseur. */
export function partsOf(wardrobe: Wardrobe, kind: string, spot: Spot, id: string): Part[] {
  const own = spot === 'arme' ? id === kind : id.startsWith('cuir_');
  const parts = wardrobe[own ? `${kind}:${spot}` : id];
  if (!parts) throw new Error(`pièce sans modèle : ${id}`);
  return parts;
}

/** Habille un chasseur. Ne touche qu'à ce qui change, et le rend. Chacun a ses propres matières : l'arme chauffe avec sa charge. */
export function wear(root: THREE.Object3D, wardrobe: Wardrobe, look: Look): THREE.Object3D[] {
  const body = skeletonOf(root);
  const { kind } = ARMS[look.weapon];
  const fresh: THREE.Object3D[] = [];
  for (const spot of ['arme', ...SLOTS] as Spot[]) {
    const id = spot === 'arme' ? look.weapon : look.worn[spot];
    const before = root.getObjectByName(spot);
    if (before?.userData.id === id) continue;
    before?.removeFromParent();
    const group = new THREE.Object3D(); // pas un Group : three.js dessinerait la pièce à part, après le corps
    group.name = spot;
    group.userData.id = id;
    for (const part of fitted(kind, id, partsOf(wardrobe, kind, spot, id), body.skeleton)) {
      const mesh = new THREE.SkinnedMesh(part.geometry, part.material.clone());
      mesh.bind(body.skeleton, body.bindMatrix);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    body.parent!.add(group);
    fresh.push(group);
  }
  return fresh;
}
