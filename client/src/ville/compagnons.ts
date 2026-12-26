// Les autres joueurs au bourg : 20 places par seconde reçues du serveur, lissées ici à 60 images/s. Ils ne se gênent pas : on se croise partout.
import * as THREE from 'three';
import { BOURG } from '../../../shared/src/content/bourg.ts';
import { unpackSteed } from '../../../shared/src/steed.ts';
import { floorAt } from '../../../shared/src/ville.ts';
import type { Member, Walk } from '../../../shared/src/protocol.ts';
import { TEAM_COLORS } from '../maquette3d/allies.ts';
import { type Look, keyOf } from '../maquette3d/armes.ts';
import type { Chasseur } from '../maquette3d/chasseur.ts';

const NEAR_NAME = 12; // m : plus loin, l'étiquette dit aussi la distance
const TICK_MS = 1000 / 60;

export interface Dressed { hero: Chasseur; root: THREE.Object3D; steps: () => void } // steps : le bruit de ses pas
export type Dress = (look: Look, mine: boolean) => Dressed;
interface Mate extends Dressed { id: number; name: string; look: string; goal: Walk | null; y: number; seen: boolean; tag: HTMLElement }

export class Mates {
  readonly list = new Map<number, Mate>();
  private readonly scene: THREE.Scene;
  private readonly labels: HTMLElement;
  private readonly dress: Dress;
  constructor(scene: THREE.Scene, labels: HTMLElement, dress: Dress) { this.scene = scene; this.labels = labels; this.dress = dress; }

  /** Met la liste d'accord avec le salon. */
  sync(members: Member[], me: number): void {
    for (const mate of [...this.list.values()]) {
      const m = members.find((x) => x.id === mate.id);
      if (m && m.id !== me && keyOf(m) === mate.look) continue;
      this.scene.remove(mate.root);
      mate.hero.unhorse();
      mate.tag.remove();
      this.list.delete(mate.id);
    }
    members.forEach((m, i) => {
      if (m.id === me) return;
      const known = this.list.get(m.id);
      if (!known) {
        const dressed = this.dress(m, false);
        dressed.hero.remote = true;
        dressed.hero.show(false);
        this.scene.add(dressed.root);
        const tag = document.createElement('div');
        tag.className = 'mate';
        tag.hidden = true;
        this.labels.append(tag);
        this.list.set(m.id, { ...dressed, id: m.id, name: m.name, look: keyOf(m), goal: null, y: 0, seen: false, tag });
      }
      this.list.get(m.id)!.tag.style.color = TEAM_COLORS[i % 4]; // la même couleur qu'au combat
    });
  }

  receive(walks: [number, Walk][]): void {
    const here = new Map(walks);
    for (const mate of this.list.values()) {
      const walk = here.get(mate.id) ?? null;
      if (walk && !mate.goal) { // il arrive : pas de glissade depuis son ancienne place
        mate.hero.pos.set(walk[0], 0, walk[1]);
        mate.hero.was.copy(mate.hero.pos);
        mate.y = walk[2];
      }
      mate.goal = walk;
      mate.hero.show(Boolean(walk));
    }
  }

  step(): void {
    for (const { goal, hero, steps, ...mate } of this.list.values()) {
      if (!goal) continue;
      const [x, z, y, facing, mx, my, sprint, , seat, ...steed] = goal;
      hero.was.copy(hero.pos);
      const k = Math.hypot(x - hero.pos.x, z - hero.pos.z) > 5 ? 1 : 1 - Math.exp(-TICK_MS / 70);
      hero.pos.x += (x - hero.pos.x) * k;
      hero.pos.z += (z - hero.pos.z) * k;
      this.list.get(mate.id)!.y += (y - mate.y) * k;
      Object.assign(hero.h, { x: hero.pos.x, y: hero.pos.z, facing, action: seat ? 'mount' : 'idle', t: seat, steed: unpackSteed(steed) });
      hero.mimic(mx, my, Boolean(sprint));
      steps();
    }
  }

  draw(camera: THREE.Camera, from: THREE.Vector3, scale: number, taken: { x: number; y: number; w: number }[]): void {
    for (const { goal, hero, root, y, tag, name } of this.list.values()) {
      tag.hidden = !goal;
      if (!goal) continue;
      hero.place();
      hero.lift(y, scale, (x, z, h) => floorAt(BOURG, x, z, h)?.y ?? null);
      const p = root.position.clone().setY(root.position.y + 2.9).project(camera);
      if (p.z > 1) p.set(-p.x, -9, 0); // derrière la caméra
      const edge = (v: number, max: number) => Math.max(-max, Math.min(max, v)); // hors de l'image : l'étiquette reste au bord et dit où il est
      const [px, py] = [((edge(p.x, 0.92) + 1) / 2) * innerWidth, ((1 - edge(p.y, 0.8)) / 2) * innerHeight];
      const far = root.position.distanceTo(from);
      const label = far > NEAR_NAME ? `${name} · ${Math.round(far)} m` : name;
      if (tag.textContent !== label) tag.textContent = label;
      tag.style.transform = `translate(${px}px, ${py}px) translate(-50%, -100%)`;
      taken.push({ x: px, y: py, w: label.length * 8 + 12 });
    }
  }
}
