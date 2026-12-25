// Le feu : boules, braises qui retombent, jet de flammes. Tout est dessiné avec des boules de couleur, en un seul ordre
// d'affichage. Chaque flamme se déduit de l'âge du projectile : rien à synchroniser, et ce qu'on voit est ce qui brûle.
import * as THREE from 'three';
import { DROP, type Shot, shotAt } from '../../../shared/src/shots.ts';
import type { Disc } from './foes.ts';

const MAX = 900;
const MOUTH = { ball: 4.2, drop: 15.4 }; // hauteur de la gueule quand il crache droit devant, ou dressé vers le ciel (m)
const HEAT = [0xfff3b0, 0xffc23d, 0xff8a1f, 0xe2451a, 0x7a2416, 0x3a2a2a].map((c) => new THREE.Color(c)); // du cœur à la fumée
const noise = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

export class Fire {
  private readonly puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), MAX);
  private readonly shadows: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[];
  private readonly matrix = new THREE.Matrix4();
  private readonly color = new THREE.Color();
  private bursts: { x: number; y: number; z: number; r: number; age: number; seed: number }[] = [];
  private n = 0;

  constructor(scene: THREE.Scene) {
    this.puffs.frustumCulled = false;
    this.puffs.setColorAt(0, HEAT[0]);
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
    const k = Math.max(0, Math.min(0.999, heat)) * HEAT.length;
    this.puffs.setColorAt(this.n++, this.color.copy(HEAT[Math.floor(k)])); // des aplats, pas de dégradé
  }

  burst(x: number, y: number, z: number, r: number): void { this.bursts.push({ x, y, z, r, age: 0, seed: Math.random() * 99 }); }
  clear(): void { this.bursts = []; }
  step(ms: number): void {
    for (const b of this.bursts) b.age += ms;
    this.bursts = this.bursts.filter((b) => b.age < 520);
  }

  /** jet : disques du souffle de feu en cours. glow : 0 à 1, feu qui monte dans la gorge, en `throat`. */
  draw(shots: Shot[], jet: Disc[], glow: number, throat: THREE.Vector3 | null, now: number): void {
    this.n = 0;
    let shade = 0;
    for (const s of shots) {
      const mouth = MOUTH[s.kind];
      if (s.kind === 'ball') {
        for (let i = 0; i < 9; i++) { // la tête, puis sa traînée
          const age = s.age - i * 26;
          if (age < 0) break;
          const p = shotAt({ ...s, age });
          const y = 1.1 + Math.max(0, mouth - 1.1) * Math.max(0, 1 - age / 420) ** 2;
          const w = i ? (noise(s.id + i + Math.floor(now / 50)) - 0.5) * 0.12 * i : 0;
          this.puff(p.x + w, y + 0.09 * i, p.y - w, p.r * (1 - i * 0.085), i ? 0.12 + i * 0.1 : 0);
        }
        const p = shotAt(s);
        shade = this.shadow(shade, p.x, p.y, p.r, 0xff7a1f, 0.3);
      } else {
        const k = s.age / DROP.fallMs;
        shade = this.shadow(shade, s.tx, s.ty, DROP.r, k < 1 ? 0x1c0f0c : 0xff7a1f, k < 1 ? 0.25 + 0.4 * k : 0.7);
        if (k < 1) shade = this.shadow(shade, s.tx, s.ty, DROP.r * k, 0xff5a1f, 0.35); // se remplit : pleine, ça tombe
        if (s.age < 330) { // elle monte hors de vue…
          for (let i = 0; i < 4; i++) this.puff(s.x + (s.tx - s.x) * 0.06 * k, mouth + ((s.age - i * 22) / 1000) * 75, s.y + (s.ty - s.y) * 0.06 * k, 0.75 - i * 0.13, i * 0.2);
        } else if (k > 0.6 && k < 1) { // …et retombe droit
          for (let i = 0; i < 7; i++) this.puff(s.tx, (1 - k) * DROP.fallMs * 0.05 + 0.6 + i * 0.75, s.ty, 1.05 - i * 0.13, i * 0.13);
        }
      }
    }
    for (const b of this.bursts) {
      const k = b.age / 520;
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4 + b.seed;
        const d = b.r * Math.sqrt(noise(i + b.seed)) * (0.45 + 0.55 * Math.min(1, k * 3));
        this.puff(b.x + Math.cos(a) * d, b.y + 0.3 + noise(i * 3 + b.seed) * 2.4 * k, b.z + Math.sin(a) * d, b.r * (0.2 + 0.2 * noise(i * 7)) * (1 - k) ** 0.7, k * 1.05 + noise(i) * 0.2);
      }
    }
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
    if (throat && glow > 0) for (let i = 0; i < 6; i++) {
      const a = noise(i + Math.floor(now / 45)) * 6.28;
      this.puff(throat.x + Math.cos(a) * 0.4 * glow, throat.y + Math.sin(a) * 0.35 * glow, throat.z + Math.sin(a * 2) * 0.35 * glow, (0.6 - i * 0.06) * glow, i * 0.1);
    }
    this.puffs.count = this.n;
    this.puffs.instanceMatrix.needsUpdate = true;
    this.puffs.instanceColor!.needsUpdate = true;
    for (; shade < this.shadows.length; shade++) this.shadows[shade].visible = false;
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
