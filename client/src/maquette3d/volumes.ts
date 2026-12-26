// Effets en volume : cailloux, poussière, flammes, traits, anneaux, marques au sol et traînées. Ce sont de vrais objets de la scène,
// posés à leur place : ils restent justes sous tous les angles de caméra (une image tournée vers la caméra, elle, décolle du sol).
// Tout se déduit de l'âge : aucun calcul d'un pas à l'autre.
import * as THREE from 'three';
import { type Flame, flameColor, flameHue } from './flammes.ts';
import { toon } from './scene.ts';

export interface Spot { x: number; y?: number; z: number }
type Stuff = 'rock' | 'dust' | 'fire' | 'streak';
export type Mark = 'crack' | 'scorch' | 'gouge' | 'fangs';

const MAX: Record<Stuff, number> = { rock: 420, dust: 520, fire: 520, streak: 300 };
const DRAG = 3.4; // la poussière et les flammes sont vite freinées par l'air
const FALL = 26; // m/s²
const UP = new THREE.Vector3(0, 1, 0);

interface Bit { stuff: Stuff; at: THREE.Vector3; v: THREE.Vector3; r: number; life: number; age: number; color: THREE.Color; axis: THREE.Vector3; cool: number; flame: Flame }
interface Ring { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; at: THREE.Vector3; way: THREE.Vector3; from: number; to: number; life: number; age: number; drift: number }
interface Print { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; life: number; age: number }
interface Trail { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; color: THREE.Color; life: number; points: { a: THREE.Vector3; b: THREE.Vector3; age: number }[] }

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Une marque dessinée point par point, blanche : la couleur vient de la matière. */
function stencil(size: number, ink: (pen: CanvasRenderingContext2D) => void): THREE.Texture {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = pen.strokeStyle = '#fff';
  ink(pen);
  const map = new THREE.CanvasTexture(canvas);
  return Object.assign(map, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false, colorSpace: THREE.SRGBColorSpace });
}
const wobble = (n: number) => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); }; // le même dessin à chaque partie
const MARKS: Record<Mark, () => THREE.Texture> = {
  crack: () => stencil(96, (pen) => { // des fentes qui partent du centre et se divisent
    const split = (x: number, y: number, a: number, long: number, wide: number, seed: number) => {
      for (let i = 0; i < long; i++) {
        a += (wobble(seed + i * 3.1) - 0.5) * 0.7;
        x += Math.cos(a) * 1.5;
        y += Math.sin(a) * 1.5;
        const w = Math.max(1, Math.round(wide * (1 - i / long)));
        pen.fillRect(Math.round(x), Math.round(y), w, w);
        if (wide > 1.5 && i % 9 === 6) split(x, y, a + (i % 2 ? 0.8 : -0.8), long * 0.4, 1, seed + i);
      }
    };
    for (let i = 0; i < 9; i++) split(48, 48, (i / 9) * 2 * Math.PI + wobble(i) * 0.4, 20 + 10 * wobble(i + 40), 4, i * 17);
  }),
  scorch: () => stencil(48, (pen) => {
    for (let x = 0; x < 48; x++) for (let y = 0; y < 48; y++) {
      const [a, d] = [Math.atan2(y - 24, x - 24), Math.hypot(x - 24, y - 24) / 23];
      const edge = 0.72 + 0.14 * Math.sin(a * 5 + 1) + 0.1 * Math.sin(a * 11);
      if (d < edge && (d < edge - 0.2 || (x + y) % 2)) pen.fillRect(x, y, 1, 1);
    }
  }),
  gouge: () => stencil(48, (pen) => { // trois griffures dans le sens de la longueur (haut-bas)
    for (const [x, from, to] of [[12, 6, 40], [23, 0, 48], [34, 8, 44]]) for (let y = from; y < to; y++) {
      const w = 4 * Math.sqrt(Math.sin((Math.PI * (y - from + 1)) / (to - from + 1)));
      pen.fillRect(Math.round(x - w / 2 + Math.sin(y / 7)), y, Math.max(1, Math.round(w)), 1);
    }
  }),
  fangs: () => stencil(64, (pen) => { // l'empreinte d'une mâchoire : deux rangées de crocs face à face
    for (const side of [-1, 1]) for (let i = -3; i <= 3; i++) {
      const [x, y] = [32 + i * 7.6, 32 + side * (25 - 1.5 * i * i)];
      const long = i % 2 ? 11 : 16;
      for (let k = 0; k < long; k++) { const w = Math.max(1, Math.round(6 * (1 - k / long))); pen.fillRect(Math.round(x - w / 2), Math.round(y - side * k), w, 1); }
    }
  }),
};

