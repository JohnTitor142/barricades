// Le jeu en 3D : affichage, commandes, menu, et combat contre un monstre. F2 ouvre les outils d'essai.
// Les règles viennent de shared/. Seul, le monstre vit ici ; à plusieurs, il vit sur le serveur et la page le suit.
import * as THREE from 'three';
import { type Arrow, type Ball, firstBall, loose as looseArrows, outOfRange, sweetSpot } from '../../../shared/src/arrows.ts';
import { DRINK, FLASKS, type Flask, POTIONS } from '../../../shared/src/content/potions.ts';
import { ARMS } from '../../../shared/src/content/arsenal.ts';
import { BOSSES, FIRST_FOE } from '../../../shared/src/content/bosses.ts';
import { WEAPONS } from '../../../shared/src/content/weapons.ts';
import { type Look, wear } from './armes.ts';
import { BOW } from '../../../shared/src/content/bow.ts';
import { DEG, SLAYER } from '../../../shared/src/content/weapon.ts';
import { COATS, COAT_IDS, type Coat, coated, fromQuiver } from '../../../shared/src/content/coats.ts';
import { ROAR, SLOTS, SPELLS, type Slot } from '../../../shared/src/content/spells.ts';
import { canUse, lays, lobs, petrify, type SlayerInput, airborne, blade, canCast, carves, chargeLevel, corrode, currentHit, feed, feedSweet, grazeSlayer, hurtSlayer, moveOf, noInput, options, riding, roars, canDrink, slayerInvincible, slayerPhase, sweep, weariness, winDuel, canLoad, dry, earn, nextCoat } from '../../../shared/src/slayer.ts';
import { angleDiff, clamp, msOf, ticks } from '../../../shared/src/math.ts';
import { DUEL } from '../../../shared/src/content/duel.ts';
import { ARENA, type Boss, beginAttack, beginDuel, bodyRadius, clipTime, createBoss, damageOf, enrage, flying as isFlying, gazed, hearRoar, helpless, hurtBoss, isBroken, moveBoss, paced, parry, pauseOf, repels, rushing, safeDistance, settleDuel, tickAttack, tickShots, toughness, twist } from '../../../shared/src/boss.ts';
import { CAPTURE, SMOKE, TOOLS, TRAP, TRAPS, type Tool, fullGear, toolName } from '../../../shared/src/content/traps.ts';
import { setTrap, smokeSpot, throwSmoke, tickGear, trapped } from '../../../shared/src/gear.ts';
import { type Ailing, ailingView, ailmentNeed, elementDamage, wakeFactor } from '../../../shared/src/ailments.ts';
import { type Ailment, auraOf, isElement } from '../../../shared/src/content/elements.ts';
import { showAilments, showFlare, wisps } from './alterations.ts';
import { COOP, bodyPush, shoveOf, shoveTaken } from '../../../shared/src/coop.ts';
import { type Member, type ToClient, type World, isStruck, pack, unpackShot } from '../../../shared/src/protocol.ts';
import { BOLT, DROP, POOL, aroundBlocks, planted, shotAt, shotOver } from '../../../shared/src/shots.ts';
import { gauge, needed, stunned } from '../../../shared/src/stagger.ts';
import { LEATHER, type Worn, kitOf } from '../../../shared/src/content/armor.ts';
import { type Cut, carve, haul, fleshOf, claim, gemsOf, lucky, owed, wear as equip } from '../../../shared/src/loot.ts';
import { CARVE } from '../../../shared/src/content/harvest.ts';
import { gemOf } from '../../../shared/src/content/materials.ts';
import { mealOf } from '../../../shared/src/content/repas.ts';
import { BOURG } from '../../../shared/src/content/bourg.ts';
import { Bourg } from '../ville/bourg.ts';
import { closeNotes } from './carnet.ts';
import { type Spoils, closeReport, noSpoils, showReport } from './bilan.ts';
import { type Hunter, newTally, ownOf, strike as count, takeOwn } from '../../../shared/src/tally.ts';
import { addLoot } from '../../../shared/src/loot.ts';
import { Harvest, nearestSkin, skinOf } from './recolte.ts';
import { Course, KINDS, type Kind, type Stage, TEACHER, aside } from './lecons.ts';
import { OPENS, openFoes, record } from '../../../shared/src/rank.ts';
import { Fire } from './feu.ts';
import { foeOf, modelOf } from './monstres/index.ts';
import { foeName, mountBestiary } from './bestiaire.ts';
import { Preview } from './apercu.ts';
import { Vault } from './coffre.ts';
import { mountAccount } from './compte.ts';
import { MATERIALS } from '../../../shared/src/content/materials.ts';
import { mountOrders, renew } from './primes.ts';
import { ORDERS, pending, ready } from '../../../shared/src/primes.ts';
import { stable } from './cheval.ts';
import { STEED } from '../../../shared/src/content/steed.ts';
import { mountTavern } from './taverne.ts';
import { type Lieu, Satchel } from './sac.ts';
import { Arrows, ME, type Popped, type Struck } from './fleches.ts';
import { Allies, TEAM_COLORS } from './allies.ts';
import { type Link, connect } from './reseau.ts';
import { hits as shapeHits } from '../../../shared/src/shapes.ts';
import { FURY_MS, type Attack, type Disc, type Foe, type Part, behemoth, vouivre } from './foes.ts';
import { Chasseur, LEVEL_COLORS } from './chasseur.ts';
import { Gashes } from './plaie.ts';
import { Shocks } from './choc.ts';
import { type WoundView, seenWounds, woundFactor, woundView } from '../../../shared/src/wound.ts';
import { createSound, heroSounds } from './sons.ts';
import { Effects } from './effets.ts';
import { icon } from './icones.ts';
import { Blocks } from './blocs.ts';
import { Gear, type Prisoner } from './pieges.ts';
import { sign } from './signatures.ts';
import { Trails } from './traine.ts';
import { Impacts } from './impact.ts';
import { Volumes } from './volumes.ts';
import { View, recoil } from './camera.ts';
import { TOUCH_HELP, Tactile, goWide } from './tactile.ts';
import { Ambiance } from './ambiance.ts';
import { MODES as TOWN_MODES } from '../ville/ambiance.ts';
import { Decors } from './decors.ts';
import { addDropShadow, addGhost, between, blend, breakOff, buildArena, cloneActor, createPixelRenderer, layerOf, loadActors, loadModel, moveSun } from './scene.ts';

const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T;
const TICK = 1000 / 60;
const HERO_RADIUS = 0.3;
const EJECT = 25; // m/s : vitesse à laquelle le corps du monstre repousse
const AIM_NEAR = 11; // m : au doigt, plus loin que ça le coup part vers le monstre en général
const BLADE_TOP = 3.4; // hauteur (m) que l'épée atteint : une tête levée est hors de portée
const LIVES = 3;
const TRAINING_REST_MS = 4000; // à l'entraînement, les sorts reviennent vite
const LYING = 2000; // milieu du clip « stun », joué en boucle : il tombe avant, se relève après
const SNAP = 330; // début du clip « reel » : la tête part en arrière
const BLADE = 0.95; // m entre la lame tenue en travers et le chasseur, dans un duel de force
const DUEL_ANGLES = [0.45, 0.8, 1.3, 2, 3.2];
const duelView = (size: number) => 7.5 + 1.1 * size; // largeur de sol visible
const MELT = 180; // ms : la pose quittée se fond dans le coup qui commence
const JOLT_MS = 260; // le monstre bousculé par un gros coup
const PUSH_MS = 450; // durée d'une poussée : le joueur ne contrôle plus son chasseur

const JERK = Math.PI / 4; // angle des clips turn_L et turn_R (PIVOT, tools/blender/vouivre.py)
const UP = new THREE.Vector3(0, 1, 0);
const EMBER = new THREE.Color(0xd8320c);
const SCORCH = new THREE.Color(0.8, 0.4, 0.28); // filtre sur ses couleurs : sans lui, le rouge sur ses écailles bleues donne du rose

const NO_WOUND = { zone: '', left: 0, sore: 0 };

/** Un monstre, ses animations et sa place dans l'arène. */
class Actor {
  readonly foe: Foe;
  readonly pos = new THREE.Vector3();
  readonly was = new THREE.Vector3(); // au pas précédent, pour l'affichage
  sim: Boss; // ses règles : place, orientation, points de vie, attaque
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions = new Map<string, THREE.AnimationAction>();
  private current: THREE.AnimationAction | null = null;
  private readonly bodies: THREE.Mesh[] = [];
  private readonly shadows: THREE.Mesh[];
  private readonly layers = new Map<THREE.BufferGeometry, string>(); // maillage -> couche (queue, queue_casse…)
  readonly shown = new Set<string>(); // parties cassées à l'écran

  constructor(foe: Foe) {
    this.foe = foe;
    this.sim = createBoss(foe.sheet, 0);
    this.mixer = new THREE.AnimationMixer(foe.model.scene);
    foe.model.scene.traverse((o) => { if (o instanceof THREE.Mesh) { this.bodies.push(o); this.layers.set(o.geometry, layerOf(o)); } });
    foe.model.scene.traverse((o) => { if (o instanceof THREE.Bone) this.bones.push(o); });
    this.shadows = addDropShadow(foe.model.scene);
    this.fly(false);
    for (const clip of foe.model.animations) this.actions.set(clip.name, this.mixer.clipAction(clip));
    for (const name of ['hips', 'chest', ...Object.values(foe.breaks).map((b) => b.bone), ...Object.values(foe.sores).flatMap((s) => s.bones), ...(foe.sheet.gait ? ['head', 'jaw'] : [])]) if (!foe.model.scene.getObjectByName(name)) throw new Error(`os absent : ${foe.sheet.id}/${name}`);
    for (const { layer, falls } of Object.values(foe.breaks)) for (const name of falls ? [layer] : [layer, `${layer}_casse`]) if (![...this.layers.values()].includes(name)) throw new Error(`couche absente : ${foe.sheet.id}/${name}`);
    // Cou et tête d'un côté, queue de l'autre : autant d'os que le modèle en a, et autant de têtes (neck1b, headb…).
    if (foe.sheet.gait) foe.model.scene.traverse((o) => { if (/^(neck\d|head|tail\d)/.test(o.name)) this.spine.push(o); });
    this.chains = this.spine.map((o) => { const key = (name: string) => name.replace(/^(neck\d+|head)/, 'cou').replace(/^tail\d+/, 'queue'); return { tail: o.name.startsWith('tail'), length: this.spine.filter((other) => key(other.name) === key(o.name)).length }; });
    for (const name of ['idle', 'walk', ...(foe.sheet.gait ? ['turn_L', 'turn_R'] : []), 'death', 'stun', 'reel', ...foe.attacks.flatMap((a) => a.clips)]) this.action(name);
  }

  private action(name: string): THREE.AnimationAction {
    const found = this.actions.get(name);
    if (!found) throw new Error(`animation absente : ${name}`);
    return found;
  }

  /** Hors attaque : il se tourne patte après patte, marche ou attend. Vrai quand une patte se pose. */
  roam(dt: number): boolean {
    const { pivot, walking, sheet, size } = this.sim;
    const turn = pivot && (pivot.by > 0 ? 'turn_L' : 'turn_R');
    const share = pivot ? Math.min(1, Math.abs(pivot.by) / JERK) : 0; // le clip tourne de 45° : un plus petit à-coup, de plus petits pas
    const want: Record<string, number> = turn ? { [turn]: share, idle: 1 - share } : { [walking ? 'walk' : 'idle']: 1 };
    const fresh = !this.moods.size; // rien ne jouait : pas de fondu
    if (this.current) { this.current.stop(); this.current = null; } // il vient de se relever
    for (const name of Object.keys(want)) if (!this.moods.has(name)) { this.moods.set(name, 0); this.action(name).reset().play(); }
    let sum = 0;
    for (const [name, w] of this.moods) {
      const to = want[name] ?? 0;
      const now = fresh ? to : w + clamp(to - w, -dt / 0.15, dt / 0.15);
      if (!now && !to) { this.action(name).stop(); this.moods.delete(name); } else { this.moods.set(name, now); sum += now; }
    }
    for (const [name, w] of this.moods) this.action(name).setEffectiveWeight(w / (sum || 1)).setEffectiveTimeScale(name === 'walk' ? (walking || sheet.walkSpeed * size) / (sheet.walkSpeed * size) : name === 'idle' ? (this.sim.rage ? 1.7 : this.sim.tired ? 0.55 : 1) : 0); // en rage, il halète
    const walk = this.moods.has('walk') ? this.action('walk') : null;
    const half = walk ? walk.getClip().duration / 2 : 1;
    const from = Math.floor((walk?.time ?? 0) / half);
    if (turn) { const a = this.action(turn); a.time = Math.min(pivot.t / pivot.ms, 0.999) * a.getClip().duration; }
    this.mixer.update(dt);
    const step = turn ? Number(pivot.t > 0.35 * pivot.ms) + Number(pivot.t > 0.8 * pivot.ms) : 0; // deux paires de pattes
    const landed = step > this.step || Boolean(walk && walking && Math.floor(walk.time / half) !== from);
    this.step = step;
    return landed;
  }

  /** La tête cherche sa cible (angle par rapport au corps) avant que les pattes suivent, et la queue traîne derrière. */
  gaze(target: number, dt: number): void {
    if (!this.sim.sheet.gait) return;
    const { attack, facing } = this.sim;
    const spinning = angleDiff(facing, this.heading) / dt;
    this.heading = facing;
    const calm = (!attack || Boolean(attack.prowl)) && !this.sim.reel && !helpless(this.sim) && this.sim.hp > 0;
    const look = calm ? clamp(target, -1.25, 1.25) : 0;
    this.look += (look - this.look) * (1 - Math.exp(-dt / (calm ? 0.16 : 0.07)));
    this.trail += ((calm ? clamp(-0.4 * spinning, -0.75, 0.75) : 0) - this.trail) * (1 - Math.exp(-dt / (calm ? 0.22 : 0.07)));
    this.bent = this.spine.map((bone) => bone.quaternion.clone());
    this.foe.model.scene.updateMatrixWorld(true);
    this.spine.forEach((bone, i) => {
      const angle = (this.chains[i].tail ? this.trail : this.look) / this.chains[i].length;
      const parent = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
      const turned = parent.clone().multiply(bone.quaternion).premultiply(new THREE.Quaternion().setFromAxisAngle(UP, angle));
      bone.quaternion.copy(parent.invert().multiply(turned));
      bone.updateMatrixWorld(true);
    });
  }
  /** Rend au squelette la pose de l'animation, avant de la faire avancer. */
  private unbend(): void {
    this.bent.forEach((turn, i) => this.spine[i].quaternion.copy(turn));
    this.bent = [];
    for (const { bone, q, p } of this.melted) { bone.quaternion.copy(q); bone.position.copy(p); }
    this.melted = [];
  }
  private left: { bone: THREE.Object3D; q: THREE.Quaternion; p: THREE.Vector3 }[] = []; // la pose qu'il quitte
  private melted: { bone: THREE.Object3D; q: THREE.Quaternion; p: THREE.Vector3 }[] = []; // celle de l'animation, avant le fondu
  private readonly bones: THREE.Object3D[] = [];
  private pose = () => this.bones.map((bone) => ({ bone, q: bone.quaternion.clone(), p: bone.position.clone() }));
  private readonly spine: THREE.Object3D[] = [];
  private readonly chains: { tail: boolean; length: number }[];
  private bent: THREE.Quaternion[] = [];
  private look = 0;
  private trail = 0;
  private heading = 0;
  private step = 0;
  private readonly moods = new Map<string, number>(); // animations hors attaque, et leur part

  begin(attack: Attack): void {
    this.left = this.pose(); // d'un coup à l'autre, le corps glisse au lieu de sauter
    this.unbend();
    this.mixer.stopAllAction();
    this.moods.clear();
    this.current = null;
    for (const clip of attack.clips) this.action(clip).reset().play();
  }

  /** near : 0 = version de loin, 1 = version de près. */
  show(attack: Attack, time: number, near: number): void {
    this.unbend();
    const ms = clipTime(attack, time);
    attack.clips.forEach((name, i) => {
      const action = this.action(name);
      action.time = Math.min(ms / 1000, action.getClip().duration - 1e-4);
      action.setEffectiveWeight(attack.clips.length === 1 ? 1 : i ? near : 1 - near);
    });
    this.mixer.update(0);
    this.melt(time);
  }

  private stance: { clip: string; time: number; lean: number; reach: number; high: number; behind: [number, number] } | null = null; // sa pose de duel ; behind : de combien la caméra passe derrière le chasseur, selon le côté
  /** Cherche, dans ses propres attaques, la pose où sa gueule (à défaut un membre) vient buter contre la lame. */
  private findStance(): NonNullable<Actor['stance']> {
    const root = this.foe.model.scene;
    const { size } = this.sim;
    const [at, skins] = [new THREE.Vector3(), this.bodies.filter((m) => m.visible)];
    const local = (v: THREE.Vector3) => root.worldToLocal(v).multiplyScalar(size);
    const tilt = (v: THREE.Vector3, lean: number) => v.set(v.x, v.y * Math.cos(lean) - v.z * Math.sin(lean), v.z * Math.cos(lean) + v.y * Math.sin(lean));
    /** Tous les points de son corps, un sur `step`, à sa taille et tourné vers +Z. */
    const body = (step: number, lean: number, each: (v: THREE.Vector3, m: THREE.Mesh, i: number) => void) => {
      for (const m of skins) for (let i = 0; i < m.geometry.attributes.position.count; i += step) each(tilt(local(m.localToWorld(m.getVertexPosition(i, at))), lean), m, i);
    };
    /** Le plus en avant à hauteur de lame : devant le chasseur, et sur ses côtés. */
    const front = (step: number, lean: number) => {
      let [tip, wide] = [0, 0];
      body(step, lean, (v) => {
        if (v.y < 0.9 || v.y > 2.3 || Math.abs(v.x) > 3) return;
        wide = Math.max(wide, v.z);
        if (Math.abs(v.x) < 0.7) tip = Math.max(tip, v.z);
      });
      return { tip, wide };
    };
    const hold = (action: THREE.AnimationAction, time: number) => { action.time = time; this.mixer.update(0); root.updateMatrixWorld(true); };
    let best = { score: -Infinity, clip: '', time: 0, lean: 0, reach: 0 };
    for (const attack of this.foe.attacks) {
      if (!attack.active.length || attack.flight) continue;
      for (const name of attack.clips) {
        const action = this.action(name);
        action.reset().setEffectiveWeight(1).play();
        for (const [from, to] of attack.active) for (const ms of [from - 60, (from + to) / 2, to]) {
          const time = clamp(ms / 1000, 0, action.getClip().duration - 1e-4);
          hold(action, time);
          const discs = this.foe.parts(root, size, this.broken).find((p) => p.name === 'tête')?.discs ?? [];
          const head = discs.map((d) => local(new THREE.Vector3(d.x, d.y ?? 0, d.z))).sort((a, b) => b.z - a.z)[0];
          if (!head) continue;
          for (const lean of [0, 0.15, 0.3, 0.42]) {
            const { tip, wide } = front(7, lean);
            if (!tip) continue;
            const h = tilt(head.clone(), lean);
            const score = -Math.hypot(h.x, h.y - 1.6, h.z - tip) - 7 * lean - 1.5 * (wide - tip);
            if (score > best.score) best = { score, clip: name, time, lean, reach: tip };
          }
        }
        action.stop();
      }
    }
    const action = this.action(best.clip);
    action.reset().setEffectiveWeight(1).play();
    hold(action, best.time);
    const reach = front(1, best.lean).tip || best.reach;
    const points = new Map(skins.map((m) => [m, new Float32Array(3 * m.geometry.attributes.position.count)]));
    body(1, best.lean, (v, m, i) => v.toArray(points.get(m)!, 3 * i));
    action.stop();
    const solid = skins.map((m) => new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(points.get(m)!, 3)).setIndex(m.geometry.index), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
    // La caméra : le plus de côté possible, tant que rien ne cache le chasseur ; sinon de plus en plus derrière lui.
    const ray = new THREE.Raycaster();
    const seen = (side: number, k: number) => [0.5, 1.2, 2].every((y) => {
      const spot = new THREE.Vector3(0, y, reach + BLADE);
      const eye = new THREE.Vector3(side, 0, k).normalize().multiplyScalar(recoil(duelView(size))).add(new THREE.Vector3(0, 2, reach + 0.1));
      ray.set(eye, spot.clone().sub(eye).normalize());
      ray.far = eye.distanceTo(spot) - 0.3;
      return ray.intersectObjects(solid).length === 0;
    });
    const behind = [-1, 1].map((side) => DUEL_ANGLES.find((k) => seen(side, k)) ?? DUEL_ANGLES.at(-1)!) as [number, number];
    for (const m of solid) { m.geometry.dispose(); m.material.dispose(); }
    return { ...best, reach, high: 1.6, behind };
  }
  /** Cherche sa pose de duel d'avance (0,1 à 0,5 s de calcul) : entre deux combats, pas au moment du choc. */
  prepare(): void { this.stance ??= this.findStance(); }
  /** Où se tient le chasseur devant sa gueule (m), et à quelle hauteur est le contact. */
  get grip(): { reach: number; high: number; behind: [number, number] } { return this.stance!; }
  /** Duel de force, depuis `ms` : gueule contre lame, figé dans l'effort. `push` : de 0, il l'emporte, à 1, il cède. */
  wrestle(ms: number, push: number): void {
    if (!this.stance || this.current !== this.action(this.stance.clip)) {
      const left = this.pose();
      this.unbend();
      this.mixer.stopAllAction();
      this.moods.clear();
      this.stance ??= this.findStance();
      this.left = left;
      this.current = this.action(this.stance.clip).reset().setEffectiveTimeScale(0).setEffectiveWeight(1).play();
      this.wrestled = ms;
    }
    this.unbend();
    this.current!.time = this.stance.time + 0.012 * Math.sin(ms / 23);
    this.mixer.update(0);
    this.melt(ms - this.wrestled);
    this.lean = this.stance.lean * Math.min(1, ms / MELT);
    const [away, shiver] = [(push - 0.5) * 1.3, 0.05 * Math.sin(ms / 17)];
    this.strain.set(-Math.sin(this.sim.facing) * away + Math.cos(this.sim.facing) * shiver, 0, -Math.cos(this.sim.facing) * away - Math.sin(this.sim.facing) * shiver);
  }
  private wrestled = 0;
  private lean = 0; // rad : trop grand, il se penche sur la lame
  /** Le duel est fini. */
  release(): void { this.strain.set(0, 0, 0); this.lean *= 0.8; }
  readonly strain = new THREE.Vector3(); // le terrain gagné ou perdu, à l'image seulement
  /** Fond la pose qu'il quitte dans celle qu'il prend. */
  private melt(ms: number): void {
    if (ms >= MELT) return;
    this.melted = this.pose();
    const k = 1 - (ms / MELT) ** 2 * (3 - (2 * ms) / MELT);
    for (const { bone, q, p } of this.left) { bone.quaternion.slerp(q, k); bone.position.lerp(p, k); }
  }

  /** Étourdi depuis `ms`, sur `total` : il s'effondre depuis la pose où le coup l'a pris. */
  daze(ms: number, total: number, dt: number): void {
    const left = total - ms;
    this.fall('stun', (ms < 1000 ? ms : left < 1000 ? 4000 - left : 1000 + ((ms - 1000) % LYING)) / 1000 - 1e-4 * Number(left <= 0), 0.2, dt);
  }
  /** Paralysé : figé dans un sursaut, il tremble. Endormi : il s'écroule et ne bouge plus. */
  hold({ kind, left, whole }: NonNullable<Ailing['held']>, dt: number): void {
    if (kind === 'sommeil') this.daze(whole - left, whole, dt);
    else if (kind === 'fosse') this.fall('reel', 0.2 + 0.1 * Math.sin(left / 110) + 0.03 * Math.sin(left / 37), 0.08, dt); // il se débat dans le trou
    else this.fall('reel', 0.21 + 0.05 * Math.sin(left / 13), 0.08, dt);
  }
  /** Il chancelle : le recul est joué à sa vraie vitesse, puis il se reprend dans le temps qui reste. */
  reel({ t, ms }: { t: number; ms: number }, dt: number): void {
    const k = t < SNAP ? t : SNAP + ((t - SNAP) / Math.max(1, ms - SNAP)) * (1000 * this.action('reel').getClip().duration - SNAP);
    this.fall('reel', Math.min(k / 1000, this.action('reel').getClip().duration - 1e-3), 0.06, dt);
  }
  /** Joue ce clip à l'instant donné, en fondu depuis la pose où le coup l'a pris. */
  private fall(name: string, time: number, fade: number, dt: number): void {
    this.unbend();
    this.moods.clear();
    const clip = this.action(name);
    if (clip !== this.current) {
      // isScheduled et non isRunning : une animation déjà coupée une fois a gardé une vitesse nulle, elle « ne tourne pas » mais pèse encore.
      for (const a of this.actions.values()) if (a !== clip && a.isScheduled()) a.setEffectiveTimeScale(0).fadeOut(fade);
      clip.reset().setEffectiveWeight(1).setEffectiveTimeScale(0).fadeIn(fade).play();
      this.current = clip;
    }
    clip.time = time;
    this.mixer.update(dt);
  }

