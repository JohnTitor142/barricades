// Les grands moments : la garde parfaite (éclat bleu et or), la plaie qui éclate (gerbe de braise) et le duel de force (or et blanc).
// Un éclair en étoile et un anneau face à la caméra, une onde au sol, des étincelles. Tout est dessiné ici, sans image.
import * as THREE from 'three';

const N = 72; // côté de l'image, en pixels du jeu
const METRES = 46 / 480; // comme dans effets.ts
const FRAMES = [40, 45, 50, 55, 60, 70, 80, 90]; // ms : très vif au début
const LENGTH = FRAMES.reduce((a, b) => a + b);
const WAVE_MS = 380;
const SPARK_MS = 620;

type Color = [number, number, number];
interface Look { colors: Color[]; rays: number; sparks: number; wave: number; reach: number } // colors : du cœur au bord ; wave : rayon de l'onde (m)
const LOOKS = {
  parfaite: { colors: [[255, 255, 255], [206, 244, 255], [96, 196, 255], [255, 208, 92]], rays: 8, sparks: 22, wave: 5, reach: 9 },
  rupture: { colors: [[255, 252, 220], [255, 214, 84], [255, 122, 30], [176, 26, 14]], rays: 11, sparks: 34, wave: 6, reach: 12 },
  duel: { colors: [[255, 255, 255], [255, 240, 190], [255, 190, 90], [96, 196, 255]], rays: 14, sparks: 46, wave: 8, reach: 13 },
} satisfies Record<string, Look>;
export type ShockName = keyof typeof LOOKS;

/** Une image de l'éclair, à l'avancement k (de 0 à 1). */
function paint({ colors, rays }: Look, k: number): THREE.DataTexture {
  const data = new Uint8Array(N * N * 4);
  const put = (x: number, y: number, c: Color) => data.set([...c, 255], (y * N + x) * 4);
  const open = 1 - (1 - k) ** 3;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [dx, dy] = [x + 0.5 - N / 2, y + 0.5 - N / 2];
    const d = Math.hypot(dx, dy);
    const turn = ((Math.atan2(dy, dx) / (2 * Math.PI)) * rays + rays + 0.25) % 1;
    const which = Math.floor((Math.atan2(dy, dx) / (2 * Math.PI)) * rays + rays + 0.25) % rays;
    const long = (which % 2 ? 0.62 : 1) * (N / 2) * Math.min(1, 0.45 + 1.1 * open); // un rayon sur deux est court
    const from = (N / 2) * 0.95 * Math.max(0, k * 1.35 - 0.3); // ils se vident depuis le centre
    const thick = 4.6 * (1 - k) * (1 - d / long);
    const off = Math.abs(turn - 0.5) * ((2 * Math.PI) / rays) * d;
    const ring = Math.abs(d - (N / 2 - 3) * open);
    if (k < 0.3 && d < 13 * (1 - k * 2.2)) put(x, y, colors[d < 8 * (1 - k * 2) ? 0 : 1]);
    else if (d < long && d >= from && off < thick) put(x, y, colors[off < thick * 0.4 ? 0 : off < thick * 0.75 ? 1 : 2]);
    else if (k < 0.85 && ring < 2.6 * (1 - k)) put(x, y, colors[ring < 0.8 ? 1 : k < 0.45 ? 2 : 3]);
  }
  const map = new THREE.DataTexture(data, N, N);
  Object.assign(map, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, colorSpace: THREE.SRGBColorSpace, needsUpdate: true });
  return map;
}

interface Spark { mesh: THREE.Sprite; v: THREE.Vector3; life: number }
interface Playing { frames: THREE.Texture[]; star: THREE.Sprite; wave: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; sparks: Spark[]; look: Look; size: number; age: number }

export class Shocks {
  private readonly frames = Object.fromEntries(Object.entries(LOOKS).map(([name, look]) => [name, FRAMES.map((_, i) => paint(look as Look, i / FRAMES.length))]));
  private readonly ring = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2);
  private readonly scene: THREE.Scene;
  private playing: Playing[] = [];
  constructor(scene: THREE.Scene) { this.scene = scene; }

  /** way : direction où partent les étincelles (à plat) ; sans elle, tout autour. */
  play(name: ShockName, at: THREE.Vector3, size = 1, way?: { x: number; z: number }): void {
    const look: Look = LOOKS[name];
    const tint = (c: Color) => new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
    const frames = this.frames[name];
    const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: frames[0], depthTest: false, depthWrite: false, alphaTest: 0.05 }));
    star.position.copy(at);
    star.scale.setScalar(N * METRES * size);
    star.renderOrder = 6;
    const wave = new THREE.Mesh(this.ring, new THREE.MeshBasicMaterial({ color: tint(look.colors[2]), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    wave.position.copy(at).setY(0.13);
    wave.renderOrder = 0.6;
    const sparks = Array.from({ length: look.sparks }, (_, i): Spark => {
      const mesh = new THREE.Sprite(new THREE.SpriteMaterial({ color: tint(look.colors[1 + (i % 3)]), depthTest: false, depthWrite: false }));
      mesh.position.copy(at);
      mesh.scale.setScalar(METRES * (i % 3 ? 2 : 3));
      mesh.renderOrder = 5.5;
      const turn = way ? Math.atan2(way.z, way.x) + (Math.random() - 0.5) * 2.4 : Math.random() * 2 * Math.PI;
      const speed = look.reach * (0.4 + 0.8 * Math.random());
      return { mesh, v: new THREE.Vector3(Math.cos(turn) * speed, 2 + 7 * Math.random(), Math.sin(turn) * speed), life: SPARK_MS * (0.5 + 0.5 * Math.random()) };
    });
    this.scene.add(star, wave, ...sparks.map((s) => s.mesh));
    this.playing.push({ frames, star, wave, sparks, look, size, age: 0 });
  }

  get count(): number { return this.playing.length; }
  clear(): void { for (const p of this.playing) this.drop(p); this.playing = []; }
  private drop({ star, wave, sparks }: Playing): void {
    for (const o of [star, wave, ...sparks.map((s) => s.mesh)]) { this.scene.remove(o); o.material.dispose(); }
  }

  /** Avance même pendant l'arrêt à l'impact : c'est là qu'on le voit le mieux. */
  draw(ms: number): void {
    this.playing = this.playing.filter((p) => {
      p.age += ms;
      if (p.age > SPARK_MS) { this.drop(p); return false; }
      let left = p.age;
      const frame = FRAMES.findIndex((x) => (left -= x) < 0);
      p.star.visible = p.age < LENGTH;
      if (frame >= 0) p.star.material.map = p.frames[frame];
      const k = Math.min(1, p.age / WAVE_MS);
      p.wave.visible = k < 1;
      p.wave.scale.setScalar(p.look.wave * p.size * (1 - (1 - k) ** 2) + 0.1);
      p.wave.material.opacity = 0.9 * (1 - k);
      const dt = ms / 1000;
      for (const { mesh, v, life } of p.sparks) {
        mesh.visible = p.age < life;
        v.y -= 20 * dt;
        mesh.position.addScaledVector(v, dt);
        if (mesh.position.y < 0.1) { mesh.position.y = 0.1; v.set(v.x * 0.5, Math.abs(v.y) * 0.35, v.z * 0.5); }
      }
      return true;
    });
  }
}
