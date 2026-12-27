// Les flèches à l'écran : les miennes touchent, celles des alliés sont du spectacle (leurs dégâts arrivent par le serveur).
import * as THREE from 'three';
import { type Arrow, type Ball, type Beacon, beaconAt, brimming, burn, charge, flyArrow, plant, seek } from '../../../shared/src/arrows.ts';
import { COATS, type Coat } from '../../../shared/src/content/coats.ts';
import { between } from './scene.ts';

const MAX = 80;
const VANISH = 5; // elle s'amincit sur ses derniers mètres
const UP = new THREE.Vector3(0, 1, 0);
export interface Struck { i: number; damage: number; gone: number; at: THREE.Vector3; arrow: Arrow; fills: boolean }

/** Une balise éclate : celle de `who`, dans la boule `i`. */
export interface Popped { who: number; i: number; damage: number; at: THREE.Vector3; full: number }
export const ME = 0; // les alliés ont leur numéro de salon, à partir de 1
const GLOW = 0x8fe6ff;
const CYAN = new THREE.Color(GLOW);

/** La balise à l'écran : un cœur qui grossit avec ce qu'elle accumule et bat plus vite vers la fin, dans un anneau. */
function lantern(): THREE.Group {
  const see = (opacity: number) => new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity, depthWrite: false, depthTest: false });
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), see(0.85)), new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 5, 24), see(0.9)));
  for (const o of group.children) o.renderOrder = 4;
  group.visible = false;
  return group;
}

const BOLT_WAKE = 7; // m : la traînée du trait de baliste
/** Le trait de baliste : une hampe grosse comme un bras, un fer brûlant, et son sillage. Il est dessiné le long de Y, pointe en haut. */
function bolt(): THREE.Group {
  const flat = (color: number, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
  const group = new THREE.Group();
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 6), flat(0xffe9b0));
  head.position.y = -0.1;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.4, 6), flat(0x8a5a34));
  shaft.position.y = -2.4;
  const fins = [0, 1, 2].map((i) => { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.9), flat(0xc9402a)); fin.position.y = -3.8; fin.rotation.y = (i * Math.PI) / 3; return fin; });
  const wake = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1, 8, 1, true).rotateX(Math.PI).translate(0, -0.5, 0), flat(0xffb638, 0.4));
  const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), flat(0xffd890, 0.45));
  glow.renderOrder = 4;
  (glow.material as THREE.MeshBasicMaterial).depthTest = false; // on suit sa pointe à travers le corps
  group.add(wake, glow, head, shaft, ...fins);
  group.visible = false;
  return group;
}

