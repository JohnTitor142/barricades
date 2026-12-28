// Un chasseur de la maquette : règles de shared/src/slayer.ts, modèle et animations de tools/blender/ (voir hero.py).
import { ROAR, VAULT } from '../../../shared/src/content/spells.ts';
import { SMOKE, TRAPS } from '../../../shared/src/content/traps.ts';
import { CARVE } from '../../../shared/src/content/harvest.ts';
import { DRINK, type Flask } from '../../../shared/src/content/potions.ts';
import { STEED } from '../../../shared/src/content/steed.ts';
import { Cheval } from './cheval.ts';
import { between, blend, toon } from './scene.ts';
import * as THREE from 'three';
import { FELLED, SLAYER, TIRED, type Move, type Weapon } from '../../../shared/src/content/weapon.ts';
import { TICK_RATE, msOf, ticks } from '../../../shared/src/math.ts';
import { type Kit, LEATHER, kitOf } from '../../../shared/src/content/armor.ts';
import { type Slayer, type SlayerInput, chargeLevel, createSlayer, dodgeOf, heightOf, riding, slayerPhase, stepSlayer } from '../../../shared/src/slayer.ts';

/** Teinte de l'arme et des effets selon le niveau de charge. */
export const LEVEL_COLORS = [0x5adcff, 0xf4f0d0, 0xffb638, 0xff4a26];
const COILED = { level: 2, ms: 1050 }; // à partir de ce palier, le coup part de la pose ramassée (clip « _full ») ; elle est prise à cet instant de la charge
const LEGS = /^(hips|thigh|shin|foot)/;

/** Instants du coup dans les règles, et les mêmes dans le clip (segments fixes, voir hero.py). */
function marks(m: Move): { rule: number[]; clip: number[] } {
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

/** Ailes de l'Envol : une membrane de chaque côté, visibles le temps du bond. */
const WING = new THREE.ShapeGeometry(new THREE.Shape([[0, 0.1], [1.2, 0.75], [2.1, 0.95], [2.5, 0], [1.95, -0.15], [1.7, -0.8], [1.15, -0.45], [0.75, -1], [0.35, -0.5], [0, -0.7]].map(([x, y]) => new THREE.Vector2(x, y))));
const MEMBRANE = toon(0xc23a2c);
MEMBRANE.side = THREE.DoubleSide;
const CRUST = new THREE.DodecahedronGeometry(0.15, 0);
const CRUST_LOOK = toon(0x9a9282);
const SCALE_SHELL = new THREE.IcosahedronGeometry(1.45, 1);

/** Une fiole : verre rouge ou doré, bouchon de liège. */
const GLASS: Record<Flask, THREE.Material> = { petite: toon(0xd8382e), grande: toon(0xf0a92c) };
for (const m of Object.values(GLASS)) (m as THREE.MeshToonMaterial).emissive.copy((m as THREE.MeshToonMaterial).color).multiplyScalar(0.35);
const BULB = new THREE.SphereGeometry(0.15, 10, 8);
const NECK = new THREE.CylinderGeometry(0.055, 0.07, 0.2, 8).translate(0, 0.2, 0);

/** Le couteau à dépecer : une lame courte et large, un manche de bois. Il pend de la main droite, tranchant vers l'avant. */
function skinner(): THREE.Group {
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[-0.055, 0], [0.055, 0], [0.085, 0.2], [0.04, 0.38], [-0.055, 0.48]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.03, bevelEnabled: false }).translate(0, 0.1, -0.015), toon(0xdfe6ee));
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.07), toon(0x7a4a2c));
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.045, 0.08).translate(0, 0.11, 0), toon(0xc98a3e));
  const knife = new THREE.Group();
  for (const m of [blade, grip, guard]) { m.renderOrder = 2; m.castShadow = true; knife.add(m); }
  knife.scale.setScalar(1.25);
  knife.visible = false;
  return knife;
}

