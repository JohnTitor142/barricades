// L'arme que le modèle d'un chasseur tient : on retire celle d'origine et on accroche n'importe quelle autre du même type aux mêmes os.
// Les armes de niveau 1 sont découpées dans les modèles des chasseurs ; les autres viennent de tools/blender/armes.py.
import * as THREE from 'three';
import { ARMS } from '../../../shared/src/content/arsenal.ts';

/** Os qui portent l'arme elle-même. La corde et la flèche de l'arc restent celles du modèle : elles vont avec tous les arcs. */
const HELD = new Set(['sword', 'blade_R', 'blade_L', 'lance', 'shield', 'bow']);
interface Part { geometry: THREE.BufferGeometry; material: THREE.Material }
export type Arsenal = Record<string, Part[]>;

/** Sépare l'arme du corps, qui ne font qu'un dans le modèle : les triangles dont les trois points suivent un os d'arme. */
function cutOff(root: THREE.Object3D): Part[] {
  const parts: Part[] = [];
  root.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    const { geometry, skeleton } = o;
    const [bones, weights, index] = [geometry.getAttribute('skinIndex'), geometry.getAttribute('skinWeight'), geometry.index!];
    const held = (i: number) => { let best = 0; for (let k = 1; k < 4; k++) if (weights.getComponent(i, k) > weights.getComponent(i, best)) best = k; return HELD.has(skeleton.bones[bones.getComponent(i, best)].name); };
    const [body, arm]: number[][] = [[], []];
    for (let i = 0; i < index.count; i += 3) {
      const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      (triangle.every(held) ? arm : body).push(...triangle);
    }
    if (!arm.length) return;
    const pick = (list: number[]) => { const g = new THREE.BufferGeometry(); for (const name of Object.keys(geometry.attributes)) g.setAttribute(name, geometry.getAttribute(name)); return g.setIndex(list); };
    parts.push({ geometry: pick(arm), material: o.material as THREE.Material });
    o.geometry = pick(body);
  });
  return parts;
}

/** Toutes les armes, prêtes à tenir. Modifie les modèles : ils n'ont plus rien en main jusqu'à `arm`. */
export function readArsenal(hunters: Record<string, THREE.Object3D>, extra: THREE.Object3D): Arsenal {
  const arsenal: Arsenal = {};
  for (const [kind, root] of Object.entries(hunters)) arsenal[kind] = cutOff(root);
  extra.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const [id, bone] = (o.name.includes('__') ? o.name : o.parent!.name).replace(/_\d+$/, '').split('__'); // une matière de plus : three.js ajoute un numéro
    let skeleton: THREE.Skeleton | undefined;
    hunters[ARMS[id].kind].traverse((x) => { if (x instanceof THREE.SkinnedMesh) skeleton ??= x.skeleton; });
    const at = skeleton!.bones.findIndex((b) => b.name === bone);
    if (at < 0) throw new Error(`${id} : os ${bone} absent`);
    const geometry = o.geometry as THREE.BufferGeometry;
    const n = geometry.getAttribute('position').count;
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(4 * n).map((_, i) => (i % 4 ? 0 : at)), 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(4 * n).map((_, i) => (i % 4 ? 0 : 1)), 4));
    const material = o.material as THREE.Material;
    material.name = material.name.replace(/\.\d+$/, '');
    (arsenal[id] ??= []).push({ geometry, material });
  });
  for (const id of Object.keys(ARMS)) if (!arsenal[id]?.length) throw new Error(`arme sans modèle : ${id}`);
  return arsenal;
}

/** Met cette arme en main, à la place de la précédente. Chaque chasseur a ses propres matières : elles chauffent avec sa charge. */
export function arm(root: THREE.Object3D, arsenal: Arsenal, id: string): THREE.Object3D {
  root.getObjectByName('arme')?.removeFromParent();
  let body: THREE.SkinnedMesh | undefined;
  root.traverse((o) => { if (o instanceof THREE.SkinnedMesh) body ??= o; });
  const group = new THREE.Object3D(); // pas un Group : three.js dessinerait l'arme à part, après le corps
  group.name = 'arme';
  for (const { geometry, material } of arsenal[id]) {
    const mesh = new THREE.SkinnedMesh(geometry, material.clone());
    mesh.bind(body!.skeleton, body!.bindMatrix);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  body!.parent!.add(group);
  return group;
}
