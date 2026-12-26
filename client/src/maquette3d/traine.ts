// La traînée lumineuse que laisse la POINTE d'une arme pendant une frappe, la mienne et celles des alliés. Purement visuel.
// Tout tient dans un seul maillage, dessiné en un seul ordre : quatre joueurs ne coûtent pas plus cher à un téléphone qu'un seul.
import * as THREE from 'three';
import { ARMS } from '../../../shared/src/content/arsenal.ts';
import { auraOf } from '../../../shared/src/content/elements.ts';
import { moveOf, swinging } from '../../../shared/src/slayer.ts';
import type { Chasseur } from './chasseur.ts';

/** Réglages par type d'arme. wide : part de la lame qui brille, depuis la pointe ; life : ms avant de s'effacer ; halo : rayon à la pointe (m). */
const LOOKS: Record<string, { wide: number; life: number; halo: number }> = {
  epee: { wide: 0.12, life: 450, halo: 0.5 },
  lames: { wide: 0.12, life: 300, halo: 0.32 },
  lance: { wide: 0.08, life: 380, halo: 0.42 },
};
const PLAIN = 0xffffff; // une arme sans élément
const HALO_MS = 110; // le halo s'éteint vite une fois la frappe finie
const CUTS = 4; // points dessinés entre deux pas des règles : une frappe de 70 ms n'en compte que quatre, l'arc serait anguleux
const MAX = 1600; // points dessinés au plus, tous joueurs confondus

/** Couleur de la traînée d'une arme : celle de son élément ou de son altération, blanc sinon. */
export const glowOf = (arm: string): THREE.Color => new THREE.Color(ARMS[arm].charge ? auraOf(ARMS[arm].charge!.kind).color : PLAIN);

interface Tip { bone: THREE.Bone; at: THREE.Vector3 } // at : dans le repère de l'os, dont y suit la lame
const HELD = ['sword', 'blade_R', 'blade_L', 'lance'];
const known = new WeakMap<THREE.Object3D, Tip[]>();
/** La pointe de chaque lame tenue, mesurée sur le modèle : les armes d'un même type n'ont pas toutes la même longueur. */
export function tipsOf(root: THREE.Object3D): Tip[] {
  const arm = root.getObjectByName('arme');
  if (!arm) return [];
  let tips = known.get(arm); // changer d'arme change cet objet (armes.ts)
  if (tips) return tips;
  const points = new Map<THREE.Bone, THREE.Vector3[]>();
  arm.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    const [at, bones, weights] = ['position', 'skinIndex', 'skinWeight'].map((name) => o.geometry.getAttribute(name));
    const { skeleton, bindMatrix } = o;
    for (const i of new Set<number>(o.geometry.index!.array)) { // les morceaux d'origine partagent les points de tout le corps : seuls comptent ceux qu'ils dessinent
      let best = 0;
      for (let k = 1; k < 4; k++) if (weights.getComponent(i, k) > weights.getComponent(i, best)) best = k;
      const n = bones.getComponent(i, best);
      const bone = skeleton.bones[n];
      if (!HELD.includes(bone.name)) continue;
      if (!points.has(bone)) points.set(bone, []);
      points.get(bone)!.push(new THREE.Vector3().fromBufferAttribute(at, i).applyMatrix4(bindMatrix).applyMatrix4(skeleton.boneInverses[n]));
    }
  });
  tips = [...points].map(([bone, all]) => {
    const top = all.reduce((most, p) => Math.max(most, p.y), 0);
    const end = all.filter((p) => p.y > 0.98 * top); // le milieu du bout, qui n'est pas toujours dans l'axe
    return { bone, at: end.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(end.length) };
  });
  known.set(arm, tips);
  return tips;
}

interface Point { tip: THREE.Vector3; back: THREE.Vector3; t: number } // back : de la pointe vers la poignée, longueur de ce qui brille
interface Stroke { bone: THREE.Bone; color: THREE.Color; life: number; halo: number; last: number; points: Point[] }

export class Trails {
  private strokes: Stroke[] = [];
  private clock = 0; // ms de jeu : l'arrêt à l'impact fige aussi la traînée, et elle ne dépend pas des images par seconde
  private readonly at = new THREE.BufferAttribute(new Float32Array(MAX * 9), 3).setUsage(THREE.DynamicDrawUsage);
  private readonly off = new THREE.BufferAttribute(new Float32Array(MAX * 6), 2).setUsage(THREE.DynamicDrawUsage); // écart à la ligne de la pointe, de 0 à 1
  private readonly tint = new THREE.BufferAttribute(new Float32Array(MAX * 12), 4).setUsage(THREE.DynamicDrawUsage);
  private readonly index = new THREE.BufferAttribute(new Uint16Array(MAX * 12), 1).setUsage(THREE.DynamicDrawUsage);
  private readonly geometry = new THREE.BufferGeometry().setAttribute('position', this.at).setAttribute('off', this.off).setAttribute('tint', this.tint).setIndex(this.index);
  private vertices = 0;
  private corners = 0;

