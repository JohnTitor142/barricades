// Les habitants : ils suivent des yeux le chasseur qui passe, et le saluent une fois quand il s'approche. Rien d'autre.
// Corps en volumes simples, sans squelette : à remplacer par de vrais modèles en même temps que les maisons.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Villager } from '../../../shared/src/ville.ts';
import { toon } from '../maquette3d/scene.ts';

const LOOK = 9; // m : il te remarque
const GREET = 5.5; // m : il te salue
const FORGET = 13; // m : reparti aussi loin, tu seras salué de nouveau
const WAVE_MS = 1900;
const HELLO_MS = 3200;
const NECK = 1.1; // radians : au-delà, il tourne tout le corps
const SKIN = [0xe0b08c, 0xc98f68, 0x9a6a4a, 0xe8c0a0];
// Une seule matière pour tous, la couleur est dans les sommets : quatre dessins par habitant (corps, tête, bras) au lieu de quinze.
const PAINT = toon(0xffffff);
PAINT.vertexColors = true;
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export class Folk {
  readonly who: Villager;
  readonly root = new THREE.Group();
  readonly head = new THREE.Group();
  private readonly arms: THREE.Group[] = [];
  private readonly bubble = document.createElement('div');
  private readonly rest: number;
  private greeted = false;
  private wave = Infinity; // ms depuis le début du salut
  private clock: number;

  constructor(who: Villager, scene: THREE.Scene, labels: HTMLElement) {
    this.who = who;
    const [x, z, y] = who.at;
    this.root.position.set(x, y, z);
    this.rest = this.root.rotation.y = (who.turn * Math.PI) / 180;
    this.root.scale.setScalar(who.size ?? 1);
    this.clock = Math.abs(x * 917 + z * 353) % 6000; // ils ne respirent pas tous ensemble
    this.bubble.className = 'bubble';
    this.bubble.textContent = who.hello;
    this.bubble.hidden = true;
    labels.append(this.bubble);
    this.build(Math.floor(Math.abs(x * 7 + z * 3)));
    scene.add(this.root);
  }

  private build(luck: number): void {
    const [cloth, hair, skin] = [parseInt(this.who.color, 16), parseInt(this.who.hair, 16), SKIN[luck % SKIN.length]];
    const [dark, pale, steel] = [0x3a2c24, 0xd8cbb0, 0x9aa2ad];
    const heaps = new Map<THREE.Object3D, THREE.BufferGeometry[]>();
    const add = (to: THREE.Object3D, geometry: THREE.BufferGeometry, color: number, px: number, py: number, pz: number) => {
      const plain = geometry.toNonIndexed().translate(px, py, pz);
      plain.computeVertexNormals();
      const { r, g, b } = new THREE.Color(color);
      const n = plain.getAttribute('position').count;
      plain.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [r, g, b]).flat(), 3));
      if (!heaps.has(to)) heaps.set(to, []);
      heaps.get(to)!.push(plain);
    };
    const { wear } = this.who;
    if (wear === 'robe') add(this.root, new THREE.CylinderGeometry(0.27, 0.52, 1.15, 8), cloth, 0, 0.6, 0);
    else for (const s of [-0.16, 0.16]) { add(this.root, new THREE.BoxGeometry(0.24, 0.9, 0.28), dark, s, 0.5, 0); add(this.root, new THREE.BoxGeometry(0.26, 0.16, 0.42), dark, s, 0.08, 0.06); }
    add(this.root, new THREE.BoxGeometry(0.68, 0.78, 0.4), wear === 'tablier' ? pale : cloth, 0, 1.32, 0);
    add(this.root, new THREE.BoxGeometry(0.72, 0.12, 0.44), dark, 0, 0.98, 0); // ceinture
    if (wear === 'tablier') add(this.root, new THREE.BoxGeometry(0.52, 1.15, 0.08), cloth, 0, 1, 0.23);
    if (wear === 'cape') { add(this.root, new THREE.BoxGeometry(0.82, 1.35, 0.12), cloth, 0, 1.02, -0.26); add(this.root, new THREE.BoxGeometry(0.86, 0.2, 0.56), cloth, 0, 1.66, 0); }
    if (wear === 'garde') { add(this.root, new THREE.BoxGeometry(0.74, 0.5, 0.46), steel, 0, 1.44, 0); for (const s of [-0.42, 0.42]) add(this.root, new THREE.BoxGeometry(0.3, 0.2, 0.44), steel, s, 1.68, 0); }
    for (const s of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(s * 0.44, 1.64, 0);
      add(arm, new THREE.BoxGeometry(0.2, 0.66, 0.22), wear === 'tablier' ? pale : cloth, 0, -0.32, 0);
      add(arm, new THREE.BoxGeometry(0.2, 0.2, 0.22), skin, 0, -0.74, 0);
      if (wear === 'garde' && s > 0) { add(arm, new THREE.BoxGeometry(0.08, 3.1, 0.08), dark, 0.08, 0, 0.18); add(arm, new THREE.ConeGeometry(0.14, 0.45, 4), steel, 0.08, 1.75, 0.18); } // lance
      this.arms.push(arm);
      this.root.add(arm);
    }
    this.head.position.y = 1.76;
    this.root.add(this.head);
    add(this.head, new THREE.BoxGeometry(0.46, 0.48, 0.44), skin, 0, 0.26, 0);
    for (const s of [-0.11, 0.11]) add(this.head, new THREE.BoxGeometry(0.08, 0.1, 0.04), dark, s, 0.27, 0.22);
    add(this.head, new THREE.BoxGeometry(0.52, 0.2, 0.5), wear === 'garde' ? steel : hair, 0, 0.53, -0.02);
    add(this.head, new THREE.BoxGeometry(0.52, wear === 'robe' ? 0.62 : 0.4, 0.16), wear === 'garde' ? steel : hair, 0, wear === 'robe' ? 0.2 : 0.34, -0.22);
    if (wear === 'garde') add(this.head, new THREE.BoxGeometry(0.08, 0.26, 0.5), 0xa23b32, 0, 0.72, -0.04);
    if (wear === 'tablier' && luck % 2) add(this.head, new THREE.BoxGeometry(0.4, 0.22, 0.12), hair, 0, 0.04, 0.2); // barbe
    for (const [to, list] of heaps) {
      const mesh = new THREE.Mesh(mergeGeometries(list), PAINT);
      mesh.castShadow = mesh.receiveShadow = true;
      to.add(mesh);
    }
  }

  /** Vers où il regarde, corps et tête (radians, comme rotation.y). */
  get gaze(): number { return this.root.rotation.y + this.head.rotation.y; }
  get waving(): boolean { return this.wave < WAVE_MS; }

  draw(ms: number, hero: THREE.Vector3, camera: THREE.Camera, plan: boolean, taken: { x: number; y: number; w: number }[]): void {
    const { root, head, arms } = this;
    this.clock += ms;
    const [dx, dz] = [hero.x - root.position.x, hero.z - root.position.z];
    const away = Math.hypot(dx, dz) + 2 * Math.abs(hero.y - root.position.y);
    const seen = away < LOOK;
    const toward = Math.atan2(dx, dz);
    const soft = (k: number) => 1 - Math.exp(-ms / k);
    // Le corps ne tourne que si le cou ne suffit pas ; toi parti, il reprend sa place.
    const off = turn(root.rotation.y, seen ? toward : this.rest);
    if (!seen || Math.abs(off) > NECK * 0.8) root.rotation.y += off * soft(420);
    const glance = seen ? Math.max(-NECK, Math.min(NECK, turn(root.rotation.y, toward))) : 0.35 * Math.sin(this.clock / 2300) * Math.sin(this.clock / 5100);
    head.rotation.y += (glance - head.rotation.y) * soft(160);
    const nod = seen ? Math.max(-0.5, Math.min(0.4, Math.atan2(root.position.y + 2 * root.scale.y - hero.y - 2, Math.max(1, away)))) : 0; // un enfant lève la tête
    head.rotation.x += (nod - head.rotation.x) * soft(160);

    if (away > FORGET) this.greeted = false;
    if (away < GREET && !this.greeted) { this.greeted = true; this.wave = 0; }
    this.wave += ms;
    const up = this.waving ? Math.min(1, this.wave / 260, (WAVE_MS - this.wave) / 260) : 0;
    arms[0].rotation.z = -0.08 - up * (2.65 + 0.3 * Math.sin(this.wave / 95)); // main droite, bien haut
    arms[1].rotation.z = 0.08;
    arms[1].rotation.x = arms[0].rotation.x = 0.04 * Math.sin(this.clock / 900);
    root.position.y = this.who.at[2] + 0.015 * Math.sin(this.clock / 700);

    const at = root.position.clone().setY(root.position.y + 3 * root.scale.y).project(camera);
    const [x, y] = [((at.x + 1) / 2) * innerWidth, ((1 - at.y) / 2) * innerHeight];
    const w = this.who.hello.length * 7.2 + 26;
    const talks = !plan && this.wave < HELLO_MS && Math.abs(at.z) < 1 && Math.abs(at.x) < 0.97 && y > 80 && y < innerHeight
      && !taken.some((t) => Math.abs(t.x - x) < (t.w + w) / 2 && Math.abs(t.y - y) < 32);
    this.bubble.hidden = !talks;
    if (!talks) return;
    taken.push({ x, y, w });
    this.bubble.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  }
}
