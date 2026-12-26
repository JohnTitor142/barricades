// Ambiance du bourg (docs/GRAPHISMES.md) : lumières locales aux lanternes et au foyer, halo, flou au lointain, soir.
// Rendu seulement, aucune règle. Dans le jeu : V passe du soir au jour puis à l'image d'origine.
import * as THREE from 'three';
import { BOURG } from '../../../shared/src/content/bourg.ts';
import '../maquette3d/lumieres.ts';
import type { Fx } from '../maquette3d/scene.ts';

export const MODES = ['Sans effets', 'De jour', 'Le soir'];
/** Chaque lumière coûte à chaque pixel éclairé : on n'en garde que quelques-unes, données aux flammes les plus proches du chasseur. */
const LAMPS = 8;

interface Flame { at: THREE.Vector3; color: number; power: number; reach: number; wobble: number }
const flames: Flame[] = BOURG.solids.flatMap((s) => {
  if (s.outline) return [];
  const flame = (up: number, color: number, power: number, reach: number, wobble: number) => [{ at: new THREE.Vector3(s.at[0], s.y + up, s.at[1]), color, power, reach, wobble }];
  if (s.look === 'foyer') return flame(2.1, 0xff6a1f, 42, 16, 0.18);
  if (s.look === 'lanterne') return flame(3.1, 0xffb45a, 15, 11, 0.05);
  return [];
});

export class Ambiance {
  mode = 0;
  private lamps: THREE.PointLight[] = [];
  private readonly scene: THREE.Scene;
  private readonly sun: THREE.DirectionalLight;
  private readonly sky: THREE.HemisphereLight;
  private readonly shines: THREE.MeshToonMaterial[] = [];
  private readonly day: { sun: number; sunColor: THREE.Color; sky: number; fog: THREE.Color; heaven: THREE.Color[] };
  private readonly heaven: THREE.Color[];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.sun = scene.children.find((o): o is THREE.DirectionalLight => o instanceof THREE.DirectionalLight)!;
    this.sky = scene.children.find((o): o is THREE.HemisphereLight => o instanceof THREE.HemisphereLight)!;
    let heaven: THREE.Color[] = [];
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      if (m instanceof THREE.ShaderMaterial && m.uniforms.top) heaven = ['low', 'mid', 'top'].map((k) => m.uniforms[k].value as THREE.Color);
      // Les lueurs du décor (lampes, fenêtres, braises) : les seules matières du bourg qui brillent d'elles-mêmes.
      if (m instanceof THREE.MeshToonMaterial && m.vertexColors === false && m.emissive.getHex() && !this.shines.includes(m) && !(o instanceof THREE.SkinnedMesh)) this.shines.push(m);
    });
    this.heaven = heaven;
    this.day = { sun: this.sun.intensity, sunColor: this.sun.color.clone(), sky: this.sky.intensity, fog: (scene.fog as THREE.Fog).color.clone(), heaven: heaven.map((c) => c.clone()) };
  }

  use(mode: number): void {
    this.mode = mode;
    const dusk = mode === 2;
    for (const lamp of this.lamps) this.scene.remove(lamp);
    this.lamps = mode ? Array.from({ length: LAMPS }, () => new THREE.PointLight(0xffffff, 0, 1, 1.4)) : [];
    if (this.lamps.length) this.scene.add(...this.lamps);
    this.sun.intensity = dusk ? 0.9 : this.day.sun;
    this.sun.color.copy(dusk ? new THREE.Color(0x8ea6e8) : this.day.sunColor);
    this.sky.intensity = dusk ? 1.0 : this.day.sky;
    (this.scene.fog as THREE.Fog).color.copy(dusk ? new THREE.Color(0x343453) : this.day.fog);
    this.heaven.forEach((c, i) => c.copy(dusk ? new THREE.Color([0x6a4a6e, 0x2c2c52, 0x0e1230][i]) : this.day.heaven[i]));
    for (const m of this.shines) m.emissiveIntensity = mode ? 2.6 : 1; // au-dessus du blanc : c'est ce que le halo ramasse
  }

  /** Le plan se lit de jour : le soleil et le ciel d'origine le temps d'une image. Renvoie de quoi remettre l'heure. */
  daylight(): () => void {
    const [sun, color, sky] = [this.sun.intensity, this.sun.color.clone(), this.sky.intensity];
    this.sun.intensity = this.day.sun;
    this.sun.color.copy(this.day.sunColor);
    this.sky.intensity = this.day.sky;
    return () => { this.sun.intensity = sun; this.sun.color.copy(color); this.sky.intensity = sky; };
  }

  /** Avant chaque image. Renvoie les effets à appliquer, ou rien (le rendu d'origine). */
  frame(now: number, hero: THREE.Vector3, eye: THREE.Vector3): Fx | undefined {
    if (!this.mode) return undefined;
    const dusk = this.mode === 2;
    const near = [...flames].sort((a, b) => a.at.distanceToSquared(hero) - b.at.distanceToSquared(hero));
    this.lamps.forEach((lamp, i) => {
      const f = near[i];
      lamp.visible = true; // le nombre de lumières ne change jamais : en retirer une recompilerait les matières
      if (!f) { lamp.intensity = 0; return; }
      lamp.position.copy(f.at);
      lamp.color.set(f.color);
      lamp.distance = f.reach;
      const flicker = 1 + f.wobble * (Math.sin(now / 83 + i) * 0.6 + Math.sin(now / 37 + i * 3) * 0.4);
      // La dernière lumière s'éteint en s'éloignant, pour qu'elle ne « saute » pas d'une lampe à l'autre.
      lamp.intensity = f.power * flicker * (dusk ? 1 : 0.55) * (i === LAMPS - 1 ? 0.4 : 1);
    });
    const focus = eye.distanceTo(hero) * 1.25;
    return { glow: dusk ? 1.5 : 1.0, focus, blur: 2.4, edges: dusk ? 0.45 : 0.25 };
  }
}
