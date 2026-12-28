// Les blocs que crache le Basilic, une fois plantés : on se cache derrière, il s'assomme dessus. En vol, c'est feu.ts qui les dessine.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BLOCK, type Shot, planted } from '../../../shared/src/shots.ts';
import { toon } from './scene.ts';
import type { Volumes } from './volumes.ts';

const GREY = 0x8b7f6d;
/** Une dalle dressée, deux éclats à son pied : plus haute qu'un chasseur, et aussi large que ce qui le cache. */
function stone(): THREE.BufferGeometry {
  const chunk = (r: number, [x, y, z]: number[], [sx, sy, sz]: number[], turn: number) => new THREE.DodecahedronGeometry(r, 0)
    .applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, turn, 0.1)), new THREE.Vector3(sx, sy, sz)));
  const { r } = BLOCK;
  return mergeGeometries([chunk(r, [0, 1.1, 0], [0.95, 1.25, 0.95], 0.4), chunk(0.7, [0.85, 0.35, 0.5], [1, 0.9, 1], 1.3), chunk(0.6, [-0.8, 0.3, -0.6], [1.1, 0.8, 1], 2.4)]);
}

export class Blocks {
  private readonly scene: THREE.Scene;
  private readonly fx: Volumes;
  private readonly shape = stone();
  private readonly matter = toon(GREY);
  private readonly ghost = Object.assign(toon(GREY), { transparent: true, opacity: 0.2, depthWrite: false });
  private readonly up = new Map<number, THREE.Mesh>();

  constructor(scene: THREE.Scene, fx: Volumes) {
    this.scene = scene;
    this.fx = fx;
  }
  clear(): void {
    for (const mesh of this.up.values()) this.scene.remove(mesh);
    this.up.clear();
  }
  /** Un bloc entre la caméra et le chasseur s'efface : il se plante souvent dans son dos, là où est la caméra. */
  unveil(eye: THREE.Vector3, hero: THREE.Vector3): void {
    const [dx, dz] = [hero.x - eye.x, hero.z - eye.z];
    for (const mesh of this.up.values()) {
      const [x, z] = [mesh.position.x - eye.x, mesh.position.z - eye.z];
      const k = Math.max(0, Math.min(0.85, (x * dx + z * dz) / (dx * dx + dz * dz || 1)));
      mesh.material = Math.hypot(x - dx * k, z - dz * k) < BLOCK.r + 0.7 ? this.ghost : this.matter;
    }
  }
  /** Un pas. Rend l'endroit de ceux qui viennent de se planter et de ceux qui viennent d'éclater. */
  step(ms: number, shots: Shot[]): { set: THREE.Vector3[]; burst: THREE.Vector3[] } {
    const [set, burst]: THREE.Vector3[][] = [[], []];
    for (const [id, mesh] of this.up) {
      if (shots.some((s) => s.id === id)) { mesh.scale.y = Math.min(1, mesh.scale.y + ms / 130); continue; }
      this.scene.remove(mesh);
      this.up.delete(id);
      const { x, z } = mesh.position;
      this.fx.rocks({ x, z }, 34, { speed: 9, r: 0.32, spread: BLOCK.r, color: GREY });
      this.fx.roll({ x, z }, 0.6, 3.2, 26, { r: 0.6, life: 900 });
      burst.push(mesh.position);
    }
    for (const s of shots) {
      if (this.up.has(s.id) || !planted(s)) continue;
      const mesh = new THREE.Mesh(this.shape, this.matter);
      mesh.position.set(s.tx, 0, s.ty);
      mesh.rotation.y = s.id * 2.4;
      mesh.scale.y = 0.35;
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.up.set(s.id, mesh);
      this.fx.print('crack', { x: s.tx, z: s.ty }, 2.4, 2.4, s.id, 4000, 0x1f1a18);
      this.fx.rocks({ x: s.tx, z: s.ty }, 14, { speed: 7, r: 0.2, spread: BLOCK.r, color: GREY });
      this.fx.roll({ x: s.tx, z: s.ty }, 0.8, 2.6, 18, { r: 0.45, life: 750 });
      set.push(mesh.position);
    }
    return { set, burst };
  }
}
