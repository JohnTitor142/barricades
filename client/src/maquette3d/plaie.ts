// La plaie ouverte vue par la page : une entaille incandescente, toujours visible, même à travers le corps. C'est là qu'il faut frapper.
import * as THREE from 'three';

const [W, H] = [30, 13];
const METRES = 46 / 480; // un pixel de l'entaille = un pixel du jeu, comme dans effets.ts
const COLORS = [[255, 246, 196], [255, 196, 64], [240, 96, 24], [74, 14, 12]]; // du cœur au bord

/** Une entaille en dents de scie, plus large au milieu. */
function gash(): THREE.DataTexture {
  const data = new Uint8Array(W * H * 4);
  for (let x = 0; x < W; x++) {
    const k = 1 - Math.abs((2 * (x + 0.5)) / W - 1);
    const middle = H / 2 + ((x >> 2) % 2 ? 0.9 : -0.9) + (x / W - 0.5) * 3;
    const half = 5.2 * Math.sqrt(k) * (x % 5 === 2 ? 1.15 : 0.9);
    for (let y = 0; y < H; y++) {
      const d = Math.abs(y + 0.5 - middle) / half;
      if (d >= 1) continue;
      data.set([...COLORS[d < 0.22 ? 0 : d < 0.45 ? 1 : d < 0.72 ? 2 : 3], 255], (y * W + x) * 4);
    }
  }
  const map = new THREE.DataTexture(data, W, H);
  Object.assign(map, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, colorSpace: THREE.SRGBColorSpace, needsUpdate: true });
  return map;
}

export class Gashes {
  private readonly sprites: THREE.Sprite[];
  constructor(scene: THREE.Scene) {
    const map = gash();
    this.sprites = [0.5, -0.5].map((rotation) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, rotation, depthTest: false, depthWrite: false, alphaTest: 0.05 }));
      sprite.renderOrder = 4.5;
      sprite.visible = false;
      scene.add(sprite);
      return sprite;
    });
  }
  /** left : ms restantes ; sore : ce qu'il en reste (1 = intacte). Elle s'ouvre d'un coup, bat, rétrécit sous les coups, puis se referme pendant sa dernière seconde. */
  draw(at: THREE.Vector3[], left: number, sore: number, whole: number, now: number): void {
    this.sprites.forEach((sprite, i) => {
      sprite.visible = i < at.length && left > 0;
      if (!sprite.visible) return;
      const k = Math.min(1, (whole - left) / 120, left / 1000) * (0.55 + 0.45 * sore) * (1 + 0.08 * Math.sin(now / 130));
      sprite.position.copy(at[i]);
      sprite.scale.set(W * METRES * k, H * METRES * k, 1);
    });
  }
}