export class Volumes {
  private readonly scene: THREE.Scene;
  private readonly pools: Record<Stuff, THREE.InstancedMesh>;
  private readonly marks: Record<Mark, THREE.Texture>;
  private readonly plane = new THREE.PlaneGeometry(2, 2);
  private bits: Bit[] = [];
  private rings: Ring[] = [];
  private prints: Print[] = [];
  private readonly trails = new Map<string, Trail>();
  private layer = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    const pool = (stuff: Stuff, geometry: THREE.BufferGeometry, material: THREE.Material) => {
      const mesh = new THREE.InstancedMesh(geometry, material, MAX[stuff]);
      mesh.frustumCulled = false;
      mesh.setColorAt(0, flameColor('feu', 0)); // crée le tableau des couleurs avant le premier dessin
      mesh.count = 0;
      scene.add(mesh);
      return mesh;
    };
    this.pools = {
      rock: pool('rock', new THREE.IcosahedronGeometry(1, 0), toon(0xffffff)),
      dust: pool('dust', new THREE.IcosahedronGeometry(1, 1), toon(0xffffff)),
      fire: pool('fire', new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial()),
      streak: pool('streak', new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()),
    };
    this.pools.rock.castShadow = true;
    this.marks = Object.fromEntries(Object.entries(MARKS).map(([id, make]) => [id, make()])) as Record<Mark, THREE.Texture>;
    // Un de chaque, minuscule, dès le menu : la carte graphique prépare ses programmes avant le combat (`clear` les retire).
    const speck = { x: 0, z: 0 };
    this.ring(speck, 0.001, 0.001, 1, 0);
    this.print('scorch', speck, 0.001, 0.001, 0, 1, 0);
    for (let i = 0; i < 2; i++) this.trail('croc', new THREE.Vector3(), new THREE.Vector3(), 0, 1);
  }

  /** Un morceau, lancé à la vitesse v (m/s). delay : il apparaît plus tard (ms). */
  bit(stuff: Stuff, at: Spot, v: [number, number, number], r: number, life: number, color = 0xffffff, delay = 0, flame: Flame = 'feu'): void {
    this.bits.push({ flame, stuff, at: new THREE.Vector3(at.x, at.y ?? 0, at.z), v: new THREE.Vector3(...v), r, life, age: -delay, color: new THREE.Color(color), axis: new THREE.Vector3().randomDirection(), cool: 0.3 * Math.random() });
  }

  /** Des cailloux arrachés au sol : ils retombent et y restent un moment. */
  rocks(at: Spot, count: number, { speed = 7, r = 0.25, spread = 0.5, color = 0x7d7160 } = {}): void {
    for (let i = 0; i < count; i++) {
      const [a, k] = [rand(0, 2 * Math.PI), rand(0.35, 1)];
      const from = spread * Math.random();
      this.bit('rock', { x: at.x + Math.cos(a) * from, y: 0.1, z: at.z + Math.sin(a) * from }, [Math.cos(a) * speed * k * 0.7, speed * rand(0.6, 1.25), Math.sin(a) * speed * k * 0.7], r * rand(0.45, 1.2), rand(1100, 1900), color);
    }
  }

  /** Un souffle de fatigue : de la buée qui sort de la gueule et monte. */
  breath(at: Spot, r: number): void {
    for (let i = 0; i < 6; i++) this.bit('dust', at, [rand(-1, 1) * r, rand(0.8, 1.8), rand(-1, 1) * r], r * rand(0.35, 0.7), rand(600, 1000), 0xdfe9ee);
  }

  /** De la poussière qui roule au ras du sol vers l'extérieur, de `from` à environ `to` mètres. */
  roll(at: Spot, from: number, to: number, count: number, { r = 0.6, life = 750, color = 0xb09a7c } = {}): void {
    for (let i = 0; i < count; i++) {
      const a = ((i + Math.random()) / count) * 2 * Math.PI;
      const speed = (to - from) * DRAG * rand(0.75, 1);
      this.bit('dust', { x: at.x + Math.cos(a) * from, y: r * 0.35, z: at.z + Math.sin(a) * from }, [Math.cos(a) * speed, rand(0.3, 1.6), Math.sin(a) * speed], r * rand(0.6, 1.15), life * rand(0.7, 1.15), color);
    }
  }

  /** Une explosion : flammes (ou gerbe d'eau, de glace, d'éclairs) qui montent, puis fumée, et le sol noirci. */
  blast(at: Spot, r: number, scorched = true, flame: Flame = 'feu'): void {
    const y = at.y ?? 0.4;
    for (let i = 0; i < 30; i++) {
      const [a, k] = [rand(0, 2 * Math.PI), Math.sqrt(Math.random())];
      this.bit('fire', { x: at.x, y, z: at.z }, [Math.cos(a) * r * DRAG * k * 0.85, r * rand(0.6, 3.4) * (1.25 - k), Math.sin(a) * r * DRAG * k * 0.85], r * rand(0.16, 0.36), rand(380, 760), 0xffffff, 0, flame);
    }
    this.sparks({ x: at.x, y, z: at.z }, 8, 3.2 * r, 0.09 * r, flameHue(flame));
    if (scorched) this.print('scorch', at, r, r, 0, 2600, 0x1d1513);
  }

  /** Des éclats fins qui partent en tous sens (vers le haut), étirés par leur vitesse. */
  sparks(at: Spot, count: number, speed: number, r: number, color: number, life = 420): void {
    for (let i = 0; i < count; i++) {
      const a = rand(0, 2 * Math.PI);
      this.bit('streak', at, [Math.cos(a) * speed * rand(0.4, 1), speed * rand(0.2, 1), Math.sin(a) * speed * rand(0.4, 1)], r, life * rand(0.6, 1.2), color);
    }
  }

  /** Un anneau qui s'ouvre de `from` à `to` mètres. Posé au sol, ou face à `way` ; drift : mètres parcourus dans ce sens. */
  ring(at: Spot, from: number, to: number, life: number, color: number, { wide = 0.12, way = UP, drift = 0, delay = 0 } = {}): void {
    const mesh = new THREE.Mesh(this.plane, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { color: { value: new THREE.Color(color) }, k: { value: 0 }, wide: { value: wide }, size: { value: to } },
      vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // Des carreaux de quelques centimètres, et un bord qui s'effrite avec l'âge : l'anneau se casse au lieu de pâlir.
      fragmentShader: `uniform vec3 color; uniform float k, wide, size; varying vec2 at;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          float cell = max(8.0, size * 7.0);
          vec2 p = (floor(at * cell) + 0.5) / cell;
          float d = length(p);
          float band = (1.0 - d) / wide;
          if (d > 1.0 || band > 1.0 || hash(floor(at * cell)) < k * k * 1.1 + band * 0.35 - 0.1) discard;
          gl_FragColor = vec4(mix(color, vec3(1.0), band < 0.3 ? 0.45 : 0.0), 1.0);
        }`,
    }));
    mesh.renderOrder = 0.45;
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), way.clone().normalize());
    this.scene.add(mesh);
    this.rings.push({ mesh, at: new THREE.Vector3(at.x, at.y ?? 0.1, at.z), way: way.clone().normalize(), from, to, life, age: -delay, drift });
  }

  /** Une marque laissée au sol, `along` tournée vers l'angle `turn` (rotation autour de la verticale), qui s'efface à la fin. */
  print(mark: Mark, at: Spot, across: number, along: number, turn: number, life: number, color: number): void {
    const mesh = new THREE.Mesh(this.plane, new THREE.MeshBasicMaterial({ map: this.marks[mark], color, transparent: true, alphaTest: 0.05, depthWrite: false }));
    mesh.rotation.set(-Math.PI / 2, 0, turn);
    mesh.scale.set(across, along, 1);
    this.layer = (this.layer + 1) % 40;
    mesh.position.set(at.x, 0.025 + this.layer * 0.0006, at.z);
    mesh.renderOrder = 0.3;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.prints.push({ mesh, life, age: 0 });
    if (this.prints.length > 70) this.erase(this.prints.shift()!);
  }

  /** Traînée d'une partie du monstre : à appeler à chaque pas avec ses deux bords ; elle s'efface seule. */
  trail(id: string, a: THREE.Vector3, b: THREE.Vector3, color: number, life: number): void {
    let trail = this.trails.get(id);
    if (!trail) {
      const geometry = new THREE.BufferGeometry();
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      mesh.frustumCulled = false;
      mesh.renderOrder = 0.6;
      this.scene.add(mesh);
      this.trails.set(id, trail = { mesh, color: new THREE.Color(), life, points: [] });
    }
    trail.color.set(color);
    trail.life = life;
    trail.points.push({ a: a.clone(), b: b.clone(), age: 0 });
  }

  step(ms: number): void {
    for (const list of [this.bits, this.rings, this.prints, ...[...this.trails.values()].map((t) => t.points)]) for (const one of list) one.age += ms;
    this.bits = this.bits.filter((b) => b.age < b.life);
    this.rings = this.rings.filter((r) => r.age < r.life || this.erase(r));
    this.prints = this.prints.filter((p) => p.age < p.life || this.erase(p));
    for (const t of this.trails.values()) t.points = t.points.filter((p) => p.age < t.life);
  }
  clear(): void {
    for (const one of [...this.rings, ...this.prints]) this.erase(one);
    this.bits = [];
    this.rings = [];
    this.prints = [];
    for (const t of this.trails.values()) t.points = [];
  }
  /** Pour tools/effets.mjs : combien de cailloux retombés et de marques ne touchent pas le sol. */
  floating(): number {
    return this.prints.filter(({ mesh }) => mesh.position.y > 0.06).length + this.bits.filter((b) => b.stuff === 'rock' && b.age > 200 + (2000 * b.v.y) / FALL && this.where(b).y > b.r).length;
  }
  get count(): number { return this.bits.length + this.rings.length + this.prints.length; }

  /** Où est un caillou à cet instant : tombé, il ne bouge plus. */
  private where(b: Bit, out = new THREE.Vector3()): THREE.Vector3 {
    const f = Math.min(b.age / 1000, (b.v.y + Math.sqrt(b.v.y ** 2 + 2 * FALL * b.at.y)) / FALL);
    out.copy(b.at).addScaledVector(b.v, f);
    out.y = Math.max(b.r * 0.4, b.at.y + b.v.y * f - (FALL / 2) * f * f);
    return out;
  }

  private erase({ mesh }: { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material> }): false {
    this.scene.remove(mesh);
    mesh.material.dispose();
    return false;
  }

  draw(): void {
    const n: Record<Stuff, number> = { rock: 0, dust: 0, fire: 0, streak: 0 };
    const [at, turn, scale, matrix, way, color] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Matrix4(), new THREE.Vector3(), new THREE.Color()];
    for (const b of this.bits) {
      const pool = this.pools[b.stuff];
      if (b.age < 0 || n[b.stuff] >= MAX[b.stuff]) continue;
      const [t, k] = [b.age / 1000, b.age / b.life];
      let r = b.r;
      turn.identity();
      color.copy(b.color);
      if (b.stuff === 'rock') {
        this.where(b, at);
        turn.setFromAxisAngle(b.axis, Math.min(t, (2 * b.v.y) / FALL) * 9);
        r *= Math.min(1, (1 - k) * 5);
        scale.set(r, r * 0.75, r);
      } else {
        const slide = (1 - Math.exp(-DRAG * t)) / DRAG;
        at.copy(b.at).addScaledVector(b.v, slide);
        if (b.stuff === 'streak') {
          way.copy(b.v).normalize();
          turn.setFromUnitVectors(UP, way);
          const long = b.v.length() * Math.exp(-DRAG * t) * 0.09;
          r *= Math.min(1, (1 - k) * 2);
          scale.set(r, Math.max(r, long), r);
        } else {
          r *= Math.min(1, 0.35 + 5 * k, (1 - k) * (b.stuff === 'fire' ? 2.2 : 1.7)); // elle gonfle, puis se dissipe
          scale.setScalar(r);
          at.y = Math.max(at.y, r * 0.3);
          if (b.stuff === 'fire') color.copy(flameColor(b.flame, k + b.cool)).multiply(b.color);
        }
      }
      pool.setMatrixAt(n[b.stuff], matrix.compose(at, turn, scale));
      pool.setColorAt(n[b.stuff]++, color);
    }
    for (const stuff of Object.keys(n) as Stuff[]) {
      const pool = this.pools[stuff];
      pool.count = n[stuff];
      pool.instanceMatrix.needsUpdate = true;
      pool.instanceColor!.needsUpdate = true;
    }
    for (const { mesh, at: from, way: to, age, life, drift, ...r } of this.rings) {
      mesh.visible = age >= 0;
      const k = Math.min(1, Math.max(0, age / life));
      const open = 1 - (1 - k) ** 2.2; // vite au début, puis il ralentit jusqu'à son bord
      mesh.scale.setScalar(r.from + (r.to - r.from) * open);
      mesh.position.copy(from).addScaledVector(to, drift * open);
      mesh.material.uniforms.k.value = k;
    }
    for (const { mesh, age, life } of this.prints) mesh.material.opacity = Math.min(0.85, Math.ceil(((life - age) / life) * 10) / 5); // s'efface par paliers
    for (const { mesh, points, life, color: tint } of this.trails.values()) {
      mesh.visible = points.length > 1;
      if (!mesh.visible) continue;
      const [place, shade, index]: [number[], number[], number[]] = [[], [], []];
      points.forEach((p, i) => {
        const fade = Math.ceil((1 - p.age / life) * 4) / 4;
        place.push(p.a.x, p.a.y, p.a.z, p.b.x, p.b.y, p.b.z);
        shade.push(tint.r, tint.g, tint.b, 0.25 * fade, tint.r, tint.g, tint.b, 0.9 * fade); // plus vif du côté du tranchant
        if (i && points[i - 1].age - p.age < 60) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1); // un trou dans le temps coupe la traînée
      });
      mesh.geometry.dispose();
      mesh.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(place, 3)).setAttribute('color', new THREE.Float32BufferAttribute(shade, 4)).setIndex(index);
    }
  }
}
