// Essai d'impact (touche B, docs/GRAPHISMES.md) : ce qui fait peser un coup. Pendant l'arrêt à l'impact le monstre tremble et la
// caméra encaisse ; des éclats partent de la plaie ; la poussière se lève là où une patte retombe. Rien ici ne touche aux règles.
import * as THREE from 'three';
import type { Volumes } from './volumes.ts';

const DUST = 0xb09a7c;
const rand = (a: number, b: number) => a + (b - a) * Math.random();

export class Impacts {
  on = false;
  /** Décalages à ajouter à l'image, et à elle seule. */
  readonly shiver = new THREE.Vector3();
  readonly kick = new THREE.Vector3();
  private readonly push = new THREE.Vector3();
  private age = 1e9;
  private force = 0;
  private flip = 1;
  private readonly fx: Volumes;
  private readonly point = new THREE.Vector3();
  private readonly feet = new Map<THREE.Object3D, { name: string; bones: THREE.Object3D[]; floor: number; top: number; up: boolean; fell: number }[]>();

  constructor(fx: Volumes) { this.fx = fx; }

  /** L'arrêt à l'impact, un peu allongé pour les coups légers : sous 70 ms on ne le voit pas. */
  stop(freeze: number): number { return this.on ? Math.max(70, freeze) : freeze; }

  /** Un coup porté (au) depuis `from`. */
  hit(at: THREE.Vector3, from: THREE.Vector3, damage: number, weak: boolean): void {
    if (!this.on) return;
    const force = Math.min(1, 0.2 + damage / 200);
    const way = at.clone().sub(from).setY(0).normalize();
    this.push.copy(way);
    this.force = force;
    this.age = 0;
    // Les éclats ressortent vers le chasseur et sur les côtés : ils ne disparaissent pas dans le corps du monstre.
    const back = Math.atan2(-way.z, -way.x);
    // Le point d'impact est sur la boule de touche, souvent sous la peau du modèle : les éclats partent d'un peu devant.
    const out = { x: at.x - way.x, y: at.y + 0.4, z: at.z - way.z };
    const spray = (stuff: 'streak' | 'rock', count: number, speed: number, r: number, color: number, life: number) => {
      for (let i = 0; i < count; i++) {
        const a = back + rand(-1.3, 1.3);
        const v = speed * rand(0.35, 1);
        const lead = stuff === 'streak' ? 0.07 : 0; // déjà un peu parti : la gerbe se voit dès la première image
        this.fx.bit(stuff, { x: out.x + Math.cos(a) * v * lead, y: out.y, z: out.z + Math.sin(a) * v * lead }, [Math.cos(a) * v, speed * rand(0.15, 0.85), Math.sin(a) * v], r * rand(0.6, 1.3), life * rand(0.6, 1.2), color);
      }
    };
    spray('streak', Math.round(7 + 22 * force), 13 + 12 * force, 0.15 + 0.1 * force, weak ? 0xff4a26 : 0xffb22e, 300 + 200 * force);
    if (force > 0.35 || weak) spray('rock', Math.round(3 + 8 * force), 5 + 3 * force, 0.14 + 0.1 * force, weak ? 0x8a2c22 : 0x6a5a52, 1100);
    if (force > 0.5) this.fx.roll({ x: at.x, z: at.z }, 0.6, 3 + 3 * force, Math.round(8 + 8 * force), { r: 0.35 + 0.3 * force, life: 600, color: DUST });
  }

  /** Une attaque qui ébranle le sol : une couronne de poussière autour de lui. */
  slam(at: { x: number; z: number }, size: number): void {
    if (!this.on) return;
    this.fx.roll(at, 1.5 * size, 5 * size, 22, { r: 0.5 * size, life: 900, color: DUST });
    this.fx.rocks(at, 8, { speed: 6, spread: 2 * size, r: 0.14 * size });
  }

  /** Chaque image : le tremblement pendant l'arrêt, puis la caméra qui revient. ms réelles : l'arrêt ne les fige pas. */
  frame(ms: number, frozen: boolean): void {
    this.age += ms;
    this.flip = -this.flip;
    const k = this.on ? this.force * Math.exp(-this.age / 75) : 0;
    this.kick.copy(this.push).multiplyScalar(0.55 * k * Math.cos(this.age / 28));
    this.kick.y = 0.25 * k * Math.sin(this.age / 17);
    const shake = this.on && frozen ? 0.07 + 0.2 * this.force : 0;
    this.shiver.set(-this.push.z, 0, this.push.x).multiplyScalar(shake * this.flip);
  }

  /** La poussière des pas : un membre qui s'était levé et revient au sol. Marche pour tous les monstres à pattes, sans liste par monstre. */
  steps(root: THREE.Object3D, size: number, ms: number): void {
    if (!this.on || ms <= 0) return;
    let feet = this.feet.get(root);
    if (!feet) {
      const groups = new Map<string, THREE.Object3D[]>();
      root.traverse((o) => {
        const name = /^((?:foot|hand|toe|claw|leg\d|mid|rear|scythe)_[LR])/.exec(o.name)?.[1];
        if (o instanceof THREE.Bone && name) groups.set(name, [...(groups.get(name) ?? []), o]);
      });
      this.feet.set(root, feet = [...groups].map(([name, bones]) => ({ name, bones, floor: Infinity, top: 0, up: false, fell: 0 })));
    }
    for (const foot of feet) {
      let y = Infinity;
      let low = foot.bones[0];
      for (const bone of foot.bones) { const h = bone.getWorldPosition(this.point).y; if (h < y) [y, low] = [h, bone]; }
      foot.floor = Math.min(foot.floor, y); // sa hauteur posée, apprise en le regardant
      if (y > foot.floor + 0.3 * size) { foot.up = true; foot.top = Math.max(foot.top, y); foot.fell = 0; }
      else if (foot.up) {
        foot.fell += ms;
        if (y > foot.floor + 0.12 * size) continue;
        const hard = Math.min(1, (foot.top - foot.floor) / (2.5 * size)) * (foot.fell < 260 ? 1 : 0.5); // tombé de haut et vite : un choc
        low.getWorldPosition(this.point);
        const at = { x: this.point.x, z: this.point.z };
        this.fx.roll(at, 0.3 * size, (1.4 + 2.2 * hard) * size, Math.round(4 + 10 * hard), { r: (0.22 + 0.3 * hard) * size, life: 500 + 400 * hard, color: DUST });
        if (hard > 0.6) this.fx.rocks(at, 4, { speed: 4, r: 0.12 * size });
        [foot.up, foot.top, foot.fell] = [false, 0, 0];
      }
    }
  }
}