  /** En vol, l'ombre du soleil laisse la place à l'ombre verticale. */
  fly(on: boolean): void {
    const seen = (m: THREE.Mesh) => {
      const layer = this.layers.get(m.geometry)!;
      const part = Object.keys(this.foe.breaks).find((id) => layer.startsWith(this.foe.breaks[id].layer));
      return !part || this.shown.has(part) === layer.endsWith('_casse');
    };
    for (const m of this.bodies) { m.castShadow = !on; m.visible = seen(m); }
    for (const m of this.shadows) m.visible = on && seen(m);
  }

  readonly broken = (part: string): boolean => isBroken(this.sim, part);
  /** Les morceaux qui se détachent, figés dans leur pose. */
  loose(part: string): THREE.Group {
    return breakOff(this.bodies.filter((m) => this.layers.get(m.geometry) === this.foe.breaks[part].layer));
  }

  end(): void { this.unbend(); this.mixer.stopAllAction(); this.moods.clear(); this.current = null; }

  die(): void {
    this.end();
    const action = this.action('death').reset();
    action.setLoop(THREE.LoopOnce, 1).clampWhenFinished = true;
    action.setEffectiveWeight(1).setEffectiveTimeScale(1).play();
  }
  advance(dt: number): void { this.mixer.update(dt); }

  /** Blanchit un instant quand il est touché ; en rage, il rougeoie (ember, de 0 à 1). */
  glow(k: number, ember: number): void {
    for (const m of this.bodies) {
      const material = m.material as THREE.MeshToonMaterial;
      material.userData.base ??= material.emissive.clone();
      material.userData.tint ??= material.color.clone();
      material.color.setRGB(1, 1, 1).lerp(SCORCH, Math.min(1, 6 * ember)).multiply(material.userData.tint);
      material.emissive.copy(material.userData.base).lerp(EMBER, ember).lerp(new THREE.Color(0xffffff), k);
    }
  }

  /** Pris dans une fosse, il s'y enfonce ; libre, il en ressort. */
  sink(dt: number): void {
    const goal = this.sim.ailing.held?.kind === 'fosse' && !this.sim.caught ? 0.55 * this.sim.size : 0;
    this.sunk += (goal - this.sunk) * (1 - Math.exp(-dt / (goal ? 0.06 : 0.16)));
  }
  private sunk = 0;

  /** Un gros coup le bouscule d'un rien (m), à l'image seulement ; il revient en tremblant. */
  readonly jolt = new THREE.Vector3();
  private knock = { x: 0, z: 0, left: 0 };
  bump(x: number, z: number, metres: number): void { const l = Math.hypot(x, z) || 1; this.knock = { x: (x / l) * metres, z: (z / l) * metres, left: JOLT_MS }; }
  settle(ms: number): void {
    this.knock.left = Math.max(0, this.knock.left - ms);
    const k = this.knock.left / JOLT_MS;
    const sway = k * k * Math.cos((1 - k) * 9.5 * Math.PI);
    this.jolt.set(this.knock.x * sway, 0, this.knock.z * sway);
  }

  place(size: number): void {
    const root = this.foe.model.scene;
    blend(root.position, this.was, this.pos.set(this.sim.x, 0, this.sim.y));
    root.position.add(this.jolt).add(this.strain);
    root.position.y -= this.sunk;
    root.rotation.set(this.lean, this.sim.facing, 0, 'YXZ');
    root.scale.setScalar(size);
  }
}

