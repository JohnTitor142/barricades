// Le chasseur de la maquette : règles de shared/src/slayer.ts, animations de tools/blender/chasseur.py.
import * as THREE from 'three';
import { DODGE, MOVES, SLAYER, type MoveId } from '../../../shared/src/content/greatsword.ts';
import { TICK_RATE, msOf } from '../../../shared/src/math.ts';
import { type Slayer, type SlayerInput, chargeLevel, createSlayer, slayerPhase, stepSlayer } from '../../../shared/src/slayer.ts';

/** Teinte des runes et des effets selon le niveau de charge. */
export const LEVEL_COLORS = [0x5adcff, 0xf4f0d0, 0xffb638, 0xff4a26];
const LEGS = /^(hips|thigh|shin|foot)/;

/** Instants du coup dans les règles, et les mêmes dans le clip (segments fixes, voir chasseur.py). */
function marks(id: MoveId): { rule: number[]; clip: number[] } {
  const m = MOVES[id];
  const rule = [0, m.windup];
  const clip = [0, 500];
  m.hits.forEach((hit, i) => {
    if (i) { rule.push(m.windup + hit.from); clip.push(clip.at(-1)! + 500); }
    rule.push(m.windup + hit.to);
    clip.push(clip.at(-1)! + 250);
  });
  rule.push(rule.at(-1)! + m.recovery);
  clip.push(clip.at(-1)! + 750);
  return { rule, clip };
}

export class Chasseur {
  h: Slayer = createSlayer(0, 15);
  readonly pos = new THREE.Vector3(0, 0, 15);
  facing = Math.PI; // orientation affichée (Three.js : 0 = vers +Z)
  private moving = false;
  private tick = 0;
  private readonly root: THREE.Object3D;
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions = new Map<string, THREE.AnimationAction>();
  private readonly runes: THREE.MeshToonMaterial[] = [];
  private readonly steel: { material: THREE.MeshToonMaterial; base: THREE.Color }[] = []; // la lame entière chauffe avec la charge
  private action: THREE.AnimationAction | null = null;

  constructor(root: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.root = root;
    this.mixer = new THREE.AnimationMixer(root);
    for (const clip of clips) this.actions.set(clip.name, this.mixer.clipAction(clip));
    // Ranger l'arme en marchant : les jambes d'une animation, le reste d'une autre.
    const only = (name: string, legs: boolean) => {
      const clip = clips.find((c) => c.name === name)!;
      return this.mixer.clipAction(new THREE.AnimationClip(`${name}:${legs}`, clip.duration, clip.tracks.filter((t) => LEGS.test(t.name) === legs)));
    };
    this.actions.set('sheathe', only('sheathe', false));
    this.actions.set('legs', only('carry', true));
    for (const name of ['idle', 'guard', 'run', 'sprint', 'carry', 'roll', 'roll_drawn', 'hurt', 'hurt_drawn', 'dead', ...Object.keys(MOVES)]) this.get(name);
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const material = o.material as THREE.MeshToonMaterial;
      if (material.name === 'rune') this.runes.push(material);
      if (material.name === 'acier' || material.name === 'fil') this.steel.push({ material, base: material.color.clone() });
    });
    if (!this.runes.length || this.steel.length < 2) throw new Error('matières de l’épée absentes');
  }

  private get(name: string): THREE.AnimationAction {
    const found = this.actions.get(name);
    if (!found) throw new Error(`animation absente : ${name}`);
    return found;
  }

  reset(): void { this.h = createSlayer(this.pos.x, this.pos.z, this.h.facing); }

  /** Un tick de 1/60 s. */
  step(input: SlayerInput): void {
    this.tick++;
    const h = this.h;
    h.x = this.pos.x;
    h.y = this.pos.z;
    this.moving = input.mx !== 0 || input.my !== 0;
    stepSlayer(h, input);
    this.pos.set(h.x, 0, h.y);
    // En marchant il regarde où il va ; sinon, là où vise la souris (ou le coup).
    const walking = (h.action === 'idle' || h.action === 'sheathe') && this.moving;
    const angle = walking ? Math.atan2(input.my, input.mx) : h.action === 'hurt' || h.action === 'dead' ? Math.atan2(-h.dirY, -h.dirX) : h.facing;
    const gap = Math.PI / 2 - angle - this.facing;
    this.facing += Math.max(-0.35, Math.min(0.35, Math.atan2(Math.sin(gap), Math.cos(gap))));
    this.animate(input.sprint);
  }

  private animate(sprint: boolean): void {
    const h = this.h;
    const suffix = h.drawn ? '_drawn' : '';
    const name = h.action === 'attack' ? h.move! : h.action === 'roll' || h.action === 'hurt' ? h.action + suffix : h.action !== 'idle' ? h.action
      : this.moving ? (h.drawn ? 'carry' : sprint ? 'sprint' : 'run') : h.drawn ? 'guard' : 'idle';
    const next = this.get(name);
    const fade = h.action === 'attack' || h.action === 'hurt' ? 0.07 : 0.13;
    if (next !== this.action) {
      next.reset().setEffectiveWeight(1).play();
      if (this.action) next.crossFadeFrom(this.action, fade, false);
      const legs = this.get('legs');
      if (name === 'sheathe') legs.reset().setEffectiveWeight(1).fadeIn(0.05).play();
      else if (legs.isRunning()) legs.fadeOut(fade);
      this.action = next;
    }
    this.mixer.update(1 / TICK_RATE);
    const ms = msOf(h.t);
    const length = next.getClip().duration * 1000 - 1;
    let at: number | null = null;
    if (h.action === 'attack') { // chaque segment du clip est étiré sur la durée donnée par les règles
      const { rule, clip } = marks(h.move!);
      const i = Math.max(1, rule.findIndex((x) => ms < x));
      at = clip[i - 1] + (clip[i] - clip[i - 1]) * Math.min(1, (ms - rule[i - 1]) / (rule[i] - rule[i - 1]));
      if (slayerPhase(h) === 'charge') at = 500 - (4 + 5 * chargeLevel(h)) * (1 + Math.sin(this.tick * 1.9)); // il tremble de plus en plus
    } else if (h.action === 'roll') at = (ms / DODGE.ms) * length;
    else if (h.action === 'hurt') at = (ms / SLAYER.hurtMs) * length;
    else if (h.action === 'dead' || h.action === 'sheathe') at = ms;
    if (at !== null) {
      next.time = Math.max(0, Math.min(length, at)) / 1000;
      this.mixer.update(0);
    }
  }

  place(): void {
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.facing;
    const level = this.h.action === 'attack' ? chargeLevel(this.h) : 0;
    for (const rune of this.runes) {
      rune.emissive.set(LEVEL_COLORS[level]);
      rune.emissiveIntensity = 1 + level * 1.5;
    }
    const heat = new THREE.Color(LEVEL_COLORS[level]);
    for (const { material, base } of this.steel) {
      material.color.copy(base).lerp(heat, [0, 0.4, 0.8, 0.9][level]);
      material.emissive.copy(heat);
      material.emissiveIntensity = [0, 0.3, 0.45, 0.6][level];
    }
  }
}