const SADDLE = 0.86; // m : de combien la selle le porte plus haut que le sol
/** En selle, où pointent ses membres : à sa gauche, en haut, devant. En miroir de l'autre côté. */
const SEATED = [
  ['thigh', 'shin', [0.74, -0.42, 0.52]], ['shin', 'foot', [0.1, -1, -0.22]], ['upperarm', 'forearm', [0.3, -0.9, 0.3]], ['forearm', 'hand', [-0.28, 0.05, 1]],
] as const;

export class Chasseur {
  readonly weapon: Weapon;
  h: Slayer;
  readonly pos = new THREE.Vector3(0, 0, 15);
  facing = Math.PI; // orientation affichée (Three.js : 0 = vers +Z)
  private moving = false;
  private tick = 0;
  readonly root: THREE.Object3D;
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions = new Map<string, THREE.AnimationAction>();
  private readonly runes: THREE.MeshToonMaterial[] = [];
  private readonly steel: { material: THREE.MeshToonMaterial; base: THREE.Color }[] = []; // la lame entière chauffe avec la charge
  private action: THREE.AnimationAction | null = null;
  private readonly wings = [1, -1].map((side) => { const w = new THREE.Mesh(WING, MEMBRANE.clone()); w.scale.x = side; w.position.set(0.1 * side, 1.55, -0.28); w.castShadow = true; w.renderOrder = 2; return w; });
  private readonly shell = new THREE.Group();
  private readonly crust = new THREE.Group();
  private under: THREE.AnimationAction | null = null; // jambes jouées à part, sous un geste du haut du corps
  private readonly tilted: { bone: THREE.Object3D; at: THREE.Vector3; turn: THREE.Quaternion }[]; // le buste et l'arc, avec leur place avant de se pencher
  private bent = 0; // l'archer se penche vers ce qu'il vise en hauteur (radians)
  private rise = { before: 0, now: 0 }; // hauteur du bond
  private readonly arm: { bone: THREE.Object3D; turn: THREE.Quaternion }[]; // bras droit et tête : le geste de boire est calculé, pas dans le modèle
  private sip = 0; // de 0 à 1 : main à la bouche
  private readonly bottle = new THREE.Mesh(BULB, GLASS.petite);
  private readonly knife = skinner();
  private readonly bomb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), toon(0x7a4fa8)); // la fumigène, tant qu'il la tient
  private readonly joints: { bone: THREE.Object3D; next: THREE.Object3D; way: THREE.Vector3; turn: THREE.Quaternion }[];
  private seat = { before: 0, now: 0 }; // 0 à pied, 1 en selle
  horse: Cheval | null = null;
  remote = false; // un autre joueur : sa place vient du serveur, par à-coups

  constructor(weapon: Weapon, root: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.weapon = weapon;
    this.h = createSlayer(weapon, 0, 15);
    this.root = root;
    this.tilted = ['spine', 'bow', 'string', 'arrow'].flatMap((name) => root.getObjectByName(name) ?? []).map((bone) => ({ bone, at: new THREE.Vector3(), turn: new THREE.Quaternion() }));
    this.arm = ['upperarm_R', 'forearm_R', 'hand_R', 'head'].map((name) => {
      const bone = root.getObjectByName(name);
      if (!bone) throw new Error(`os absent : ${name}`);
      return { bone, turn: new THREE.Quaternion() };
    });
    this.joints = [1, -1].flatMap((side) => SEATED.map(([from, to, [x, y, z]]) => {
      const [bone, next] = [from, to].map((name) => root.getObjectByName(`${name}_${side > 0 ? 'L' : 'R'}`)!);
      return { bone, next, way: new THREE.Vector3(x * side, y, z).normalize(), turn: new THREE.Quaternion() };
    }));
    this.bottle.add(new THREE.Mesh(NECK, this.bottle.material));
    this.bottle.visible = false;
    for (const m of [this.bottle, this.bottle.children[0]]) m.renderOrder = 2; // après la silhouette « cachée », comme lui
    this.bomb.visible = false;
    this.bomb.renderOrder = 2;
    root.add(this.bottle, this.knife, this.bomb);
    this.mixer = new THREE.AnimationMixer(root);
    for (const clip of clips) this.actions.set(clip.name, this.mixer.clipAction(clip));
    // Ranger l'arme en marchant : les jambes d'une animation, le reste d'une autre.
    const only = (name: string, legs: boolean) => {
      const clip = clips.find((c) => c.name === name)!;
      return this.mixer.clipAction(new THREE.AnimationClip(`${name}:${legs}`, clip.duration, clip.tracks.filter((t) => LEGS.test(t.name) === legs)));
    };
    this.actions.set('sheathe', only('sheathe', false));
    this.actions.set('legs', only('carry', true));
    this.actions.set('stand', only('guard', true));
    this.actions.set('drink', only('idle', false));
    this.actions.set('rest', only('idle', true));
    if (weapon.quiver) this.actions.set('reload', only('reload', false));
    for (const name of ['winded', 'winded_drawn']) { this.actions.set(`${name}_legs`, only(name, true)); this.actions.set(name, only(name, false)); }
    for (const clip of clips) if (clip.name.endsWith('_walk') && clip.name !== 'block_walk') this.actions.set(clip.name, only(clip.name, false)); // il tire en marchant
    for (const [id, m] of Object.entries(weapon.moves)) if (m.walk) this.get(`${id}_walk`);
    for (const name of ['idle', 'guard', 'run', 'sprint', 'carry', 'roll', 'roll_drawn', 'hurt', 'hurt_drawn', 'dead', 'cast', 'cast_drawn', 'vault', 'vault_drawn', 'stumble', 'stumble_drawn', 'winded', 'winded_drawn', 'felled', 'felled_drawn', 'trap', 'throw', ...(weapon.guard ? ['block', 'block_walk', 'block_hit', 'parry', 'carve'] : [])]) this.get(name);
    for (const [id, m] of Object.entries(weapon.moves)) { // un clip dont la durée ne colle pas serait joué de travers
      for (const name of [id, `${id}_full`, `${id}_walk`, `${id}_full_walk`]) {
        if (name !== id && !this.actions.has(name)) continue;
        const [want, found] = [marks(m).clip.at(-1)!, this.get(name).getClip().duration * 1000];
        if (Math.abs(want - found) > 20) throw new Error(`${weapon.id}/${name} : clip de ${Math.round(found)} ms au lieu de ${want}`);
      }
    }
    this.rearm();
    this.shell.add(new THREE.Mesh(SCALE_SHELL, new THREE.MeshBasicMaterial({ color: 0x7fe3a8, transparent: true, opacity: 0.2, depthWrite: false })),
      new THREE.LineSegments(new THREE.EdgesGeometry(SCALE_SHELL), new THREE.LineBasicMaterial({ color: 0xc9ffd9, transparent: true, opacity: 0.4, depthWrite: false })));
    this.shell.position.y = 1.2;
    for (let i = 0; i < 12; i++) { // la pierre qui le prend, des bottes à la taille
      const chip = new THREE.Mesh(CRUST, CRUST_LOOK);
      const [a, y] = [i * 2.4, 0.12 + i * 0.085];
      chip.position.set(Math.cos(a) * 0.3, y, Math.sin(a) * 0.26);
      chip.rotation.set(i, i * 2, 0);
      chip.scale.setScalar(0.9 + 0.4 * ((i * 7) % 3) / 2);
      this.crust.add(chip);
    }
    root.add(this.shell, this.crust, ...this.wings);
  }

  /** Son modèle vient de changer d'arme (armes.ts) : ce sont d'autres matières qui brillent et qui chauffent. */
  rearm(): void {
    this.runes.length = this.steel.length = 0;
    this.root.getObjectByName('arme')?.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const material = o.material as THREE.MeshToonMaterial;
      if (material.name === 'rune') this.runes.push(material);
      if (material.name === 'acier' || material.name === 'fil') this.steel.push({ material, base: material.color.clone() });
    });
    if (!this.runes.length || !this.steel.length) throw new Error('matières de l’arme absentes');
  }

  private get(name: string): THREE.AnimationAction {
    const found = this.actions.get(name);
    if (!found) throw new Error(`animation absente : ${this.weapon.id}/${name}`);
    return found;
  }

  /** Sa place à l'image, entre deux pas des règles. */
  readonly was = new THREE.Vector3();
  kit: Kit = kitOf(LEATHER); // ce que donne son armure ; vaut à la prochaine remise en place
  get seen(): THREE.Vector3 { return this.root.position; }

  /** tired : il se relève en plein combat, ses sorts continuent de se recharger et ses potions bues et ses pièges posés le restent. */
  reset(tired = false): void {
    const { rest, flasks, gear, quiver, trace } = this.h;
    this.h = createSlayer(this.weapon, this.pos.x, this.pos.z, this.h.facing, this.kit);
    if (tired) Object.assign(this.h, { rest, flasks, gear, quiver, trace });
  }
  show(on: boolean): void { this.root.visible = on; if (!on) this.unhorse(); }
  /** Son cheval disparaît d'un coup, avec lui. */
  unhorse(): void { this.horse?.remove(); this.horse = null; }
  private veiled = false;
  /** La caméra est collée à lui : on ne le dessine plus, pour voir ce qu'il vise. Son ombre reste. */
  veil(on: boolean): void {
    if (on === this.veiled) return;
    this.veiled = on;
    this.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const material = o.material as THREE.Material;
      material.userData.deep ??= material.depthWrite;
      material.colorWrite = !on;
      material.depthWrite = !on && material.userData.deep;
    });
  }

  /** Force du prochain coup, de 0 à 3 : charge, furie ou riposte prête. */
  get heat(): number {
    if (this.h.action === 'attack' && (this.h.move === this.weapon.ultimate?.move || this.h.move === this.weapon.fury?.finale)) return 3;
    if (this.h.riposte > 0 || this.h.move?.startsWith('counter')) return 3; // les trois ripostes d'une garde parfaite
    return this.h.fury ? 3 : this.h.action === 'attack' ? chargeLevel(this.h) : 0;
  }

  /** Un tick de 1/60 s. */
  step(input: SlayerInput): void {
    const h = this.h;
    h.x = this.pos.x;
    h.y = this.pos.z;
    stepSlayer(h, input);
    this.pos.set(h.x, 0, h.y);
    this.mimic(input.mx, input.my, input.sprint);
  }

  /** Orientation et animation, d'après l'état déjà à jour : le mien, ou celui d'un allié reçu du serveur. */
  mimic(mx: number, my: number, sprint: boolean): void {
    const h = this.h;
    this.tick++;
    this.rise = { before: this.rise.now, now: heightOf(h) };
    const on = riding(h);
    this.moving = !on && (mx !== 0 || my !== 0);
    const seated = on ? 1 : h.action === 'mount' ? Math.min(1, h.t / ticks(STEED.mountMs)) : Math.max(0, this.seat.now - 1 / 9);
    this.seat = { before: this.seat.now, now: seated };
    if (h.steed && !this.horse && this.root.parent) this.horse = new Cheval(this.root.parent);
    if (this.horse && !this.horse.step(h.steed, this.remote && !on)) this.unhorse();
    // En marchant il regarde où il va ; sinon, là où vise la souris (ou le coup).
    const walking = (h.action === 'idle' || h.action === 'sheathe' || h.action === 'drink' || h.action === 'winded') && this.moving;
    const angle = h.steed && (on || h.action === 'mount') ? h.steed.facing : walking ? Math.atan2(my, mx) : h.action === 'hurt' || h.action === 'felled' || h.action === 'dead' ? Math.atan2(-h.dirY, -h.dirX) : h.facing;
    const gap = Math.PI / 2 - angle - this.facing;
    const turned = Math.max(-0.35, Math.min(0.35, Math.atan2(Math.sin(gap), Math.cos(gap))));
    this.facing += turned;
    const { sway } = this;
    const pace = walking || (h.action === 'idle' && this.moving) ? (h.drawn ? 0.7 : sprint ? 1.3 : 1) : 0;
    const push = h.action === 'idle' ? pace - sway.pace : 0; // il démarre ou il s'arrête
    sway.pace += (pace - sway.pace) * 0.12;
    Object.assign(sway, { wasSide: sway.side, wasFront: sway.front });
    sway.side += ((pace ? Math.max(-0.3, Math.min(0.3, -turned * 2.6 * pace)) : 0) - sway.side) * 0.16;
    sway.front += (0.24 * push - sway.front) * 0.3;
    this.animate(sprint);
  }

  private jolt = { name: '', left: 0, slide: 0, riposte: 0 }; // le choc d'un coup bloqué ou d'une garde parfaite, joué par-dessus la garde
  private sway = { side: 0, front: 0, wasSide: 0, wasFront: 0, pace: 0 }; // il penche dans ses virages, plonge au départ, se cabre à l'arrêt (radians)
  private coiled = false; // déjà ramassé pendant la préparation (charge gardée d'un coup à l'autre) : il ne se redresse pas pour se tasser de nouveau
  /** Le clip du coup en cours : bouton tenu, il se tasse palier après palier ; chargé, la frappe part de cette pose. En marchant, sans les jambes. */
  private gesture(): string {
    const { h } = this;
    const id = h.move!;
    const phase = slayerPhase(h);
    const full = chargeLevel(h) >= COILED.level && this.actions.has(`${id}_full`);
    if (phase === 'windup') this.coiled = full;
    const name = phase === 'charge' && this.actions.has(`${id}_charge`) ? `${id}_charge` : full ? `${id}_full` : id;
    return this.weapon.moves[id].walk && this.moving ? `${name}_walk` : name;
  }

  private animate(sprint: boolean): void {
    const h = this.h;
    const suffix = h.drawn ? '_drawn' : '';
    const { jolt } = this;
    const shock = this.weapon.guard && h.action === 'guard' ? (h.riposte > jolt.riposte ? 'parry' : h.slide > jolt.slide ? 'block_hit' : '') : '';
    if (shock) Object.assign(jolt, { name: shock, left: ticks(this.get(shock).getClip().duration * 1000) });
    else jolt.left = h.action === 'guard' ? Math.max(0, jolt.left - 1) : 0;
    Object.assign(jolt, { slide: h.slide, riposte: h.riposte });
    const name = h.action === 'attack' ? this.gesture() : ['roll', 'hurt', 'cast', 'vault', 'stumble', 'winded', 'felled'].includes(h.action) ? h.action + suffix
      : h.action === 'guard' ? (jolt.left ? jolt.name : this.moving ? 'block_walk' : 'block') : h.action !== 'idle' && h.action !== 'mount' ? h.action
      : this.moving ? (h.drawn ? 'carry' : sprint ? 'sprint' : 'run') : h.drawn ? 'guard' : 'idle';
    const next = this.get(name);
    const fade = h.action === 'attack' || h.action === 'hurt' || h.action === 'felled' || h.action === 'guard' ? 0.07 : 0.13;
    if (shock && next === this.action) next.reset().play(); // encore un coup : le choc repart du début
    if (next !== this.action) {
      next.reset().setEffectiveWeight(1).play();
      if (this.action) next.crossFadeFrom(this.action, fade, false);
      this.action = next;
    }
    const walks = h.action === 'attack' ? this.weapon.moves[h.move!].walk : h.action === 'drink' ? DRINK.speed : h.action === 'winded' ? TIRED.windedSpeed : h.action === 'reload' ? this.weapon.quiver!.speed : undefined;
    const under = h.action === 'winded' && !this.moving ? this.get(`${name}_legs`) : h.action === 'drink' && !this.moving ? this.get('rest') : name === 'sheathe' || (walks && this.moving) ? this.get('legs') : walks && h.action !== 'attack' ? this.get('stand') : null;
    if (under !== this.under) {
      this.under?.fadeOut(fade);
      under?.reset().setEffectiveWeight(1).setEffectiveTimeScale(walks ? walks / this.weapon.drawnSpeed : 1).fadeIn(0.05).play();
      this.under = under;
    }
    if (this.sip) for (const { bone, turn } of this.arm) bone.quaternion.copy(turn);
    if (this.bent) for (const { bone, at, turn } of this.tilted) { bone.position.copy(at); bone.quaternion.copy(turn); }
    if (this.seat.before) for (const { bone, turn } of this.joints) bone.quaternion.copy(turn);
    this.mixer.update(1 / TICK_RATE);
    const ms = msOf(h.t);
    const length = next.getClip().duration * 1000 - 1;
    let at: number | null = null;
    if (h.action === 'attack') { // chaque segment du clip est étiré sur la durée donnée par les règles
      const { rule, clip } = marks(this.weapon.moves[h.move!]);
      const i = Math.max(1, rule.findIndex((x) => ms < x));
      const k = Math.min(1, (ms - rule[i - 1]) / (rule[i] - rule[i - 1]));
      at = clip[i - 1] + (clip[i] - clip[i - 1]) * (this.weapon.heavy && i % 2 === 0 && i < rule.length - 1 ? k ** 1.7 : k); // une frappe lourde part lentement, puis s'abat
      if (slayerPhase(h) === 'charge') at = name.includes('_charge') ? Math.max(this.coiled ? COILED.ms : 0, msOf(h.charge)) : 500 - (4 + 5 * chargeLevel(h)) * (1 + Math.sin(this.tick * 1.9)); // il tremble de plus en plus
    } else if (h.action === 'roll') { // fatigué, il fait la même roulade mais peine à se redresser
      const slow = h.tired ? TIRED.slowMs : 0;
      const whole = dodgeOf(h).ms;
      const roll = 0.7 * whole;
      at = (ms < roll ? ms : roll + ((ms - roll) * 0.3 * whole) / (0.3 * whole + slow)) * (length / whole);
    } else if (h.action === 'stumble') at = (ms / TIRED.stumbleMs) * length;
    else if (h.action === 'felled') at = (ms / FELLED.ms) * length;
    else if (h.action === 'carve') at = (ms / CARVE.ms) * length;
    else if (h.action === 'trap') at = (ms / TRAPS[h.tool === 'foudre' ? 'foudre' : 'fosse'].ms) * length;
    else if (h.action === 'throw') at = (ms / SMOKE.ms) * length;
    else if (h.action === 'reload') at = (ms / this.weapon.quiver!.ms) * length;
    else if (h.action === 'cast') at = (ms / ROAR.castMs) * length;
    else if (h.action === 'vault') at = (ms / VAULT.ms) * length;
    else if (h.action === 'hurt') at = (ms / SLAYER.hurtMs) * length;
    else if (h.action === 'dead' || h.action === 'sheathe') at = ms;
    if (at !== null) {
      next.time = Math.max(0, Math.min(length, at)) / 1000;
      this.mixer.update(0);
    }
    if (this.seat.now) this.sit(this.seat.now);
    const lean = this.weapon.moves[h.move ?? '']?.arrows && h.action === 'attack' ? Math.max(-0.5, Math.min(1, h.pitch)) : 0;
    this.bent += (lean - this.bent) * 0.3;
    if (Math.abs(this.bent) < 0.01) this.bent = 0;
    if (this.bent) {
      this.root.updateMatrixWorld(true);
      const side = new THREE.Vector3(1, 0, 0).applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion())); // sa gauche
      const swing = new THREE.Quaternion().setFromAxisAngle(side, -this.bent);
      const pivot = this.tilted[0].bone.getWorldPosition(new THREE.Vector3());
      for (const x of this.tilted) { // l'arc n'est pas un enfant du buste dans le squelette : chacun tourne autour des reins
        const { bone } = x;
        x.at.copy(bone.position);
        x.turn.copy(bone.quaternion);
        const place = bone.getWorldPosition(new THREE.Vector3()).sub(pivot).applyQuaternion(swing).add(pivot);
        const turn = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(swing);
        bone.position.copy(bone.parent!.worldToLocal(place));
        bone.quaternion.copy(bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(turn));
      }
    }
    this.holdKnife(h.action === 'carve' && ms > 180 && ms < CARVE.ms - 200);
    this.bomb.visible = h.action === 'throw' && ms < SMOKE.atMs;
    if (this.bomb.visible) { this.root.updateMatrixWorld(true); this.bomb.position.copy(this.root.worldToLocal(this.arm[2].bone.localToWorld(new THREE.Vector3(0, 0.2, 0)))); }
    this.raiseFlask(h.action === 'drink' ? Math.min(1, ms / 250, (DRINK.ms - ms) / 250) : 0);
  }

  /** À califourchon, les mains aux rênes (k de 0 à 1) : chaque os est tourné vers sa direction, le geste n'est pas dans le modèle. */
  private sit(k: number): void {
    this.root.updateMatrixWorld(true);
    const world = this.root.getWorldQuaternion(new THREE.Quaternion());
    for (const x of this.joints) x.turn.copy(x.bone.quaternion);
    for (const { bone, next, way } of this.joints) {
      const now = next.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize();
      const by = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(now, way.clone().applyQuaternion(world)), k);
      const turned = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(by);
      bone.quaternion.copy(bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(turned));
      bone.updateMatrixWorld(true);
    }
  }

  /** Le couteau suit la main droite, la pointe vers le bas et vers l'avant. */
  private holdKnife(on: boolean): void {
    this.knife.visible = on;
    if (!on) return;
    this.root.updateMatrixWorld(true);
    const hand = this.arm[2].bone;
    this.knife.position.copy(this.root.worldToLocal(hand.localToWorld(new THREE.Vector3(0, 0.1, 0))));
    this.knife.rotation.set(1.95, 0, 0.2);
  }

  /** Porte la main droite à la bouche : l'épaule et le coude sont tournés pour que la main arrive au but (k de 0 à 1). */
  private raiseFlask(k: number): void {
    this.sip = Math.max(0, k);
    this.bottle.visible = this.sip > 0;
    if (!this.sip) return;
    for (const x of this.arm) x.turn.copy(x.bone.quaternion);
    this.root.updateMatrixWorld(true);
    const [upper, fore, hand, head] = this.arm.map((x) => x.bone);
    const at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
    const world = this.root.getWorldQuaternion(new THREE.Quaternion());
    const way = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyQuaternion(world); // z : devant lui, x : sa gauche
    /** Tourne un os (axes du monde) sans toucher au reste. */
    const spin = (bone: THREE.Object3D, by: THREE.Quaternion) => {
      const turned = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(by);
      bone.quaternion.copy(bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(turned));
      bone.updateMatrixWorld(true);
    };
    spin(head, new THREE.Quaternion().setFromAxisAngle(way(1, 0, 0), -0.3 * this.sip));
    const [a, b, c] = [at(upper), at(fore), at(hand)];
    const goal = c.clone().lerp(at(head).add(way(-0.1, 0.12, 0.38)), this.sip);
    const [l1, l2] = [a.distanceTo(b), b.distanceTo(c)];
    const reach = goal.clone().sub(a);
    const d = Math.min(reach.length(), 0.98 * (l1 + l2));
    reach.normalize();
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d); // triangle épaule, coude, main
    const out = way(-0.8, -1, 0.1); // le coude va vers le bas et l'extérieur
    out.addScaledVector(reach, -out.dot(reach)).normalize();
    const elbow = a.clone().addScaledVector(reach, along).addScaledVector(out, Math.sqrt(Math.max(0, l1 * l1 - along * along)));
    spin(upper, new THREE.Quaternion().setFromUnitVectors(b.sub(a).normalize(), elbow.clone().sub(a).normalize()));
    spin(fore, new THREE.Quaternion().setFromUnitVectors(at(hand).sub(at(fore)).normalize(), a.addScaledVector(reach, d).sub(at(fore)).normalize()));
    const glass = GLASS[this.h.thirst ?? 'petite'];
    this.bottle.material = (this.bottle.children[0] as THREE.Mesh).material = glass;
    this.bottle.position.copy(this.root.worldToLocal(at(hand).add(way(0.02, 0.06, 0.1))));
    this.bottle.rotation.set(-2.1 * this.sip, 0, 0); // le goulot vers la bouche
  }

  /** Dans un lieu en relief : à la hauteur y ; ground : celle du sol sous son cheval, s'il est à côté. */
  lift(y: number, scale: number, ground: (x: number, z: number, y: number) => number | null): void {
    this.root.position.y = this.root.position.y * scale + y;
    this.root.scale.setScalar(scale);
    const { horse } = this;
    if (!horse) return;
    const { x, z } = horse.root.position;
    horse.lift(riding(this.h) ? y : ground(x, z, horse.floor) ?? ground(x, z, y) ?? y);
    horse.root.scale.setScalar(scale);
  }

  place(): void {
    blend(this.root.position, this.was, this.pos);
    this.root.position.y = this.rise.before + (this.rise.now - this.rise.before) * between.k;
    const { sway } = this;
    const mix = (a: number, b: number) => a + (b - a) * between.k;
    this.root.rotation.set(mix(sway.wasFront, sway.front), this.facing, mix(sway.wasSide, sway.side), 'YXZ');
    const seat = this.seat.before + (this.seat.now - this.seat.before) * between.k;
    this.horse?.place(riding(this.h) ? this.root : null);
    if (seat) this.root.position.y += SADDLE * seat + (this.h.action === 'mount' ? 0.55 * Math.sin(Math.PI * seat) : 0) + (this.horse?.bob ?? 0) * seat;
    const { h } = this;
    const beat = Math.sin((msOf(h.t) / VAULT.toMs) * 3 * Math.PI);
    for (const w of this.wings) {
      w.visible = h.action === 'vault' && msOf(h.t) > 60 && msOf(h.t) < VAULT.toMs + 60;
      w.rotation.set(0.35, 0.25 * w.scale.x, (0.15 + 0.6 * beat) * w.scale.x);
    }
    this.shell.visible = h.shell > 40 || Math.floor(h.shell / 5) % 2 === 1; // clignote à la fin
    this.shell.rotation.y = this.tick / 50;
    this.crust.visible = h.stone > 0;
    this.crust.children.forEach((chip, i) => { chip.visible = i < 12 * Math.min(1, h.stone / 90); }); // elle s'effrite de haut en bas
    const level = this.heat;
    const heat = new THREE.Color(LEVEL_COLORS[level]);
    for (const rune of this.runes) {
      rune.emissive.copy(level ? heat : rune.color); // au repos, chaque arme garde sa teinte
      rune.emissiveIntensity = 1 + level * 1.5;
    }
    for (const { material, base } of this.steel) {
      material.color.copy(base).lerp(heat, [0, 0.4, 0.8, 0.9][level]);
      material.emissive.copy(heat);
      material.emissiveIntensity = [0, 0.3, 0.45, 0.6][level];
    }
  }
}
