// Effets animés : des planches d'images (effets/, licences dans public/credits.txt) posées face à la caméra dans la scène.
// Un pixel de la planche = un pixel du jeu à la taille 1 : c'est ce qui les accorde au reste de l'image.
import * as THREE from 'three';
import index from './effets/index.json';

const files = import.meta.glob<string>('./effets/*.png', { eager: true, query: '?inline', import: 'default' });
const METRES = 46 / 480; // largeur d'un pixel du jeu aux réglages normaux

export type EffectName = keyof typeof index;
interface Options {
  size?: number; // 1 = un pixel pour un pixel
  flip?: boolean; // en miroir
  above?: boolean; // par-dessus tout, même le monstre
  rate?: number; // vitesse
  delay?: number; // ms
}
interface Playing { sprite: THREE.Sprite; name: EffectName; at: THREE.Vector3; age: number; rate: number; below: number }

export class Effects {
  private readonly scene: THREE.Scene;
  private readonly sheets = new Map<EffectName, THREE.Texture>();
  private playing: Playing[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    for (const name of Object.keys(index) as EffectName[]) {
      const image = new Image();
      const sheet = new THREE.Texture(image);
      Object.assign(sheet, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false, colorSpace: THREE.SRGBColorSpace });
      image.src = files[`./effets/${name}.png`];
      this.sheets.set(name, sheet);
      void image.decode().then(() => { sheet.needsUpdate = true; }, (e: unknown) => console.error(`effet illisible : ${name}`, e));
    }
  }

  play(name: EffectName, at: { x: number; y?: number; z: number }, { size = 1, flip = false, above = false, rate = 1, delay = 0 }: Options = {}): void {
    const { w, h, px, py } = index[name];
    const map = this.sheets.get(name)!.clone(); // même image, mais chacun en montre une case différente
    const { width, height } = map.image as HTMLImageElement;
    if (!width) return; // pas encore décodée
    map.needsUpdate = true;
    map.repeat.set((flip ? -w : w) / width, h / height);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false, depthTest: !above, alphaTest: 0.05 }));
    sprite.center.set(flip ? 1 - px / w : px / w, 1 - py / h);
    sprite.scale.set(w * METRES * size, h * METRES * size, 1);
    sprite.renderOrder = above ? 5 : 4;
    sprite.visible = false;
    this.scene.add(sprite);
    this.playing.push({ sprite, name, at: new THREE.Vector3(at.x, at.y ?? 0, at.z), age: -delay, rate, below: (h - py) * METRES * size });
  }

  step(ms: number): void { for (const p of this.playing) p.age += ms * p.rate; }
  clear(): void { for (const p of this.playing) this.drop(p); this.playing = []; }
  get count(): number { return this.playing.length; }

  private drop({ sprite }: Playing): void {
    this.scene.remove(sprite);
    sprite.material.map!.dispose();
    sprite.material.dispose();
  }

  draw(camera: THREE.Camera): void {
    const up = Math.sqrt(1 - camera.getWorldDirection(new THREE.Vector3()).y ** 2);
    const way = new THREE.Vector3();
    this.playing = this.playing.filter((p) => {
      let left = p.age;
      const { frames, h }: { frames: number[][]; h: number } = index[p.name];
      const frame = frames.find(([, , ms]) => (left -= ms) < 0);
      if (!frame) { this.drop(p); return false; }
      const map = p.sprite.material.map!;
      const { width, height } = map.image as HTMLImageElement;
      map.offset.set((frame[0] + (map.repeat.x < 0 ? index[p.name].w : 0)) / width, 1 - (frame[1] + h) / height);
      p.sprite.visible = p.age >= 0;
      // Avancé vers la caméra (sans changer de place à l'image) : sinon le bas de l'effet s'enfoncerait dans le sol. Vue trop
      // basse pour que ça suffise : le reste est rattrapé en le soulevant.
      way.copy(camera.position).sub(p.at);
      const length = way.length();
      way.divideScalar(length);
      const sunk = Math.max(0, p.below * up - p.at.y);
      const closer = Math.min(sunk / Math.max(0.05, way.y), 4, length * 0.4);
      p.sprite.position.copy(p.at).addScaledVector(way, closer + Math.min(0.4, length * 0.1));
      p.sprite.position.y += Math.max(0, sunk - closer * Math.max(0, way.y));
      return true;
    });
  }
}
