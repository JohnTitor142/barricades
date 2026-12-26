// La monture à l'image : modèle (tools/blender/cheval.py), allures, fondu à l'arrivée et au départ. Ses règles : shared/src/steed.ts.
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { TICK_RATE } from '../../../shared/src/math.ts';
import type { Steed } from '../../../shared/src/steed.ts';
import { blend, cloneActor } from './scene.ts';

let model: GLTF | null = null;
/** Le modèle, une fois pour toutes ; chaque chasseur en reçoit une copie. */
export function stable(horse: GLTF): void { model = horse; }

const FADE_IN = 1 / 36; // par pas de 1/60 s
const FADE_OUT = 1 / 48;
const ORDER = 2; // comme le chasseur : sa silhouette « caché derrière » ne se dessine pas à travers son propre cheval

export class Cheval {
  readonly root: THREE.Object3D;
  private readonly mixer: THREE.AnimationMixer;
  private readonly clips: Record<string, THREE.AnimationAction>;
  private readonly skins = new Set<THREE.Material>();
  private readonly saddle: THREE.Object3D;
  private readonly rest: number;
  private gait = 'idle';
  private alpha = 0;
  private readonly was = new THREE.Vector3();
  private readonly pos = new THREE.Vector3();
  private turn = 0;
  private here = false; // déjà posé quelque part
  bob = 0; // m : de combien le dos monte ou descend
  floor = 0; // hauteur du sol sous lui (le bourg)

  constructor(scene: THREE.Object3D) {
    if (!model) throw new Error('le modèle du cheval n’est pas chargé');
    this.root = cloneActor(model.scene);
    this.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.renderOrder = ORDER;
      this.skins.add(o.material as THREE.Material);
    });
    for (const m of this.skins) m.alphaHash = true; // il apparaît pixel par pixel : pas de transparence à trier
    this.mixer = new THREE.AnimationMixer(this.root);
    this.clips = Object.fromEntries(model.animations.map((clip) => [clip.name, this.mixer.clipAction(clip)]));
    this.clips.idle.play();
    this.saddle = this.root.getObjectByName('spine')!;
    this.root.updateMatrixWorld(true);
    this.rest = this.saddle.getWorldPosition(new THREE.Vector3()).y;
    scene.add(this.root);
  }
  /** Le pas de 1/60 s. steed null : il finit de s'effacer. soft : place reçue du serveur, à lisser. Faux quand il a disparu. */
  step(steed: Steed | null, soft: boolean): boolean {
    const goal = !steed || steed.stage === 'leave' ? 0 : 1;
    this.was.copy(this.pos);
    if (steed) {
      const far = Math.hypot(steed.x - this.pos.x, steed.y - this.pos.z) > 6;
      if (!this.here || far) { // appelé de nouveau : il surgit ailleurs
        this.pos.set(steed.x, 0, steed.y);
        this.was.copy(this.pos);
        this.turn = Math.PI / 2 - steed.facing;
        if (!this.here || steed.stage === 'come') this.alpha = 0;
        this.here = true;
      } else {
        const k = soft ? 0.35 : 1;
        this.pos.x += (steed.x - this.pos.x) * k;
        this.pos.z += (steed.y - this.pos.z) * k;
      }
      const gap = Math.PI / 2 - steed.facing - this.turn;
      this.turn += Math.max(-0.3, Math.min(0.3, Math.atan2(Math.sin(gap), Math.cos(gap))));
    }
    this.alpha = Math.max(0, Math.min(1, this.alpha + (goal ? FADE_IN : -FADE_OUT)));
    const speed = steed?.speed ?? 8;
    const gait = speed < 0.6 ? 'idle' : speed < 12 ? 'trot' : 'gallop';
    if (gait !== this.gait) {
      this.clips[gait].reset().setEffectiveWeight(1).play().crossFadeFrom(this.clips[this.gait], 0.16, false);
      this.gait = gait;
    }
    this.clips[gait].timeScale = gait === 'idle' ? 1 : gait === 'trot' ? Math.max(0.55, speed / 10) : speed / 15;
    this.mixer.update(1 / TICK_RATE);
    return goal > 0 || this.alpha > 0;
  }
  /** under : son cavalier, déjà placé : il le porte. */
  place(under: THREE.Object3D | null): void {
    blend(this.root.position, this.was, this.pos);
    if (under) this.root.position.set(under.position.x, 0, under.position.z);
    this.root.position.y = 0;
    this.root.rotation.y = this.turn;
    for (const m of this.skins) m.opacity = this.alpha;
    this.root.visible = this.alpha > 0;
    this.root.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = this.alpha > 0.6; });
    this.root.updateMatrixWorld(true);
    this.bob = this.saddle.getWorldPosition(new THREE.Vector3()).y - this.rest * this.root.scale.y;
  }
  /** Le pose dans un lieu en relief. */
  lift(y: number): void { this.floor = this.root.position.y = y; }
  remove(): void { this.root.removeFromParent(); }
}
