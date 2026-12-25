// Photographie chaque objet du menu dans le rendu du jeu, sur fond transparent. Pilotée par tools/icones.mjs ; n'est pas dans le jeu en ligne.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ARMS } from '../../../shared/src/content/arsenal.ts';
import { PIECES } from '../../../shared/src/content/armor.ts';
import { BOSSES } from '../../../shared/src/content/bosses.ts';
import { MATERIALS } from '../../../shared/src/content/materials.ts';
import { CHARMS } from '../../../shared/src/content/trinkets.ts';
import { partsOf } from './armes.ts';
import { createPixelRenderer, dress, loadActors, toon } from './scene.ts';

const canvas = document.getElementById('view') as HTMLCanvasElement;
const pixels = createPixelRenderer(canvas);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xff00ff); // une couleur qu'aucun objet n'a : elle devient transparente
scene.add(new THREE.HemisphereLight(0xe4e8ff, 0x6a5040, 2.6));
const sun = new THREE.DirectionalLight(0xfff0d8, 3);
sun.position.set(-4, 7, 6);
scene.add(sun);
const { wardrobe, hunters } = await loadActors();
const props = (await new GLTFLoader().loadAsync('/objets.glb')).scene;
dress(props);
props.updateMatrixWorld(true);
const shapes = (await new GLTFLoader().loadAsync('/formes.glb')).scene; // formes communes des matériaux, à teinter
dress(shapes);

/** Une partie d'arme, ramenée dans son repère : pointe vers `tip`, tranchant vers `edge` (dans le plan de l'image). */
function lay(id: string, bone: string, tip: THREE.Vector3, edge: THREE.Vector3, long = 1): THREE.Group {
  const home = props.getObjectByName(`repere_${bone}`)!.matrixWorld.clone().invert();
  const [t, e] = [tip.clone().normalize(), edge.clone().normalize()];
  const turn = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(e, t.clone().negate()), e, t.clone().negate()); // chez three.js : -z = pointe, y = tranchant
  const g = new THREE.Group();
  for (const { geometry, material, bones: only } of partsOf(wardrobe, ARMS[id].kind, 'arme', id)) {
    const mine = Array.from(geometry.index!.array).filter((i) => (only ?? names[ARMS[id].kind][geometry.getAttribute('skinIndex').getX(i)]) === bone);
    if (!mine.length) continue;
    const shape = new THREE.BufferGeometry().setAttribute('position', geometry.getAttribute('position')).setIndex(mine).toNonIndexed().applyMatrix4(home).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, long)).applyMatrix4(turn);
    shape.computeVertexNormals();
    g.add(new THREE.Mesh(shape, material));
  }
  if (!g.children.length) throw new Error(`${id} : rien sur ${bone}`);
  return g;
}
const names: Record<string, string[]> = {};
for (const [kind, x] of Object.entries(hunters)) x.scene.traverse((o) => { if (o instanceof THREE.SkinnedMesh) names[kind] ??= o.skeleton.bones.map((b) => b.name); });

const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
function model(id: string): THREE.Group {
  const g = new THREE.Group();
  if (Object.hasOwn(PIECES, id) && !id.startsWith('cuir_')) { // les armures sont photographiées telles qu'on les porte
    for (const { geometry, material } of wardrobe[id]) g.add(new THREE.Mesh(geometry, material));
    return g;
  }
  const look = MATERIALS[id]?.look;
  if (look) {
    const shape = shapes.getObjectByName(look.shape);
    if (!shape) throw new Error(`forme absente : ${look.shape} (tools/blender/formes.py)`);
    const copy = shape.clone();
    copy.traverse((o) => { // blanc = la teinte, gris = la même en sombre ; le reste garde sa couleur
      if (!(o instanceof THREE.Mesh)) return;
      const old = o.material as THREE.MeshToonMaterial;
      const share = { teinte: 1, ombre: 0.5 }[old.name.replace(/\.\d+$/, '')];
      if (share) (o.material = old.clone()).color.set(look.tint).multiplyScalar(share);
    });
    g.add(copy);
    return g;
  }
  if (!Object.hasOwn(ARMS, id)) { g.add(props.getObjectByName(id)!.clone()); return g; }
  const { kind } = ARMS[id];
  if (kind === 'epee') g.add(lay(id, 'sword', v(1, 1), v(1, -1), 0.86));
  if (kind === 'lames') {
    const [right, left] = [lay(id, 'blade_R', v(0.85, 1), v(1, -0.85)), lay(id, 'blade_L', v(-0.85, 1), v(-1, -0.85))];
    right.position.set(-0.42, 0, 0.3);
    left.position.set(0.42, 0, -0.3);
    g.add(right, left);
  }
  if (kind === 'lance') {
    const [shaft, wall] = [lay(id, 'lance', v(1, 1), v(1, -1), 0.7), lay(id, 'shield', v(-0.35, 0.1, 1), v(0, -1, 0.1))];
    shaft.position.set(-0.55, -0.55, -0.8);
    wall.scale.setScalar(0.88);
    wall.position.set(-0.05, -0.35, 0.6);
    g.add(shaft, wall);
  }
  if (kind === 'arc') {
    g.add(lay(id, 'bow', v(1, 1), v(-1, 1)));
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.352), toon(0xf4f2e8));
    cord.quaternion.setFromUnitVectors(v(0, 1), v(1, 1).normalize());
    cord.position.copy(v(1, -1).normalize().multiplyScalar(0.24));
    g.add(cord);
  }
  return g;
}