async function start(): Promise<void> {
  const canvas = $<HTMLCanvasElement>('view');
  const sound = createSound();
  const pixels = createPixelRenderer(canvas);
  const scene = new THREE.Scene();
  const sun = buildArena(scene);
  const decors = new Decors(scene); // avant l'ambiance, qui assombrit tout le décor présent
  const ambiance = new Ambiance(scene, sun);

  const models = await loadActors();
  stable(models.cheval);
  const { hunters, wardrobe } = models;
  const bestiary = mountBestiary($('foe'));
  const actors: Record<string, Actor> = { vouivre: new Actor(vouivre(models.vouivre)) };
  const pristine = Object.fromEntries(Object.entries(hunters).map(([id, x]) => [id, cloneActor(x.scene)])); // modèles des alliés
  scene.add(...Object.values(hunters).map((x) => x.scene), ...Object.values(actors).map((a) => a.foe.model.scene));
  const ghosts = Object.values(hunters).flatMap((x) => addGhost(x.scene));
  /** Copie d'un chasseur, avec cette arme et cette armure. */
  const dressed = (look: Look) => {
    const { kind } = ARMS[look.weapon];
    const root = cloneActor(pristine[kind]);
    wear(root, wardrobe, look);
    return { root, animations: hunters[kind as keyof typeof hunters].animations };
  };

  /** Le modèle d'un monstre n'est téléchargé que si on le choisit ; un second appel attend le même téléchargement. */
  const coming = new Map<string, Promise<void>>();
  function summon(id: string): Promise<void> {
    if (actors[id]) return Promise.resolve();
    if (!coming.has(id)) coming.set(id, (async () => {
      const actor = new Actor(id === 'behemoth' ? behemoth(await loadModel((await import('./assets/behemoth.glb?gz')).default)) : foeOf(id, await loadModel(await modelOf(id))));
      if (actor.foe.voice) void sound.learn(actor.foe.voice.of); // sans l'attendre : il se bat aussi bien muet
      actor.foe.model.scene.visible = false;
      scene.add(actor.foe.model.scene);
      actors[id] = actor;
    })().catch((e: unknown) => { coming.delete(id); throw e; }));
    return coming.get(id)!;
  }
  /** Un cri dans la voix du monstre : la sienne, ou une famille existante jouée plus grave ou plus aiguë. */
  let quiet = 0; // ms avant qu'il ait de nouveau le droit de donner de la voix
  /** Il ne crie pour de bon qu'à son entrée, à sa rage et à sa mort. Le reste (effort, douleur) : un grognement de temps en temps. Vrai s'il l'a poussé. */
  const mutter = (kind: string, gain = 0.6): boolean => {
    if (quiet > 0) return false;
    voice(kind, gain);
    return true;
  };
  const voice = (kind: string, gain = 0.6): void => {
    quiet = 12_000 + 8000 * Math.random();
    const { of, rate } = boss.foe.voice ?? { of: boss.foe.sheet.id, rate: 1 };
    const own = [`${of}_${kind}`, `${of}_${{ rage: 'cri', arme: 'grogne' }[kind]}`].find((name) => sound.has(name));
    sound.play(own ?? `behemoth_${{ rage: 'cri' }[kind] ?? kind}`, { at: boss.pos, gain, rate });
  };
  const cryOf = (name: string) => /^(?:~|vouivre_|behemoth_)(cri|rage|grogne|arme)$/.exec(name)?.[1];
  const flameOf = (id: string) => boss.foe.attacks.find((a) => a.id === id)?.flame ?? 'feu';

  let boss = actors.vouivre;
  const heroes: Record<string, Chasseur> = Object.fromEntries(Object.values(WEAPONS).map((weapon) => {
    const { scene: root, animations } = hunters[weapon.id as keyof typeof hunters];
    return [weapon.id, new Chasseur(weapon, root, animations)];
  }));
  let armed = 'epee'; // modèle de l'arme en main (arsenal.ts)
  let hero = heroes.epee;
  let heard = heroSounds(sound, hero);
  let pain = 0; // dégâts depuis le dernier cri de douleur du monstre
  /** Ce qu'un bon joueur cherche avec cette arme. */
  const FEATS: Record<string, string> = { epee: 'Preshots', lames: 'Esquives parfaites', lance: 'Gardes parfaites', arc: 'À bonne distance' };
  let lives = LIVES;
  let pushes: { x: number; z: number; t: number; ms: number }[] = []; // souffle d'un monstre, coup d'un allié
  const shove = (x: number, z: number, ms: number) => { pushes.push({ x, z, t: 0, ms }); };
  let full = 1; // points de vie du monstre au départ
  let over: 'won' | 'lost' | null = null;

  const fire = new Fire(scene);
  const gashes = new Gashes(scene);
  let sprung = ''; // le piège qui le tient, au dernier pas
  let frail = false; // assez affaibli pour être capturé
  let slept = 0; // ms depuis la capture
  const shocks = new Shocks(scene);
  let flared = 0; // dernière altération affichée
  let gashed = ''; // zone de la plaie affichée
  let burstAt = -1e9; // dernière plaie éclatée (heure)
  let chain = 0; // gardes parfaites d'affilée
  let cut = -1; // attaque que ma garde parfaite vient de couper : le serveur le confirmera
  const arrows = new Arrows(scene, LEVEL_COLORS);
  const vault = new Vault();
  const satchel = new Satchel(vault, () => !(link && fighting), (what) => {
    if (what === 'chasse') { if (lieu) enterPlace('quetes'); return; } // à la forge, il demande où trouver un matériau : le comptoir le dit
    sound.play(what === 'forge' ? 'forge' : 'clic');
    if (what !== 'essai') link?.send({ t: 'choose', ...satchel.look() });
    showControls();
  });
  mountTavern(vault, (paid) => { sound.play(paid ? 'butin' : 'clic'); satchel.show(); });
  mountOrders(vault, () => { sound.play('butin'); satchel.show(); showProgress(); }, (foe) => satchel.hunt(foe));
  const preview = new Preview($<HTMLCanvasElement>('preview'), dressed, (root, look) => wear(root, wardrobe, look).length > 0);
  let lasted = 0; // durée du combat (ms)
  let paid = new Set<string>(); // butin de ce combat déjà reçu
  let earns = false; // un vrai combat, pas l'entraînement
  let arrived = false; // en salon : a-t-on déjà vu l'état du monstre ? Ce qui était cassé avant ne rapporte rien
  const effects = new Effects(scene);
  const volumes = new Volumes(scene);
  const gear = new Gear(scene, volumes);
  const boulders = new Blocks(scene, volumes);
  const impacts = new Impacts(volumes);
  const trails = new Trails(scene);
  let debris: { piece: THREE.Group; v: THREE.Vector3; spin: THREE.Vector3; floor: number; skin?: THREE.Vector3[] }[] = []; // morceaux tombés du monstre ; skin : il peut encore être dépecé
  let gather: Harvest | null = null; // la récolte est en cours
  let tally = newTally(); // ce que j'ai fait dans ce combat
  let team: Hunter[] = []; // à plusieurs, ce que chacun a fait, d'après le serveur
  let posted = ''; // ce que j'en ai déjà dit au serveur
  let sipped = 0; // potions restantes au tick d'avant
  let spoils: Spoils = noSpoils(); // ce que ce combat m'a donné
  let entered = vault.save; // mon compte quand il a commencé
  let evaded = new Set<number>(); // passages traversés, comptés une fois
  let gemmed = false; // sa gemme est déjà tombée dans cette chasse
  let skinned: THREE.Vector3 | null = null; // ce qu'il est en train de dépecer
  let burned = new Set<number>(); // projectiles qui m'ont touché
  let gazedAt = -1; // l'attaque dont le regard est déjà parti
  const landed = new Set<number>(); // braises déjà tombées
  let dazed = false;

  let attack: Attack | null = null;
  let time = 0;
  let near = 0;
  let paused = false;
  let touched = new Set<number>(); // passages de l'attaque en cours qui ont touché
  let hits = 0;
  let dodges = 0;
  let serial = 0; // dernière attaque affichée
  let flash = 0;
  let shake = 0;
  let weary = false; // il est épuisé
  let pant = 0; // ms avant son prochain souffle
  let ember = 0; // rougeoiement de la rage, de 0 à 1
  let glow = 0; // éclat du monstre touché (ms)
  let freeze = 0; // arrêt à l'impact (ms) : le temps se fige un instant, le coup pèse
  let level = 0;
  let pulseAge = 1e9;
  let early = false; // le coup en cours a-t-il été lancé avant l'ouverture du monstre ?
  let feats = 0; // preshots, esquives ou gardes parfaites selon l'arme
  let blocks = 0;
  const struck: { ms: number; attack: string | null; time: number; damage: number; part: string; burst: boolean; move: string; level: number }[] = []; // pour les mesures et les leçons
  const view = new View();
  const { camera, focus } = view;
  /** Taille du monstre : celle de sa fiche, ajustable dans les réglages. */
  const size = (actor = boss) => (Number($('size').value) / 32) * actor.foe.sheet.size;

  const flatDisc = (geometry: THREE.BufferGeometry, color: number, opacity: number) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
    mesh.renderOrder = 0.5;
    scene.add(mesh);
    return mesh;
  };
  const zones = Array.from({ length: 40 }, () => flatDisc(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), 0xff9a3c, 0.3));
  // Flèche au sol autour du chasseur : où est le monstre quand il est hors de l'image.
  // Petite marque devant lui : où il frappera, quand il n'y a pas de curseur.
  const sight = flatDisc(new THREE.CircleGeometry(0.42, 3).rotateX(-Math.PI / 2), 0xfff2d0, 0.55);

  // Anneau au sol à chaque niveau de charge atteint.
  const pulse = flatDisc(new THREE.RingGeometry(0.8, 1, 32).rotateX(-Math.PI / 2), 0xffffff, 0.9);
  // Onde du Rugissement : elle s'arrête là où il porte.
  const wave = flatDisc(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), 0xffd27a, 0.8);
  let waveAge = 1e9;
  function roared(at: THREE.Vector3, heard: boolean): void {
    waveAge = 0;
    wave.position.copy(at).setY(0.14);
    shake = Math.max(shake, 220);
    if (heard) popup('JAUGE +25 %', boss.pos.clone().setY(Math.max(6, 3 * size())), 'pre');
  }
  // Frise du chasseur, à la même échelle de temps que celle du monstre juste au-dessus.
  const track = $<HTMLCanvasElement>('track').getContext('2d')!;
  const COLORS: Record<string, string> = { windup: '#c98a2b', strike: '#c264ff', recovery: '#4d5a66', roll: '#6fa052', stumble: '#a8743a', winded: '#6b5a48', felled: '#8f2a20', guard: '#3f86d8', cast: '#d8b13a', vault: '#4fb3a6', hurt: '#d4402f', dead: '#6a1a14' };
  function trace(): void {
    if (!attack || paused) return;
    const phase = slayerPhase(hero.h);
    const key = phase === 'charge' ? `#${LEVEL_COLORS[chargeLevel(hero.h)].toString(16).padStart(6, '0')}` : COLORS[phase ?? hero.h.action];
    if (!key) return;
    track.fillStyle = key;
    track.fillRect((time / attack.total) * track.canvas.width, 0, Math.ceil((TICK / attack.total) * track.canvas.width) + 1, track.canvas.height);
  }
  /** Ses passages qui touchent et ses départs de projectiles, dans l'ordre. */
  const beats = (a: Attack): [number, number][] => [...a.active, ...(a.shoots?.volleys ?? []).map(({ at }): [number, number] => [at, at + 60])].sort((x, y) => x[0] - y[0]);
  /** Moment où l'attaque du monstre ne peut plus toucher : son ouverture commence. */
  const opening = () => (attack ? beats(attack).at(-1)?.[1] ?? 0 : 0);
  /** Place à l'image, de -1 à 1 ; derrière la caméra : hors de l'image, en bas, du bon côté. */
  const project = (at: THREE.Vector3) => { const p = at.clone().project(camera); return p.z > 1 ? p.set(-p.x, -9, p.z) : p; };
  /** Chiffre de dégâts qui monte au-dessus du point touché. */
  function popup(text: string, at: THREE.Vector3, kind: string): void {
    const p = project(at);
    const span = document.createElement('span');
    span.textContent = text;
    span.className = `pop ${kind}`;
    span.style.left = `${(p.x + 1) * 50}%`;
    span.style.top = `${(1 - p.y) * 50}%`;
    $('hud').append(span);
    setTimeout(() => span.remove(), kind === 'perfect' ? 1100 : 900);
  }

  /** Chiffre, étincelles et bruit d'un coup reçu par le monstre, qu'il vienne de moi ou d'un allié. */
  function impact(at: THREE.Vector3, damage: number, head: string, gash: boolean, arm: string, mine = true): void {
    const weapon = ARMS[arm].kind;
    const weak = Boolean(head) || gash;
    const heavy = damage >= 80;
    ambiance.flash(at, damage, gash ? 0xff5a40 : weak ? 0xffe08a : 0xfff2dc);
    popup(String(damage), at, mine ? (gash ? 'gash' : weak ? 'weak' : heavy ? 'big' : '') : 'ally');
    effects.play(heavy ? 'critique' : weak ? 'eclat_tete' : 'eclat', at, { above: true, size: heavy ? Math.min(1, 0.5 + damage / 600) : mine ? 1 : 0.7, flip: at.x < hero.pos.x, rate: 1.4 });
    const k = mine ? 1 : 0.5;
    const spot = { x: at.x, z: at.z };
    sound.play(heavy ? 'touche_lourd' : weapon === 'arc' ? 'touche_pique' : weapon === 'epee' ? 'touche' : `touche_${weapon}`, { at: spot, gain: k * (heavy ? 1 : 0.6 + Math.min(0.4, damage / 100)) });
    if (weak) sound.play('tete', { at: spot, gain: k * (heavy ? 1 : 0.6) });
    const { charge } = ARMS[arm];
    if (charge) volumes.sparks(at, mine ? 9 : 4, 9, 0.11, Number(`0x${auraOf(charge.kind).color.slice(1)}`), 420);
    pain += damage;
    if (pain > full * 0.08 && boss.sim.hp > 0) {
      pain = 0;
      mutter('mal');
    }
  }

  /** La plaie éclate sous une Rupture, la mienne ou celle d'un allié. */
  function erupt(at: THREE.Vector3): void {
    burstAt = performance.now();
    shocks.play('rupture', at, 1.25);
    effects.play('critique', at, { above: true, size: 1.5 });
    popup('RUPTURE !', at.clone().setY(at.y + 2.6), 'gash');
    sound.play('rupture', { at });
    mutter('mal');
    pain = 0;
    shake = Math.max(shake, 380);
  }
  const ultimateName = () => (hero.weapon.ultimate ? hero.weapon.moves[hero.weapon.ultimate.move].name.toUpperCase() : '');
  let duelAt = -1e9; // heure du dernier duel de force : renversé par lui, il n'est pas « étourdi »
  /** Éclat d'un duel de force, le mien ou celui d'un allié : les deux coups se heurtent (level 1), ou le monstre cède (3). */
  function duel(by: THREE.Vector3, level: number, mine: boolean): void {
    const [x, z] = [boss.pos.x - by.x, boss.pos.z - by.z];
    const l = Math.hypot(x, z) || 1;
    duelAt = performance.now();
    const at = new THREE.Vector3(by.x + (x / l) * 1.8, 1.9, by.z + (z / l) * 1.8);
    shocks.play('duel', at, mine ? 0.3 + 0.08 * level : 0.65 + 0.12 * level, { x, z }); // la mienne est vue de tout près
    volumes.sparks(at, mine ? 26 : 10, 13, 0.13, 0xffe6a0, 520);
    sound.play('parfaite', { at, rate: 0.72, gain: mine ? 1 : 0.6 });
    sound.play('touche_lourd', { at, rate: 0.8, gain: mine ? 1 : 0.6 });
    if (!mine) return;
    if (level >= 3 || !mine) popup(level >= 3 ? 'RENVERSÉ !' : 'DUEL DE FORCE !', at.clone().setY(3.6), 'perfect'); // le mien a sa barre
    shake = Math.max(shake, 380);
    boss.bump(x, z, level >= 3 ? 0.9 : 0.25);
  }
  /** Une lame lourde finit au sol : poussière et choc sourd, même dans le vide. */
  function thud(): void {
    const { h, weapon } = hero;
    const m = moveOf(h);
    if (!weapon.heavy || !m || m.half > 70 * DEG || h.move === weapon.tackle?.move) return;
    const last = h.move === 'rise' ? -1 : m.hits.findIndex((x) => h.t === ticks(m.windup) + ticks(x.to));
    if (last < m.hits.length - 1 || last < 0) return;
    const force = h.move === weapon.ultimate?.move ? 3 : chargeLevel(h);
    const at = { x: hero.pos.x + Math.cos(h.facing) * m.reach * 0.85, z: hero.pos.z + Math.sin(h.facing) * m.reach * 0.85 };
    volumes.roll(at, 0.3, 1 + 0.7 * force, 6 + 5 * force, { r: 0.28 + 0.12 * force, life: 420 + 130 * force });
    sound.play('ecrasement', { at, rate: 1.35 - 0.12 * force, gain: 0.25 + 0.2 * force });
    if (force) shake = Math.max(shake, 70 * force);
  }

  /** Il traverse le monstre : la terre vole derrière lui, et le sol gronde à chaque foulée. */
  function plough(by: Chasseur, mine: boolean): void {
    const m = moveOf(by.h);
    if (!m?.pierces || slayerPhase(by.h) !== 'strike') return;
    const since = by.h.t - ticks(m.windup);
    const [x, z] = [Math.cos(by.h.facing), Math.sin(by.h.facing)];
    if (since % 4 === 0) volumes.roll({ x: by.pos.x - x * 0.8, z: by.pos.z - z * 0.8 }, 0.3, 1.1, 6, { r: 0.34, life: 520 });
    if (!m.hits.some((hit) => since === ticks(hit.from))) return;
    sound.play('ecrasement', { at: by.pos, rate: 1.5, gain: mine ? 0.45 : 0.25 });
    if (mine) shake = Math.max(shake, 110);
  }

  /** Garde parfaite, la mienne ou celle d'un allié : l'écu renvoie le coup. */
  function deflect(by: THREE.Vector3, mine: boolean): void {
    const [x, z] = [boss.pos.x - by.x, boss.pos.z - by.z];
    const l = Math.hypot(x, z) || 1;
    shocks.play('parfaite', new THREE.Vector3(by.x + (x / l) * 1.1, 1.7, by.z + (z / l) * 1.1), mine ? 1 : 0.65, { x, z });
    if (mine) shake = Math.max(shake, 240);
  }

  /** La lame passe aussi sur un allié : elle le pousse, sans jamais le blesser. */
  let shoveHit = -1;
  const ROLL = 99; // « frappe » que compte une roulade
  const shoved = new Set<number>(); // alliés déjà poussés par la frappe en cours
  function shoveAllies(): void {
    const cut = online() ? sweep(hero.h) : null;
    const rolling = online() && hero.h.action === 'roll';
    const hit = cut?.hit ?? (rolling ? ROLL : -1);
    if (hit !== shoveHit || hit < 0) shoved.clear();
    shoveHit = hit;
    if (hit < 0) return;
    for (const ally of allies.list.values()) {
      const { pos } = ally.hero;
      if (!ally.seen || shoved.has(ally.id)) continue;
      if (cut ? !shapeHits(cut.shape, pos.x, pos.z, COOP.bodyRadius) : hero.pos.distanceTo(pos) > 2 * COOP.bodyRadius + 0.15) continue;
      shoved.add(ally.id);
      const angle = Math.atan2(pos.z - hero.pos.z, pos.x - hero.pos.x);
      const metres = cut ? shoveOf(cut.damage, hero.h.move === hero.weapon.tackle?.move) : COOP.rollShove;
      link?.send({ t: 'shove', to: ally.id, x: Math.cos(angle) * metres, y: Math.sin(angle) * metres });
      sound.play('bouscule', { at: pos });
    }
  }

  /** Suis-je dans son dos ? Lu sur le modèle : après un cleave, il tourne vraiment le dos. */
  function behind(): boolean {
    const root = boss.foe.model.scene;
    const hips = root.getObjectByName('hips')!.getWorldPosition(new THREE.Vector3()).setY(0);
    const front = root.getObjectByName('chest')!.getWorldPosition(new THREE.Vector3()).setY(0).sub(hips).normalize();
    return hero.pos.clone().sub(hips).normalize().dot(front) < -0.35; // un peu plus d'un tiers du tour
  }

  /** Attaque traversée en roulant : ce que l'arme y gagne. */
  function graze(): void {
    const filled = hero.h.meter;
    const fresh = !hero.h.grazed;
    const cuts = grazeSlayer(hero.h);
    if (hero.weapon.steady && fresh && hero.h.grazed) {
      pulseAge = 0;
      popup('ESQUIVE PARFAITE', hero.pos.clone().setY(2.8), 'pre');
      sound.play('elan', { rate: 1.3, gain: 0.6 });
      volumes.sparks(hero.pos.clone().setY(1.3), 10, 6, 0.09, 0x8fe6ff, 380);
      brim(filled);
    }
    if (!cuts) return;
    feats++;
    pulseAge = 0;
    popup('ROULADE TRANCHANTE', hero.pos.clone().setY(2.8), 'pre');
    sound.play('air_lames', { at: hero.pos, rate: 0.85, gain: 1.3 });
    volumes.sparks(hero.pos.clone().setY(1.1), 12, 9, 0.1, 0x9ff0dc, 320);
    brim(filled);
  }
  /** La jauge vient de se remplir. */
  function brim(before: number): void {
    const { h, weapon } = hero;
    if (before >= 1 || h.meter < 1 || h.fury) return;
    popup(weapon.fury ? 'FUREUR PLEINE' : `${ultimateName()} ${weapon === BOW ? 'PRÊTE' : 'PRÊT'}`, hero.pos.clone().setY(3.4), 'perfect');
    sound.play('elan');
  }

  /** Le coup en cours touche-t-il ? La tête compte en premier : c'est le point faible. */
  function strike(): void {
    const h = hero.h;
    const cut = over ? null : blade(h);
    if (!cut) return;
    boss.place(size());
    boss.foe.model.scene.updateMatrixWorld(true);
    const reached = (d: Disc) => (d.y ?? 0) - d.r < BLADE_TOP && (d.y ?? 1) + d.r > 0 && shapeHits(cut.shape, d.x, d.z, d.r);
    // La plaie ouverte d'abord, puis la tête, puis une partie encore à casser (la première sur le chemin de la lame), puis le corps : on casse ce qu'on vise.
    const gap = (d: Disc) => Math.hypot(d.x - hero.pos.x, d.z - hero.pos.z) - d.r;
    const rank = (p: Part) => (boss.sim.wounds.open?.zone === p.name ? -300 : p.name === 'tête' ? -200 : boss.sim.wear[p.name] < 1 ? -100 : 0);
    const near = (p: Part) => rank(p) + Math.min(...p.discs.filter(reached).map(gap));
    const part = boss.foe.parts(boss.foe.model.scene, size(), boss.broken).filter((p) => p.discs.some(reached)).sort((a, b) => near(a) - near(b))[0];
    if (!part) return;
    h.struck.push(cut.hit);
    const heavy = hero.weapon.heavy || h.move === 'counter3' || (moveOf(h)?.pierces && cut.hit === moveOf(h)!.hits.length - 1); // la lance ne pèse qu'au bout de sa triple riposte et de sa charge
    const preshot = Boolean(attack && early && moveOf(h)?.charges && time >= opening());
    const filled = h.meter;
    feed(h, preshot);
    brim(filled);
    // Point d'impact : sur le bord touché, du côté du chasseur.
    const d = part.discs.filter(reached).sort((a, b) => Math.hypot(a.x - hero.pos.x, a.z - hero.pos.z) - Math.hypot(b.x - hero.pos.x, b.z - hero.pos.z))[0];
    const at = new THREE.Vector3(d.x, 0, d.z);
    at.add(hero.pos.clone().sub(at).clampLength(0, d.r)).setY(Math.max(0.8, Math.min(2.4, d.y ?? 1.4)));
    const damage = wound(part, cut.damage, at, Boolean(moveOf(h)?.bursts));
    freeze = heavy ? 60 + Math.min(240, damage * 0.5) : moveOf(h)?.pierces ? 30 : (h.fury ? 14 : 45) + Math.min(150, damage * 0.45); // plus le coup est chargé, plus il pèse ; en furie ou en pleine charge, à peine un accroc : le rythme ne retombe pas
    if (heavy) boss.bump(boss.pos.x - hero.pos.x, boss.pos.z - hero.pos.z, Math.min(0.45, 0.06 + damage / 900));
    const top = h.move !== null && (h.move === hero.weapon.ultimate?.move || h.move === hero.weapon.fury?.finale);
    if (top && cut.hit === moveOf(h)!.hits.length - 1) { shocks.play('duel', at, 1.2); sound.play('rupture', { at }); voice('mal'); pain = 0; }
    if (!h.fury && (heavy || !moveOf(h)?.pierces)) freeze = impacts.stop(freeze); // en furie ou en pleine charge, l'arrêt reste à peine un accroc
    impacts.hit(at, hero.pos, damage, part.factor > 1);
    if (online()) { hold = freeze * 0.6; freeze = 0; }
    if (damage >= 80) shake = Math.max(shake, 120 + Math.min(heavy ? 330 : 230, damage * 0.6));
    if (preshot) {
      early = false;
      feats++;
      sound.play('preshot');
      popup('PRESHOT', at.clone().setY(4.2), 'pre');
    }
  }

  /** Toutes les parties du monstre en boules, pour les flèches et le viseur. */
  function targets(): { balls: Ball[]; owners: Part[] } {
    boss.place(size());
    boss.foe.model.scene.updateMatrixWorld(true);
    const all = boss.foe.parts(boss.foe.model.scene, size(), boss.broken).flatMap((part) => part.discs.map((d) => ({ part, ball: { x: d.x, y: d.z, h: d.y ?? 1, r: d.r } })));
    return { balls: all.map((x) => x.ball), owners: all.map((x) => x.part) };
  }
  let furrow: { n: number; total: number; at: THREE.Vector3; idle: number } | null = null; // le sillon d'une baliste, tant qu'elle laboure
  /** La corde claque, puis chaque flèche avance ; celles qui touchent blessent. */
  function shoot(ms: number): void {
    const { h } = hero;
    const hit = currentHit(h);
    if (hit >= 0 && moveOf(h)?.arrows && !h.struck.includes(hit)) {
      h.struck.push(hit);
      arrows.add(looseArrows(h, Boolean(arrows.beacon())));
      if (moveOf(h)!.arrows!.bore) { shake = Math.max(shake, 260); volumes.sparks(hero.pos.clone().setY(1.5), 26, 12, 0.13, 0xffc860, 520); }
    }
    if (furrow && (furrow.idle += ms) > 260) { // le trait de baliste est ressorti
      popup(`TRANSPERCÉ ! ${furrow.n} touches · ${furrow.total}`, furrow.at.setY(furrow.at.y + 2.2), 'perfect');
      furrow = null;
    }
    if (!arrows.flying) return;
    const { balls, owners } = over ? { balls: [], owners: [] } : targets();
    arrows.step(ms, balls, owners.map((o) => o.name), boss.sim.facing, ({ i, damage, gone, at, arrow, fills }: Struck) => {
      if (over) return; // la flèche précédente l'a achevé
      if (arrow.sheet.sweet > 1 && sweetSpot(arrow.sheet, gone)) {
        feats++;
        const filled = h.meter;
        if (!arrow.sheet.marks && fills) feedSweet(h, arrow.level, 1 / arrow.sheet.count);
        brim(filled);
      }
      if (arrow.sheet.marks) {
        sound.play('parfaite', { at, rate: 1.35, gain: 0.7 });
        volumes.sparks(at, 14, 7, 0.1, 0x8fe6ff, 420);
      }
      const dealt = wound(owners[i], damage, at, Boolean(arrow.sheet.bursts), arrow.level, arrow.sheet.bore ? hero.weapon.ultimate!.move : undefined, arrow);
      if (arrow.sheet.bore) {
        if (!furrow) { shocks.play('duel', at, 0.8); impacts.hit(at, hero.pos, dealt * 3, owners[i].factor > 1); sound.play('rupture', { at, rate: 0.8 }); voice('mal'); pain = 0; }
        furrow = { n: (furrow?.n ?? 0) + 1, total: (furrow?.total ?? 0) + dealt, at: at.clone(), idle: 0 };
        volumes.sparks(at, 12, 11, 0.13, 0xffb638, 420);
        boss.bump(arrow.dx, arrow.dy, 0.12); // il le pousse en forçant le passage
        shake = Math.max(shake, 120);
      } else impacts.hit(at, hero.pos, dealt, owners[i].factor > 1);
      if (dealt >= 80) shake = Math.max(shake, 90);
    }, (p) => blast(p, owners[p.i]));
  }

  /** Une balise éclate, la mienne ou celle d'un allié (ses dégâts arrivent alors par le serveur). */
  function blast({ who, damage, at, full: load }: Popped, part: Part): void {
    if (over) return;
    const mine = who === ME;
    shocks.play('duel', at, (mine ? 0.7 : 0.5) + 0.5 * load);
    effects.play('critique', at, { above: true, size: 1 + 0.6 * load });
    volumes.sparks(at, mine ? 34 : 16, 14, 0.14, 0x8fe6ff, 620);
    sound.play('rupture', { at, rate: 1.2, gain: mine ? 1 : 0.6 });
    if (!mine) return;
    popup('ÉCLAT !', at.clone().setY(at.y + 2.4), 'perfect');
    const dealt = wound(part, damage, at, false, 3, hero.weapon.trace!.move);
    impacts.hit(at, hero.pos, dealt, part.factor > 1);
    shake = Math.max(shake, 200 + 160 * load);
    boss.bump(boss.pos.x - hero.pos.x, boss.pos.z - hero.pos.z, 0.2 + 0.25 * load);
  }

  /** Une partie du monstre prend un coup de lame ou une flèche. Rend les dégâts, point faible compris. */
  function wound(part: Part, raw: number, at: THREE.Vector3, bursts: boolean, draw?: number, name = hero.h.move ?? '', arrow?: Arrow): number {
    const h = hero.h;
    const gash = woundFactor(boss.sim.wounds, part.name, boss.sim.sheet.wound, bursts);
    const burst = bursts && gash > 1;
    const head = part.name === 'tête';
    const { charge } = ARMS[armed];
    const magic = charge && isElement(charge.kind) ? elementDamage(charge.value, boss.sim.sheet.weak[charge.kind], head, draw) : 0;
    const blunt = bursts && !burst ? moveOf(h)?.blunt ?? 1 : 1; // Rupture sans plaie : un coup médiocre
    const damage = Math.round(raw * blunt * part.factor * gash + magic);
    const seen = Math.round(damage * wakeFactor(boss.sim.ailing)); // endormi : le serveur, ou hurtBoss, double le coup
    const back = !head && behind();
    const venom = arrow?.dose ? COATS[arrow.coat].afflicts! : null;
    earn(h, damage, arrow);
    if (!online()) count(tally, boss.sim, part.name, burst, () => { hurtBoss(boss.sim, damage, 0, { part: part.name, back, burst, charge, sure: draw !== undefined, coat: venom && { kind: venom, value: 10 * arrow!.dose } }); }); // à plusieurs, c'est le serveur qui compte
    struck.push({ ms: msOf(h.charge), attack: dazed ? 'étourdi' : attack?.id ?? null, time, damage, part: part.name, burst, move: name, level: draw ?? chargeLevel(h) });
    glow = 90;
    impact(at, seen, part.factor > 1 ? 'weak' : '', gash > 1, armed);
    link?.send({ t: 'hit', damage, part: part.name, back, x: at.x, y: at.z, h: at.y, burst, ...(venom ? { dose: [venom, arrow!.dose] as [Ailment, number] } : {}) });
    if (burst) erupt(at);
    if (attack) {
      track.fillStyle = '#ffcf4a';
      track.fillRect((time / attack.total) * track.canvas.width - 1, 0, 5, track.canvas.height);
    }
    if (boss.sim.hp <= 0) end('won');
    return damage;
  }

  interface Meat { cut: Cut; at: THREE.Vector3; from?: (typeof debris)[number] }
  /** Ce qu'il peut dépecer de là où il est : une queue au sol, ou le corps une fois le monstre mort. */
  function meatNear(): Meat | null {
    if ((!earns && !course) || hero.h.action === 'dead') return null;
    for (const from of debris) {
      if (!from.skin || from.piece.position.y > from.floor + 0.05) continue;
      const { at, gap } = nearestSkin(from.piece, from.skin, hero.pos);
      if (gap < CARVE.reach) return { cut: 'queue', at, from };
    }
    if (!gather?.ready || !gather.cuts) return null;
    let best: Meat | null = null;
    let near = CARVE.reach;
    for (const b of targets().balls) {
      const gap = Math.hypot(b.x - hero.pos.x, b.y - hero.pos.z) - b.r;
      if (b.h - b.r < BLADE_TOP && gap < near) { near = gap; best = { cut: 'corps', at: new THREE.Vector3(b.x, 0, b.y) }; }
    }
    return best ?? (hero.pos.distanceTo(boss.pos) < bodyRadius(boss.sim) + CARVE.reach ? { cut: 'corps', at: boss.pos.clone() } : null);
  }
  /** Le couteau a fini son travail : un matériau au hasard, et une part de viande si la bête se mange. */
  function takeMeat(): void {
    const meat = meatNear();
    if (!meat) return;
    const { sheet } = boss.sim;
    const id = carve(sheet, meat.cut, Math.random(), meat.cut === 'corps' && !gemmed && owed(vault.save, sheet.id));
    if (meat.from) {
      scene.remove(meat.from.piece);
      debris = debris.filter((d) => d !== meat.from);
    } else gather!.cuts--;
    volumes.sparks(meat.at.clone().setY(0.7), 8, 5, 0.1, 0xb5402f, 420);
    if (course) { carved++; sound.play('butin'); return; } // le tutoriel ne rapporte rien
    if (gemsOf(sheet).includes(id)) {
      if (id === gemOf(sheet.id)) {
        gemmed = true;
        vault.save = lucky(vault.save, sheet.id);
      }
      sound.play('gemme');
      popup('GEMME !', hero.pos.clone().setY(3.4), 'perfect');
      volumes.sparks(hero.pos.clone().setY(1.6), 30, 9, 0.13, 0xfff0b0, 800);
    } else sound.play('butin');
    const food = fleshOf(sheet.id);
    satchel.earn({ [id]: 1 }, food);
    spoils.vivres = addLoot(spoils.vivres, food);
    spoils[meat.cut] = addLoot(spoils[meat.cut], { [id]: 1 });
  }
  /** Capturé : pas de couteau, tous les morceaux d'un coup. */
  function bringHome(): void {
    const { sheet } = boss.sim;
    const got = haul(sheet, Array.from({ length: CAPTURE.cuts }, Math.random), !gemmed && owed(vault.save, sheet.id));
    Object.assign(gather!, { cuts: 0, haul: got.length });
    if (got.includes(gemOf(sheet.id))) { gemmed = true; vault.save = lucky(vault.save, sheet.id); }
    if (got.some((id) => gemsOf(sheet).includes(id))) { sound.play('gemme'); popup('GEMME !', hero.pos.clone().setY(3.4), 'perfect'); }
    const pile = got.reduce((all, id) => addLoot(all, { [id]: 1 }), {});
    const food = Object.fromEntries(Object.entries(fleshOf(sheet.id)).map(([id, n]) => [id, n * CARVE.body]));
    satchel.earn(pile, food);
    spoils.corps = addLoot(spoils.corps, pile);
    spoils.vivres = addLoot(spoils.vivres, food);
  }
  function startHarvest(): void {
    gather = new Harvest();
    skinned = null;
    if (boss.sim.caught) bringHome();
    if (hero.h.action === 'dead') hero.reset(true); // le poison l'a achevé pendant qu'il était à terre
    document.body.classList.add('gather');
  }
  /** Plus personne ne récolte : retour au menu. */
  function stopHarvest(): void {
    if (!gather) return;
    gather = null;
    document.body.classList.remove('gather');
    openReport();
  }
  /** L'entraînement est fini : le bourg, sans passer par un menu. */
  function goHome(): void {
    if (offBourg || course) { openMenu(); return; }
    enterTown(true);
    if (halted) openMenu(); else closeMenu();
  }
  /** Le bilan, par-dessus le bourg. */
  function openReport(): void {
    if (home) enterTown(true);
    openMenu();
    const crew = team.length ? team.map((p) => ({ ...p, me: p.id === me, color: TEAM_COLORS[Math.max(0, members.findIndex((m) => m.id === p.id)) % 4] })) : [{ id: 0, name: '', tally, me: true }];
    for (const p of crew) if (p.me) takeOwn(p.tally, ownOf(tally)); // mes derniers gestes n'étaient peut-être pas arrivés
    showReport({ foe: boss.foe.sheet.id, won: over === 'won', caught: boss.sim.caught, ms: fought(), left: over === 'won' ? 0 : boss.sim.hp / full, before: entered, after: vault.save, spoils, team: crew });
    $('report-close').textContent = home ? 'Au bourg' : 'Menu';
  }
  const fought = () => (link && world ? world.clock : lasted);

  /** L'expérience et les records de cette chasse. */
  function remember(won: boolean): void {
    if (!earns) return;
    vault.save = record(vault.save, { foe: boss.foe.sheet.id, won, share: won ? 1 : 1 - boss.sim.hp / full, ms: fought(), gem: gemmed });
    showProgress();
  }
  function end(result: 'won' | 'lost'): void {
    remember(result === 'won');
    over = result;
    sound.calm(true);
    setTimeout(() => sound.play(result === 'won' ? 'victoire' : 'defaite'), result === 'won' ? 900 : 500);
    if (result === 'won') {
      collect();
      boss.sim.attack = attack = null;
      boss.sim.shots = [];
      boss.fly(false);
      slept = 0;
      const { caught } = boss.sim;
      if (caught) boss.end(); else boss.die();
      setTimeout(() => { if (over === 'won') volumes.roll(boss.pos, 2 * size(), 5 * size(), 40, { r: 0.75 * size(), life: 1300 }); }, 1500); // quand il s'affale
      if (caught) mutter('grogne', 0.7); else voice('mort');
      freeze = 220;
    }
    const fresh = serial; // un autre combat a pu commencer entre-temps
    if (result === 'won' && earns) startHarvest();
    else setTimeout(() => { if (over === result && serial === fresh) { if (earns) openReport(); else goHome(); } }, 2600);
    $('banner').textContent = result === 'won' ? (boss.sim.caught ? 'CAPTURÉ' : 'VICTOIRE') : 'VAINCU';
    $('banner').className = result;
    $('name').textContent = result === 'won' ? `Tu as ${boss.sim.caught ? 'capturé' : 'terrassé'} ${boss.foe.name}` : `${boss.foe.name.replace(/^l/, 'L')} t’a vaincu`;
  }

  let duelMs = 0; // depuis le début du duel, le mien ou celui d'un allié
  let duelSide = 1; // de quel côté se met la caméra
  let duelLeft = 0; // ms : elle s'attarde un peu sur la chute
  const mine = () => (online() ? me : 0);
  /** Ma charge vient de heurter son attaque : on se bloque, lame contre gueule. */
  function lock(): void {
    const { sim } = boss;
    if (online()) hold = 120; else freeze = 160;
    pulseAge = 0;
    glow = 120;
    duelMs = 0;
    pushes = [];
    const [x, z] = [sim.x - hero.pos.x, sim.y - hero.pos.z];
    duelSide = Math.sin(view.now.yaw) * z - Math.cos(view.now.yaw) * x >= 0 ? 1 : -1; // du côté où elle est déjà
    beginDuel(sim, mine());
    link?.send({ t: 'duel', serial: sim.serial });
    duel(hero.pos, 1, true);
    mutter('grogne', 0.9);
  }
  /** Mon duel est fini. */
  function settle({ won, lost }: { won: boolean; lost: number }): void {
    const { sim } = boss;
    const training = $('training').checked;
    if (settleDuel(sim, mine(), won) && online()) cut = sim.serial; // sans attendre le serveur
    link?.send({ t: 'settle', won });
    duelLeft = 200;
    glow = 150;
    if (won) {
      tally.perfect++;
      feats++;
      if (online()) hold = 160; else freeze = 260;
      pulseAge = 0;
      duel(hero.pos, 3, true);
      voice('mal', 0.9);
      return;
    }
    if (training) hero.h.hp = SLAYER.hp;
    popup(training || !lost ? 'IL T’ÉCRASE !' : `IL T’ÉCRASE ! -${lost}`, hero.pos.clone().setY(3), 'hurt');
    sound.play('touche_lourd', { at: hero.pos, rate: 0.7 });
    hits++;
    flash = 300;
    shake = Math.max(shake, 420);
    tally.hits++;
    tally.taken += training ? 0 : lost;
    fallen();
  }
  /** Mis à terre : une vie de moins. */
  function fallen(): void {
    if (hero.h.action !== 'dead') return;
    tally.falls++;
    if (!online() && --lives <= 0) end('lost');
  }
  /** Un pas de duel : le chasseur se cale devant la gueule, les étincelles jaillissent, chaque appui s'entend. */
  function wrestle(ms: number): void {
    const { sim } = boss;
    if (!sim.duel) { boss.release(); return; }
    duelMs += ms;
    const by = sim.duel.by === mine() ? hero : allies.list.get(sim.duel.by)?.hero;
    if (!by) return;
    const push = by.h.duel?.push ?? 0.5;
    boss.wrestle(duelMs, push);
    const { reach, high } = boss.grip;
    const [ux, uz] = [Math.sin(sim.facing), Math.cos(sim.facing)];
    if (by === hero) {
      const k = 1 - Math.exp(-ms / 70);
      hero.pos.x += (sim.x + ux * (reach + BLADE) - hero.pos.x) * k;
      hero.pos.z += (sim.y + uz * (reach + BLADE) - hero.pos.z) * k;
      hero.h.facing = Math.atan2(-uz, -ux);
    }
    const at = new THREE.Vector3(sim.x + ux * reach, Math.max(1, Math.min(2.2, high)), sim.y + uz * reach).add(boss.strain);
    if ((duelMs % 90) < ms) volumes.sparks(at, 4, 7, 0.09, 0xffe6a0, 320);
    if ((duelMs % 700) < ms) mutter('grogne', 0.8);
    if (by === hero && hero.h.duel?.since === 0 && duelMs > 100) {
      volumes.sparks(at, 9, 10, 0.11, 0xffc860, 380);
      sound.play('touche', { at, rate: 1.1 + 0.5 * push, gain: 0.5 });
      shake = Math.max(shake, 90);
      tapped = 110;
    }
  }
  let tapped = 0; // ms : la barre tressaute à chaque appui

  /** Le chasseur est touché : dégâts et recul viennent de shared/. body : par son corps, qu'une garde parfaite repousse. */
  function hurt(by: { damage: number; push?: number; fells?: number; grabs?: number }, body = false): void {
    const away = Math.atan2(hero.pos.z - boss.pos.z, hero.pos.x - boss.pos.x);
    const training = $('training').checked;
    const hp = hero.h.hp;
    if (training) hero.h.hp = SLAYER.hp; // l'endurance, elle, compte aussi à l'entraînement
    const filled = hero.h.meter;
    const { outcome, lost } = hurtSlayer(hero.h, damageOf(boss.sim, by), away, by.fells, body && repels(boss.sim) && !boss.sim.duel, boss.sim.duels);
    brim(filled);
    if (training) hero.h.hp = hp;
    if (outcome === 'clash') { lock(); return; }
    const safe = outcome === 'guard' || outcome === 'perfect';
    const label = { clash: '', armor: 'encaissé', guard: 'bloqué', perfect: `GARDE PARFAITE${chain ? ` ×${chain + 1}` : ''}`, broken: 'garde brisée', hurt: '', dead: '' }[outcome];
    popup([label, training || !lost ? '' : `-${lost}`].filter(Boolean).join(' ') || 'touché', hero.pos.clone().setY(outcome === 'perfect' ? 3.4 : 2.6), outcome === 'perfect' ? 'perfect' : safe ? '' : 'hurt');
    if (safe) {
      blocks++;
      const right = Math.cos(away) * Math.cos(view.now.yaw) - Math.sin(away) * Math.sin(view.now.yaw) < 0; // le monstre est à droite de l'image
      effects.play('bouclier', { x: hero.pos.x - Math.cos(away) * 0.9, y: 1.35, z: hero.pos.z - Math.sin(away) * 0.9 }, { size: 0.55, flip: !right, above: true });
    }
    else {
      hits++;
      flash = 300;
      tally.hits++;
      tally.taken += training ? 0 : lost;
    }
    if (outcome === 'perfect') {
      tally.perfect++;
      feats++;
      chain++;
      if (online()) hold = 100; else freeze = 170;
      pulseAge = 0;
      deflect(hero.pos, true);
      const pushed = body && repels(boss.sim);
      if (pushed) { glow = 90; mutter('mal'); }
      if (!online()) { if (pushed) parry(boss.sim, hero.pos.x, hero.pos.z); }
      else {
        link!.send({ t: 'parry', serial: pushed ? boss.sim.serial : -1 });
        if (pushed) { // sans attendre le serveur : son attaque s'arrête là, sinon le passage suivant toucherait
          const { serial: now } = boss.sim;
          parry(boss.sim, hero.pos.x, hero.pos.z);
          Object.assign(boss.sim.reel!, { dx: 0, dy: 0 }); // sa place vient du serveur
          cut = now;
        }
      }
    } else chain = 0;
    const recoil = outcome === 'hurt' || outcome === 'broken' ? (SLAYER.hurtPush * SLAYER.hurtMs) / 2000 : 0; // déjà donné par shared/
    const pushed = (by.push ?? 0) * { clash: 0, armor: 0, perfect: 0, guard: 0.35, broken: 1, hurt: 1, dead: 1 }[outcome] - recoil;
    if (hero.h.action === 'felled') pushes = []; // sa chute, elle aussi dans shared/, l'emporte assez loin
    else if (by.grabs && recoil) { // la langue le ramène ; ce qu'il recule en bronchant est compensé
      const pull = Math.max(0, Math.hypot(hero.pos.x - boss.pos.x, hero.pos.z - boss.pos.z) - by.grabs) + recoil;
      shove(-Math.cos(away) * pull, -Math.sin(away) * pull, PUSH_MS);
    }
    else if (pushed > 0) shove(Math.cos(away) * pushed, Math.sin(away) * pushed, PUSH_MS);
    fallen();
  }
  /** Une attaque traversée en roulant ou en bondissant. */
  function evade(what: number): void {
    if ((hero.h.action !== 'roll' && hero.h.action !== 'vault') || evaded.has(what)) return;
    evaded.add(what);
    tally.dodges++;
  }

  /** Les nappes au sol rongent qui y reste : elles ne font ni tomber ni broncher. Y passer d'une roulade ne coûte rien. */
  let soaked = 0; // ms passées dedans
  function corroding(ms: number): void {
    const inside = !over && hero.h.action !== 'dead' && !slayerInvincible(hero.h) && !airborne(hero.h) && boss.sim.shots.some((s) => {
      if (s.kind !== 'pool') return false;
      const p = shotAt(s);
      return p.live && Math.hypot(hero.pos.x - p.x, hero.pos.z - p.y) < p.r;
    });
    if (!inside) { soaked = POOL.everyMs - POOL.firstMs; return; }
    if ((soaked += ms) < POOL.everyMs) return;
    soaked -= POOL.everyMs;
    const training = $('training').checked;
    const hp = hero.h.hp;
    const lost = corrode(hero.h, POOL.damage);
    if (training) hero.h.hp = hp;
    else tally.taken += lost;
    if (!lost) return;
    popup(`-${lost}`, hero.pos.clone().setY(2.6), 'hurt');
    flash = Math.max(flash, 110);
    sound.play('feu_choc', { at: hero.pos, rate: 1.7, gain: 0.35 });
  }

  /** Projectiles en l'air : touchent-ils ? Celui qui m'a brûlé s'arrête sur moi. */
  /** Son regard part : qui le regardait est à moitié pétrifié. Chaque page juge pour son propre chasseur. */
  function stare(): void {
    if (!attack?.gaze || time < attack.gaze.at || gazedAt === boss.sim.serial) return;
    gazedAt = boss.sim.serial;
    if (over || hero.h.action === 'dead' || !gazed(boss.sim, { x: hero.pos.x, y: hero.pos.z, facing: hero.h.facing })) return;
    if (slayerInvincible(hero.h)) { graze(); return; }
    petrify(hero.h);
    popup('PÉTRIFIÉ ! Roule pour casser la pierre', hero.pos.clone().setY(2.9), 'hurt');
    volumes.rocks({ x: hero.pos.x, z: hero.pos.z }, 16, { speed: 4, r: 0.12, spread: 0.7, color: 0x9a9282 });
    sound.play('ecailles', { at: hero.pos, rate: 0.6 });
  }
  function burn(ms: number): void {
    const { sim } = boss;
    corroding(ms);
    stare();
    for (const s of sim.shots) {
      if (s.kind === 'pool') continue;
      const p = shotAt(s);
      if ((s.kind === 'drop' || s.kind === 'bolt') && s.age >= (s.kind === 'drop' ? DROP.fallMs : BOLT.waitMs) && !landed.has(s.id)) {
        landed.add(s.id);
        volumes.blast({ x: p.x, z: p.y }, p.r, true, s.kind === 'bolt' ? 'foudre' : flameOf(s.from));
        sound.play('feu_choc', { at: { x: p.x, z: p.y } });
        if (Math.hypot(p.x - hero.pos.x, p.y - hero.pos.z) < 9) shake = Math.max(shake, 120);
      }
      if (s.kind === 'drop' && airborne(hero.h)) continue; // il passe au-dessus
      if (!p.live || burned.has(s.id) || over || hero.h.action === 'dead') continue;
      if (Math.hypot(hero.pos.x - p.x, hero.pos.z - p.y) >= p.r + HERO_RADIUS) continue;
      if (slayerInvincible(hero.h)) {
        evade(-1 - s.id);
        graze();
        continue;
      }
      burned.add(s.id);
      if (attack?.id === s.from) touched.add(1000 + s.id);
      if (s.kind === 'ball' || s.kind === 'block') { volumes.blast({ x: hero.pos.x, y: 1.2, z: hero.pos.z }, 1.5, false, flameOf(s.from)); sound.play('feu_choc', { at: hero.pos }); }
      const from = sim.sheet.attacks.find((a) => a.id === s.from)!;
      hurt(s.kind === 'bolt' ? { ...from, damage: BOLT.damage, fells: undefined, push: undefined, grabs: undefined } : from); // la foudre ne fait que broncher
    }
  }

  const discs = () => {
    boss.place(size());
    boss.foe.model.scene.updateMatrixWorld(true);
    return attack ? attack.discs(boss.foe.model.scene, size(), time, boss.broken) : [];
  };
  const flying = () => isFlying(boss.sim);
  const window = (ms: number) => attack?.active.findIndex(([a, b]) => ms >= a && ms < b) ?? -1;

  function begin(next: Attack): void {
    if (over || online()) return;
    paused = false;
    beginAttack(boss.sim, next.id);
    sync();
  }
  /** Met l'affichage d'accord avec les règles du monstre : une attaque commence ou finit. */
  function sync(): void {
    const { sim, foe } = boss;
    if (sim.attack && sim.serial !== serial) {
      if (attack) finish();
      open(paced(foe.attacks.find((a) => a.id === sim.attack!.id)!, sim.keep));
    } else if (!sim.attack && attack) finish();
    else if (sim.attack && attack && attack.total !== sim.attack.total) attack = paced(foe.attacks.find((a) => a.id === sim.attack!.id)!, sim.keep);
    const snapped = foe.sheet.parts.filter((p) => boss.broken(p.id) && !boss.shown.has(p.id));
    for (const { id } of snapped) snap(id);
    if (playing && !over) collect();
    if (stunned(sim.stagger) !== dazed) {
      dazed = !dazed;
      if (dazed && !snapped.length) {
        sound.play('etourdi', { at: boss.pos });
        mutter('mal');
        if (performance.now() - duelAt > 900) popup('ÉTOURDI !', boss.pos.clone().setY(Math.max(6, 3 * size())), 'pre');
      }
    }
    if (sim.tired !== weary) {
      weary = sim.tired;
      pant = 0;
      if (weary && sim.hp > 0) popup('À BOUT DE SOUFFLE !', boss.pos.clone().setY(Math.max(6, 3 * size())), 'pre');
    }
    if (sim.ailing.flare.n !== flared) {
      flared = sim.ailing.flare.n;
      const { kind } = sim.ailing.flare;
      if (kind) {
        const at = boss.pos.clone().setY(Math.max(5, 2.6 * size()));
        showFlare(volumes, kind, soreSpots(sim.ailing.flare.part)[0] ?? boss.pos.clone().setY(2 * size()), sim.size);
        popup(`${auraOf(kind).name.toUpperCase()} !`, at, 'pre');
        sound.play(kind === 'explosion' ? 'feu_choc' : kind === 'paralysie' ? 'parfaite' : 'plaie', { at: boss.pos });
        if (kind !== 'sommeil') mutter('mal');
        if (kind === 'explosion') shake = Math.max(shake, 260);
      }
    }
    const snare = trapped(sim) ? sim.ailing.held!.kind : '';
    if (snare !== sprung) {
      sprung = snare;
      if (snare) {
        popup('PRIS AU PIÈGE !', boss.pos.clone().setY(Math.max(6, 3 * size())), 'pre');
        sound.play(snare === 'fosse' ? 'ecrasement' : 'parfaite', { at: boss.pos });
        mutter('mal');
        shake = Math.max(shake, 320);
        if (snare === 'fosse') { volumes.rocks(boss.pos, 26, { speed: 9, spread: 1.6 * size() }); volumes.roll(boss.pos, size(), 4 * size(), 26); } else volumes.sparks(boss.pos.clone().setY(1.2 * size()), 44, 15, 0.13, 0xffe34a, 700);
      }
    }
    if (!frail && playing && !over && sim.hp > 0 && sim.hp <= CAPTURE.below * full) {
      frail = true;
      popup('AFFAIBLI : TU PEUX LE CAPTURER', boss.pos.clone().setY(Math.max(6, 3 * size())), 'pre');
      sound.play('essouffle', { at: boss.pos, rate: 0.6 });
    }
    const { open: gash } = sim.wounds;
    if ((gash?.zone ?? '') !== gashed) {
      gashed = gash?.zone ?? '';
      if (gash) {
        const at = soreSpots(gash.zone)[0];
        sound.play('plaie', { at });
        effects.play('critique', at, { above: true, size: 1.1 });
        popup('PLAIE OUVERTE !', at.clone().setY(at.y + 2), 'gash');
      } else if (performance.now() - burstAt > 600 && sim.hp > 0) popup('plaie refermée', boss.pos.clone().setY(Math.max(5, 2.5 * size())), '');
    }
    serial = sim.serial;
    time = sim.time;
    near = sim.near;
    boss.pos.set(sim.x, 0, sim.y);
  }
  /** Où se voit une plaie de cette zone, sur le modèle. */
  function soreSpots(zone: string): THREE.Vector3[] {
    boss.place(size());
    boss.foe.model.scene.updateMatrixWorld(true);
    return (boss.foe.sores[zone]?.bones ?? []).map((name) => boss.foe.model.scene.getObjectByName(name)!.getWorldPosition(new THREE.Vector3()));
  }
  /** Le butin tombe dans le sac dès qu'il est gagné : il reste même si le combat est perdu ensuite. */
  function collect(): void {
    if (online() && !world) return;
    const loot = claim(boss.sim.sheet, (part) => boss.broken(part), boss.sim.hp <= 0 || boss.sim.caught, paid);
    const late = online() && !arrived;
    arrived = true;
    if (!earns || late || !Object.keys(loot).length) return;
    satchel.earn(loot);
    spoils.sure = addLoot(spoils.sure, loot);
    sound.play('butin');
  }
  /** Une partie casse : son maillage change, les morceaux volent. */
  function snap(part: string): void {
    const { bone, cry, falls, sound: sounded } = boss.foe.breaks[part];
    const root = boss.foe.model.scene;
    boss.place(size()); // le modèle n'est sinon déplacé qu'au dessin
    root.updateMatrixWorld(true);
    const at = root.getObjectByName(bone)!.getWorldPosition(new THREE.Vector3());
    if (falls) {
      const piece = boss.loose(part);
      const flat = part === 'queue'; // longue : elle tombe à plat
      const box = new THREE.Box3().setFromObject(piece);
      const away = piece.position.clone().sub(boss.pos).setY(0).normalize();
      debris.push({ piece, skin: flat && (!online() || arrived) ? skinOf(piece) : undefined, floor: flat ? piece.position.y - box.min.y : 0.35, v: away.multiplyScalar(flat ? 2.5 : 5).setY(flat ? 4 : 9), spin: flat ? new THREE.Vector3(0, 1.2, 0) : new THREE.Vector3(5, 3, 4) });
      scene.add(piece);
    }
    boss.shown.add(part);
    boss.fly(flying());
    effects.play('critique', at, { above: true, size: 1.4 });
    volumes.sparks(at, 26, 13, 0.14, 0xfff0cc, 600);
    volumes.rocks({ x: at.x, z: at.z }, 10, { speed: 6 });
    popup(cry, at.clone().setY(at.y + 2.5), 'pre');
    sound.play(sounded ?? `casse_${boss.foe.breaks[part].layer}`, { at });
    mutter('mal');
    shake = Math.max(shake, 300);
  }
  function open(next: Attack): void {
    attack = next;
    touched = new Set();
    boss.begin(next);
    track.clearRect(0, 0, track.canvas.width, track.canvas.height);
    early = hero.h.action === 'attack';
    const parts: string[] = [];
    let from = 0;
    for (const [a, b] of beats(next)) {
      parts.push(`<i style="background:#c98a2b;flex:${Math.max(0, a - from)}"></i><i style="background:#d4402f;flex:${Math.max(0, b - Math.max(a, from))}"></i>`);
      from = Math.max(from, b);
    }
    $('phases').innerHTML = `${parts.join('')}<i style="background:#4d7896;flex:${next.total - from}"></i>`;
    $('name').textContent = next.name;
    $('tell').textContent = next.tell;
  }
  function finish(): void {
    if (!boss.sim.duel) boss.release();
    const falls = helpless(boss.sim) || Boolean(boss.sim.reel);
    dodges += Math.max(0, beats(attack!).filter(([, to]) => time >= to).length - touched.size);
    attack = null;
    if (!falls) boss.end(); // étourdi ou repoussé, il part de la pose où il était
    $('name').textContent = `Face à ${boss.foe.name}`.replace('à le ', 'au ');
  }
  /** Choix fait dans le menu : la carte enfoncée. */
  const chosen = (group: string) => document.querySelector<HTMLButtonElement>(`#${group} [aria-pressed=true]`)?.value ?? FIRST_FOE;
  function press(group: string, value: string): void {
    for (const card of document.querySelectorAll<HTMLButtonElement>(`#${group} button`)) card.setAttribute('aria-pressed', String(card.value === value));
    if (group === 'foe') { bestiary.show(value); showFight(); }
  }
  function showControls(): void {
    const style = WEAPONS[ARMS[satchel.shown].kind].help.split(' · ');
    const lines = touch.on ? TOUCH_HELP(style, SLOTS.filter((slot) => satchel.kit($('training').checked).spells.includes(slot)).map((slot) => `${SPELLS[slot].name} : ${SPELLS[slot].help}`)) : ['ZQSD ou flèches : bouger', ...(free() ? ['Souris : tourner la vue, tu frappes droit devant', 'Tab : libérer la souris'] : ['Souris : viser']), ...style, 'Espace : roulade ; d’affilée, elle protège moins, puis tu trébuches (1 s de repos suffit)', 'Un gros coup te renverse : intouchable, le temps de te relever', ...SLOTS.flatMap((slot, i) => (satchel.kit($('training').checked).spells.includes(slot) ? [`${WEAPONS[ARMS[satchel.shown].kind].quiver && slot === 'bottes' ? 'T' : 'AER'[i]} : ${SPELLS[slot].name}. ${SPELLS[slot].help}`] : [])), '1 et 2 : boire une petite ou une grande potion (2 s, l’arme se range ; un coup reçu interrompt)', `3 et 4 : poser une fosse (elle le tient ${TRAPS.fosse.holdMs / 1000} s) ou un piège électrique (posé deux fois plus vite, il l’étourdit à moitié). Attire-le dessus ; un de chaque par chasse`, `5 : lancer une fumigène devant toi. Monstre pris au piège et sous ${100 * CAPTURE.below} % de sa vie : il est capturé, et tu gagnes un morceau de plus qu’au couteau`, 'Maj : ranger l’arme et sprinter', 'C : appeler ton cheval ; il arrive en 1,5 s et tu montes. Maj pour galoper ; C, attaquer ou rouler fait descendre. On boit en selle, mais on y reste vulnérable', ...(free() ? [] : ['W / X : tourner la caméra']), 'M : couper le son', 'F ou clic molette : Rupture. Sur une plaie ouverte, elle la fait éclater : énormes dégâts et le monstre chancelle ; sans plaie à portée et jauge pleine, c’est le coup ultime de l’arme', 'F maintenu : relever un allié', 'Barre jaune sous ses PV : pleine, un coup à la tête l’étourdit', 'Cornes, ailes, queue de la Vouivre : frappe-les assez et elles cassent, chacune donne ses matériaux', 'Échap : pause'];
    $('controls').replaceChildren(...lines.map((line) => {
      const [key, ...what] = line.split(' : ');
      const [li, b] = [document.createElement('li'), document.createElement('b')];
      b.textContent = what.length ? key : '';
      li.append(b, what.length ? ` : ${what.join(' : ')}` : line);
      return li;
    }));
  }
  function pick(id: string, worn: Worn = satchel.armor($('training').checked)): void {
    const { kind } = ARMS[id];
    armed = id;
    hero = heroes[kind];
    hero.veil(false);
    const fresh = wear(hunters[kind as keyof typeof hunters].scene, wardrobe, { weapon: id, worn });
    if (fresh.length) {
      ghosts.push(...fresh.flatMap(addGhost));
      hero.rearm();
    }
    heard = heroSounds(sound, hero);
    for (const other of Object.values(heroes)) other.show(other === hero);
    hero.kit = satchel.kit($('training').checked);
    hits = blocks = dodges = feats = 0;
    showControls();
    choose(chosen('foe'));
  }
  function faceFoe(): void { view.face(Math.atan2(boss.sim.y - hero.pos.z, boss.sim.x - hero.pos.x)); }
  function choose(id: string): void {
    if (attack) { attack = null; boss.end(); }
    press('foe', id);
    boss = actors[id] ?? actors.vouivre; // au menu et au bourg, son modèle peut manquer ; un combat l'attend (fetched)
    over = null;
    paid = new Set();
    lasted = 0;
    arrived = false;
    satchel.fresh();
    pain = 0;
    lives = LIVES;
    pushes = [];
    paused = false;
    $('banner').textContent = '';
    if (hero.h.weapon.clash) boss.prepare();
    boss.end();
    boss.sim = createBoss(boss.foe.sheet, Math.floor(Math.random() * 2 ** 31));
    serial = boss.sim.serial;
    dazed = false;
    gashed = '';
    flared = 0;
    sprung = '';
    frail = false;
    gear.clear(); boulders.clear();
    chain = 0;
    cut = -1;
    shocks.clear();
    burned = new Set();
    landed.clear();
    effects.clear();
    volumes.clear();
    trails.clear();
    arrows.clear();
    for (const { piece } of debris) scene.remove(piece);
    debris = [];
    gather = skinned = null;
    gemmed = false;
    tally = newTally();
    sipped = 0;
    team = [];
    posted = '';
    spoils = noSpoils();
    entered = vault.save;
    evaded = new Set();
    document.body.classList.remove('gather');
    closeReport();
    for (const actor of Object.values(actors)) actor.shown.clear();
    $('parts').replaceChildren(...boss.foe.sheet.parts.map((p) => {
      const chip = document.createElement('span');
      chip.append(p.name, document.createElement('i'));
      return chip;
    }));
    full = boss.sim.hp;
    sync();
    hero.pos.set(0, 0, safeDistance(boss.sim) - 1);
    hero.reset();
    faceFoe();
    ember = 0;
    for (const mark of document.querySelectorAll('#boss-bar u')) mark.remove();
    $('boss-hp').after(...(boss.foe.sheet.rage?.below ?? []).map((x) => Object.assign(document.createElement('u'), { style: `left:${100 * x}%` })), Object.assign(document.createElement('u'), { className: 'cage', title: 'En dessous, on peut le capturer', style: `left:${100 * CAPTURE.below}%` }));
    weary = false;
    $('rage').parentElement!.hidden = !boss.foe.sheet.rage;
    $('boss-name').textContent = boss.foe.name.replace(/^l[ae] /, '');
    for (const other of Object.values(actors)) if (other !== boss) Object.assign(other.sim, { attack: null });
    for (const other of Object.values(actors)) other.foe.model.scene.visible = other === boss;
    $('attacks').replaceChildren(...boss.foe.attacks.map((a) => {
      const button = document.createElement('button');
      button.textContent = a.name;
      button.onclick = () => { begin(a); button.blur(); };
      return button;
    }));
    $('tell').textContent = boss.foe.attacks[0].tell;
    $('name').textContent = `Face à ${boss.foe.name}`.replace('à le ', 'au ');
  }

  // ---- Le tutoriel (lecons.ts) ----
  let course: Course | null = null;
  let carved = 0;
  let wanted = ''; // le monstre choisi au menu avant le tutoriel
  let newcomer = false; // il découvre le jeu : le bourg l'accueille
  const stage: Stage = {
    get h() { return hero.h; }, get sim() { return boss.sim; }, get tally() { return tally; }, get blocks() { return blocks; }, get carved() { return carved; }, struck,
    get tail() { return debris.some((d) => d.skin); },
    get gap() { return { distance: Math.hypot(hero.pos.x - boss.sim.x, hero.pos.z - boss.sim.y), angle: aside(boss.sim, hero.pos.x, hero.pos.z) }; },
    get speed() { return (1000 * Math.hypot(hero.pos.x - hero.was.x, hero.pos.z - hero.was.z)) / TICK; },
    attack: (id) => begin(boss.foe.attacks.find((a) => a.id === id)!),
  };
  /** Prend cette arme de départ, en cuir, devant une Vouivre neuve. */
  function drill(kind: Kind): void {
    press('foe', TEACHER);
    pick(kind, LEATHER);
    hero.kit = hero.h.kit = kitOf(LEATHER);
  }
  /** Lance le tutoriel, ou change d'arme en route sans refaire ce qui est appris. */
  async function teach(kind: Kind, whole: boolean): Promise<void> {
    if (link || !await fetched(TEACHER)) return;
    $('teach').hidden = true;
    if (course) course.change(kind);
    else { wanted = chosen('foe'); course = new Course(kind, whole); leaveTown(); }
    $('training').checked = true;
    earns = false;
    $('auto').checked = false;
    $('speed').value = '1';
    $('trainer').hidden = $('timeline').hidden = true;
    $('keys').hidden = false;
    document.body.classList.add('lesson');
    drill(kind);
    playing = true;
    closeMenu();
  }
  /** Fini ou abandonné : retour au bourg, menu ouvert. */
  function leaveCourse(): void {
    learned('vu', ...course!.learned);
    course = null;
    playing = false;
    $('teach').hidden = $('lesson').hidden = true;
    document.body.classList.remove('lesson');
    $('auto').checked = true;
    pick(satchel.weapon);
    press('foe', wanted);
    if (!offBourg) enterTown();
    openMenu();
  }
  const learned = (...what: string[]) => { vault.save = { ...vault.save, taught: [...new Set([...vault.save.taught, ...what])] }; };
  function learn(ms: number): void {
    const done = course!.step(stage, ms);
    if (done === 'reussi') { sound.play('butin'); popup('RÉUSSI !', hero.pos.clone().setY(3.2), 'perfect'); }
    if (done === 'fini') graduate();
  }
  function graduate(): void {
    sound.play('victoire');
    leaveCourse();
    askLesson('fini');
  }
  /** Première visite : le tutoriel d'abord, fait ou refusé, puis l'arrivée au bourg. */
  function arrive(): void {
    if (touch.on) void goWide();
    if (!strolling) enterTown();
    if (newcomer) bourg!.news = 'Bienvenue ! Choisis un monstre au comptoir de quête.';
    newcomer = false;
    closeMenu();
  }
  const pass = () => { if (course?.skip()) graduate(); };
  let lit = '';
  function drawLesson(): void {
    $('lesson').hidden = !course?.now;
    if (!course?.now) return;
    const { now, got, praised } = course;
    const { text, cue } = praised ? { text: 'Réussi !', cue: false } : course.say(stage, touch.on);
    const [rank, count] = course.rank;
    const look = [text, cue, rank, count, got, now.id, touch.on].join('|');
    if (look === lit) return;
    lit = look;
    $('lesson').className = praised ? 'well' : cue ? 'cue' : '';
    $('lesson-rank').textContent = `Leçon ${rank} sur ${count}`;
    $('lesson-title').textContent = now.title;
    $('lesson-say').textContent = text;
    $('lesson-skip').textContent = touch.on ? 'Passer' : 'N : passer';
    const steps = Math.min(now.goal, 6);
    $('lesson-got').replaceChildren(...Array.from({ length: steps }, (_, i) => Object.assign(document.createElement('i'), { className: got >= ((i + 1) * now.goal) / steps ? 'on' : '' })));
  }
  /** La fenêtre du tutoriel : à la première visite, depuis le menu, en pause, ou à la fin. */
  function askLesson(why: 'debut' | 'menu' | 'pause' | 'fini'): void {
    const { taught } = vault.save;
    const basics = taught.includes('commun');
    $('teach-title').textContent = { debut: 'Première chasse ?', menu: 'Tutoriel', pause: 'Tutoriel en pause', fini: 'Te voilà prêt !' }[why];
    $('teach-text').textContent = {
      debut: 'Apprends les gestes contre une Vouivre qui ne te fera aucun mal. Choisis ton arme : tu pourras en changer quand tu veux, toutes sont gratuites. Ensuite, tu arrives au bourg.',
      menu: 'Choisis une arme. Pas de dégâts, pas de butin, et tu peux arrêter à tout moment.',
      pause: 'Choisis une autre arme pour continuer avec elle : ce que tu sais déjà n’est pas à refaire.',
      fini: strolling ? 'Essaie une autre arme, ou entre au bourg : une chasse se choisit au comptoir de quête, et on part par le portail.' : 'Essaie une autre arme, ou pars chasser : commence par un monstre du rang 1.',
    }[why];
    const about: Record<Kind, string> = { epee: 'lente et brutale', lames: 'rapides, à travers les coups', lance: 'solide, garde et riposte', arc: 'de loin, en mouvement' };
    $('teach-arms').replaceChildren(...KINDS.map((kind) => {
      const card = document.createElement('button');
      card.value = kind;
      card.setAttribute('aria-pressed', String(course?.kind === kind));
      card.innerHTML = `${icon(kind)}<b>${WEAPONS[kind].name}</b><small>${about[kind]}</small>${taught.includes(kind) ? '<em>✓ appris</em>' : ''}`;
      card.onclick = () => {
        if (touch.on) void goWide();
        if (course && course.kind === kind) { $('teach').hidden = true; closeMenu(); return; }
        if (why === 'debut') { newcomer = !offBourg; learned('vu'); vault.save = equip(vault.save, kind); satchel.show(); }
        void teach(kind, !basics || $('teach-all').checked);
      };
      return card;
    }));
    $('teach-again').hidden = !basics || why === 'pause' || why === 'debut';
    $('teach-all').checked = false;
    $('teach-close').textContent = { debut: 'Plus tard', menu: 'Fermer', pause: 'Quitter le tutoriel', fini: strolling ? 'Entrer au bourg' : 'Choisir un monstre' }[why];
    $('teach-close').onclick = () => {
      if (why === 'debut') { newcomer = !offBourg; learned('vu'); }
      if (course) leaveCourse();
      $('teach').hidden = true;
      if (why === 'debut' ? !offBourg : why !== 'menu' && strolling) arrive();
    };
    $('teach-login').hidden = why !== 'debut';
    $('teach-login').onclick = () => { // un joueur connu, sur un nouvel appareil : le menu, là où l'on se connecte
      learned('vu');
      $('teach').hidden = true;
      if (!offBourg) enterTown();
      openMenu();
      turnTo('salon');
      $('account').querySelector('button')?.focus();
    };
    $('teach-go').hidden = why !== 'pause';
    $('teach-go').textContent = 'Reprendre';
    $('teach-go').onclick = () => { $('teach').hidden = true; closeMenu(); };
    $('teach').hidden = false;
    $<HTMLButtonElement>(why === 'pause' ? 'teach-go' : 'teach-close').focus();
  }
  $('tutorial').onclick = () => { if (!link) askLesson('menu'); };
  $('lesson-skip').onclick = pass;
  // ---- Le bourg (client/src/ville/) : une autre scène, avec son propre chasseur. Le combat, lui, reste figé pendant ce temps. ----
  const offBourg = new URLSearchParams(location.search).get('bourg') === 'non'; // réservé aux outils d'essai (tools/) : l'ancien menu complet, qui lance un combat sans traverser le bourg
  let bourg: Bourg | null = null; // construit à la première visite
  let strolling = false;
  let home = false; // cette chasse est partie du bourg : on y revient après
  type Place = 'quetes' | 'taverne' | 'echoppe' | 'primes' | Lieu;
  const PLACES: Record<string, Place> = { quetes: 'quetes', forge: 'forge', coffre: 'coffre', taverne: 'taverne', echoppe: 'echoppe', primes: 'primes' };
  let lieu: Place | null = null; // le menu est ouvert depuis ce lieu
  /** Ouvre ce lieu : le menu, réduit à ce qu'on y fait. */
  function enterPlace(id: Place): void {
    openMenu();
    if (!link) bourg!.news = ''; // l'accueil est lu
    lieu = id;
    $('menu').dataset.lieu = id;
    $('title').textContent = BOURG.stations.find((s) => s.id === id)!.name;
    satchel.at(id === 'forge' || id === 'coffre' ? id : null);
    turnTo(id === 'quetes' ? 'chasse' : 'equipement');
    satchel.reveal();
    $('foe').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  }
  const quarry = () => (BOSSES[chosen('foe')] ? foeName(chosen('foe')) : '');
  /** La caméra que tournent la souris et le doigt ; aucune devant le plan. */
  const turning = (): View | null => (!strolling ? view : bourg!.plan ? null : bourg!.view);
  const quarter = (way: number) => { const v = turning(); if (v) v.goal.yaw += (way * Math.PI) / 4; };
  function openBourg(): Bourg {
    return new Bourg($('town'), canvas, satchel.look(), {
      dress: (look, mine) => {
        const { root, animations } = dressed(look);
        addGhost(root);
        const walker = new Chasseur(WEAPONS[ARMS[look.weapon].kind], root, animations);
        return { root, hero: walker, steps: heroSounds(sound, walker, mine ? 1 : 0.55) };
      },
      offer: ({ id, text }) => {
        const key = touch.on ? '' : 'F : ';
        if (id === 'quetes') return { text: `Cible choisie : ${quarry()}`, act: `${key}choisir une chasse` };
        if (id === 'forge') return { text: 'Fabriquer armes, armures et accessoires.', act: `${key}ouvrir la forge` };
        if (id === 'coffre') return { text: 'Changer d’équipement.', act: `${key}ouvrir ton coffre` };
        if (id === 'taverne') { const { meal } = vault.save; return { text: meal ? `Repas pris : ${mealOf(meal)!.help}, pour la prochaine chasse.` : 'Un repas donne des forces pour la prochaine chasse.', act: `${key}voir la carte` }; }
        if (id === 'echoppe') return { text: `Ta sacoche est remplie à chaque chasse : ${POTIONS.petite.count} petites et ${POTIONS.grande.count} grandes potions, une fosse, un piège électrique et ${SMOKE.count} fumigènes. Ici, légumes et épices pour cuisiner.`, act: `${key}voir l’étal` };
        if (id === 'primes') {
          const { save } = vault;
          const held = pending(save);
          const due = held.filter((m) => ready(save, m));
          return { text: due.length ? `À livrer : ${due.map((m) => `${ORDERS[m].n} × ${MATERIALS[m].name}`).join(', ')}.` : held.length ? `Commandes pour toi : ${held.length}.` : 'Tout est livré ! De nouvelles commandes arrivent demain.', act: `${key}voir le panneau` };
        }
        if (id !== 'portail') return { text };
        if (!bestiary.has(chosen('foe'))) return { text: 'Choisis d’abord un monstre au comptoir de quête.' };
        if (loading) return { text: 'Le monstre arrive…' };
        if (bourg!.ready) return { text: 'Tu es prêt. T’éloigner annule aussi.', act: `${key}annuler` };
        return { text: `Cible : ${quarry()}`, act: `${key}${link && members.length > 1 ? 'je suis prêt' : 'partir en chasse'}` };
      },
      act: ({ id }) => {
        sound.play('clic');
        if (id === 'portail') { if (link) bourg!.ready = !bourg!.ready; else void play(false); return; }
        enterPlace(PLACES[id]);
      },
      planned: (on) => { if (on) release(); else { loose = false; grab(); } }, // le plan se regarde curseur libre
    });
  }
  /** Le menu ou le combat laissent la place au bourg. back : de retour de chasse, devant le portail. */
  function enterTown(back = false): void {
    bourg ??= openBourg();
    playing = false;
    strolling = true;
    bourg.wear(satchel.look());
    bourg.mates.sync(members, me);
    bourg.appear(back, Math.max(0, members.findIndex((m) => m.id === me)));
    document.body.classList.add('town-open');
    $('town').hidden = false;
  }
  function leaveTown(): void {
    if (!strolling) return;
    bourg!.showPlan(false);
    strolling = bourg!.ready = false;
    document.body.classList.remove('town-open');
    $('town').hidden = true;
  }
  function showStroll(): void {
    $('stroll').hidden = joined();
  }
  /** Ferme le bilan ; vrai s'il était ouvert. */
  function shutReport(): boolean {
    if (!closeReport()) return false;
    if (strolling) closeMenu();
    return true;
  }
  /** Une image au bourg : la promenade continue menu ouvert, pour que les autres nous voient. */
  function stroll(ms: number): void {
    const town = bourg!;
    rest += Math.min(100, ms);
    for (; rest >= TICK; rest -= TICK) {
      touch.tick();
      const { x, z } = halted ? { x: 0, z: 0 } : steer();
      town.step(x, z, !halted && sprinting());
      if (link && !fighting && ++poses % 3 === 0) link.send({ t: 'walk', p: town.walk() });
    }
    between.k = rest / TICK;
    const room = link ? `Salon ${$('room-code').textContent} · ${members.length} joueur${members.length > 1 ? 's' : ''} · ` : '';
    town.note = `${room}Cible : ${quarry()} · ${purse()}${touch.on ? '' : ' — Maj : courir · C : cheval · P : plan · Échap : menu'}`;
    sound.listen({ x: town.hero.pos.x, z: town.hero.pos.z }, town.view.now.yaw);
    town.draw(ms, pixels, $('outline').checked);
  }
  /** Relu deux fois par seconde : la sauvegarde est un texte, l'ouvrir à chaque image coûterait. */
  let counted = { at: -Infinity, text: '' };
  function purse(): string {
    if (performance.now() - counted.at > 500) { const { gold, meal } = vault.save; counted = { at: performance.now(), text: `${gold} écus${meal ? ' · repas pris' : ''}` }; }
    return counted.text;
  }
  /** Qui est prêt au portail, et le décompte du départ. */
  function gateNews({ ready, waiting, left }: Extract<ToClient, { t: 'town' }>): string {
    if (left !== null) return `Départ dans ${Math.max(1, Math.ceil(left / 1000))}…`;
    if (!ready.length) return '';
    const names = waiting.map((id) => (id === me ? 'toi' : members.find((m) => m.id === id)?.name ?? '?'));
    return `${ready.length}/${ready.length + waiting.length} au portail · on attend ${names.join(', ')}`;
  }

  let halted = true; // menu ouvert : le temps est arrêté
  let openedAt = 0;
  let playing = false; // un combat est commencé et pas fini
  /** Le combat est joué, et la récolte finie. */
  const settled = () => Boolean(over) && !gather;
  function openMenu(): void {
    renew(vault); // la page est peut-être ouverte depuis hier
    halted = true;
    openedAt = performance.now();
    if (held()) document.exitPointerLock();
    touch.reset();
    sound.calm(true);
    playing &&= !settled();
    $('title').textContent = !playing ? 'Menu' : online() ? 'Le combat continue !' : gather && joined() ? 'La récolte continue !' : 'Pause';
    $('resume').hidden = !playing;
    lieu = null;
    if (offBourg) delete $('menu').dataset.lieu;
    else {
      $('menu').dataset.lieu = 'pause'; // ni monstres ni équipement : ils sont au comptoir, à la forge et à l'armurerie
      if ($('menu').dataset.page !== 'reglages') turnTo('salon');
    }
    satchel.at(null);
    showStroll();
    satchel.show();
    showControls();
    $('menu').hidden = false;
    if (course) askLesson('pause');
  }
  function closeMenu(): void {
    keys.clear();
    pressed.load = null;
    pressed.roll = pressed.left = pressed.right = pressed.burst = pressed.mark = mouse.left = mouse.right = false;
    touch.reset();
    $('menu').hidden = true;
    halted = false;
    if (strolling) bourg!.wear(satchel.look());
    sound.calm(strolling);
    globalThis.focus(); // dans un cadre, le clavier ne vient qu'à la page active
    loose = false;
    grab();
  }
  async function play(training: boolean): Promise<void> {
    const foe = chosen('foe');
    if (!training && !bestiary.has(foe)) return;
    if (!await fetched(foe)) { if (!halted) openMenu(); return; } // parti du portail : le menu dit pourquoi
    home = !offBourg || strolling;
    leaveTown();
    $('training').checked = training;
    earns = !training;
    $('trainer').hidden = $('timeline').hidden = !training;
    $('keys').hidden = training;
    $('auto').checked = true;
    $('speed').value = '1';
    pick(training ? satchel.shown : satchel.weapon);
    choose(foe);
    playing = true;
    closeMenu();
    voice('cri');
  }
  /** Attend le modèle du monstre choisi ; faux s'il n'arrive pas. */
  let loading = false;
  async function fetched(foe: string): Promise<boolean> {
    if (actors[foe]) return true;
    $('error').textContent = '';
    loading = true;
    $('fight').disabled = $('train').disabled = true;
    $('fight').textContent = 'Le monstre arrive…';
    try { await summon(foe); return true; } catch (e) {
      console.error(e);
      $('error').textContent = 'Le monstre n’a pas pu être téléchargé : vérifie ta connexion et recommence.';
      return false;
    } finally {
      loading = false;
      $('train').disabled = false;
      showFight();
    }
  }
  /** Petit écran : le menu montre une page à la fois (sur un grand, tout est visible et ceci ne change rien). */
  function turnTo(page: string): void {
    $('menu').dataset.page = page;
    for (const b of $('pages').querySelectorAll<HTMLElement>('button')) { if (b.dataset.go === page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
  }
  $('pages').onclick = (e) => { const page = (e.target as HTMLElement).closest('button')?.dataset.go; if (page) { turnTo(page); satchel.reveal(); } };
  const ahead = (foe: string) => { summon(foe).catch(() => {}); }; // en avance ; une erreur sera dite au départ du combat
  $('foe').onclick = (e) => {
    const card = (e.target as HTMLElement).closest('button');
    if (!card || (link && fighting)) return; // en salon, chacun choisit son arme et le monstre vaut pour tous
    press('foe', card.value);
    ahead(card.value);
    sound.play('clic');
    link?.send({ t: 'choose', foe: card.value });
  };
  for (const id of ['fight', 'train', 'resume', 'stroll', 'create', 'join']) $(id).addEventListener('click', () => { if (touch.on) void goWide(); });
  $('fight').onclick = () => { if (link) link.send({ t: 'start' }); else void play(false); };
  $('train').onclick = () => void play(true);
  $('report-close').onclick = () => shutReport();
  for (const id of ['back', 'accept']) $(id).onclick = () => { sound.play('clic'); closeMenu(); };
  $('stroll').onclick = () => {
    if (gather) { home = true; stopHarvest(); return; } // la récolte est abandonnée : son bilan d'abord
    if (!strolling) enterTown();
    closeMenu();
  };
  $('resume').onclick = () => { // les choix faits pendant la pause ne valent que pour un nouveau combat
    press('foe', Object.keys(actors).find((id) => actors[id] === boss)!);
    closeMenu();
  };
  $('training').addEventListener('change', () => { if ($('training').checked) earns = false; }); // rendu invincible en route : plus de butin
  $('rage').onchange = () => { if (!online()) enrage(boss.sim, $('rage').checked); $('rage').blur(); };
  for (const id of ['auto', 'speed']) $(id).addEventListener('change', () => $(id).blur());
  for (const id of ['bruits', 'musique'] as const) {
    $(id).value = String(sound.volume[id] * 100);
    $(id).oninput = () => sound.set(id, Number($(id).value) / 100);
    $(id).onchange = () => { if (id === 'bruits') sound.play('touche'); $(id).blur(); };
  }
  $('pause').onclick = () => { paused = !paused && !online(); $('pause').blur(); };
  $('time').oninput = () => {
    if (!attack) begin(boss.foe.attacks[0]);
    if (!attack || online()) return;
    paused = true;
    const turned = twist(boss.sim);
    boss.sim.time = time = (Number($('time').value) / 1000) * attack.total;
    boss.sim.facing += twist(boss.sim) - turned;
  };

  // ---- Au doigt : les mêmes appuis, venus des boutons de l'écran (tactile.ts) ----
  const touch: Tactile = new Tactile(canvas, {
    press: (what, down) => {
      if (what === 'left' || what === 'right') mouse[what] = down;
      if (what === 'burst') { if (down) keys.add('KeyF'); else keys.delete('KeyF'); } // tenu près d'un allié à terre : il le relève
      if (what === 'load') { if (down) openWheel(); else closeWheel(); return; }
      if (down) pressed[what] = true;
    },
    look: (dx, dy) => { if (wheel) spin(dx / 2, dy / 2); else if (!halted) turning()?.look(dx, dy, Number($('sensibilite').value) / 100); },
    changed: () => queueMicrotask(() => { mouse.seen = false; if (touch.on && held()) document.exitPointerLock(); showControls(); }),
  });
  // ---- La roue des enduits (arc) : un appui bref recharge avec le même ; tenu, on choisit d'un geste de souris ou de pouce ----
  let wheel: { since: number; x: number; y: number; pick: Coat | null; shown: boolean } | null = null;
  const WHEEL_MS = 170; // un appui plus court ne montre pas la roue
  function openWheel(): void { if (!halted && hero.weapon.quiver && hero.h.action !== 'dead') wheel = { since: performance.now(), x: 0, y: 0, pick: null, shown: false }; }
  function spin(dx: number, dy: number): void {
    if (!wheel) return;
    const [x, y] = [wheel.x + dx, wheel.y + dy];
    const k = Math.min(1, 70 / (Math.hypot(x, y) || 1)); // un petit geste dans l'autre sens suffit à changer d'avis
    Object.assign(wheel, { x: x * k, y: y * k });
    if (Math.hypot(x, y) > 24) wheel.pick = COAT_IDS[Math.round(((Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1) * COAT_IDS.length) % COAT_IDS.length];
  }
  function closeWheel(cancel = false): void {
    if (!wheel) return;
    const { pick } = wheel;
    wheel = null;
    $('wheel').hidden = true;
    if (cancel || !hero.weapon.quiver) return;
    const { quiver } = hero.h;
    const wish = pick ?? quiver!.wish;
    const say = (text: string) => popup(text, hero.pos.clone().setY(2.8), '');
    if (wish !== 'simple' && quiver!.stock < 1) say('plus de dose : flèches simples');
    else if (quiver!.left === hero.weapon.quiver.size && wish === quiver!.coat) { say('carquois plein'); return; }
    pressed.load = pick ?? 'same';
  }
  function showWheel(): void {
    const el = $('wheel');
    if (!wheel || halted) { if (!el.hidden) el.hidden = true; if (halted) wheel = null; return; }
    if (!wheel.shown && !wheel.pick && performance.now() - wheel.since < WHEEL_MS) return;
    if (!el.childElementCount) el.append(...COAT_IDS.map((id, i) => {
      const item = document.createElement('div');
      const a = (i / COAT_IDS.length) * 2 * Math.PI;
      item.style.cssText = `--c: ${COATS[id].color}; left: ${50 + 36 * Math.sin(a)}%; top: ${50 - 36 * Math.cos(a)}%`;
      item.append(document.createElement('i'), COATS[id].short);
      return item;
    }), document.createElement('p'));
    wheel.shown = true;
    el.hidden = false;
    const { quiver } = hero.h;
    const now = wheel.pick ?? quiver!.wish;
    COAT_IDS.forEach((id, i) => { el.children[i].className = `${id === now ? 'on' : ''}${id !== 'simple' && quiver!.stock < 1 ? ' out' : ''}`; });
    const { name, help, afflicts } = COATS[now];
    const text = `${name}\n${afflicts && !boss.sim.sheet.frail[afflicts] ? 'ce monstre y est insensible' : help}`;
    if (el.lastElementChild!.textContent !== text) el.lastElementChild!.textContent = text;
  }

  const padButtons = Object.fromEntries([...$('pad').querySelectorAll<HTMLElement>('[data-press]')].map((el) => [el.dataset.press!, el]));

  // La souris tourne la vue : le navigateur la « capture » (plus de curseur). Il la rend quand on appuie sur Échap.
  // S'il refuse, on vise au curseur en attendant : cliquer dans l'image redemande.
  let loose = false; // libérée exprès, pour cliquer dans les panneaux
  let escaping = false; // Échap encore enfoncé : reprise maintenant, la souris serait aussitôt rendue, et le menu se rouvrirait
  const free = () => touch.on || $('camera').value === 'libre';
  const held = () => document.pointerLockElement === canvas;
  function grab(again = true): void {
    if (touch.on || !free() || halted || stopped || loose || escaping || held()) return;
    const refused = () => { if (again) setTimeout(() => grab(false), 1400); }; // juste après Échap, il refuse pendant une seconde
    try { void (canvas.requestPointerLock() as Promise<void> | undefined)?.catch(refused); } catch { /* cadre sans ce droit */ }
  }
  function release(): void { loose = true; if (held()) document.exitPointerLock(); }
  document.addEventListener('pointerlockchange', () => {
    if (held() && halted) { document.exitPointerLock(); return; } // accordée trop tard : un menu s'est ouvert entre-temps
    if (held() || halted || stopped || loose || (settled() && !strolling) || !document.hasFocus()) return;
    openMenu(); // Échap
  });
  document.addEventListener('mousemove', (e) => { if (wheel && !touch.on) spin(e.movementX, e.movementY); else if (held() && !halted) turning()?.look(e.movementX, e.movementY, Number($('sensibilite').value) / 100); });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); }, { passive: false });
  for (const [id, first] of [['camera', 'libre'], ['sensibilite', '100']]) {
    try { $(id).value = localStorage.getItem(id) ?? first; } catch { $(id).value = first; }
    $(id).onchange = () => { try { localStorage.setItem(id, $(id).value); } catch { /* le réglage ne sera pas retenu */ } showControls(); $(id).blur(); view.widen(!free()); if (!free()) view.goal.tilt = Math.max(38, view.goal.tilt); }; // au curseur, il faut voir le sol
  }
  view.widen(!free());
  if (!free()) view.goal.tilt = 38;
  $('tilt').oninput = () => { view.goal.tilt = Number($('tilt').value); };

  let stopped = false; // les mesures automatiques avancent le temps elles-mêmes
  const keys = new Set<string>();
  const pressed: { roll: boolean; left: boolean; right: boolean; burst: boolean; mark: boolean; call: boolean; load: Coat | 'same' | null; cast: Slot | null; drink: Flask | null; tool: Tool | null } = { roll: false, left: false, right: false, burst: false, mark: false, call: false, load: null, cast: null, drink: null, tool: null }; // appuis gardés jusqu'au prochain pas
  const mouse = { x: 0, y: 0, seen: false, left: false, right: false };
  let script: Partial<SlayerInput> | null = null; // les mesures automatiques jouent à la place du clavier
  function sip(flask: Flask): void {
    const { h } = hero;
    if (!h.flasks[flask]) popup('plus de potion', hero.pos.clone().setY(2.6), '');
    else if (h.hp >= SLAYER.hp) popup('tu es en pleine forme', hero.pos.clone().setY(2.6), '');
    else pressed.drink = flask;
  }
  /** Poser un piège, ou lancer une fumigène. */
  function ply(tool: Tool): void {
    if (hero.h.gear[tool]) pressed.tool = tool;
    else popup(tool === 'fumi' ? 'plus de fumigène' : 'plus de piège', hero.pos.clone().setY(2.6), '');
  }
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement && ['text', 'password'].includes(e.target.type)) return; // il écrit son nom
    if (e.code === 'F2') {
      e.preventDefault();
      $('lab').hidden = !$('lab').hidden;
      $('timeline').hidden = $('lab').hidden && $('trainer').hidden;
      if (!$('lab').hidden) release();
    }
    if (e.code === 'Escape') escaping = true;
    if (e.code === 'Escape' && !e.repeat) {
      if (closeNotes() || shutReport()) return;
      if (!$('teach').hidden && !course) { $('teach-close').click(); return; }
      if (!halted) openMenu();
      else if (course) { if (performance.now() - openedAt > 300) $('teach-go').click(); }
      else if ((playing || strolling) && performance.now() - openedAt > 300) $(playing ? 'resume' : 'stroll').click(); // pas si ce même appui vient d'ouvrir le menu
    }
    if (e.key.toLowerCase() === 'm' && !e.repeat) popup(sound.mute() ? 'son coupé' : 'son remis', hero.pos.clone().setY(2.6), '');
    if (halted && lieu && $('teach').hidden && e.code === 'KeyF' && !e.repeat) { closeMenu(); return; } // la touche qui ouvre un lieu le referme
    if (halted) return; // le menu garde ses touches
    if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === 'KeyZ' && !free()) quarter(-1);
    if (e.code === 'KeyX' && !free()) quarter(1);
    if (strolling && e.code === 'KeyF') bourg!.act();
    if (strolling && e.code === 'KeyP') bourg!.showPlan(!bourg!.plan);
    if (e.code === 'Tab' && free()) { if (held()) release(); else { loose = false; grab(); } }
    if (e.code === 'KeyC') { if (strolling) bourg!.call(); else pressed.call = true; }
    if (strolling) return; // ni coups, ni sorts, ni potions au bourg
    if (e.code === 'Space') pressed.roll = true;
    if (e.code === 'KeyN') pass();
    if (e.code === 'KeyF') pressed.burst = true; // près d'un allié à terre, read() le relève à la place
    if (e.code === 'KeyR' && hero.weapon.quiver) { openWheel(); return; }
    const spell = ['KeyQ', 'KeyE', e.code === 'KeyT' ? 'KeyT' : 'KeyR'].indexOf(e.code); // A, E, R sur un clavier français ; T remplace R à l'arc, où R recharge
    if (spell >= 0) pressed.cast = SLOTS[spell];
    const flask = ['Digit1', 'Digit2'].indexOf(e.code); // sans Maj, même sur un clavier français
    if (flask >= 0) sip(FLASKS[flask]);
    const tool = ['Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
    if (tool >= 0) ply(TOOLS[tool]);
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'KeyR') closeWheel();
    if (e.code === 'Escape' && escaping) { escaping = false; grab(); }
  });
  addEventListener('blur', () => { // sans clavier, on ne laisse pas le monstre frapper
    keys.clear();
    closeWheel(true);
    escaping = mouse.left = mouse.right = false;
    if (!halted && !stopped && !settled() && !joined() && !strolling) openMenu();
  });

  for (const [type, down] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false], ['pointerleave', false]] as const)
    $('harvest-done').addEventListener(type, () => { if (down) keys.add('KeyG'); else keys.delete('KeyG'); });
  [...$('spells').children].forEach((el, i) => el.addEventListener('pointerdown', () => { if (touch.on) pressed.cast = SLOTS[i]; }));
  [...$('flasks').children].forEach((el, i) => el.addEventListener('pointerdown', () => { if (touch.on) sip(FLASKS[i]); }));
  [...$('tools').children].forEach((el, i) => el.addEventListener('pointerdown', () => { if (touch.on) ply(TOOLS[i]); }));
  $('steed').addEventListener('pointerdown', () => { if (touch.on) pressed.call = true; });
  $('pad-menu').onclick = () => openMenu();
  $('trainer-title').onclick = () => { $('trainer').classList.toggle('folded'); };
  const upright = matchMedia('(orientation: portrait)');
  const interrupted = () => { if (touch.on && !halted && !stopped && !settled() && !joined() && !strolling) openMenu(); };
  upright.addEventListener('change', () => { if (upright.matches) interrupted(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { touch.reset(); interrupted(); } }); // un appel, un autre onglet
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) interrupted(); }); // le geste « retour » d'Android

  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') Object.assign(mouse, { x: e.clientX, y: e.clientY, seen: true }); });
  // « mousedown » et non « pointerdown » : ce dernier ne signale pas un 2e bouton appuyé pendant que le 1er est tenu.
  canvas.addEventListener('mousedown', (e) => {
    if (strolling && bourg!.plan) return;
    if (e.button === 1) e.preventDefault(); // sinon le navigateur se met à faire défiler
    // Pas de preventDefault pour les autres : dans un cadre, il empêcherait la page de recevoir le clavier.
    globalThis.focus();
    const back = loose && free();
    loose = false;
    grab();
    if (back) return; // ce clic ne sert qu'à reprendre la souris
    Object.assign(mouse, { x: e.clientX, y: e.clientY, seen: true });
    if (e.button === 0) pressed.left = mouse.left = true;
    if (e.button === 1) pressed.burst = true;
    if (e.button === 2) pressed.right = mouse.right = true;
  });
  addEventListener('mouseup', (e) => { if (e.button === 0) mouse.left = false; if (e.button === 2) mouse.right = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  /** Où il frappe (angle de shared/) : droit devant la vue, ou vers le curseur. */
  function aim(): number {
    if (touch.on) return hero.weapon === BOW ? view.ahead : nearestAim();
    if (held()) return view.ahead;
    const box = canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((mouse.x - box.left) / box.width) * 2 - 1, 1 - ((mouse.y - box.top) / box.height) * 2), camera);
    const at = mouse.seen ? ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -1), new THREE.Vector3()) : null;
    return at ? Math.atan2(at.z - hero.pos.z, at.x - hero.pos.x) : hero.h.facing;
  }
  /** Au doigt, on ne vise pas au degré près : le coup part vers la partie du monstre la plus proche, de préférence là où pousse le joystick. */
  function nearestAim(): number {
    const { stick } = touch;
    const wanted = stick.x || stick.y ? Math.atan2(stick.y, stick.x) - view.goal.yaw : view.ahead;
    let best = AIM_NEAR;
    let found: number | null = null;
    for (const b of over ? [] : targets().balls) {
      if (b.h - b.r >= BLADE_TOP) continue;
      const [x, z] = [b.x - hero.pos.x, b.y - hero.pos.z];
      const way = Math.atan2(z, x);
      const cost = Math.max(0, Math.hypot(x, z) - b.r) + 1.5 * Math.abs(angleDiff(way, wanted));
      if (cost < best) { best = cost; found = way; }
    }
    return found ?? (touch.track ? Math.atan2(boss.sim.y - hero.pos.z, boss.sim.x - hero.pos.x) : view.ahead);
  }
  /** Visée de l'arc : ce que montre le viseur (milieu de l'écran, ou curseur). S'il ne montre rien, la flèche cherche le monstre en hauteur. */
  function bowSight(): { aim: number; pitch: number; metres: number | null } {
    const box = canvas.getBoundingClientRect();
    const spot = touch.on || held() || !mouse.seen ? new THREE.Vector2(0, 0) : new THREE.Vector2(((mouse.x - box.left) / box.width) * 2 - 1, 1 - ((mouse.y - box.top) / box.height) * 2);
    const caster = new THREE.Raycaster();
    caster.setFromCamera(spot, camera);
    const { origin, direction: way } = caster.ray;
    const from = hero.pos.clone().setY(1.5);
    if (free()) origin.addScaledVector(way, Math.max(0, from.clone().sub(origin).dot(way))); // la caméra est derrière lui, parfois DANS le monstre : le regard part de sa hauteur à lui
    // Ce qui est entre la caméra et lui ne compte pas. Mesuré À PLAT : une tête dressée au-dessus de lui est devant, pas derrière.
    const front = new THREE.Vector2(way.x, way.z).normalize();
    const balls = over ? [] : targets().balls.filter((b) => (b.x - from.x) * front.x + (b.y - from.z) * front.y > -b.r / 2);
    const toward = (p: THREE.Vector3) => { const [x, z] = [p.x - from.x, p.z - from.z]; return { aim: Math.atan2(z, x), pitch: Math.atan2(p.y - from.y, Math.hypot(x, z)) }; };
    const hit = firstBall({ x: origin.x, y: origin.z, h: origin.y }, { dx: way.x, dy: way.z, dh: way.y }, 300, balls);
    if (hit) {
      const p = origin.clone().addScaledVector(way, hit.at);
      const b = balls[hit.i];
      return { ...toward(p.clone().lerp(new THREE.Vector3(b.x, b.h, b.y), 0.5)), metres: from.distanceTo(p) }; // un peu vers le milieu : elle bouge pendant que la flèche vole
    }
    const ahead = aim();
    let best: { off: number; b: Ball } | null = null;
    for (const b of balls) {
      const d = Math.hypot(b.x - from.x, b.y - from.z);
      if (Math.abs(angleDiff(Math.atan2(b.y - from.z, b.x - from.x), ahead)) > 0.05 + Math.asin(Math.min(1, b.r / d))) continue;
      const off = new THREE.Vector3(b.x, b.h, b.y).sub(origin).angleTo(way);
      if (!best || off < best.off) best = { off, b };
    }
    if (best) { const p = new THREE.Vector3(best.b.x, best.b.h, best.b.y); return { aim: ahead, pitch: toward(p).pitch, metres: from.distanceTo(p) - best.b.r }; }
    return { aim: ahead, pitch: Math.max(0, Math.asin(way.y)), metres: null };
  }
  const gashNear = () => Boolean(boss.sim.wounds.open && !over && hero.pos.distanceTo(boss.pos) < bodyRadius(boss.sim) + 5);
  function read(): SlayerInput {
    touch.tick();
    const { x, z } = steer();
    const move = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), view.goal.yaw); // relatif à la caméra
    let input: SlayerInput = { ...noInput(script ? hero.h.facing : aim()), ...(!script && hero.weapon === BOW ? bowSight() : {}), mx: move.x, my: move.z, ...pressed, leftHeld: mouse.left, rightHeld: mouse.right, sprint: sprinting(), ...script };
    if (halted && !script) input = noInput(hero.h.facing); // menu ouvert en plein combat à plusieurs
    const mounted = riding(hero.h);
    if (mounted && input.burst && online() && allies.toLift(hero.pos)) input = { ...input, burst: false, call: true }; // on ne relève personne du haut de sa selle
    const friend = keys.has('KeyF') && hero.h.action === 'idle' && !mounted && !input.roll ? allies.toLift(hero.pos) : null;
    if (friend && hero.h.steed) hero.h.steed.wants = false;
    lifting = friend?.id ?? 0;
    if (!friend && (input.burst || (gather && keys.has('KeyF') && hero.h.action === 'idle'))) { // après la victoire, on peut aussi la tenir ; près d'un morceau, la touche dépèce ; mais une plaie ouverte à portée passe d'abord
      const meat = meatNear();
      if (meat && !gashNear()) { skinned = meat.at; input = { ...input, burst: false, carve: true }; }
    }
    if (skinned && (input.carve || hero.h.knife || hero.h.action === 'carve')) input = { ...input, aim: Math.atan2(skinned.z - hero.pos.z, skinned.x - hero.pos.x) };
    else skinned = null;
    // F : la Rupture s'il y a une plaie à portée ; sinon, jauge pleine, le coup ultime.
    if (input.burst && (hero.h.meter >= 1 || hero.h.fury) && !gashNear()) input = { ...input, burst: false, ultimate: true };
    if (friend) input = noInput(Math.atan2(friend.hero.pos.z - hero.pos.z, friend.hero.pos.x - hero.pos.x)); // penché sur lui, sans défense
    sent = input;
    pressed.roll = pressed.left = pressed.right = pressed.burst = pressed.mark = pressed.call = false;
    pressed.cast = pressed.drink = pressed.load = pressed.tool = null;
    if (script) script = { ...script, cast: null, drink: null, tool: null, load: null, roll: false, left: false, right: false, burst: false, mark: false, call: false };
    return input;
  }

  /** La direction demandée, au clavier ou au joystick, dans l'image. */
  const steer = () => ({
    x: touch.stick.x + Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')),
    z: touch.stick.y + Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')),
  });
  const sprinting = () => touch.sprint || keys.has('ShiftLeft') || keys.has('ShiftRight');

  // ---- À plusieurs ----
  let link: Link | null = null;
  let me = 0;
  let members: Member[] = [];
  let fighting = false; // le salon est en combat
  let host = { id: 0, open: [] as string[] }; // le plus ancien du salon : son niveau ouvre les monstres pour tous
  let told = ''; // monstres que j'ai annoncés au salon
  let world: World | null = null;
  let offsets: number[] = []; // heure du serveur moins la nôtre, message par message
  let lifting = 0;
  let sent = noInput();
  let poses = 0;
  let hold = 0;
  let gesture = { name: '', turned: 0 }; // celui du dernier pas suivi, et de combien il avait tourné le monstre
  let downLeft = 0;
  function online(): boolean { return Boolean(link) && fighting && !over; }
  /** Avec les autres, combat ou récolte. */
  function joined(): boolean { return Boolean(link) && fighting; }
  const allies = new Allies({
    scene, hud: $('hud'), sound,
    weapon: (id) => WEAPONS[ARMS[id].kind],
    loosed: (shot: Arrow[], id: number) => arrows.add(shot, id),
    beacon: (id: number) => Boolean(arrows.beacon(id)),
    copy: (look) => {
      const copy = dressed(look);
      addGhost(copy.root);
      return copy;
    },
  });

  /** Suit le monstre du serveur : son heure exacte (à la latence près), sa place en douceur. */
  function follow(ms: number): void {
    if (!world) return;
    const { sim } = boss;
    const [x, y, facing, hp, doingId, number, at, close, walking, target, stun, full, whole, wear, jerk, rage, keep, [zone, left, sore], reel, ail] = world.boss;
    // Le message le moins retardé donne l'heure juste ; les autres ont traîné en route.
    const late = performance.now() + Math.max(...offsets) + (link?.best ?? 0) / 2 - world.clock;
    const [holder, beaten] = world.duel;
    const now = holder ? at : at + late; // pendant un duel, son attaque est figée
    sim.shots = world.shots.map((s) => unpackShot(s, late)).filter((s) => !shotOver(s));
    sim.traps = world.traps.map(([id, kind, x, y]) => ({ id, kind, x, y, age: TRAP.armMs + 1 }));
    sim.wear = Object.fromEntries(sim.sheet.parts.map((p, i) => [p.id, wear[i]]));
    const falling = !stun && cut >= 0 && performance.now() - duelAt < 700 && sim.stagger.left > 0; // je viens de le renverser
    sim.stagger = { stuns: 0, whole: falling ? DUEL.downMs : whole, left: falling ? sim.stagger.left - ms : stun && Math.max(0, stun - late), buildup: full * needed({ ...sim.stagger, stuns: 0 }, sim.rules) };
    if (number !== cut) cut = -1;
    // Mon duel vient de commencer ou de finir : le serveur ne le sait pas encore.
    // S'il est tombé, a reculé ou fait autre chose (le coup lancé l'a étourdi, un allié l'a arrêté), il n'y a pas de duel : le chasseur l'emporte.
    const ahead = hero.h.action === 'duel' && !holder && !stun && !reel && Boolean(doingId) && number === sim.serial && duelMs < 700 + (link?.ping ?? 0);
    if (!ahead) sim.duel = holder && cut < 0 ? { by: holder, left: Infinity } : null;
    if (cut < 0 || beaten > sim.duels) sim.duels = beaten;
    const id = cut >= 0 ? '' : doingId; // je viens de la repousser : le serveur va le dire aussi
    if (reel) sim.reel = { t: Math.min(reel[0] + late, reel[1]), ms: reel[1], dx: 0, dy: 0 };
    else if (sim.reel && (cut < 0 || (sim.reel.t += ms) >= sim.reel.ms)) sim.reel = null;
    if (number !== sim.serial || Boolean(id) !== Boolean(sim.attack)) {
      const next = sim.sheet.attacks.find((a) => a.id === id) ?? null;
      Object.assign(sim, { serial: number, attack: next && paced(next, keep), time: next ? now : 0 });
    } else if (sim.attack) {
      if (keep !== sim.keep) sim.attack = paced(sim.sheet.attacks.find((a) => a.id === id)!, keep); // il renonce à enchaîner : il finit son geste
      sim.time = Math.abs(now - sim.time) > 250 ? now : sim.time + (now - sim.time) * 0.1;
    }
    if (sim.attack) sim.time = Math.min(sim.time, sim.attack.total);
    const { ailing } = sim;
    ailing.gauges = Object.fromEntries(ail.gauges.map(([kind, share]) => [kind, share * ailmentNeed(ailing, kind, sim.sheet.frail[kind], toughness(sim))]));
    ailing.held = ail.held ? { kind: ail.held[0], left: Math.max(1, ail.held[1] - late), whole: ail.held[2] } : null;
    ailing.poison = Math.max(0, ail.poison - late);
    ailing.flare = { n: ail.flare[0], kind: ail.flare[1], part: ail.flare[2] };
    if (!arrived) flared = ail.flare[0]; // arrivé en cours de combat
    const k = 1 - Math.exp(-ms / 60);
    // En pleine ruée, il a déjà avancé depuis ce message : à 25 m/s, 100 ms de retard font 2,5 m.
    const run = rushing(sim) ? walking / 1000 : 0;
    const [rx, ry] = [Math.sin(facing) * run, Math.cos(facing) * run];
    sim.x += rx * ms;
    sim.y += ry * ms;
    sim.x += (x + rx * late - sim.x) * k;
    sim.y += (y + ry * late - sim.y) * k;
    // Le geste en cours (à-coup, coup qui le retourne) est rejoué à l'heure ; le reste de l'orientation suit en douceur.
    sim.pivot = jerk ? { from: 0, by: jerk[0], t: Math.min(jerk[1] + late, jerk[2]), ms: jerk[2] } : null;
    const doing = `${number}:${id}:${jerk ? jerk[0] : ''}`;
    const base = facing - twist({ attack: sim.attack, time: at, pivot: jerk ? { from: 0, by: jerk[0], t: jerk[1], ms: jerk[2] } : null });
    const turned = twist(sim);
    const mine = sim.facing - (doing === gesture.name ? gesture.turned : turned);
    sim.facing = mine + angleDiff(base, mine) * k + turned;
    gesture = { name: doing, turned };
    Object.assign(sim, { hp, near: close, walking, target, rage: rage === 1, tired: rage === 2, keep, wounds: seenWounds({ zone, left: left && Math.max(0, left - late), sore }) });
  }

  function receive(m: ToClient): void {
    if (m.t === 'refused') { leaveRoom(m.why); return; }
    if (m.t === 'room') {
      const first = !members.length;
      me = m.you;
      members = m.members;
      fighting = m.fighting;
      host = { id: m.host, open: m.open };
      allies.sync(members, me);
      bourg?.mates.sync(members, me);
      if (bourg && (m.fighting || members.length < 2)) bourg.news = '';
      showProgress();
      press('foe', m.foe);
      ahead(m.foe);
      try { history.replaceState(null, '', `?${lagParam()}salon=${m.code}`); } catch { /* cadre sans adresse */ }
      $('room-code').textContent = m.code;
      showRoom();
      showStroll();
      if (first && !m.fighting && !offBourg) { // le salon ouvre sur le bourg
        if (!strolling) enterTown();
        closeMenu();
      }
      return;
    }
    if (m.t === 'town') {
      if (!strolling) return;
      bourg!.mates.receive(m.walks);
      bourg!.news = gateNews(m);
      return;
    }
    if (m.t === 'go') {
      if (!actors[m.foe]) { // son modèle n'est pas encore là : le combat commence sans nous, on y entre dès qu'il arrive
        const room = link;
        void fetched(m.foe).then((ok) => { if (link !== room) return; if (ok) receive(m); else leaveRoom($('error').textContent ?? ''); });
        return;
      }
      const mine = members.find((x) => x.id === me);
      home = !offBourg;
      leaveTown();
      $('training').checked = false;
      earns = true;
      $('trainer').hidden = $('timeline').hidden = true;
      $('keys').hidden = false;
      world = null;
      offsets = [];
      downLeft = 0;
      allies.hide();
      pick(mine?.weapon ?? 'epee', mine?.worn);
      choose(m.foe);
      boss.sim.hp = full = m.hp;
      hero.pos.set(m.x, 0, m.y);
      hero.h.facing = Math.atan2(-4 - m.y, -m.x);
      hero.facing = Math.PI / 2 - hero.h.facing;
      faceFoe();
      playing = true;
      closeMenu();
      voice('cri');
      return;
    }
    if (m.t === 'harvest' && gather) {
      gather.left = m.left;
      gather.votes = m.votes;
      allies.receive(m);
      return;
    }
    if (m.t === 'over') { stopHarvest(); return; }
    if (!playing || over) return;
    if (m.t === 'world') {
      world = m;
      offsets.push(m.clock - performance.now());
      if (offsets.length > 60) offsets.shift();
      lives = m.lives;
      downLeft = m.players.find(([id]) => id === me)?.[2] ?? 0;
      allies.receive(m);
    } else if (m.t === 'hit') {
      if (!document.hidden) impact(new THREE.Vector3(m.x, m.h, m.y), m.damage, m.part === 'tête' ? 'weak' : '', m.burst || boss.sim.wounds.open?.zone === m.part, members.find((x) => x.id === m.by)?.weapon ?? 'epee', false);
      glow = 90;
      if (m.burst && !document.hidden) erupt(new THREE.Vector3(m.x, m.h, m.y));
    } else if (m.t === 'parry') {
      const ally = allies.list.get(m.by)?.hero;
      if (ally && !document.hidden) deflect(ally.pos, false);
    } else if (m.t === 'duel' || m.t === 'settle') {
      if (m.t === 'duel') duelMs = 0;
      const ally = allies.list.get(m.by)?.hero;
      if (ally && !document.hidden && (m.t === 'duel' || m.won)) duel(ally.pos, m.t === 'duel' ? 1 : 3, false);
    } else if (m.t === 'roar') {
      const by = m.by === me ? hero : allies.list.get(m.by)?.hero;
      if (by) roared(by.pos, m.heard);
    } else if (m.t === 'smoke') {
      const by = allies.list.get(m.by)?.hero;
      if (by && !document.hidden) gear.toss(by.pos, m);
    } else if (m.t === 'shove') {
      if (slayerInvincible(hero.h) && hero.h.action !== 'dead') return; // une roulade passe au travers
      const k = shoveTaken(hero.h, 1);
      shove(m.x * k, m.y * k, COOP.shoveMs);
      sound.play('bouscule', { at: hero.pos });
    } else if (m.t === 'up') {
      hero.pos.set(m.x, 0, m.y);
      hero.reset(true);
      Object.assign(hero.h, { hp: m.hp, grace: ticks(SLAYER.respawnGraceMs) });
      effects.play('soin', hero.pos, { size: 0.6 });
      pushes = [];
    } else if (m.t === 'end') {
      if (world) boss.sim.wear = Object.fromEntries(boss.sim.sheet.parts.map((p, i) => [p.id, world!.boss[13][i]])); // le dernier coup a pu casser une partie
      if (m.caught) Object.assign(boss.sim, { caught: true, traps: [] });
      else if (m.won) boss.sim.hp = 0;
      team = m.team;
      end(m.won ? 'won' : 'lost');
    }
  }
  const lagParam = () => { const lag = new URLSearchParams(location.search).get('retard'); return lag ? `retard=${encodeURIComponent(lag)}&` : ''; };
  function showRoom(): void {
    $('lobby-out').hidden = Boolean(link);
    $('lobby-in').hidden = !link;
    showFight();
    $('train').hidden = Boolean(link);
    $('members').replaceChildren(...members.map((m, i) => {
      const li = document.createElement('li');
      li.textContent = `${m.name}${m.id === me ? ' (toi)' : ''}${m.id === host.id ? ' ★' : ''} · ${ARMS[m.weapon].name}`;
      li.style.color = TEAM_COLORS[i % 4];
      return li;
    }));
  }
  /** Le bouton du combat : il dit pourquoi il est éteint. */
  function showFight(): void {
    const id = chosen('foe');
    const shut = !bestiary.has(id);
    $('accept').textContent = shut ? `Niveau ${OPENS[BOSSES[id].rank - 1]} requis` : 'Accepter la chasse';
    $('accept').disabled = shut;
    $('train-foe').textContent = foeName(id);
    if (loading) return;
    $('fight').textContent = shut ? `Niveau ${OPENS[BOSSES[id].rank - 1]} requis${link ? ' (★ du salon)' : ''}` : link && members.length > 1 ? 'Combattre ensemble' : 'Combattre';
    $('fight').disabled = shut || (Boolean(link) && fighting);
    $('tutorial').hidden = Boolean(link); // on l'apprend seul
  }
  /** Mon niveau, et les monstres qu'il ouvre ; en salon, ceux du premier arrivé. */
  function showProgress(): void {
    bestiary.open(vault.save, link && host.id ? host.open : undefined);
    const open = openFoes(vault.save);
    if (link && told !== open.join()) link.send({ t: 'choose', open });
    told = open.join();
    showFight();
  }
  function enterRoom(code: string): void {
    $('error').textContent = '';
    const name = $('pseudo').value.trim();
    try { localStorage.setItem('pseudo', name); } catch { /* tant pis */ }
    link?.close();
    link = connect({ code, name, ...satchel.look(), open: openFoes(vault.save) }, receive, () => leaveRoom('Connexion au salon perdue. Tu peux le rejoindre avec son code.'));
    playing = false;
    members = [];
  }
  function leaveRoom(why = ''): void {
    const during = joined();
    link?.close();
    link = null;
    host = { id: 0, open: [] };
    fighting = false;
    members = [];
    world = null;
    allies.clear();
    bourg?.mates.sync([], 0);
    if (bourg) { bourg.ready = false; bourg.news = ''; }
    try { history.replaceState(null, '', lagParam() ? `?${lagParam().slice(0, -1)}` : location.pathname); } catch { /* cadre sans adresse */ }
    if (during) { playing = false; choose(boss.foe.sheet.id); }
    if (!strolling && !offBourg) enterTown();
    if (!halted) openMenu();
    showStroll();
    $('resume').hidden = !playing;
    showProgress();
    showRoom();
    $('error').textContent = why;
  }
  $('create').onclick = () => enterRoom('');
  $('join').onclick = () => { if ($('code').value.trim()) enterRoom($('code').value.trim()); else $('code').focus(); };
  for (const id of ['code', 'pseudo']) $(id).onkeydown = (e) => { if (e.key === 'Enter' && $('code').value.trim()) $('join').click(); };
  $('leave').onclick = () => { $('code').value = ''; leaveRoom(); };
  $('copy').onclick = () => {
    const address = `${location.origin}${location.pathname}?salon=${$('room-code').textContent}`;
    void navigator.clipboard?.writeText(address).then(() => { $('copy').textContent = 'Lien copié'; setTimeout(() => { $('copy').textContent = 'Copier le lien'; }, 1500); }, () => { $('error').textContent = address; });
  };
  try { $('pseudo').value = localStorage.getItem('pseudo') ?? ''; } catch { /* stockage interdit */ }

  const prey = () => [{ id: 0, x: hero.pos.x, y: hero.pos.z, alive: hero.h.action !== 'dead', drinks: hero.h.action === 'drink', struck: isStruck(hero.h), reeling: hero.h.action === 'hurt' }];
  /** Le piège touche le sol, ou la fumigène quitte la main. */
  function useGear(): void {
    const { h, pos } = hero;
    const kind = lays(h);
    if (kind) {
      const [x, y] = [pos.x + Math.cos(h.facing) * TRAP.ahead, pos.z + Math.sin(h.facing) * TRAP.ahead];
      sound.play('ecu', { at: pos, rate: 0.7 });
      if (online()) link!.send({ t: 'trap', kind, x, y }); else if (!over) setTrap(boss.sim, kind, x, y);
    }
    if (!lobs(h)) return;
    const spot = smokeSpot(boss.sim, pos.x, pos.z, h.facing);
    gear.toss(pos, spot);
    sound.play('air_lames', { at: pos, rate: 0.8 });
    if (online()) link!.send({ t: 'smoke', ...spot }); else if (!over) throwSmoke(boss.sim, spot.x, spot.y);
  }
  /** Un pas de 1/60 s au plus : à 500°/s, la queue sauterait par-dessus le chasseur avec des pas plus longs. */
  function step(ms: number): void {
    const dt = ms / 1000;
    const before = hero.h.move;
    between.k = 1;
    hero.was.copy(hero.pos);
    for (const actor of Object.values(actors)) actor.was.set(actor.sim.x, 0, actor.sim.y);
    if (quiet > 0) quiet -= ms;
    if (hold > 0) hold -= ms; // à plusieurs, l'arrêt à l'impact ne fige que moi
    else {
      hero.step(read());
      if (hero.h.action === 'duel' && (over || boss.sim.duel?.by !== mine())) winDuel(hero.h); // un allié l'a renversé, ou il est mort : il lâche prise
      if (hero.h.settled) { settle(hero.h.settled); hero.h.settled = null; }
      if ($('training').checked) for (const slot of SLOTS) hero.h.rest[slot] = Math.min(hero.h.rest[slot], ticks(TRAINING_REST_MS));
      const { flasks } = hero.h;
      if (flasks.petite + flasks.grande < sipped) tally.potions++;
      sipped = flasks.petite + flasks.grande;
      if ($('training').checked && hero.h.action === 'idle') hero.h.gear = fullGear(); // de quoi s'entraîner autant qu'on veut
      if (carves(hero.h)) takeMeat();
      useGear();
      if (roars(hero.h)) {
        if (online()) link!.send({ t: 'roar' });
        else roared(hero.pos, !over && hearRoar(boss.sim, hero.pos.x, hero.pos.z));
      }
    }
    if (hero.h.action === 'attack' && (hero.h.move !== before || (hero.h.t <= 1 && !hero.h.charge))) early = Boolean(attack && time < opening());
    const now = hero.h.action === 'attack' ? chargeLevel(hero.h) : 0;
    if (now > level && slayerPhase(hero.h) === 'charge') pulseAge = 0;
    level = now;
    for (const p of pushes) { // part vite, puis freine
      const k = (2 / p.ms) * (1 - p.t / p.ms) * ms;
      hero.pos.x += p.x * k;
      hero.pos.z += p.z * k;
      p.t += ms;
    }
    pushes = pushes.filter((p) => p.t < p.ms);
    allies.step(ms);
    if (joined()) for (const ally of allies.list.values()) {
      if (!ally.seen) continue;
      const { pos, h, weapon } = ally.hero;
      const b = bodyPush({ x: hero.pos.x, y: hero.pos.z, action: hero.h.action, weapon: hero.weapon, moving: Boolean(sent.mx || sent.my) }, { x: pos.x, y: pos.z, action: h.action, weapon, moving: Boolean(ally.move.mx || ally.move.my) }, me < ally.id ? 1 : -1);
      hero.pos.x += b.x;
      hero.pos.z += b.y;
    }
    if (hero.h.action === 'dead' && !over && !online() && msOf(hero.h.t) >= SLAYER.respawnMs) { // il revient à distance, face au monstre
      const back = boss.pos.lengthSq() > 1 ? boss.pos.clone().multiplyScalar(-1) : new THREE.Vector3(0, 0, 1);
      hero.pos.copy(boss.pos).add(back.setLength(safeDistance(boss.sim)));
      hero.reset(true);
      hero.h.grace = ticks(SLAYER.respawnGraceMs);
      effects.play('soin', hero.pos, { size: 0.6 });
    }
    hero.pos.clampLength(0, ARENA - 0.8);
    const { sim } = boss;
    const clear = aroundBlocks(sim.shots, { x: hero.pos.x, y: hero.pos.z }, HERO_RADIUS);
    hero.pos.set(clear.x, 0, clear.y);
    sim.size = size();
    const toHero = hero.pos.clone().sub(boss.pos).setY(0);
    const distance = toHero.length();
    if (distance < bodyRadius(sim) && !sim.duel && !flying() && !rushing(sim) && !(moveOf(hero.h)?.pierces && slayerPhase(hero.h) === 'strike')) hero.pos.addScaledVector(toHero.normalize(), Math.min(bodyRadius(sim) - distance, EJECT * dt)); // en glissant : un colosse le déplacerait de 7 m d'un coup

    if (!over) lasted += ms;
    if (gather?.step(ms, keys.has('KeyG'), !gather.cuts && !debris.some((d) => d.skin) && hero.h.action === 'idle')) { if (joined()) link!.send({ t: 'done' }); else stopHarvest(); }
    if (gather && !gather.left && !joined()) stopHarvest();
    if (gather?.ready && $('banner').textContent) $('banner').textContent = '';
    if (over === 'won' && sim.caught) { slept += ms; boss.hold({ kind: 'sommeil', left: Infinity, whole: slept }, dt); }
    else if (over === 'won') boss.advance(dt);
    else {
      if (online()) follow(ms);
      else {
        if (!paused) tickShots(sim, ms);
        moveBoss(sim, course && !course.lively ? [] : prey(), ms, $('auto').checked && !over);
        const taken = !over && tickGear(sim, ms);
        if ((!sim.hp || taken) && !over) end('won'); // le poison l'a achevé, ou il est capturé
      }
      sync();
      if (dazed) boss.daze(sim.stagger.whole - sim.stagger.left, sim.stagger.whole, dt);
      else if (sim.ailing.held) boss.hold(sim.ailing.held, dt);
      else if (sim.reel) boss.reel(sim.reel, dt);
      else if (sim.duel) wrestle(ms);
      else if (attack) boss.show(attack, time, near);
      else if (boss.roam(dt)) sound.play('pas_monstre', { at: boss.pos });
      const seen = online() && sim.target !== me ? allies.list.get(sim.target)?.hero.pos ?? hero.pos : hero.pos;
      boss.gaze(angleDiff(Math.atan2(seen.x - sim.x, seen.z - sim.y), sim.facing), dt);
    }

    strike();
    shoot(ms);
    shoveAllies();
    trails.follow(hero, armed);
    for (const ally of allies.list.values()) if (ally.seen) trails.follow(ally.hero, ally.weaponId);
    trace();
    thud();
    plough(hero, true);
    for (const ally of allies.list.values()) if (ally.seen) plough(ally.hero, false);
    heard();

    boss.sink(dt);
    const held = trapped(sim) && !over ? sim.ailing.held!.kind as Prisoner['kind'] : null;
    const { set, burst: shattered } = boulders.step(ms, over ? [] : sim.shots);
    for (const at of set) sound.play('feu_choc', { at, rate: 0.7 });
    for (const at of shattered) { sound.play('ecrasement', { at, rate: 1.1 }); if (at.distanceTo(hero.pos) < 12) shake = Math.max(shake, 160); }
    for (const at of gear.step(ms, over ? [] : sim.traps, held && { kind: held, x: sim.x, z: sim.y, r: 1.25 * bodyRadius(sim), size: sim.size })) sound.play('souffle', { at, rate: 1.5, gain: 0.7 });
    burn(ms);
    if (attack && sim.attack && !paused && !sim.duel) {
      const pass = window(time);
      if (pass >= 0 && hero.h.action !== 'dead' && !touched.has(pass) && !(attack.low && airborne(hero.h)) && discs().some((d) => Math.hypot(hero.pos.x - d.x, hero.pos.z - d.z) < d.r + HERO_RADIUS)) {
        if (!slayerInvincible(hero.h)) {
          touched.add(pass);
          hurt(attack, true);
        } else {
          evade(sim.serial * 100 + pass);
          graze();
        }
      }
      const from = time;
      time = from + ms;
      if (online()) sim.time = Math.min(time, attack.total);
      else tickAttack(sim, ms, prey());
      for (const [at, name, rate] of attack.sounds) {
        if (from > at || time <= at) continue;
        const cry = cryOf(name);
        if (cry === 'rage') voice(cry);
        else if (!cry) sound.play(name, { at: boss.pos, rate });
        else if (!mutter('grogne')) { // sans autre signal que sa voix, on l'entend au moins prendre son souffle
          const first = beats(attack)[0]?.[0] ?? 0;
          if (!attack.sounds.some(([t, other]) => !cryOf(other) && t < first - 250)) sound.play('inspire', { at: boss.pos, gain: 0.6 });
        }
      }
      if (attack.shakes.some((t) => from < t && time >= t)) {
        impacts.slam(boss.pos, size());
        shake = 350;
        if (attack.id === sim.sheet.rage?.cry) {
          shake = 600;
          popup('EN RAGE !', boss.pos.clone().setY(Math.max(6, 3 * size())), 'pre');
        }
      }
      sign(volumes, sim.sheet.id, attack, from, time, () => { const touches = discs(); return { root: boss.foe.model.scene, size: size(), discs: () => touches, broken: boss.broken }; });
      if (!sim.attack) finish();
    }
    if (online() && poses % 10 === 0 && posted !== ownOf(tally).join()) { link!.send({ t: 'own', own: ownOf(tally) }); posted = ownOf(tally).join(); }
    if (joined() && ++poses % 2 === 0) link!.send({ t: 'pose', p: pack(hero.h, sent.mx, sent.my, sent.sprint, lifting) });
    tapped = Math.max(0, tapped - ms);
    duelLeft = Math.max(0, duelLeft - ms);
    shake = Math.max(0, shake - ms);
    flash = Math.max(0, flash - ms);
    if (weary && !over && (pant -= ms) <= 0) { // il souffle, la gueule ouverte
      pant = 1300;
      const [mouth] = soreSpots('tête');
      if (mouth) volumes.breath(mouth, 0.45 * size());
    }
    if (over !== 'won') wisps(volumes, sim.ailing, boss.pos, sim.size, ms);
    effects.step(ms);
    volumes.step(ms);
    trails.step(ms);
    for (const { piece, v, spin, floor } of debris) {
      if (piece.position.y <= floor && v.y <= 0) continue; // posé
      v.y -= 30 * dt;
      piece.position.addScaledVector(v, dt);
      piece.rotation.set(piece.rotation.x + spin.x * dt, piece.rotation.y + spin.y * dt, piece.rotation.z + spin.z * dt);
      if (piece.position.y <= floor) { piece.position.y = floor; v.set(0, 0, 0); }
    }
    if (course) learn(ms);
    if (stopped) shocks.draw(ms);
    pulseAge += ms;
    waveAge += ms;
    glow = Math.max(0, glow - ms);
  }

  /** Ce coup répond à un coup arrêté par l'écu. */
  const answers = (id: string) => id.startsWith('counter') || id === hero.weapon.guard?.reply;
  /** Aide aux combos : le coup en cours, puis ce que fera chaque bouton (allumé = possible tout de suite). */
  function advise(): void {
    const { h, weapon: w } = hero;
    const m = moveOf(h);
    const { left, right, burst, ultimate, roll } = options(h);
    const charging = slayerPhase(h) === 'charge';
    const name = (id: string) => w.moves[id].name;
    /** La suite d'un coup qui n'est pas encore parti. */
    const then = (id: string): string => {
      const next = id === w.tackle?.move ? { left: w.tackle.after[h.move!], right: w.drawn.right } : (h.fury && w.fury!.next[id]) || w.next[id];
      return `${w.moves[id].charges ? 'maintiens pour charger · ' : ''}puis G\u00a0${name(next.left).toLowerCase()}${w.guard ? '' : ` · D\u00a0${name(next.right).toLowerCase()}`}`;
    };
    const row = (id: string, on: boolean, what: string, more: string, hot = false) => {
      const el = $(id);
      el.className = `way${on ? ' ready' : ''}${hot ? ' hot' : ''}`;
      const [b, small] = [el.querySelector('b')!, el.querySelector('small')!];
      if (b.textContent !== what) b.textContent = what;
      if (small.textContent !== more) small.textContent = more;
    };
    $('move').textContent = m ? m.name + (m.charges ? ` ${'◆'.repeat(level)}${'◇'.repeat(3 - level)}` : '')
      : riding(h) ? 'En selle' : h.action === 'mount' ? 'Il monte' : h.action === 'dead' ? 'À terre' : h.action === 'duel' ? 'Duel de force' : h.action === 'guard' ? 'Garde' : h.action === 'roll' ? (h.tired ? 'Roulade fatiguée' : 'Roulade') : h.action === 'stumble' ? 'Faux pas' : h.action === 'winded' ? 'À bout de souffle' : h.action === 'felled' ? 'Renversé' : h.action === 'trap' || h.action === 'throw' ? toolName(h.tool ?? 'fumi') : h.action === 'cast' ? SPELLS.casque.name : h.action === 'vault' ? SPELLS.bottes.name : h.action === 'drink' ? `${POTIONS[h.thirst ?? 'petite'].name} · ${Math.ceil((DRINK.ms - msOf(h.t)) / 1000)} s` : h.drawn ? 'Arme sortie' : 'Arme rangée';
    $('move').style.color = `#${LEVEL_COLORS[hero.heat].toString(16).padStart(6, '0')}`;
    const refill = left?.move && dry(h, left.move);
    if (charging) row('way-left', true, 'Relâche pour frapper', level < 3 ? 'tiens encore : plus fort' : 'charge pleine !', level === 3);
    else if (refill) row('way-left', left!.ready, 'Recharger', 'carquois vide', true);
    else if (left?.move) row('way-left', left.ready, name(left.move), then(left.move), answers(left.move));
    else row('way-left', false, '…', '');
    const strung = Boolean(w.trace && m?.charges && (charging || slayerPhase(h) === 'windup'));
    if (strung) row('way-right', Boolean(right), 'Traçante', right ? 'plante-la : tes flèches la rejoindront' : `prête dans ${Math.ceil(((1 - h.trace) * w.trace!.restMs) / 1000)} s`, Boolean(right));
    else if (right?.move) row('way-right', right.ready, name(right.move), then(right.move));
    else if (h.action === 'guard') row('way-right', true, 'Relâche : baisser l’écu', '');
    else if (w.guard) row('way-right', Boolean(right?.ready), 'Garde (maintenir)', m?.cancel ? 'coupe l’estoc · au dernier moment : garde parfaite' : 'au dernier moment : garde parfaite');
    else row('way-right', false, '…', '');
    const gash = boss.sim.wounds.open;
    if (ultimate?.move && !gashNear()) row('way-burst', ultimate.ready, name(ultimate.move), h.fury ? 'finit la furie : ton plus gros coup !' : w.fury ? 'fureur pleine : plus rapide, l’endurance fond' : w === BOW ? 'jauge pleine : vise-le dans la longueur' : 'jauge pleine : ton plus gros coup !', true);
    else row('way-burst', Boolean(burst?.ready), 'Rupture', gash ? 'frappe la plaie : elle éclate !' : 'garde-la pour une plaie ouverte', Boolean(gash));
    const worn = weariness(h);
    $('way-load').hidden = !h.quiver;
    if (h.quiver) row('way-load', canLoad(h), 'Recharger', h.quiver.left ? `tenu : choisir l’enduit · ${COATS[nextCoat(h)].short.toLowerCase()}` : 'carquois vide !', !h.quiver.left);
    if (touch.on) showPad(charging);
    row('way-roll', roll, ['Roulade', 'Roulade fatiguée', 'Faux pas'][worn], [w.steady ? 'à travers une attaque : du souffle, et tes barres montent' : 'traverser une attaque ne fatigue pas' + (w.slice ? ' et tranche le monstre' : ''), 'moins protégée : attends 1 s', 'aucune protection : attends 1 s'][worn], worn === 2);
  }

  /** Les boutons du pouce droit : le nom du prochain coup, allumé quand il peut partir, et la charge en anneau. */
  function showPad(charging: boolean): void {
    const { h, weapon: w } = hero;
    const { left, right, burst, ultimate, mark, roll } = options(h);
    const friend = online() && allies.toLift(hero.pos);
    const set = (what: string, on: boolean, text: string, more = '') => {
      const el = padButtons[what];
      const look = `${on ? 'ready' : ''}${el.classList.contains('down') ? ' down' : ''}${more}`;
      if (el.className !== look) el.className = look;
      const b = el.querySelector('b')!;
      if (b.textContent !== text) b.textContent = text;
    };
    set('left', charging || Boolean(left?.ready), charging ? (level < 3 ? 'Relâche' : 'Relâche !') : left?.move ? (dry(h, left.move) ? 'Recharger' : w.moves[left.move].name) : 'Attaque', (charging && level === 3) || (left?.move && answers(left.move)) ? ' hot' : '');
    padButtons.left.style.setProperty('--full', charging && w.charge ? String(Math.min(1, msOf(h.charge) / w.charge.at[3])) : '0');
    padButtons.left.style.setProperty('--heat', `#${LEVEL_COLORS[charging ? level : 0].toString(16).padStart(6, '0')}`);
    set('right', h.action === 'guard' || Boolean(right?.ready), w.guard ? 'Garde' : right?.move ? w.moves[right.move].name : '…', w.guard ? ' shield' : '');
    if (h.quiver) {
      set('mark', Boolean(mark), mark ? 'Traçante' : `${Math.ceil(((1 - h.trace) * w.trace!.restMs) / 1000)} s`, mark ? ' cyan' : '');
      set('load', canLoad(h) || Boolean(wheel), `${h.quiver.left} / ${w.quiver!.size}`, h.quiver.left ? '' : ' hot');
      padButtons.load.style.setProperty('--coat', COATS[h.quiver.coat].color);
    }
    if (h.action === 'duel') { set('left', true, 'TAPE !', ' hot'); for (const what of ['right', 'burst', 'roll']) set(what, false, '…'); return; }
    const meat = !friend && meatNear();
    const top = !friend && !meat && !gashNear() && ultimate?.move ? ultimate : null;
    set('burst', Boolean(friend || meat || (top ?? burst)?.ready), friend ? 'Relever' : meat ? 'Dépecer' : top ? w.moves[top.move!].name.split(' de ')[0] : 'Rupture', friend || meat || top || boss.sim.wounds.open ? ' hot' : '');
    set('roll', roll, ['Roulade', 'Fatigué', 'Faux pas'][weariness(h)]);
    const arm = padButtons.left.querySelector<HTMLElement>('.arm')!;
    if (arm.dataset.id !== armed) { arm.dataset.id = armed; arm.innerHTML = icon(armed); }
  }

  /** Les trois sorts : prêt, pas maintenant, ou combien de secondes à attendre. */
  function showSpells(): void {
    const { h } = hero;
    [...$('spells').children].forEach((el, i) => {
      const slot = SLOTS[i];
      (el as HTMLElement).hidden = !h.kit.spells.includes(slot);
      const left = Math.ceil(msOf(h.rest[slot]) / 1000);
      const key = 'AER'[i] === 'R' && h.quiver ? 'T' : 'AER'[i];
      if (el.querySelector('kbd')!.textContent !== key) el.querySelector('kbd')!.textContent = key;
      const on = slot === 'casque' ? h.action === 'cast' : slot === 'bottes' ? h.action === 'vault' : h.shell > 0;
      el.className = `spell${on ? ' on' : ''}${canCast(h, slot) ? ' ready' : ''}`;
      const [veil, count] = [el.querySelector('i')!, el.querySelector('b')!];
      veil.style.height = `${100 * Math.min(1, msOf(h.rest[slot]) / ($('training').checked ? TRAINING_REST_MS : SPELLS[slot].cooldownMs))}%`;
      const text = left ? String(left) : '';
      if (count.textContent !== text) count.textContent = text;
    });
  }

  /** Sous sa barre de vie : la zone la plus entamée, puis la plaie et le temps qu'il lui reste. */
  function showWound({ zone, left, sore }: WoundView): void {
    const el = $('wound');
    const { wound: rules } = boss.sim.sheet;
    const open = left > 0;
    el.className = open ? 'open' : '';
    el.hidden = !rules || !(open || sore > 0.2);
    if (el.hidden) return;
    const name = boss.foe.sores[zone]?.name ?? zone;
    const text = open ? `Plaie ouverte : ${name}${touch.on ? '' : ' · F : Rupture'}` : `Entamé : ${name}`;
    const [span, bar] = [el.querySelector('span')!, el.querySelector('i')!];
    if (span.textContent !== text) span.textContent = text;
    bar.style.width = `${100 * (open ? Math.min(left / rules!.openMs, sore) : Math.min(1, sore))}%`;
  }
  function showFlasks(): void {
    const { h } = hero;
    const { steed } = h;
    const el = $('steed');
    el.className = `spell${riding(h) ? ' on' : ''}${h.action !== 'dead' && steed?.stage !== 'come' ? ' ready' : ''}`;
    el.querySelector('i')!.style.height = `${steed?.stage === 'come' ? 100 * (1 - msOf(steed.t) / STEED.comeMs) : 0}%`;
    [...$('flasks').children].forEach((el, i) => {
      const flask = FLASKS[i];
      el.className = `spell${h.action === 'drink' && h.thirst === flask ? ' on' : ''}${canDrink(h, flask) ? ' ready' : ''}`;
      const count = el.querySelector('b')!;
      if (count.textContent !== String(h.flasks[flask])) count.textContent = String(h.flasks[flask]);
    });
  }

  function showTools(): void {
    const { h } = hero;
    [...$('tools').children].forEach((el, i) => {
      const tool = TOOLS[i];
      el.className = `spell${h.tool === tool ? ' on' : ''}${canUse(h, tool) ? ' ready' : ''}`;
      const count = el.querySelector('b')!;
      if (count.textContent !== String(h.gear[tool])) count.textContent = String(h.gear[tool]);
    });
  }

  /** Viseur de l'arc : l'anneau se resserre en bandant ; doré, la cible est à la bonne distance. */
  function showReticle(): void {
    const { h, weapon } = hero;
    const el = $('reticle');
    el.hidden = weapon !== BOW || h.action === 'dead' || halted;
    if (el.hidden) return;
    const box = canvas.getBoundingClientRect();
    const cursor = !touch.on && !held() && mouse.seen;
    el.style.left = cursor ? `${mouse.x - box.left}px` : '50%';
    el.style.top = cursor ? `${mouse.y - box.top}px` : '50%';
    const { metres } = bowSight();
    const plain = (moveOf(h)?.arrows ? moveOf(h)! : BOW.moves.shot).arrows!;
    const sheet = h.quiver && fromQuiver(plain) ? coated(plain, h.quiver.coat) : plain;
    const good = metres !== null && sweetSpot(sheet!, metres);
    const lost = metres !== null && outOfRange(sheet!, metres);
    el.classList.toggle('lost', lost);
    const drawing = plain.bore ? clamp(msOf(h.t) / moveOf(h)!.windup, 0, 1) : 0;
    el.style.color = metres === null ? '#f1e3c4' : lost ? '#ff6a55' : good ? '#ffcf4a' : '#d9d2c4';
    const ring = el.querySelector('i')!;
    const wide = slayerPhase(h) === 'charge' || h.charge ? 40 - 8 * level : drawing ? 90 - 66 * drawing : 44;
    Object.assign(ring.style, { width: `${wide}px`, height: `${wide}px`, borderColor: level && !lost ? `#${LEVEL_COLORS[level].toString(16).padStart(6, '0')}` : el.style.color });
    const text = metres === null ? '' : `${Math.round(metres)} m${good ? '' : lost ? ' · hors de portée' : metres < sheet!.best[0] ? ' · trop près' : ' · loin, moins fort'}`;
    const span = el.querySelector('span')!;
    if (span.textContent !== text) span.textContent = text;
    const count = el.querySelector('em')!;
    const shots = h.action === 'reload' ? '…' : String(h.quiver!.left);
    if (count.textContent !== shots) count.textContent = shots;
    count.style.color = h.quiver!.left ? COATS[h.quiver!.coat].color : '#ff6a55';
    count.classList.toggle('trace', h.trace >= 1);
  }

  /** Sous l'endurance : la barre bleue de la traçante, les flèches du carquois à la couleur de leur enduit, et les doses. */
  function showQuiver(): void {
    const { h, weapon: w } = hero;
    $('trace').parentElement!.hidden = $('quiver').hidden = !h.quiver;
    document.body.classList.toggle('archer', Boolean(h.quiver));
    if (!h.quiver) return;
    $('trace').style.width = `${100 * h.trace}%`;
    $('trace').className = h.trace >= 1 ? 'full' : '';
    const el = $('quiver');
    if (!el.childElementCount) el.append(...Array.from({ length: w.quiver!.size }, () => document.createElement('i')), document.createElement('span'), ...Array.from({ length: w.quiver!.stock }, () => document.createElement('b')));
    const { left, coat, wish, stock } = h.quiver;
    el.style.setProperty('--c', COATS[coat].color);
    el.style.setProperty('--w', COATS[wish].color);
    const at = h.action === 'reload' ? Math.floor((w.quiver!.size * msOf(h.t)) / w.quiver!.ms) : left;
    [...el.children].forEach((o, i) => {
      if (o.tagName === 'I') o.className = i < at ? 'full' : '';
      if (o.tagName === 'B') (o as HTMLElement).style.setProperty('--k', String(clamp(stock - (i - w.quiver!.size - 1), 0, 1)));
    });
    const name = COATS[coat].short;
    if (el.querySelector('span')!.textContent !== name) el.querySelector('span')!.textContent = name;
  }

  /** La barre du duel : l'or gagne sur le rouge à chaque appui. */
  function showDuel(): void {
    const { duel: mineNow } = hero.h;
    $('duel').hidden = !mineNow;
    document.body.classList.toggle('duel', Boolean(mineNow));
    if (!mineNow) return;
    $('duel-push').style.width = `${100 * clamp(mineNow.push, 0, 1)}%`;
    $('duel').classList.toggle('losing', mineNow.push < 0.35);
    $('duel').style.transform = `translateX(-50%) scale(${1 + 0.06 * (tapped / 110)})`;
    const say = touch.on ? 'TAPE LE GROS BOUTON, VITE !' : 'CLIC GAUCHE, VITE, VITE !';
    if ($('duel-say').textContent !== say) $('duel-say').textContent = say;
  }

  /** Message au-dessus des barres : ce qui presse, là, maintenant. */
  function hint(): string {
    const { h } = hero;
    if (h.action === 'duel') return '';
    if (h.action === 'dead') return online() ? `Un allié peut te relever · ${Math.ceil(downLeft / 1000)} s` : '';
    const friend = online() ? allies.toLift(hero.pos) : null;
    if (friend) return lifting ? `Tu relèves ${friend.name} · ${Math.round(friend.lift * 100)} %` : `${friend.name} est à terre : ${touch.on ? 'tiens « Relever »' : 'tiens F pour relever'}`;
    if (h.action === 'carve' || h.knife) return 'Tu dépèces…';
    const meat = meatNear();
    if (meat) return `${touch.on ? 'Dépecer :' : 'F : dépecer'} ${meat.cut === 'queue' ? 'la queue' : 'le corps'}`;
    const { steed } = h;
    if (steed?.stage === 'wait' && !steed.wants && Math.hypot(steed.x - h.x, steed.y - h.y) < STEED.reach) return touch.on ? 'Ton cheval t’attend : fer à cheval pour monter' : 'Ton cheval t’attend : C pour monter';
    if (gather?.ready && gather.cuts) return 'Approche-toi du corps pour le dépecer';
    if (frail && !over && trapped(boss.sim)) return touch.on ? 'Pris et affaibli : lance ta fumigène !' : 'Pris et affaibli : 5, lance ta fumigène !';
    if (h.riposte > 0) return 'Garde parfaite : riposte, trois fois !';
    if (h.reply > 0) return 'Coup bloqué : rends-le !';
    if (boss.sim.wounds.open && !over) return touch.on ? 'Plaie ouverte : Rupture pour la faire éclater' : 'Plaie ouverte : F pour la faire éclater';
    if (h.quiver && !h.quiver.left && h.action !== 'reload' && !over) return touch.on ? 'Carquois vide : tiens son bouton pour choisir l’enduit' : 'Carquois vide : R recharge (tiens-le pour choisir l’enduit)';
    if (h.clashed && h.action === 'attack') return 'Il cède : enchaîne, ta charge est prête !';
    const { fury, ultimate, moves } = hero.weapon;
    const press = (id: string) => (touch.on ? `Bouton « ${moves[id].name.split(' de ')[0]} »` : `F : ${moves[id].name}`);
    if (h.fury && !over) return Math.min(h.meter * fury!.ms, (1000 * h.stamina) / fury!.drain) < 3500 ? `Finis-la ! ${press(fury!.finale)}` : '';
    if (h.meter < 1 || over) return '';
    if (fury) return h.stamina < fury.breath ? 'Fureur pleine : reprends d’abord ton souffle' : `Fureur pleine · ${press(fury.enter)}`;
    return press(ultimate!.move);
  }

  function draw(ms: number): void {
    between.k = stopped || halted ? 1 : rest / TICK;
    for (const actor of Object.values(actors)) actor.fly(actor === boss && flying());
    hero.place();
    if (hero.h.action === 'duel') hero.root.position.add(boss.strain);
    const angry = boss.sim.rage && over !== 'won' && !(attack?.id === boss.sim.sheet.rage?.cry && time < FURY_MS);
    ember += ((angry ? 1 : 0) - ember) * (1 - Math.exp(-ms / 250));
    drawLesson();
    boss.glow(0.16 * (glow / 90), ember * (0.13 + 0.06 * Math.sin(performance.now() / 260))); // discret : il revient à chaque coup
    pulse.visible = pulseAge < 320;
    pulse.position.copy(hero.seen).setY(0.12);
    pulse.scale.setScalar(0.5 + (pulseAge / 320) * (1.2 + 0.5 * hero.heat));
    pulse.material.color.set(LEVEL_COLORS[hero.heat]);
    pulse.material.opacity = 0.9 * Math.max(0, 1 - pulseAge / 320);
    wave.visible = waveAge < 420;
    wave.scale.setScalar(Math.max(0.1, ROAR.range * Math.min(1, waveAge / 300)));
    wave.material.opacity = 0.85 * Math.max(0, 1 - waveAge / 420);
    $('boss-hp').style.width = $('boss-lost').style.width = `${(100 * boss.sim.hp) / full}%`;
    $('boss-bar').classList.toggle('rage', angry);
    $('boss-bar').classList.toggle('tired', boss.sim.tired && !over);
    document.querySelectorAll<HTMLElement>('#boss-bar u').forEach((mark) => mark.classList.toggle('past', 100 * boss.sim.hp <= parseFloat(mark.style.left) * full));
    $('rage').checked = boss.sim.rage;
    const { stagger, rules } = boss.sim;
    const ready = !dazed && gauge(stagger, rules) >= 1;
    $('stagger').style.width = `${100 * (dazed ? stagger.left / stagger.whole : gauge(stagger, rules))}%`;
    $('stagger').className = dazed ? 'dazed' : ready ? 'ready' : '';
    $('weak').textContent = dazed ? 'À terre : frappe !' : ready ? 'Vise la tête !' : '';
    [...$('parts').children].forEach((chip, i) => {
      const worn = boss.sim.wear[boss.sim.sheet.parts[i].id];
      chip.className = worn >= 1 ? 'broken' : '';
      (chip.lastElementChild as HTMLElement).style.width = `${100 * worn}%`;
    });
    $('hero-hp').style.width = $('hero-lost').style.width = `${(100 * hero.h.hp) / SLAYER.hp}%`;
    $('meter').parentElement!.hidden = !hero.weapon.ultimate && !hero.weapon.fury;
    $('meter').style.width = `${100 * hero.h.meter}%`;
    $('meter').className = hero.h.fury ? 'fury' : hero.h.meter >= 1 ? 'full' : '';
    document.body.classList.toggle('fury', hero.h.fury);
    $('stamina').style.width = `${(100 * hero.h.stamina) / hero.h.kit.stamina}%`;
    advise();
    showSpells();
    showFlasks();
    showTools();
    $('hint').textContent = hint();
    showDuel();
    gather?.draw(joined() ? members.length : 1, debris.some((d) => d.skin), touch.on);
    allies.draw(project);
    $('keys').textContent = touch.on ? (link ? `${Math.round(link.ping)} ms` : '') : link ? `${Math.round(link.ping)} ms · Échap : menu` : 'Échap : menu et commandes';
    $('lives').textContent = '♥'.repeat(lives) + '♡'.repeat(LIVES - lives);
    if (!stopped) boss.settle(ms);
    for (const actor of Object.values(actors)) actor.place(size(actor));
    impacts.frame(ms, freeze > 0);
    if (!stopped && !paused && freeze <= 0 && over !== 'won') impacts.steps(boss.foe.model.scene, size(), ms);
    boss.foe.model.scene.position.add(impacts.shiver);
    if (impacts.on && freeze > 0) { volumes.step(ms * 0.6); effects.step(ms * 0.6); } // au ralenti : les éclats partent pendant que le reste est figé
    for (const g of ghosts) g.visible = $('ghost').checked;
    const burning = attack ? discs() : [];
    const gash = over === 'won' ? NO_WOUND : woundView(boss.sim.wounds);
    const gashSpots = gash.left > 0 ? soreSpots(gash.zone) : [];
    showWound(gash);
    showAilments($('ailments'), over === 'won' ? null : ailingView(boss.sim.ailing, (kind: Ailment) => boss.sim.sheet.frail[kind], toughness(boss.sim)));
    const heat = attack?.heats?.find((t) => time < t + 60);
    const jaw = boss.foe.model.scene.getObjectByName('jaw')!.localToWorld(new THREE.Vector3(0, 1.3, 0));
    fire.draw(boss.sim.shots.filter((s) => !burned.has(s.id) || (s.kind !== 'ball' && s.kind !== 'block')), attack?.jet && window(time) >= 0 ? burning : [],
      heat === undefined ? 0.45 * ember : Math.max(0.45 * ember, 1 - Math.max(0, heat - time) / 380), jaw, performance.now(), gashSpots, flameOf, attack?.flame ?? 'feu');
    gashes.draw(gashSpots, gash.left, gash.sore, boss.sim.sheet.wound?.openMs ?? 1, performance.now());
    arrows.draw(camera.quaternion);
    boulders.unveil(camera.position, hero.root.position);
    showReticle();
    showQuiver();
    showWheel();
    const shown = $('zones').checked ? burning : [];
    zones.forEach((mesh, i) => {
      const d = shown[i];
      mesh.visible = Boolean(d);
      if (!d) return;
      mesh.position.set(d.x, 0.05, d.z);
      mesh.scale.setScalar(d.r);
      mesh.material.color.set(window(time) >= 0 ? 0xff3a1c : 0xff9a3c);
    });
    sound.listen({ x: hero.pos.x, z: hero.pos.z }, view.now.yaw);
    const toBoss = boss.pos.clone().sub(hero.pos);
    if (flying()) toBoss.multiplyScalar(0.6); // en vol, il est déjà plus haut dans l'image
    // Vue fixe : elle se décale vers le monstre, mais jamais au point de perdre le chasseur.
    if (touch.on && touch.track && !touch.aiming && !halted && !over && hero.h.action !== 'dead') // de près, il occupe tout l'écran : elle bouge moins
      view.track(Math.atan2(toBoss.z, toBoss.x), 0.1 + Math.atan2(boss.sim.size, toBoss.length()), ms);
    const lean = free() ? null : toBoss.clone().multiplyScalar(0.55).clampLength(0, view.now.view / 5);
    if ((hero.h.action === 'duel' && boss.sim.duel && boss.strain.lengthSq() > 0) || duelLeft > 0) { // de côté, tout près : on voit la lame et la gueule
      const { reach, behind } = boss.grip;
      const k = behind[duelSide > 0 ? 0 : 1];
      const [ux, uz] = [Math.sin(boss.sim.facing), Math.cos(boss.sim.facing)];
      const at = new THREE.Vector3(boss.sim.x + ux * (reach + 0.1), 1.05, boss.sim.y + uz * (reach + 0.1));
      view.stage({ at, yaw: Math.atan2(ux * k - uz * duelSide, uz * k + ux * duelSide), tilt: 7, view: duelView(boss.sim.size) });
    } else view.stage(null);
    view.mounted = riding(hero.h);
    view.follow(hero.seen, lean, ms, canvas.width / canvas.height);
    const chest = hero.seen.clone().setY(1.4);
    const line = new THREE.Line3(camera.position, chest);
    view.clear(free() && !over && hero.h.action !== 'duel' && targets().balls.some((b) => { const at = new THREE.Vector3(b.x, b.h, b.y); return line.closestPointToPoint(at, true, new THREE.Vector3()).distanceTo(at) < 0.9 * b.r; }), ms);
    const spot = project(boss.foe.model.scene.position);
    // Hors de l'image : un repère au bord, de son côté (en bas : derrière lui), rouge dès qu'il attaque.
    const threat = $('threat');
    threat.hidden = (Math.abs(spot.x) <= 1 && spot.y !== -9) || over === 'won' || hero.h.action === 'duel';
    if (!threat.hidden) {
      const way = angleDiff(Math.atan2(toBoss.z, toBoss.x), view.ahead);
      Object.assign(threat.style, { left: `${50 + 36 * Math.sin(way)}%`, top: `${50 - 27 * Math.cos(way)}%`, transform: `translate(-50%, -50%) rotate(${way}rad)` });
      threat.className = attack ? 'now' : '';
    }
    sight.visible = (touch.on || held()) && hero.weapon !== BOW && hero.h.action !== 'dead';
    const way = touch.on ? sent.aim : view.ahead;
    sight.rotation.y = -way;
    sight.position.set(Math.cos(way), 0, Math.sin(way)).multiplyScalar(2).add(hero.seen).setY(0.09);
    hero.veil(camera.position.distanceTo(hero.seen.clone().setY(1.3)) < 1.7);
    decors.use($<HTMLInputElement>('decor').checked ? boss.foe.sheet.id : '');
    moveSun(sun, focus);
    if (shake > 0 && !paused) camera.position.y += Math.sin(shake / 18) * shake / 1200; // secousse à l'impact
    camera.position.add(impacts.kick);
    scene.background = new THREE.Color(flash > 0 ? 0x5a1a14 : 0x1b1714);
    effects.draw(camera);
    volumes.draw();
    trails.draw(camera);
    shocks.draw(stopped ? 0 : ms);
    const fx = ambiance.frame(stopped ? 0 : ms, { camera, hero: hero.seen, boss: boss.pos, actors: Object.values(actors).map((a) => a.foe.model.scene),
      rage: boss.sim.rage, heat: hero.heat, heatColor: LEVEL_COLORS[hero.heat] });
    pixels.render(scene, camera, $('outline').checked, fx);
    const last = opening();
    $('clock').textContent = attack ? `${Math.round(time)} ms · ${window(time) >= 0 ? 'ça touche' : time < last ? 'préparation' : 'récupération : frappe !'}` : '';
    $('time').value = String(attack ? Math.round((time / attack.total) * 1000) : 0);
    $('score').textContent = `Touché ${hits} · Bloqué ${blocks} · Évité ${dodges} · ${FEATS[hero.weapon.id]} ${feats}${flash > 0 ? ' · TOUCHÉ !' : ''}`;
  }

  // Chaque pixel du jeu couvre un nombre entier de pixels d'écran : ils restent tous carrés et égaux.
  const resize = () => {
    const [w, h] = [$('stage').clientWidth * devicePixelRatio, $('stage').clientHeight * devicePixelRatio];
    const zoom = Math.max(1, Math.round(h / ((Number($('res').value) * 2) / 3)));
    const [columns, rows] = [w, h].map((v) => Math.max(1, Math.ceil(v / zoom)));
    pixels.resize(columns, rows);
    Object.assign(canvas.style, { width: `${(columns * zoom) / devicePixelRatio}px`, height: `${(rows * zoom) / devicePixelRatio}px` });
  };
  $('res').onchange = resize;
  const punch = (on: boolean) => { impacts.on = on; $<HTMLInputElement>('punch').checked = on; };
  $('punch').onchange = () => punch($('punch').checked);
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyB' || e.repeat || (e.target instanceof HTMLInputElement && e.target.type === 'text')) return;
    punch(!impacts.on);
    popup(impacts.on ? 'impact : oui' : 'impact : non', hero.pos.clone().setY(3.4), '');
  });
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyH' || e.repeat || (e.target instanceof HTMLInputElement && e.target.type === 'text')) return;
    $<HTMLInputElement>('decor').checked = !$<HTMLInputElement>('decor').checked;
    popup($<HTMLInputElement>('decor').checked ? 'décors : oui' : 'décors : non', hero.pos.clone().setY(3.4), '');
  });
  const mood = (on: boolean) => { ambiance.use(on); $<HTMLInputElement>('mood').checked = on; };
  $('mood').onchange = () => mood($('mood').checked);
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyV' || e.repeat || (e.target instanceof HTMLInputElement && e.target.type === 'text')) return;
    if (strolling) { // au bourg : le soir, le jour, ou l'image d'origine
      const next = (bourg!.ambiance.mode + 2) % 3;
      bourg!.ambiance.use(next);
      const said = `Ambiance du bourg : ${TOWN_MODES[next].toLowerCase()}`;
      bourg!.news = said;
      setTimeout(() => { if (bourg!.news === said) bourg!.news = ''; }, 2500);
      return;
    }
    mood(!ambiance.on);
    popup(ambiance.on ? 'ambiance : oui' : 'ambiance : non', hero.pos.clone().setY(3.4), '');
  });
  punch(true); // allumés d'office ; V, B et H les coupent (docs/GRAPHISMES.md)
  mood(true);
  addEventListener('resize', resize);
  resize();
  pick(satchel.weapon);
  ahead(chosen('foe'));
  const account = mountAccount($('account'), vault, () => {
    if (vault.name) $('pseudo').value = vault.name;
    link?.send({ t: 'choose', ...satchel.look() });
    satchel.show();
    showProgress();
  });
  vault.onchange = () => { satchel.show(); account(); showProgress(); };
  if (vault.name) $('pseudo').value = vault.name;
  void vault.refresh().then(() => { if (renew(vault)) vault.onchange(); }); // d'abord le serveur : le panneau du jour y est peut-être déjà

  let last = performance.now();
  let rest = 0;
  let shown = 0;
  let since = last;
  let slow = 0; // demi-secondes d'affilée sous 32 images/s
  /** Une image : les pas des règles dus, puis le dessin. */
  function advance(ms: number): void {
    if (freeze > 0) freeze -= ms;
    else rest += Math.min(100, ms) * Number($('speed').value);
    for (; rest >= TICK; rest -= TICK) step(TICK);
    draw(ms);
  }
  const frame = (now: number) => {
    const ms = now - last;
    last = now;
    shown++;
    if (now - since > 500) {
      const rate = (shown * 1000) / (now - since);
      $('fps').textContent = `${Math.round(rate)} images/s`;
      slow = touch.on && !halted && !stopped && !document.hidden && rate < 32 ? slow + 1 : 0;
      if (slow >= 5 && $<HTMLSelectElement>('res').selectedIndex > 0) { // un téléphone qui peine : de plus gros pixels, plutôt que des saccades
        $<HTMLSelectElement>('res').selectedIndex--;
        slow = 0;
        resize();
      }
      shown = 0;
      since = now;
    }
    if (!$('menu').hidden && $('preview').clientWidth) preview.draw(satchel.look(true), ms);
    if (strolling && !stopped) stroll(ms);
    else if (!stopped && (!halted || joined())) advance(ms);
    else draw(ms);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  showProgress();
  $('stroll').disabled = $('train').disabled = $('tutorial').disabled = $('create').disabled = $('join').disabled = false;
  const invited = new URLSearchParams(location.search).get('salon');
  if (offBourg) delete $('menu').dataset.lieu;
  $('title').textContent = offBourg ? 'Boss coop' : 'Menu';
  if (invited) {
    $('code').value = invited;
    turnTo('salon');
    if ($('pseudo').value) enterRoom(invited);
    else {
      if (!offBourg) enterTown();
      showStroll();
      $('error').textContent = `Tu es invité dans le salon ${invited.slice(0, 4).toUpperCase()} : écris ton nom, puis « Rejoindre ».`;
      $('pseudo').focus();
    }
  }

  const { taught, xp, bag, made } = vault.save;
  if (!invited && !vault.name && !taught.length && !xp && !made.length && !Object.keys(bag).length) askLesson('debut');
  else if (!invited && !offBourg) { // le bourg est l'accueil du jeu
    enterTown();
    closeMenu();
    addEventListener('pointerup', () => { if (touch.on) void goWide(); }, { once: true }); // le plein écran demande un geste
  }

  // Pour les captures et les mesures automatiques.
  const attackNamed = (id: string) => boss.foe.attacks.find((a) => a.id === id)!;
  Object.assign(globalThis, { maquette3d: {
    view, advance: (ms: number) => { stopped = false; advance(ms); stopped = true; },
    teach, get course() { return course; }, stage,
    step, keys, choose, pick, summon, struck, sound, tallied: () => tally, get tally() { return tally; },
    get hero() { return hero; },
    get bourg() { return strolling ? bourg : null; },
    get lasted() { return lasted; }, get gather() { return gather; }, meatNear,
    kill() { boss.sim.hp = 1; },
    get allies() { return [...allies.list.values()].map((a) => ({ id: a.id, weaponId: a.weaponId, look: a.look, x: a.hero.pos.x, z: a.hero.pos.z, action: a.hero.h.action, shell: a.hero.h.shell, move: a.hero.h.move, fury: a.hero.h.fury, hp: a.hero.h.hp, down: a.down, lift: a.lift, seen: a.seen })); },
    get riders() { return [...allies.list.values()].map(({ hero: { h, horse } }) => ({ stage: h.steed?.stage, seen: Boolean(horse?.root.visible) })); },
    get sim() { return boss.sim; },
    get link() { return link; },
    play(input: Partial<SlayerInput> | null) { script = input; },
    stop() { stopped = true; $('menu').hidden = true; },
    begin: (id: string) => begin(attackNamed(id)),
    strikeMe: () => hurt({ damage: 30 }, true), actorGrip: () => boss.grip,
    show(id: string, ms: number) { begin(attackNamed(id)); boss.sim.time = time = ms; boss.sim.facing += twist(boss.sim); paused = true; },
    place(hx: number, hz: number, bx: number, bz: number, facing: number) { pushes = []; hero.pos.set(hx, 0, hz); hero.reset(); Object.assign(boss.sim, { x: bx, y: bz, facing, shots: [], pivot: null }); boss.pos.set(bx, 0, bz); },
    boss: () => boss.pos,
    actor: () => boss.foe.model.scene,
    /** Où est le chasseur dans l'image (0 à 1), et combien de pixels du jeu fait un mètre à sa distance. */
    onScreen() {
      const middle = hero.pos.clone().setY(1.3);
      const p = project(middle);
      const depth = middle.applyMatrix4(camera.matrixWorldInverse).z;
      return { x: (p.x + 1) / 2, y: (1 - p.y) / 2, scale: canvas.height / (2 * -depth * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) };
    },
    parts() { boss.place(size()); boss.foe.model.scene.updateMatrixWorld(true); return boss.foe.parts(boss.foe.model.scene, size(), boss.broken).map((p) => ({ ...p, factor: p.factor * woundFactor(boss.sim.wounds, p.name, boss.sim.sheet.wound) })); },
    effects, volumes, impacts, get freeze() { return freeze; }, trails, targets, arrows, bowSight, get bag() { return vault.save.bag; }, vault,
    /** Essaie une armure sans la fabriquer, jusqu'au prochain choix. */
    equip(worn: Partial<Worn>) { hero.kit = kitOf({ ...LEATHER, ...worn }); hero.h.kit = hero.kit; }, get debris() { return debris; },
    state: () => ({ halted, ailing: boss.sim.ailing, hp: boss.sim.hp, lives, over, active: attack && beats(attack), shoots: Boolean(attack?.shoots), shots: boss.sim.shots.map((s) => ({ ...s, now: shotAt(s), planted: planted(s) })), gaze: attack?.gaze?.at, stone: hero.h.stone, stun: boss.sim.stagger.left, stuns: boss.sim.stagger.stuns, gauge: gauge(boss.sim.stagger, boss.sim.rules), wear: { ...boss.sim.wear }, shown: [...boss.shown], burned: [...burned], total: attack?.total, pause: attack?.id === 'fury' || boss.sim.keep ? pauseOf(boss.sim) : 0, rage: boss.sim.rage, hero: hero.h.hp, action: hero.h.action, attack: attack?.id, time, touched: [...touched], hits, dodges, blocks, feats, cooldown: boss.sim.cooldown, phase: slayerPhase(hero.h), level }),
  } });
}

start().catch((e: unknown) => {
  $('fight').textContent = $('title').textContent = 'Indisponible';
  $('error').textContent = `La scène 3D n’a pas pu démarrer : ${e instanceof Error ? e.message : String(e)}`;
  console.error(e);
});