export class Arrows {
  private readonly bolts: THREE.Group[] = [];
  private readonly dyes = Object.fromEntries(Object.entries(COATS).map(([id, c]) => [id, new THREE.Color(c.color)])) as Record<Coat, THREE.Color>;
  private readonly marks = new Map<number, Beacon>();
  private readonly spots = new Map<number, { x: number; y: number; h: number }>(); // où vont leurs flèches ; reste après l'éclat, pour celles en vol
  private readonly lanterns: THREE.Group[] = [];
  private live: { a: Arrow; who: number; was: THREE.Vector3; age: number }[] = [];
  private readonly shafts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 5), new THREE.MeshBasicMaterial({ color: 0xfff4dc }), MAX);
  private readonly trails = new THREE.InstancedMesh(new THREE.ConeGeometry(0.1, 1, 5).rotateX(Math.PI).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }), MAX);
  private readonly tints: THREE.Color[];

  constructor(scene: THREE.Scene, tints: number[]) {
    this.tints = tints.map((c) => new THREE.Color(c));
    for (const mesh of [this.shafts, this.trails]) { mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh); }
    for (let i = 0; i < 4; i++) this.lanterns.push(lantern());
    for (let i = 0; i < 4; i++) this.bolts.push(bolt());
    scene.add(...this.lanterns, ...this.bolts);
    this.trails.setColorAt(0, this.tints[0]);
    this.trails.renderOrder = 3;
  }

  /** Flèches en vol et balises plantées : tant qu'il y en a, il faut avancer. */
  get flying(): number { return this.live.length + this.marks.size; }
  beacon(who = ME): Beacon | undefined { return this.marks.get(who); }
  add(arrows: Arrow[], who = ME): void { for (const a of arrows) if (this.live.length < MAX) this.live.push({ a, who, was: new THREE.Vector3(a.x, a.h, a.y), age: 0 }); }
  clear(): void { this.live = []; this.marks.clear(); this.spots.clear(); }

  /** balls : les parties du monstre, à cet instant ; parts : le nom de chacune ; facing : son cap. */
  step(ms: number, balls: Ball[], parts: string[], facing: number, hit: (s: Struck) => void, pop: (p: Popped) => void): void {
    const first = (part: string) => parts.indexOf(part);
    /** Sa boule. La partie est tombée ? La balise tient au corps. */
    const ball = (m: Beacon): number => (parts[first(m.part) + m.disc] === m.part ? first(m.part) + m.disc : Math.max(0, first('corps')));
    const burst = (who: number, m: Beacon, damage: number) => {
      const { x, y, h } = beaconAt(m, balls[ball(m)], facing);
      this.marks.delete(who);
      pop({ who, i: ball(m), damage, at: new THREE.Vector3(x, h, y), full: brimming(m) });
    };
    if (!balls.length) this.marks.clear();
    for (const [who, m] of [...this.marks]) {
      this.spots.set(who, beaconAt(m, balls[ball(m)], facing));
      const damage = burn(m, ms);
      if (damage !== null) burst(who, m, damage);
    }
    this.live = this.live.filter((x) => {
      x.was.set(x.a.x, x.a.h, x.a.y);
      x.age += ms;
      const spot = x.a.seeks && this.spots.get(x.who);
      if (spot) seek(x.a, spot, ms);
      const { struck, over } = flyArrow(x.a, ms, balls);
      for (const s of struck) {
        const old = this.marks.get(x.who);
        if (!x.a.sheet.marks) { if (old) charge(old, s.damage); continue; }
        if (old) burst(x.who, old, Math.round(old.base + old.stored)); // une seule balise à la fois
        this.marks.set(x.who, plant(x.a, parts[s.i], s.i - first(parts[s.i]), s, balls[s.i], facing));
      }
      if (x.who === ME) for (const s of struck) hit({ i: s.i, damage: s.damage, gone: s.gone, at: new THREE.Vector3(s.x, s.h, s.y), arrow: x.a, fills: s.fills });
      return !over;
    });
  }

  draw(eye: THREE.Quaternion): void {
    const [at, way, turn, m] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Matrix4()];
    let big = 0;
    for (const o of this.bolts) o.visible = false;
    this.live.forEach(({ a, was }, i) => {
      at.set(a.x, a.h, a.y).lerpVectors(was, at.clone(), between.k);
      turn.setFromUnitVectors(UP, way.set(a.dx, a.dh, a.dy));
      if (a.sheet.bore) {
        const o = this.bolts[big++];
        this.shafts.setMatrixAt(i, m.makeScale(0, 0, 0));
        this.trails.setMatrixAt(i, m);
        this.trails.setColorAt(i, CYAN);
        if (!o) return;
        const slow = a.gone < a.deep;
        o.visible = true;
        o.position.copy(at);
        o.scale.setScalar(1.25);
        if (slow) o.position.y += 0.05 * Math.sin(performance.now() / 14); // il vibre en forçant le passage
        o.quaternion.copy(turn);
        o.children[0].scale.set(1, Math.min(a.gone, slow ? 0.6 * BOLT_WAKE : 2 * BOLT_WAKE), 1);
        o.children[1].scale.setScalar(slow ? 1.5 + 0.3 * Math.sin(performance.now() / 30) : 1);
        return;
      }
      const heavy = a.sheet.pierce > 3; // le trait perforant, enduit ou non
      const wide = (heavy ? 2.2 : 1 + a.level * 0.25) * Math.max(0.05, Math.min(1, (a.sheet.range - a.gone) / VANISH));
      this.shafts.setMatrixAt(i, m.compose(at, turn, new THREE.Vector3(wide, 1 + 0.2 * (wide - 1), wide)));
      this.trails.setMatrixAt(i, m.compose(at, turn, new THREE.Vector3(wide, Math.min(a.gone, 1.6 + 1.6 * wide), wide)));
      this.trails.setColorAt(i, a.sheet.marks ? CYAN : a.coat !== 'simple' ? this.dyes[a.coat] : a.seeks ? CYAN : this.tints[heavy ? 3 : a.level]);
    });
    const now = performance.now();
    const marks = [...this.marks].slice(0, this.lanterns.length);
    this.lanterns.forEach((lamp, i) => {
      lamp.visible = i < marks.length && this.spots.has(marks[i][0]);
      if (!lamp.visible) return;
      const [who, m] = marks[i];
      const { x, y, h } = this.spots.get(who)!;
      const full = brimming(m);
      const beat = 1 + 0.18 * Math.sin((now / 1000) * (m.left < 3000 ? 26 : 9));
      lamp.position.set(x, h, y);
      lamp.quaternion.copy(eye);
      lamp.children[0].scale.setScalar((0.24 + 0.5 * full) * beat);
      lamp.children[1].scale.setScalar(1 + 0.12 * beat);
    });
    for (const mesh of [this.shafts, this.trails]) { mesh.count = this.live.length; mesh.instanceMatrix.needsUpdate = true; }
    this.trails.instanceColor!.needsUpdate = true;
  }
}
