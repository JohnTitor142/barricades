// Les pièges et la fumigène à l'écran : l'engin posé au sol, la fosse sous le monstre pris, les arcs électriques, la bombe en l'air et son nuage.
import * as THREE from 'three';
import { SMOKE, TRAP, TRAPS, type TrapKind } from '../../../shared/src/content/traps.ts';
import type { SetTrap } from '../../../shared/src/gear.ts';
import { toon } from './scene.ts';
import type { Volumes } from './volumes.ts';

const SPARK = 0xffe34a;
export const HAZE = 0x7d5aa6; // la fumée soporifique
const flat = (color: number) => new THREE.MeshBasicMaterial({ color });
const lay = (mesh: THREE.Mesh, y: number) => { mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; return mesh; };

/** Un filet de corde tendu sur un cadre de pieux : ce qu'on voit d'une fosse avant qu'elle serve. */
function net(): THREE.Group {
  const g = new THREE.Group();
  const { r } = TRAPS.fosse;
  const [rope, wood] = [toon(0xd9c08a), toon(0x7a4a2c)];
  g.add(lay(new THREE.Mesh(new THREE.CircleGeometry(r, 28), flat(0x3a2c22)), 0.03));
  const rim = lay(new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 6, 28), rope), 0.09);
  g.add(rim);
  for (let i = -3; i <= 3; i++) for (const turn of [0, Math.PI / 2]) {
    const at = (i / 3.6) * r;
    const cord = new THREE.Mesh(new THREE.BoxGeometry(2 * Math.sqrt(r * r - at * at), 0.05, 0.08), rope);
    cord.position.set(turn ? at : 0, 0.07, turn ? 0 : at);
    cord.rotation.y = turn;
    g.add(cord);
  }
  for (let i = 0; i < 8; i++) {
    const [a, stake] = [(i / 8) * 2 * Math.PI, new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 6), wood)];
    stake.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
    g.add(stake);
  }
  return g;
}
/** Un socle de fer, trois bobines de cuivre et une lampe : il grésille en attendant. */
function coil(): THREE.Group {
  const g = new THREE.Group();
  const [iron, copper] = [toon(0x59636e), toon(0xd08a3c)];
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.22, 10), iron);
  base.position.y = 0.11;
  const lamp = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), flat(SPARK));
  lamp.position.y = 0.42;
  g.add(base, lamp);
  for (let i = 0; i < 3; i++) {
    const [a, post] = [(i / 3) * 2 * Math.PI, new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.55, 6), copper)];
    post.position.set(Math.cos(a) * 0.45, 0.4, Math.sin(a) * 0.45);
    g.add(post);
  }
  g.add(lay(new THREE.Mesh(new THREE.RingGeometry(TRAPS.foudre.r - 0.1, TRAPS.foudre.r, 28), flat(SPARK)), 0.04)); // jusqu'où il prend
  return g;
}
/** Le trou, une fois le monstre dedans : noir, bordé de terre retournée. À l'échelle du monstre. */
function pit(): THREE.Group {
  const g = new THREE.Group();
  g.add(lay(new THREE.Mesh(new THREE.CircleGeometry(1, 28), flat(0x17100d)), 0.035));
  const earth = toon(0x6e5842);
  for (let i = 0; i < 22; i++) {
    const clod = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1 + 0.05 * ((i * 7) % 3), 0), earth);
    const a = (i / 22) * 2 * Math.PI;
    clod.position.set(Math.cos(a) * 1.02, 0.03, Math.sin(a) * 1.02);
    clod.rotation.set(i, i * 2, 0);
    g.add(clod);
  }
  return g;
}
const MAKE: Record<TrapKind, () => THREE.Group> = { fosse: net, foudre: coil };

interface Bomb { mesh: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; age: number }
/** Ce que l'écran doit savoir du monstre pris : où, sa taille, et depuis quoi. */
export interface Prisoner { kind: TrapKind; x: number; z: number; r: number; size: number }

export class Gear {
  private readonly scene: THREE.Scene;
  private readonly fx: Volumes;
  private readonly laid = new Map<number, THREE.Group>();
  private readonly hole = pit();
  private open = 0; // de 0 à 1
  private bombs: Bomb[] = [];

