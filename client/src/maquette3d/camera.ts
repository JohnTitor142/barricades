// La caméra : la souris la fait tourner librement autour du chasseur, du dessus jusqu'à regarder vers le ciel.
// Tous ses mouvements sont amortis. Vue basse : elle glisserait sous le sol, alors elle se rapproche du chasseur.
import * as THREE from 'three';
import { angleDiff } from '../../../shared/src/math.ts';

const TILT = { min: -62, max: 78 }; // degrés : 78 presque à la verticale, 0 à l'horizontale, négatif vers le ciel
const VIEW = 20; // largeur de sol visible à hauteur du chasseur (m) : fixe et proche, pour que les monstres paraissent énormes
const WIDE = 42; // « Vue fixe, la souris vise » : le curseur doit pouvoir désigner un monstre au loin
const TURN = 0.0028; // radians par pixel de souris
const SOFT = { turn: 45, follow: 80, lean: 260, zoom: 120, track: 240, stage: 110 }; // temps d'amorti (ms)
const FOV = 45;
const HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const PIVOT = 2.2; // elle tourne autour d'un point au-dessus de sa tête (m)
const FLOOR = 0.5; // jamais plus bas que ça
const RAISE = 0.13; // le chasseur est un peu sous le milieu de l'image : on voit devant lui
const ease = (ms: number, soft: number) => 1 - Math.exp(-ms / soft);

export class View {
  readonly camera = new THREE.PerspectiveCamera(FOV, 1.5, 0.25, 1100);
  /** Autour de quoi calculer les ombres. */
  readonly focus = new THREE.Vector3();
  readonly goal = { yaw: 0, tilt: 14, view: VIEW };
  readonly now = { ...this.goal };
  private readonly anchor = new THREE.Vector3(); // le chasseur, suivi en douceur
  private readonly lean = new THREE.Vector3(); // vue fixe : décalage vers le monstre

  private shot: { at: THREE.Vector3; yaw: number; tilt: number; view: number } | null = null; // plan imposé, le temps d'un duel
  private back = 0; // ms de retour en douceur après lui
  private height = PIVOT;
  private raise = RAISE;
  /** Impose un plan (`at` : au milieu de l'image, `view` comme goal.view) ; null rend la main, là où le joueur regardait. */
  stage(shot: { at: THREE.Vector3; yaw: number; tilt: number; view: number } | null): void {
    if (Boolean(shot) !== Boolean(this.shot)) { // par le plus court chemin
      const to = shot ? shot.yaw : this.goal.yaw;
      this.now.yaw = to - angleDiff(to, this.now.yaw);
      if (!shot) this.back = 450;
    }
    this.shot = shot;
  }

  look(dx: number, dy: number, speed: number): void {
    const cap = (v: number) => Math.max(-300, Math.min(300, v)); // certains navigateurs envoient parfois un saut absurde
    this.goal.yaw -= cap(dx) * TURN * speed;
    this.goal.tilt = Math.max(TILT.min, Math.min(TILT.max, this.goal.tilt + THREE.MathUtils.radToDeg(cap(dy) * TURN * speed) * 0.7));
  }
  /** La souris vise au lieu de tourner la vue : il faut voir plus large. */
  widen(wide: boolean): void { this.goal.view = wide ? WIDE : VIEW; }
  /** Au doigt : se remet en douceur face à cet angle (de shared/), à `slack` radians près. */
  track(angle: number, slack: number, ms: number): void {
    const off = angleDiff(angle, this.ahead);
    this.goal.yaw -= Math.sign(off) * Math.max(0, Math.abs(off) - slack) * ease(ms, SOFT.track);
  }
  /** Droit devant, en angle de shared/. */
  get ahead(): number { return Math.atan2(-Math.cos(this.goal.yaw), -Math.sin(this.goal.yaw)); }
  /** Regarder vers un point, en angle de shared/. */
  face(angle: number): void { this.goal.yaw = this.now.yaw = Math.atan2(-Math.cos(angle), -Math.sin(angle)); }

  /** lean : décalage voulu vers le monstre (vue fixe), ou null. */
  follow(hero: THREE.Vector3, lean: THREE.Vector3 | null, ms: number, aspect: number): void {
    const { now, camera, focus, anchor, shot } = this;
    const goal = shot ? { ...shot, yaw: now.yaw + angleDiff(shot.yaw, now.yaw) } : this.goal;
    this.back = Math.max(0, this.back - ms);
    const slow = shot ? SOFT.stage : SOFT.turn + (SOFT.stage - SOFT.turn) * (this.back / 450);
    now.yaw += (goal.yaw - now.yaw) * ease(ms, slow);
    now.tilt += (goal.tilt - now.tilt) * ease(ms, slow);
    now.view += (goal.view - now.view) * ease(ms, SOFT.zoom);
    this.height += ((shot ? shot.at.y : PIVOT) - this.height) * ease(ms, SOFT.stage);
    this.raise += ((shot ? 0 : RAISE) - this.raise) * ease(ms, SOFT.stage);
    const at = shot ? shot.at.clone().setY(0) : hero;
    if (anchor.distanceTo(at) > 25) anchor.copy(at); // nouveau combat
    anchor.lerp(at, ease(ms, shot ? SOFT.stage : SOFT.follow));
    this.lean.lerp(lean ?? new THREE.Vector3(), lean ? ease(ms, SOFT.lean) : 1);

    const tilt = THREE.MathUtils.degToRad(now.tilt);
    const back = new THREE.Vector3(Math.sin(now.yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(now.yaw) * Math.cos(tilt));
    const right = new THREE.Vector3(Math.cos(now.yaw), 0, -Math.sin(now.yaw));
    const up = back.clone().cross(right);
    const raise = lean ? 0 : this.raise;
    const climb = back.y + raise * up.y; // hauteur gagnée par mètre de recul
    const distance = Math.min(now.view / 3 / HALF, climb < 0 ? (this.height - FLOOR) / -climb : Infinity);
    camera.position.copy(anchor).add(this.lean).setY(this.height).addScaledVector(back, distance).addScaledVector(up, distance * raise);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, back));
    camera.updateMatrixWorld();
    focus.set(-Math.sin(now.yaw), 0, -Math.cos(now.yaw)).multiplyScalar(lean ? 0 : 14).add(anchor).add(this.lean);
  }
}