  constructor(scene: THREE.Scene) {
    const mesh = new THREE.Mesh(this.geometry, new THREE.ShaderMaterial({
      vertexShader: 'attribute vec2 off; attribute vec4 tint; varying vec2 vOff; varying vec4 vTint; void main() { vOff = off; vTint = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec2 vOff; varying vec4 vTint;
        void main() {
          float near = max(0.0, 1.0 - length(vOff)); // 1 sur la ligne que suit la pointe
          gl_FragColor = vec4(mix(vTint.rgb, vec3(1.0), 0.35 * pow(near, 10.0)), vTint.a * pow(near, 1.2)); // blanc au cœur
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }));
    mesh.frustumCulled = false; // sa boîte n'est jamais à jour
    mesh.renderOrder = 3;
    this.geometry.setDrawRange(0, 0);
    scene.add(mesh);
  }

  /** À chaque pas des règles, pour chaque chasseur visible. Pour l'instant tous les coups de lame brillent : c'est ici qu'on choisira lesquels. */
  follow(hero: Chasseur, arm: string): void {
    if (swinging(hero.h) < 0 || moveOf(hero.h)!.arrows) return;
    const look = LOOKS[hero.weapon.id];
    const hot = hero.h.fury || (hero.weapon.fury !== undefined && hero.h.move === hero.weapon.fury.finale);
    // En furie, plus large et plus longue ; sa couleur reste celle de l'élément, ce sont les lames qui rougissent (chasseur.ts).
    const [wide, life, halo] = hot ? [1.6 * look.wide, 1.5 * look.life, 1.4 * look.halo] : [look.wide, look.life, look.halo];
    hero.place();
    hero.root.updateMatrixWorld(true);
    for (const { bone, at } of tipsOf(hero.root)) {
      const tip = bone.localToWorld(at.clone());
      const back = bone.getWorldPosition(new THREE.Vector3()).sub(tip).multiplyScalar(wide);
      let stroke = this.strokes.findLast((s) => s.bone === bone);
      const before = stroke?.points.at(-1);
      // Deux frappes d'un même coup laissent deux traces, et un allié replacé d'un coup par le réseau n'en tire pas une à travers l'arène.
      if (!stroke || !before || this.clock - stroke.last > 25 || before.tip.distanceTo(tip) > 3) this.strokes.push(stroke = { bone, color: glowOf(arm), life, halo, last: 0, points: [] });
      stroke.last = this.clock;
      if (stroke.points.length && before!.tip.distanceTo(tip) < 0.01) continue; // arrêtée : deux points confondus n'ont pas de direction
      stroke.points.push({ tip, back, t: this.clock });
    }
  }

  step(ms: number): void {
    this.clock += ms;
    for (const s of this.strokes) s.points = s.points.filter((p) => this.clock - p.t < s.life);
    this.strokes = this.strokes.filter((s) => s.points.length);
  }
  clear(): void { this.strokes = []; }
  /** Pour tools/traine.mjs. */
  get live(): readonly Stroke[] { return this.strokes; }

  private put(p: THREE.Vector3, x: number, y: number, c: THREE.Color, alpha: number): void {
    this.at.setXYZ(this.vertices, p.x, p.y, p.z);
    this.off.setXY(this.vertices, x, y);
    this.tint.setXYZW(this.vertices++, c.r, c.g, c.b, alpha);
  }
  private face(...corners: number[]): void { for (const c of corners) this.index.setX(this.corners++, c); }

  draw(camera: THREE.Camera): void {
    if (!this.strokes.length && !this.corners) return;
    this.vertices = this.corners = 0;
    const [eye, right, up] = [new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld), new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1)];
    for (const s of this.strokes) {
      const line = smooth(s.points);
      if (this.vertices + 3 * line.length + 4 > 3 * MAX) break;
      line.forEach((p, i) => {
        // Le ruban fait face à la caméra : vu de dos, un coup vertical ou un estoc ne serait sinon qu'un trait.
        const way = line[Math.min(i + 1, line.length - 1)].tip.clone().sub(line[Math.max(i - 1, 0)].tip);
        const side = way.cross(eye.clone().sub(p.tip)).normalize();
        const wide = p.back.length();
        const lean = side.dot(p.back) / wide; // il s'étale du côté de la lame ; pour un estoc, autant des deux côtés
        const alpha = 1 - (this.clock - p.t) / s.life;
        this.put(p.tip.clone().addScaledVector(side, wide * (0.3 + 0.7 * Math.max(0, lean))), 0, 1, s.color, alpha);
        this.put(p.tip, 0, 0, s.color, alpha);
        this.put(p.tip.clone().addScaledVector(side, -wide * (0.3 + 0.7 * Math.max(0, -lean))), 0, 1, s.color, alpha);
        const n = this.vertices;
        if (i) this.face(n - 6, n - 5, n - 3, n - 5, n - 2, n - 3, n - 5, n - 4, n - 2, n - 4, n - 1, n - 2);
      });
      const glow = 1 - (this.clock - s.last) / HALO_MS;
      if (glow <= 0) continue;
      const n = this.vertices;
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.put(s.points.at(-1)!.tip.clone().addScaledVector(right, x * s.halo).addScaledVector(up, y * s.halo), x, y, s.color, glow);
      this.face(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    this.at.needsUpdate = this.off.needsUpdate = this.tint.needsUpdate = this.index.needsUpdate = true;
    this.geometry.setDrawRange(0, this.corners);
  }
}

/** Une courbe qui passe par tous les points (Catmull-Rom), au lieu de segments droits. */
function smooth(points: Point[]): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let n = 0; n < CUTS; n++) {
      const k = n / CUTS;
      const on = (axis: 'x' | 'y' | 'z') => THREE.MathUtils.lerp(b.tip[axis], c.tip[axis], k)
        + 0.5 * k * (1 - k) * ((1 - k) * (c.tip[axis] - a.tip[axis] - 2 * (c.tip[axis] - b.tip[axis])) - k * (d.tip[axis] - b.tip[axis] - 2 * (c.tip[axis] - b.tip[axis])));
      out.push({ tip: new THREE.Vector3(on('x'), on('y'), on('z')), back: b.back.clone().lerp(c.back, k), t: b.t + (c.t - b.t) * k });
    }
  }
  if (points.length) out.push(points.at(-1)!);
  return out;
}
