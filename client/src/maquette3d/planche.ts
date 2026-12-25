// Image fixe d'un modèle dans le décor et le rendu de la maquette, avec le chasseur pour l'échelle.
// Pilotée par tools/planche.mjs, qui sert le modèle à l'adresse /modele.glb.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildArena, createPixelRenderer, dress, loadActors } from './scene.ts';

const SIZE = 1.39; // même échelle que le béhémoth dans la maquette
const canvas = document.getElementById('view') as HTMLCanvasElement;
const pixels = createPixelRenderer(canvas);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b1714);
buildArena(scene);
for (const o of scene.children) if (o.position.y > 1 && o instanceof THREE.Mesh) o.visible = false; // les piliers cachent le modèle
const chasseur = (await loadActors()).hunters.epee;
const model = await new GLTFLoader().loadAsync('/modele.glb');
const monster = model.scene;
const mixer = new THREE.AnimationMixer(monster);
dress(monster);
monster.scale.setScalar(SIZE);
scene.add(monster, chasseur.scene);
const middle = new THREE.Box3().setFromObject(monster).getCenter(new THREE.Vector3());
monster.position.set(-middle.x, 0, -middle.z);

/** yaw : tour de la caméra en degrés ; view : largeur visible en mètres ; (hx, hz) : place du chasseur.
 *  clip, ms : instant d'une animation (facultatif). */
function shoot(yaw: number, tilt: number, view: number, width: number, zoom: number, hx: number, hz: number, clip?: string, ms = 0): void {
  mixer.stopAllAction();
  const found = clip ? THREE.AnimationClip.findByName(model.animations, clip) : null;
  if (clip && !found) throw new Error(`animation absente : ${clip}`);
  if (found) {
    mixer.clipAction(found).play();
    mixer.setTime(Math.min(ms / 1000, found.duration - 1e-4));
  }
  pixels.resize(width);
  canvas.style.width = `${width * zoom}px`;
  chasseur.scene.position.set(hx, 0, hz);
  chasseur.scene.rotation.y = Math.atan2(-hx, -hz);
  const [a, e] = [THREE.MathUtils.degToRad(yaw), THREE.MathUtils.degToRad(tilt)];
  const camera = new THREE.OrthographicCamera(-view / 2, view / 2, view / 3, -view / 3, 1, 160);
  const focus = new THREE.Vector3(0, middle.y, 0);
  camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(60).add(focus);
  camera.lookAt(focus);
  pixels.render(scene, camera, true);
}
(window as { planche?: unknown }).planche = Object.assign(shoot, { clips: model.animations.map((c) => [c.name, 1000 * c.duration]) });
