// Les autres chasseurs, tels que le serveur nous les raconte : 30 poses par seconde, lissées ici à 60.
import { type Look, keyOf } from './armes.ts';
import * as THREE from 'three';
import type { Weapon } from '../../../shared/src/content/weapon.ts';
import { COOP } from '../../../shared/src/coop.ts';
import { type Member, type World, unpack } from '../../../shared/src/protocol.ts';
import { type Arrow, relay } from '../../../shared/src/arrows.ts';
import { slayerPhase } from '../../../shared/src/slayer.ts';
import { Chasseur } from './chasseur.ts';
import { type Sound, heroSounds } from './sons.ts';

export const TEAM_COLORS = ['#ffd27a', '#7fd0ff', '#a8e07a', '#e59bff'];

export interface Ally {
  id: number; name: string; color: string; weaponId: string; look: string; hero: Chasseur;
  down: number; lift: number; seen: boolean; // seen : on a reçu au moins une pose
  goal: { x: number; y: number }; move: { mx: number; my: number; sprint: boolean };
  shot: boolean; // les flèches de ce coup sont parties
  listen: () => void; tag: HTMLElement; ring: THREE.Mesh; root: THREE.Object3D;
}
interface Stage {
  scene: THREE.Scene; hud: HTMLElement; sound: Sound;
  weapon: (id: string) => Weapon;
  loosed: (arrows: Arrow[], id: number) => void; // il vient de tirer
  beacon: (id: number) => boolean; // sa balise est plantée
  copy: (look: Look) => { root: THREE.Object3D; animations: THREE.AnimationClip[] };
}

export class Allies {
  readonly list = new Map<number, Ally>();
  private readonly stage: Stage;
  constructor(stage: Stage) { this.stage = stage; }

  /** Met la liste d'accord avec le salon. */
  sync(members: Member[], me: number): void {
    for (const ally of [...this.list.values()]) {
      const m = members.find((x) => x.id === ally.id);
      if (!m || keyOf(m) !== ally.look) this.remove(ally);
      else ally.name = m.name;
    }
    members.forEach((m, i) => {
      if (m.id === me || this.list.has(m.id)) return;
      const { scene, hud, sound, copy, weapon } = this.stage;
      const { root, animations } = copy(m);
      const hero = new Chasseur(weapon(m.weapon), root, animations);
      hero.remote = true;
      hero.show(false);
      scene.add(root);
      const color = TEAM_COLORS[i % 4];
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false }));
      ring.visible = false;
      scene.add(ring);
      const tag = document.createElement('div');
      tag.className = 'tag';
      tag.style.color = color;
      tag.hidden = true;
      tag.innerHTML = '<span></span><div class="bar"><i></i></div>';
      hud.append(tag);
      this.list.set(m.id, { id: m.id, name: m.name, color, weaponId: m.weapon, look: keyOf(m), hero, down: 0, lift: 0, seen: false, shot: false, goal: { x: 0, y: 0 }, move: { mx: 0, my: 0, sprint: false }, listen: heroSounds(sound, hero, 0.55), tag, ring, root });
    });
  }
  private remove(ally: Ally): void {
    this.stage.scene.remove(ally.root, ally.ring);
    ally.hero.unhorse();
    ally.tag.remove();
    this.list.delete(ally.id);
  }
  clear(): void { for (const ally of [...this.list.values()]) this.remove(ally); }
  hide(): void { for (const a of this.list.values()) { a.seen = false; a.hero.show(false); a.ring.visible = false; a.tag.hidden = true; } }

  receive(world: Pick<World, 'players'>): void {
    for (const [id, pose, down, lift] of world.players) {
      const ally = this.list.get(id);
      if (!ally) continue;
      const h = ally.hero.h;
      const { action, move, t } = h;
      ally.move = unpack(h, pose);
      // Le même geste, à quelques images près : on garde notre horloge, sinon l'animation tremble.
      if (h.action === action && h.move === move && Math.abs(h.t - t) <= 4 && slayerPhase(h) !== 'charge') h.t = t;
      ally.goal = { x: h.x, y: h.y };
      Object.assign(ally, { down, lift });
      if (!ally.seen) {
        ally.seen = true;
        ally.hero.pos.set(h.x, 0, h.y);
        ally.hero.show(true);
      }
    }
  }

  step(ms: number): void {
    for (const ally of this.list.values()) {
      ally.hero.was.copy(ally.hero.pos);
      if (!ally.seen) continue;
      const { hero, goal } = ally;
      const phase = slayerPhase(hero.h);
      if (phase === 'charge') hero.h.charge++;
      else hero.h.t++;
      const gap = Math.hypot(goal.x - hero.pos.x, goal.y - hero.pos.z);
      const k = gap > 5 ? 1 : 1 - Math.exp(-ms / 55);
      hero.pos.x += (goal.x - hero.pos.x) * k;
      hero.pos.z += (goal.y - hero.pos.z) * k;
      hero.mimic(ally.move.mx, ally.move.my, ally.move.sprint);
      ally.listen();
      const { arrows, done } = relay(hero.h, ally.shot, this.stage.beacon(ally.id));
      if (arrows.length) this.stage.loosed(arrows, ally.id);
      ally.shot = done;
    }
  }

  /** L'allié à terre le plus proche, à portée de bras. */
  toLift(at: THREE.Vector3): Ally | null {
    let best: Ally | null = null;
    let near = COOP.liftRange;
    for (const a of this.list.values()) {
      const d = Math.hypot(a.hero.pos.x - at.x, a.hero.pos.z - at.z);
      if (a.seen && a.down && d < near) { near = d; best = a; }
    }
    return best;
  }

  draw(project: (at: THREE.Vector3) => THREE.Vector3): void {
    for (const { seen, hero, tag, ring, name, down, lift } of this.list.values()) {
      if (!seen) continue;
      hero.place();
      ring.visible = true;
      ring.position.copy(hero.seen).setY(0.06);
      const p = project(hero.seen.clone().setY(2.9));
      const edge = (v: number, max: number) => Math.max(-max, Math.min(max, v)); // hors de l'image : l'étiquette reste au bord et dit où il est
      tag.hidden = false;
      tag.style.left = `${(edge(p.x, 0.94) + 1) * 50}%`;
      tag.style.top = `${(1 - edge(p.y, 0.86)) * 50}%`;
      tag.classList.toggle('down', down > 0);
      const label = down ? `${name} · à terre ${Math.ceil(down / 1000)} s` : name;
      if (tag.firstElementChild!.textContent !== label) tag.firstElementChild!.textContent = label;
      (tag.querySelector('i') as HTMLElement).style.width = `${down ? lift * 100 : hero.h.hp}%`;
    }
  }
}