function shoot(id: string, size: number, g = model(id)): ImageData {
  const holder = new THREE.Group();
  holder.add(g);
  holder.rotation.set(0.22, Object.hasOwn(ARMS, id) ? 0.25 : Object.hasOwn(BOSSES, id) ? 0.6 : 0.4, 0);
  scene.add(holder);
  const box = new THREE.Box3().setFromObject(holder, true);
  const [middle, extent] = [box.getCenter(v(0, 0)), box.getSize(v(0, 0))];
  const half = (Math.max(extent.x, extent.y) / 2) * (size / (size - 3)); // un pixel de contour, et un peu d'air
  const camera = new THREE.OrthographicCamera(-half, half, half, -half, 1, 40);
  camera.position.set(middle.x, middle.y, middle.z + 15);
  pixels.resize(size, size);
  pixels.render(scene, camera, true);
  scene.remove(holder);
  const flat = document.createElement('canvas');
  flat.width = flat.height = size;
  const paper = flat.getContext('2d')!;
  paper.drawImage(canvas, 0, 0);
  const image = paper.getImageData(0, 0, size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const [r, green, b] = image.data.subarray(i, i + 3);
    if (green > 3 || Math.abs(r - b) > 3) continue;
    image.data.set(r > 200 ? [0, 0, 0, 0] : [22, 15, 18, 255], i); // le fond, ou le contour posé sur le fond
  }
  return image;
}

function page(ids: string[], columns: number, size: number, photo: (id: string) => ImageData) {
  const sheet = document.createElement('canvas');
  sheet.width = columns * size;
  sheet.height = Math.ceil(ids.length / columns) * size;
  const paper = sheet.getContext('2d')!;
  const places: Record<string, [number, number]> = {};
  ids.forEach((id, i) => { places[id] = [i % columns, Math.floor(i / columns)]; paper.putImageData(photo(id), places[id][0] * size, places[id][1] * size); });
  return { url: sheet.toDataURL(), places, columns, rows: sheet.height / size };
}
/** Toutes les icônes sur une planche, et la place de chacune ; puis les portraits des monstres sur une autre. */
Object.assign(window, {
  atelier: (size: number) => page([...Object.keys(ARMS), ...Object.keys(PIECES), ...Object.keys(CHARMS), ...Object.keys(MATERIALS), 'petite', 'grande'], 14, size, (id) => shoot(id, size)),
  portraits: async (size: number) => {
    const beasts: Record<string, THREE.Object3D> = {};
    for (const id of Object.keys(BOSSES)) {
      const { scene: root, animations } = await new GLTFLoader().loadAsync(`/monstres/${id}.glb`);
      dress(root);
      const mixer = new THREE.AnimationMixer(root);
      mixer.clipAction(THREE.AnimationClip.findByName(animations, 'idle')!).play();
      mixer.setTime(0.4);
      root.scale.setScalar(4 / new THREE.Box3().setFromObject(root, true).getSize(v(0, 0)).length()); // la profondeur vue par l'appareil est limitée
      beasts[id] = root;
    }
    return page(Object.keys(BOSSES), 9, size, (id) => { const g = new THREE.Group(); g.add(beasts[id]); return shoot(id, size, g); });
  },
});