  constructor(scene: THREE.Scene, fx: Volumes) {
    this.scene = scene;
    this.fx = fx;
    this.hole.visible = false;
    scene.add(this.hole);
  }
  clear(): void {
    for (const g of this.laid.values()) this.scene.remove(g);
    this.laid.clear();
    for (const { mesh } of this.bombs) this.scene.remove(mesh);
    this.bombs = [];
    this.open = 0;
    this.hole.visible = false;
  }
  /** Quelqu'un lance une fumigène d'ici vers là. */
  toss(from: THREE.Vector3, to: { x: number; y: number }): void {
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), toon(0x7a4fa8));
    mesh.castShadow = true;
    this.scene.add(mesh);
    this.bombs.push({ mesh, from: from.clone().setY(1.9), to: new THREE.Vector3(to.x, 0.2, to.y), age: 0 });
  }
  /** Un pas. Rend l'endroit des fumigènes qui viennent d'éclater. */
  step(ms: number, traps: SetTrap[], caught: Prisoner | null): THREE.Vector3[] {
    for (const [id, g] of this.laid) if (!traps.some((t) => t.id === id)) { this.scene.remove(g); this.laid.delete(id); }
    for (const t of traps) {
      let g = this.laid.get(t.id);
      if (!g) {
        g = MAKE[t.kind]();
        g.position.set(t.x, 0, t.y);
        this.scene.add(g);
        this.laid.set(t.id, g);
        this.fx.roll({ x: t.x, z: t.y }, 0.4, TRAPS[t.kind].r + 0.6, 14, { r: 0.3 });
      }
      if (t.kind === 'foudre' && t.age > TRAP.armMs && Math.random() < ms / 130) this.arc(t.x, t.y, 0.7, 0.8, 3);
    }
    this.open = Math.max(0, Math.min(1, this.open + (caught?.kind === 'fosse' ? ms / 140 : -ms / 500)));
    this.hole.visible = this.open > 0;
    if (caught?.kind === 'fosse') { this.hole.position.set(caught.x, 0, caught.z); this.hole.userData.r = caught.r; }
    this.hole.scale.setScalar(Math.max(0.01, this.open * (this.hole.userData.r ?? 1)));
    if (caught?.kind === 'fosse' && Math.random() < ms / 160) this.fx.rocks(this.rim(caught), 2, { speed: 5, r: 0.2 }); // il se débat
    if (caught?.kind === 'foudre') for (let i = 0; i < 2; i++) this.arc(caught.x, caught.z, caught.r, 2.4 * caught.size, 9);
    const burst: THREE.Vector3[] = [];
    for (const b of this.bombs) {
      const k = Math.min(1, (b.age += ms) / SMOKE.flyMs);
      b.mesh.position.lerpVectors(b.from, b.to, k).y += 4 * 1.6 * k * (1 - k);
      b.mesh.rotation.set(b.age / 60, 0, b.age / 90);
      this.fx.bit('dust', b.mesh.position, [0, 0.4, 0], 0.13, 320, HAZE);
      if (k < 1) continue;
      this.scene.remove(b.mesh);
      this.cloud(b.to);
      burst.push(b.to);
    }
    this.bombs = this.bombs.filter((b) => b.age < SMOKE.flyMs);
    return burst;
  }
  private rim({ x, z, r }: Prisoner): { x: number; z: number } { const a = Math.random() * 2 * Math.PI; return { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }; }
  private arc(x: number, z: number, r: number, high: number, speed: number): void {
    const [a, s] = [Math.random() * 2 * Math.PI, () => 2 * speed * (Math.random() - 0.5)];
    const d = r * Math.sqrt(Math.random());
    this.fx.bit('streak', { x: x + Math.cos(a) * d, y: 0.2 + high * Math.random(), z: z + Math.sin(a) * d }, [s(), s(), s()], 0.05, 150, SPARK);
  }
  /** Le nuage : il gonfle d'un coup, puis traîne et retombe. */
  private cloud(at: THREE.Vector3): void {
    this.fx.ring({ x: at.x, z: at.z }, 0.4, SMOKE.r, 420, HAZE);
    this.fx.roll(at, 0.3, SMOKE.r, 30, { r: 0.5, life: 2600, color: HAZE });
    for (let i = 0; i < 26; i++) {
      const [a, d] = [Math.random() * 2 * Math.PI, Math.random()];
      this.fx.bit('dust', { x: at.x + Math.cos(a) * d, y: 0.4, z: at.z + Math.sin(a) * d }, [Math.cos(a) * 5 * d, 1.5 + 4 * Math.random(), Math.sin(a) * 5 * d], 0.25 + 0.35 * Math.random(), 1800 + 1700 * Math.random(), i % 3 ? HAZE : 0xa58cc4, 60 * d);
    }
  }
}
