// L'aperçu du chasseur dans le menu : son modèle, arme en main, qu'on fait tourner à la souris.
import * as THREE from 'three';
import { ARMS } from '../../../shared/src/content/arsenal.ts';
import { WEAPONS } from '../../../shared/src/content/weapons.ts';
import { TICK_RATE } from '../../../shared/src/math.ts';
import type { Look } from './armes.ts';
import { Chasseur } from './chasseur.ts';
import { createPixelRenderer, toon } from './scene.ts';

const PIXEL = 2; // pixels d'écran par pixel du jeu

export class Preview {
  private readonly canvas: HTMLCanvasElement;
  private readonly pixels: ReturnType<typeof createPixelRenderer>;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 30);
  private readonly stand = new THREE.Group();
  private readonly copy: (look: Look) => { root: THREE.Object3D; animations: THREE.AnimationClip[] };
  private readonly dress: (root: THREE.Object3D, look: Look) => boolean;
  private readonly heroes = new Map<string, { hero: Chasseur; root: THREE.Object3D }>();
  private yaw = 0.15;
  private rest = 0;
  private size = '';

  /** dress : change ce que porte un modèle ; vrai si quelque chose a changé. */
  constructor(canvas: HTMLCanvasElement, copy: Preview['copy'], dress: Preview['dress']) {
    this.dress = dress;
    this.canvas = canvas;
    this.copy = copy;
    this.pixels = createPixelRenderer(canvas);
    this.scene.background = new THREE.Color(0x1e1913);
    this.scene.add(new THREE.HemisphereLight(0xcdd6ff, 0x5a4030, 2.3), this.stand);
    const sun = new THREE.DirectionalLight(0xffe2bd, 2.8);
    sun.position.set(-3, 7, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.04;
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, far: 20 });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.3, 24).translate(0, -0.15, 0), toon(0x6d655b));
    plinth.receiveShadow = true;
    this.scene.add(sun, plinth);
    this.camera.position.set(0, 2.1, 8.6);
    this.camera.lookAt(0, 1.32, 0);
    canvas.addEventListener('pointerdown', (e) => canvas.setPointerCapture(e.pointerId));
    canvas.addEventListener('pointermove', (e) => { if (canvas.hasPointerCapture(e.pointerId)) this.yaw += e.movementX / 90; });
  }

  draw(look: Look, ms: number): void {
    const [w, h] = [this.canvas.clientWidth, this.canvas.clientHeight].map((v) => Math.max(1, Math.round(v / PIXEL)));
    if (this.size !== `${w}:${h}`) {
      this.size = `${w}:${h}`;
      this.pixels.resize(w, h);
      this.camera.aspect = w / h;
      this.camera.position.z = 8.6 * Math.max(1, 0.53 / this.camera.aspect); // cadre étroit : on recule, pour voir l'arme entière
      this.camera.updateProjectionMatrix();
    }
    let shown = this.heroes.get(ARMS[look.weapon].kind);
    if (!shown) {
      const { root, animations } = this.copy(look);
      const hero = new Chasseur(WEAPONS[ARMS[look.weapon].kind], root, animations);
      hero.pos.set(0, 0, 0);
      hero.facing = 0;
      Object.assign(hero.h, { drawn: true, facing: Math.PI / 2 });
      shown = { hero, root };
      this.heroes.set(ARMS[look.weapon].kind, shown);
      this.stand.add(root);
    } else if (this.dress(shown.root, look)) shown.hero.rearm();
    for (const x of this.heroes.values()) x.root.visible = x === shown;
    for (this.rest += Math.min(100, ms); this.rest > 0; this.rest -= 1000 / TICK_RATE) shown.hero.mimic(0, 0, false);
    shown.hero.place();
    this.stand.rotation.y = this.yaw;
    this.pixels.render(this.scene, this.camera, true);
  }
}
