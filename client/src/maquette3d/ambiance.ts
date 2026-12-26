// Essai d'ambiance en combat (touche V, docs/GRAPHISMES.md). La priorité est la LECTURE : le décor s'assombrit, les acteurs gardent
// leur clarté, un contre-jour découpe les silhouettes, et seul le décor lointain devient flou. Coupé, l'image est celle d'avant.
import * as THREE from 'three';
import './lumieres.ts';
import type { Fx } from './scene.ts';

/** Trois lumières locales, toujours les mêmes (en changer le nombre recompilerait les matières). */
const [CORE, HIT, ARM] = [0, 1, 2];
const FLASH_MS = 160;

export class Ambiance {
  on = false;
  private readonly scene: THREE.Scene;
  private readonly sun: THREE.DirectionalLight;
  private readonly sky: THREE.HemisphereLight;
  private readonly day: { sun: number; sky: number };
  private readonly back = new THREE.DirectionalLight(0x8fb4ff, 1.8);
  private readonly lamps = [0, 1, 2].map(() => new THREE.PointLight(0xffffff, 0, 1, 1.4));
  private readonly set: { material: THREE.MeshToonMaterial; color: THREE.Color; map: THREE.Texture | null; worn: THREE.Texture | null }[] = [];
  private flashAge = FLASH_MS;
  private flashPower = 0;

  /** À construire avant que les acteurs entrent dans la scène : tout ce qui y est alors est le décor. */
  constructor(scene: THREE.Scene, sun: THREE.DirectionalLight) {
    this.scene = scene;
    this.sun = sun;
    this.sky = scene.children.find((o): o is THREE.HemisphereLight => o instanceof THREE.HemisphereLight)!;
    this.day = { sun: sun.intensity, sky: this.sky.intensity };
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshToonMaterial)) return;
      const material = o.material;
      this.set.push({ material, color: material.color.clone(), map: material.map, worn: material.map && !material.userData.noWear ? wear(material.map) : material.map });
    });
  }

  use(on: boolean): void {
    this.on = on;
    if (on) this.scene.add(this.back, this.back.target, ...this.lamps);
    else this.scene.remove(this.back, this.back.target, ...this.lamps);
    this.sun.intensity = on ? this.day.sun * 0.9 : this.day.sun;
    this.sky.intensity = on ? this.day.sky * 0.75 : this.day.sky;
    for (const { material, color, map, worn } of this.set) {
      material.color.copy(color).multiplyScalar(on ? 0.42 : 1);
      material.map = on ? worn : map;
    }
  }

  /** Un coup qui touche : un éclair au point d'impact. */
  flash(at: THREE.Vector3, damage: number, color: number): void {
    this.lamps[HIT].position.copy(at);
    this.lamps[HIT].color.set(color);
    this.flashPower = 10 + Math.min(40, damage / 5);
    this.flashAge = 0;
  }

  /** Avant chaque image. Renvoie les effets à appliquer, ou rien (le rendu d'origine). */
  frame(ms: number, { camera, hero, boss, actors, rage, heat, heatColor }: {
    camera: THREE.Camera; hero: THREE.Vector3; boss: THREE.Vector3; actors: THREE.Object3D[]; rage: boolean; heat: number; heatColor: number;
  }): Fx | undefined {
    // Les lueurs des monstres (yeux, runes, braises) passent au-dessus du blanc : le halo les ramasse.
    for (const root of actors) root.traverse((o) => { if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshToonMaterial) o.material.emissiveIntensity = this.on && ((o.material.userData.base as THREE.Color | undefined) ?? o.material.emissive).getHex() ? 2 : 1; }); // pas l’éclair blanc d’un coup reçu
    if (!this.on) return undefined;
    // Le contre-jour vient toujours de derrière ce qu'on regarde, quel que soit l'angle de la caméra.
    const away = hero.clone().sub(camera.position).setY(0).normalize();
    this.back.target.position.copy(hero);
    this.back.position.copy(hero).addScaledVector(away, 20).setY(14);
    const lamp = (i: number, at: THREE.Vector3, color: number, power: number, reach: number) => {
      const l = this.lamps[i];
      l.position.copy(at);
      l.color.set(color);
      l.intensity = power;
      l.distance = reach;
    };
    const toward = camera.position.clone().sub(boss).setY(0).normalize();
    lamp(CORE, boss.clone().addScaledVector(toward, 3).setY(3), rage ? 0xff4a22 : 0xffa45a, rage ? 45 : 16, 18);
    this.flashAge += ms;
    const hit = this.lamps[HIT];
    lamp(HIT, hit.position, hit.color.getHex(), this.flashPower * Math.max(0, 1 - this.flashAge / FLASH_MS), 12);
    lamp(ARM, hero.clone().setY(1.6), heatColor, heat * 9, 7);
    const focus = Math.max(camera.position.distanceTo(hero), camera.position.distanceTo(boss)) * 1.35;
    return { glow: 1.1, focus, blur: 1.8, edges: 0.4 };
  }
}

/** La même image du sol, usée dalle par dalle : tons inégaux, mousse dans quelques joints, fentes courtes, quelques dalles
 *  disparues sous la terre. Rien ne traverse les dalles : de grands traits se liraient comme un danger. Toujours le même sol. */
function wear(source: THREE.Texture): THREE.Texture {
  const image = source.image as HTMLCanvasElement;
  const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
  const pen = canvas.getContext('2d')!;
  pen.drawImage(image, 0, 0);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const PX = 26; // points par dalle, comme buildArena
  const fill = (color: string, x: number, y: number, w: number, h: number) => { pen.fillStyle = color; pen.fillRect(Math.round(x), Math.round(y), w, h); };
  for (let x = 0; x < image.width; x += PX) for (let y = 0; y < image.height; y += PX) {
    const luck = random();
    if (luck < 0.3) fill('#00000018', x + 1, y + 1, PX - 2, PX - 2);
    else if (luck > 0.82) fill('#ffffff0c', x + 1, y + 1, PX - 2, PX - 2);
    if (random() < 0.07) for (let i = 0; i < 28; i++) fill('#56683299', x + random() * PX, y - 1 + random() * 3, 3, 2); // mousse au joint
    if (random() < 0.05) { // dalle fendue
      let [a, b] = [x + 4 + random() * (PX - 8), y + 3];
      for (; b < y + PX - 4; b += 2) { a = Math.min(x + PX - 3, Math.max(x + 2, a + Math.round(random() * 4 - 2))); fill('#141210aa', a, b, 2, 2); }
    }
  }
  for (let i = 0; i < 260; i++) { // terre
    const [x, y, r] = [random() * image.width, random() * image.height, 12 + random() * 34];
    for (let a = -r; a < r; a += 3) for (let b = -r; b < r; b += 3) if (Math.hypot(a, b) < r * (0.6 + 0.4 * random())) fill('#3b2f2260', x + a, y + b, 3, 3);
  }
  const texture = new THREE.CanvasTexture(canvas);
  Object.assign(texture, { colorSpace: source.colorSpace, magFilter: source.magFilter, minFilter: source.minFilter, anisotropy: source.anisotropy });
  return texture;
}
