// Les flèches à l'écran : les miennes touchent, celles des alliés sont du spectacle (leurs dégâts arrivent par le serveur).
import * as THREE from 'three';
import { type Arrow, type Ball, flyArrow } from '../../../shared/src/arrows.ts';
import { between } from './scene.ts';

const MAX = 80;
const VANISH = 5; // elle s'amincit sur ses derniers mètres
const UP = new THREE.Vector3(0, 1, 0);
export interface Struck { i: number; damage: number; gone: number; at: THREE.Vector3; arrow: Arrow }

export class Arrows {
  private live: { a: Arrow; mine: boolean; was: THREE.Vector3; age: number }[] = [];
  private readonly shafts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 5), new THREE.MeshBasicMaterial({ color: 0xfff4dc }), MAX);
  private readonly trails = new THREE.InstancedMesh(new THREE.ConeGeometry(0.1, 1, 5).translate(0, -0.5, 0).rotateX(Math.PI), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }), MAX);
  private readonly tints: THREE.Color[];

  constructor(scene: THREE.Scene, tints: number[]) {
    this.tints = tints.map((c) => new THREE.Color(c));
    for (const mesh of [this.shafts, this.trails]) { mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh); }
    this.trails.setColorAt(0, this.tints[0]);
    this.trails.renderOrder = 3;
  }

  get flying(): number { return this.live.length; }
  add(arrows: Arrow[], mine: boolean): void { for (const a of arrows) if (this.live.length < MAX) this.live.push({ a, mine, was: new THREE.Vector3(a.x, a.h, a.y), age: 0 }); }
  clear(): void { this.live = []; }

  /** balls : les parties du monstre, à cet instant. */
  step(ms: number, balls: Ball[], hit: (s: Struck) => void): void {
    this.live = this.live.filter((x) => {
      x.was.set(x.a.x, x.a.h, x.a.y);
      x.age += ms;
      const { struck, over } = flyArrow(x.a, ms, balls);
      if (x.mine) for (const s of struck) hit({ i: s.i, damage: s.damage, gone: s.gone, at: new THREE.Vector3(s.x, s.h, s.y), arrow: x.a });
      return !over;
    });
  }

  draw(): void {
    const [at, way, turn, m] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Matrix4()];
    this.live.forEach(({ a, was }, i) => {
      at.set(a.x, a.h, a.y).lerpVectors(was, at.clone(), between.k);
      turn.setFromUnitVectors(UP, way.set(a.dx, a.dh, a.dy));
      const big = (a.sheet.pierce > 1 ? 2.2 : 1 + a.level * 0.25) * Math.max(0.05, Math.min(1, (a.sheet.range - a.gone) / VANISH));
      this.shafts.setMatrixAt(i, m.compose(at, turn, new THREE.Vector3(big, 1 + 0.2 * (big - 1), big)));
      this.trails.setMatrixAt(i, m.compose(at, turn, new THREE.Vector3(big, Math.min(a.gone, 1.6 + 1.6 * big), big)));
      this.trails.setColorAt(i, this.tints[a.sheet.pierce > 1 ? 3 : a.level]);
    });
    for (const mesh of [this.shafts, this.trails]) { mesh.count = this.live.length; mesh.instanceMatrix.needsUpdate = true; }
    this.trails.instanceColor!.needsUpdate = true;
  }
}
