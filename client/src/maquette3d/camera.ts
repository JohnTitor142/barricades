// La caméra : la souris la fait tourner autour du chasseur, et tous ses mouvements sont amortis.
// L'image est faite de gros pixels. La caméra avance donc de pixel en pixel (le décor ne scintille pas), et le reste du
// mouvement, plus petit qu'un pixel, est rendu en décalant l'image entière : le défilement est continu.
import * as THREE from 'three';

const TILT = { min: 26, max: 70 }; // degrés au-dessus du sol
const VIEW = { min: 32, max: 62 }; // largeur de sol visible (m)
const TURN = 0.0028; // radians par pixel de souris
const SOFT = { turn: 45, follow: 80, lean: 260, zoom: 120 }; // temps d'amorti (ms)
const ease = (ms: number, soft: number) => 1 - Math.exp(-ms / soft);

export class View {
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 160);
  readonly focus = new THREE.Vector3();
  readonly goal = { yaw: 0, tilt: 38, view: 46 };
  readonly now = { yaw: 0, tilt: 38, view: 46 };
  /** Ce qui reste à décaler, en fraction de pixel du jeu : vers la droite, vers le bas. */
  readonly slip = { x: 0, y: 0 };
  private readonly anchor = new THREE.Vector3(); // le chasseur, suivi en douceur
  private readonly lean = new THREE.Vector3(); // vue fixe : décalage vers le monstre

  look(dx: number, dy: number, speed: number): void {
    const cap = (v: number) => Math.max(-300, Math.min(300, v)); // certains navigateurs envoient parfois un saut absurde
    this.goal.yaw -= cap(dx) * TURN * speed;
    this.goal.tilt = Math.max(TILT.min, Math.min(TILT.max, this.goal.tilt + THREE.MathUtils.radToDeg(cap(dy) * TURN * speed) * 0.6));
  }
  zoom(way: number): void { this.goal.view = Math.max(VIEW.min, Math.min(VIEW.max, this.goal.view * 1.1 ** way)); }
  /** Droit devant, en angle de shared/. */
  get ahead(): number { return Math.atan2(-Math.cos(this.goal.yaw), -Math.sin(this.goal.yaw)); }
  /** Regarder vers un point, en angle de shared/. */
  face(angle: number): void { this.goal.yaw = this.now.yaw = Math.atan2(-Math.cos(angle), -Math.sin(angle)); }

  /** lean : décalage voulu vers le monstre (vue fixe), ou null : la vue porte devant le chasseur. pixel : hauteur de l'image, en pixels du jeu. */
  follow(hero: THREE.Vector3, lean: THREE.Vector3 | null, ms: number, size: { width: number; height: number; screen: number }): void {
    const { now, goal, camera, focus, anchor } = this;
    now.yaw += (goal.yaw - now.yaw) * ease(ms, SOFT.turn);
    now.tilt += (goal.tilt - now.tilt) * ease(ms, SOFT.turn);
    now.view += (goal.view - now.view) * ease(ms, SOFT.zoom);
    if (anchor.distanceTo(hero) > 25) anchor.copy(hero); // nouveau combat
    anchor.lerp(hero, ease(ms, SOFT.follow));
    if (lean) focus.copy(this.lean.lerp(lean, ease(ms, SOFT.lean)));
    else focus.set(-Math.sin(now.yaw), 0, -Math.cos(now.yaw)).multiplyScalar(now.view / 6); // rigide : sinon la vue tangue en tournant
    focus.add(anchor).setY(2.2); // marge en haut quand il se dresse

    const tilt = THREE.MathUtils.degToRad(now.tilt);
    const back = new THREE.Vector3(Math.sin(now.yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(now.yaw) * Math.cos(tilt));
    const right = new THREE.Vector3(Math.cos(now.yaw), 0, -Math.sin(now.yaw));
    const up = back.clone().cross(right);
    const pixel = (2 * now.view) / 3 / size.screen; // hauteur visible fixe : un écran large voit plus sur les côtés
    const [x, y] = [focus.dot(right) / pixel, focus.dot(up) / pixel];
    Object.assign(this.slip, { x: Math.round(x) - x, y: y - Math.round(y) });
    camera.position.copy(focus).addScaledVector(right, this.slip.x * pixel).addScaledVector(up, -this.slip.y * pixel).addScaledVector(back, 70);
    const [w, h] = [(size.width * pixel) / 2, (size.height * pixel) / 2];
    Object.assign(camera, { left: -w, right: w, top: h, bottom: -h });
    camera.updateProjectionMatrix();
    camera.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, back));
    camera.updateMatrixWorld();
  }
}
