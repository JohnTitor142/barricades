// Le chevalier de la maquette : règles de shared/ (coups, endurance, roulade, recul), animations du modèle.
// shared/ compte en pixels, la maquette en mètres : M convertit.
import * as THREE from 'three';
import { HUNTER, MOVES, ROLL, type MoveId } from '../../../shared/src/content/hunter.ts';
import { type Hunter, type Input, attackPhase, createHunter, stepHunter } from '../../../shared/src/hunter.ts';
import { TICK_RATE, msOf } from '../../../shared/src/math.ts';
import { type World, createWorld } from '../../../shared/src/world.ts';
import { RUN, SPRINT } from './scene.ts';

export const M = RUN / HUNTER.speed;

/** Animation de chaque coup et moments (ms, mesurés sur la lame) où elle commence à toucher, finit, et peut être quittée. */
const SWINGS: Record<MoveId, { clip: string; from: number; to: number; end: number }> = {
  light1: { clip: '2H_Melee_Attack_Slice', from: 340, to: 490, end: 850 },
  light2: { clip: '1H_Melee_Attack_Slice_Diagonal', from: 340, to: 500, end: 900 },
  heavy: { clip: '2H_Melee_Attack_Chop', from: 700, to: 890, end: 1450 },
  finisher: { clip: '2H_Melee_Attack_Spin', from: 670, to: 860, end: 1900 },
};

export class Knight {
  readonly world: World = createWorld();
  readonly pos = new THREE.Vector3(0, 0, 15);
  facing = Math.PI; // orientation affichée (Three.js : 0 = vers +Z)
  private moving = false;
  private sprint = false;
  private readonly root: THREE.Object3D;
  private readonly mixer: THREE.AnimationMixer;
  private readonly clips: THREE.AnimationClip[];
  private action: THREE.AnimationAction | null = null;

  constructor(root: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.root = root;
    this.clips = clips;
    this.mixer = new THREE.AnimationMixer(root);
    // Les touches se calculent dans la maquette, sur le vrai corps du monstre : celui de shared/ est mis hors d'atteinte.
    this.world.boss.x = this.world.boss.y = 1e9;
    for (const name of ['2H_Melee_Idle', 'Running_A', 'Dodge_Forward', 'Hit_A', 'Death_A', ...Object.values(SWINGS).map((s) => s.clip)]) this.clip(name);
  }

  get h(): Hunter { return this.world.hunter; }

  private clip(name: string): THREE.AnimationAction {
    const clip = THREE.AnimationClip.findByName(this.clips, name);
    if (!clip) throw new Error(`animation absente : ${name}`);
    return this.mixer.clipAction(clip);
  }

  reset(): void { this.world.hunter = createHunter(this.pos.x / M, this.pos.z / M); }

  /** Un tick de 1/60 s. input.aim : angle de shared/ (0 = +X, sens horaire vu de dessus). */
  step(input: Input, sprint: boolean): void {
    this.world.tick++;
    const h = this.h;
    h.x = this.pos.x / M;
    h.y = this.pos.z / M;
    const len = Math.hypot(input.mx, input.my);
    this.moving = len > 0;
    this.sprint = sprint;
    if (h.action === 'dead') h.t++;
    else stepHunter(this.world, input, []);
    this.pos.set(h.x * M, 0, h.y * M);
    if (h.action === 'idle' && len && sprint) this.pos.addScaledVector(new THREE.Vector3(input.mx / len, 0, input.my / len), (SPRINT - RUN) / TICK_RATE);

    // En courant il regarde où il va ; sinon, là où vise la souris (ou le coup).
    const angle = h.action === 'idle' && len ? Math.atan2(input.my, input.mx) : h.action === 'hurt' ? Math.atan2(-h.dirY, -h.dirX) : h.facing;
    const gap = Math.PI / 2 - angle - this.facing;
    this.facing += Math.max(-0.4, Math.min(0.4, Math.atan2(Math.sin(gap), Math.cos(gap))));
    this.animate();
  }

  private animate(): void {
    const h = this.h;
    const swing = h.action === 'attack' && h.move ? SWINGS[h.move] : null;
    const next = this.clip(swing ? swing.clip : h.action === 'roll' ? 'Dodge_Forward' : h.action === 'hurt' ? 'Hit_A' : h.action === 'dead' ? 'Death_A' : this.moving ? 'Running_A' : '2H_Melee_Idle');
    if (next !== this.action) {
      next.reset().setEffectiveWeight(1).play();
      if (this.action) next.crossFadeFrom(this.action, swing ? 0.06 : 0.12, false);
      this.action = next;
    }
    next.timeScale = next.getClip().name === 'Running_A' && this.sprint ? SPRINT / RUN : 1;
    this.mixer.update(1 / TICK_RATE);
    const ms = msOf(h.t);
    const length = next.getClip().duration - 1e-3;
    let at: number | null = null;
    if (swing && h.move) { // l'animation est étirée pour que la lame touche exactement pendant la phase active
      const m = MOVES[h.move];
      const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));
      at = ms < m.windup ? lerp(0, swing.from, ms / m.windup) : ms < m.windup + m.active ? lerp(swing.from, swing.to, (ms - m.windup) / m.active)
        : lerp(swing.to, swing.end, (ms - m.windup - m.active) / m.recovery);
      if (attackPhase(h) === 'charge') at += Math.sin(this.world.tick * 1.9) * 9; // il tremble en chargeant
    } else if (h.action === 'roll') at = (ms / ROLL.ms) * length * 1000;
    else if (h.action === 'hurt') at = (ms / HUNTER.hurtMs) * length * 1000;
    else if (h.action === 'dead') at = ms;
    if (at !== null) {
      next.time = Math.max(0, Math.min(length, at / 1000));
      this.mixer.update(0);
    }
  }

  place(): void {
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.facing;
  }
}
