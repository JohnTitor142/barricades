// Le feu (et l'eau, la foudre, le venin… : flammes.ts) : boules, braises qui retombent, jet. Tout est dessiné avec des boules de couleur, en un seul ordre
// d'affichage. Chaque flamme se déduit de l'âge du projectile : rien à synchroniser, et ce qu'on voit est ce qui brûle.
import * as THREE from 'three';
import { BOLT, DROP, POOL, type Shot, planted, shotAt } from '../../../shared/src/shots.ts';
import { type Flame, flameColor, flameHue } from './flammes.ts';
import type { Disc } from './foes.ts';

const MAX = 900;
const MOUTH = { ball: 4.2, block: 4.2, drop: 15.4, pool: 0 }; // hauteur de la gueule (m), pour un projectile qu'on n'a pas vu partir
const noise = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

export class Fire {
  private readonly puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), MAX);
  private readonly shadows: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[];
  private readonly matrix = new THREE.Matrix4();
  private readonly color = new THREE.Color();
  private n = 0;
  private flame: Flame = 'feu';
  private readonly from = new Map<number, number>(); // hauteur d'où chaque projectile est parti

  constructor(scene: THREE.Scene) {
    this.puffs.frustumCulled = false;
    this.puffs.setColorAt(0, flameColor('feu', 0));
    scene.add(this.puffs);
    this.shadows = Array.from({ length: 64 }, () => {
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
      mesh.renderOrder = 0.4;
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    });
  }

  /** heat : 0 = cœur, 1 = fumée. */
  private puff(x: number, y: number, z: number, r: number, heat: number): void {
    if (this.n >= MAX || r <= 0.03) return;
    this.puffs.setMatrixAt(this.n, this.matrix.makeScale(r, r, r).setPosition(x, y, z));
    this.puffs.setColorAt(this.n++, this.color.copy(flameColor(this.flame, heat)));
  }

  /** jet : disques du souffle en cours. glow : 0 à 1, feu qui monte dans la gorge, en `throat`. kinds : ce que lance une attaque ; doing : celle en cours. */
  draw(shots: Shot[], jet: Disc[], glow: number, throat: THREE.Vector3, now: number, wounds: THREE.Vector3[], kinds: (attack: string) => Flame, doing: Flame): void {
    this.n = 0;
    this.flame = 'feu';
    for (const at of wounds) for (let i = 0; i < 9; i++) { // son sang est de la braise : il goutte des plaies ouvertes
      const k = (now / 850 + i / 9) % 1;
      const [a, r] = [i * 2.4, 0.25 + 0.5 * k];
      this.puff(at.x + Math.sin(a) * r, at.y * (1 - k * k), at.z + Math.cos(a) * r, 0.2 * (1 - 0.5 * k), 0.15 + 0.6 * k);
    }
    let shade = 0;
    for (const s of shots) {
      if (planted(s)) continue; // blocs.ts
      this.flame = s.kind === 'bolt' ? 'foudre' : kinds(s.from);
      const hue = flameHue(this.flame);
      if (s.kind === 'pool') { shade = this.pool(s, shade, hue); continue; }
      if (s.kind === 'bolt') { shade = this.bolt(s, shade, hue); continue; }
      if (!this.from.has(s.id)) {
        if (this.from.size > 200) this.from.clear();
        this.from.set(s.id, s.age < 120 ? throat.y : MOUTH[s.kind]);
      }
      const mouth = this.from.get(s.id)!;
      if (s.kind === 'ball' || s.kind === 'block') {
        for (let i = 0; i < 9; i++) { // la tête, puis sa traînée
          const age = s.age - i * 26;
          if (age < 0) break;
          const p = shotAt({ ...s, age });
          const y = 1.1 + Math.max(0, mouth - 1.1) * Math.max(0, 1 - age / 420) ** 2;
          const w = i ? (noise(s.id + i + Math.floor(now / 50)) - 0.5) * 0.12 * i : 0;
          this.puff(p.x + w, y + 0.09 * i, p.y - w, p.r * (1 - i * 0.085), i ? 0.12 + i * 0.1 : 0);
        }
        const p = shotAt(s);
        shade = this.shadow(shade, p.x, p.y, p.r, hue, 0.3);
      } else {
        const k = s.age / DROP.fallMs;
        shade = this.shadow(shade, s.tx, s.ty, DROP.r, k < 1 ? 0x1c0f0c : hue, k < 1 ? 0.25 + 0.4 * k : 0.7);
        if (k < 1) shade = this.shadow(shade, s.tx, s.ty, DROP.r * k, hue, 0.35); // se remplit : pleine, ça tombe
        if (s.age < 330) { // elle monte hors de vue…
          for (let i = 0; i < 4; i++) this.puff(s.x + (s.tx - s.x) * 0.06 * k, mouth + ((s.age - i * 22) / 1000) * 75, s.y + (s.ty - s.y) * 0.06 * k, 0.75 - i * 0.13, i * 0.2);
        } else if (k > 0.6 && k < 1) { // …et retombe droit
          for (let i = 0; i < 7; i++) this.puff(s.tx, (1 - k) * DROP.fallMs * 0.05 + 0.6 + i * 0.75, s.ty, 1.05 - i * 0.13, i * 0.13);
        }
      }
    }
    this.flame = doing;
    for (let i = 0; i < jet.length; i++) { // le jet remplit exactement les disques qui brûlent
      const d = jet[i];
      const y = d.y ?? 1;
      const far = i / jet.length;
      const spin = Math.floor(now / 40);
      this.puff(d.x, y, d.z, d.r * 0.72, far * 0.45);
      for (let j = 0; j < 5; j++) {
        const [a, e] = [noise(i * 5 + j + spin) * 2 * Math.PI, noise(i + j * 9 + spin * 3)];
        const r = d.r * (0.3 + 0.2 * e);
        this.puff(d.x + Math.cos(a) * (d.r - r), y + (e - 0.35) * d.r, d.z + Math.sin(a) * (d.r - r), r, 0.15 + far * 0.45 + 0.3 * e);
      }
    }
    if (glow > 0) for (let i = 0; i < 6; i++) {
      const a = noise(i + Math.floor(now / 45)) * 6.28;
      this.puff(throat.x + Math.cos(a) * 0.4 * glow, throat.y + Math.sin(a) * 0.35 * glow, throat.z + Math.sin(a * 2) * 0.35 * glow, (0.6 - i * 0.06) * glow, i * 0.1);
    }
    this.puffs.count = this.n;
    this.puffs.instanceMatrix.needsUpdate = true;
    this.puffs.instanceColor!.needsUpdate = true;
    for (; shade < this.shadows.length; shade++) this.shadows[shade].visible = false;
  }
  /** L'éclair en retard : son cercle exact se remplit et crépite ; plein, la foudre tombe droit dessus. */
  private bolt(s: Shot, shade: number, hue: number): number {
    const k = s.age / BOLT.waitMs;
    const { r } = BOLT;
    shade = this.shadow(shade, s.tx, s.ty, r, k < 1 ? 0x141a3c : 0xffffff, k < 1 ? 0.55 : 0.8);
    if (k < 1) {
      shade = this.shadow(shade, s.tx, s.ty, r * k, hue, 0.3 + 0.35 * k);
      for (let i = 0; i < 20; i++) { // le bord
        const a = (i / 20) * 2 * Math.PI + s.age / 900;
        this.puff(s.tx + Math.cos(a) * r, 0.08, s.ty + Math.sin(a) * r, 0.1 + 0.07 * k, i % 2 ? 0.2 : 0.5);
      }
      const beat = Math.floor(s.age / 60);
      for (let i = 0; i < 7; i++) { // des étincelles qui grimpent, de plus en plus haut
        const [a, d] = [noise(s.id + i * 13 + beat) * 6.28, r * Math.sqrt(noise(s.id + i * 5 + beat * 3))];
        this.puff(s.tx + Math.cos(a) * d, 0.1 + (0.4 + 1.6 * k) * noise(i + beat), s.ty + Math.sin(a) * d, 0.08 + 0.1 * k, 0.1);
      }
    } else for (let i = 0; i < 72; i++) { // la foudre : un trait brisé, du ciel au sol
      const [leg, u] = [Math.floor(i / 8), (i % 8) / 8];
      const bend = (n: number, k: number) => (n ? 2.2 * (noise(s.id * k + n) - 0.5) : 0);
      this.puff(s.tx + bend(leg, 7) * (1 - u) + bend(leg + 1, 7) * u, i * 0.2, s.ty + bend(leg, 3) * (1 - u) + bend(leg + 1, 3) * u, 0.24, i % 8 ? 0 : 0.2);
    }
    return shade;
  }
  /** Une nappe : son bord exact, un fond qui pâlit quand elle s'en va, et des bulles qui montent et crèvent. */
  private pool(s: Shot, shade: number, hue: number): number {
    const { r } = shotAt(s);
    const left = Math.min(1, (POOL.lifeMs - s.age) / (2 * POOL.fadeMs)); // elle sèche avant de cesser de ronger
    const k = Math.max(0, left);
    shade = this.shadow(shade, s.tx, s.ty, r, 0x2a1638, 0.7 * k);
    shade = this.shadow(shade, s.tx, s.ty, r * 0.9, hue, 0.55 * k);
    for (let i = 0; i < 16; i++) { // le bord
      const a = (i / 16) * 2 * Math.PI + noise(s.id + i) * 0.25;
      this.puff(s.tx + Math.cos(a) * r * 0.94, 0.05, s.ty + Math.sin(a) * r * 0.94, (0.24 + 0.12 * noise(s.id * 3 + i)) * k, 0.55);
    }
    for (let i = 0; i < 12; i++) {
      const life = 620 + 500 * noise(s.id + i * 7);
      const turn = Math.floor(s.age / life + noise(i));
      const u = (s.age / life + noise(i)) % 1;
      const [a, d] = [noise(s.id + i * 13 + turn) * 6.28, r * 0.85 * Math.sqrt(noise(s.id + i * 5 + turn * 3))];
      this.puff(s.tx + Math.cos(a) * d, 0.05 + 0.9 * u * u, s.ty + Math.sin(a) * d, (u < 0.85 ? 0.1 + 0.26 * u : 0.42) * k, u < 0.85 ? 0.2 : 0);
    }
    return shade;
  }
  private shadow(i: number, x: number, z: number, r: number, color: number, opacity: number): number {
    const mesh = this.shadows[i];
    if (!mesh) return i;
    mesh.visible = true;
    mesh.position.set(x, 0.07 + i * 0.0005, z);
    mesh.scale.setScalar(r);
    mesh.material.color.set(color);
    mesh.material.opacity = opacity;
    return i + 1;
  }
}
