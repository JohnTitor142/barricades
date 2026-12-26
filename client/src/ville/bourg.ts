// Le bourg, pour la page de visite (ville.html) comme pour le jeu : sa scène, ses habitants, le chasseur qui s'y promène, la caméra et les étiquettes.
// Le chasseur est une COPIE de celui du combat : rien de ce qui se passe ici ne touche au combat.
import * as THREE from 'three';
import { Ambiance } from './ambiance.ts';
import { BOURG } from '../../../shared/src/content/bourg.ts';
import { STEED } from '../../../shared/src/content/steed.ts';
import { SLAYER } from '../../../shared/src/content/weapon.ts';
import { riding, stepSteed, whistle } from '../../../shared/src/slayer.ts';
import { steer } from '../../../shared/src/steed.ts';
import { type Walk, packWalk } from '../../../shared/src/protocol.ts';
import { type Place, type Station, atGate, arrival, buried, floorAt, spawn, stand, stationNear, walkIn } from '../../../shared/src/ville.ts';
import { type Look, keyOf } from '../maquette3d/armes.ts';
import { View } from '../maquette3d/camera.ts';
import type { Chasseur } from '../maquette3d/chasseur.ts';
import { addLights, between, buildHorizon, type createPixelRenderer, moveSun } from '../maquette3d/scene.ts';
import { type Dress, type Dressed, Mates } from './compagnons.ts';
import { buildTown } from './decor.ts';
import { Folk } from './pnj.ts';

const START_VIEW = 34;
const CSS = `
  .town { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
  .town > :first-child > * { position: absolute; left: 0; top: 0; white-space: nowrap; }
  .town .label { padding: 3px 9px; background: #15120fd9; border: 1px solid #8a7452; border-radius: 4px; color: #f1cf7a; font-weight: 600; font-size: 14px; }
  .town .bubble { padding: 4px 11px; background: #f3ead4; color: #2a1f16; border-radius: 10px; font-size: 14px; box-shadow: 0 1px 3px #0008; z-index: 1; }
  .town .mate { font-weight: 700; font-size: 15px; text-shadow: 0 1px 2px #000, 0 0 4px #000, 0 0 4px #000; z-index: 2; }
  .town-me { display: none; position: absolute; left: -8px; top: -8px; width: 12px; height: 12px; border: 2px solid #fff; border-radius: 50%; background: #e0401a; } .town.plan .town-me { display: block; }
  .town-where { position: absolute; left: max(16px, env(safe-area-inset-left)); top: 14px; max-width: calc(100vw - 230px); font-size: 13px; line-height: 1.45; text-shadow: 0 1px 2px #000, 0 0 4px #000; }
  .town-where b { display: block; font-size: 18px; } .town-where span { display: block; }
  .town-plan { position: absolute; right: 16px; top: 14px; min-height: 40px; pointer-events: auto; background: #2a241e; color: inherit; border: 1px solid #6b5a45; border-radius: 4px; padding: 6px 12px; font: inherit; cursor: pointer; }
  .town .town-horse { top: 62px; } .town.plan .town-horse { display: none; }
  body.touch.town-open .town-where { left: calc(var(--l, 10px) + 60px); }
  body.touch.town-open .town-plan { right: var(--r, 10px); }
  .town-card { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); max-width: calc(100vw - 32px); box-sizing: border-box; display: flex; align-items: center; gap: 18px; padding: 8px 12px 8px 16px; background: #1e1913e6; border: 1px solid #c9a568; border-radius: 6px; } /* basse : elle ne doit pas cacher le chasseur */
  .town-card b { display: block; color: #f1cf7a; font-size: 17px; } .town-card span { display: block; font-size: 14px; }
  .town-card button { pointer-events: auto; flex: none; min-height: 42px; padding: 6px 16px; background: #6b4a1e; color: #fff3d6; border: 1px solid #f1cf7a; border-radius: 4px; font: inherit; font-weight: 600; cursor: pointer; }
  .town-news { position: absolute; left: 50%; top: 14%; transform: translateX(-50%); padding: 7px 18px; background: #15120fd9; border-radius: 6px; color: #f1cf7a; font-size: 20px; font-weight: 700; text-align: center; }
  @media (max-height: 560px) { .town-card { bottom: 8px; max-width: 56vw; gap: 10px; } .town-news { font-size: 16px; } }`;

/** Ce qu'une station propose : son texte, et un bouton (touche F) si elle sert déjà. */
export interface Offer { text: string; act?: string }
interface Wires {
  dress: Dress;
  offer: (station: Station) => Offer;
  act: (station: Station) => void;
  planned: (on: boolean) => void; // le plan vient de s'ouvrir ou de se fermer
}
type Pixels = ReturnType<typeof createPixelRenderer>;

export class Bourg {
  readonly scene = new THREE.Scene();
  readonly view = new View();
  readonly folk: Folk[];
  readonly mates: Mates;
  place: Place = arrival(BOURG);
  near: Station | null = null;
  plan = false;
  readonly ambiance: Ambiance;
  /** Lignes sous le nom du lieu, et annonce au milieu de l'écran. */
  note = '';
  news = '';
  /** Il attend les autres au portail. S'éloigner annule. */
  ready = false;
  private was = this.place;
  private climb = this.place.y; // hauteur de la caméra, amortie
  private over = 0; // degrés : de combien elle s'élève pour voir par-dessus un toit
  hiddenNow = false; // un toit le cache encore (pour tools/ville.mjs)
  private reach = 30; // m, de la caméra au chasseur
  private pull = 1; // 1 : à sa distance normale ; moins : un mur la rapproche
  private me!: Dressed;
  private look = '';
  private going = { mx: 0, my: 0, sprint: false };
  private readonly point = new THREE.Vector3();
  private readonly above = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300);
  private readonly sun: THREE.DirectionalLight;
  private readonly labels: { el: HTMLElement; wide: number; station: Station; at: THREE.Vector3 }[];
  private readonly box: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly wires: Wires;

  constructor(box: HTMLElement, canvas: HTMLCanvasElement, look: Look, wires: Wires) {
    this.box = box;
    this.canvas = canvas;
    this.wires = wires;
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.append(style);
    box.className = 'town';
    box.innerHTML = '<div></div><div class="town-me"></div><div class="town-where"><b></b><span></span></div><button class="town-plan" type="button" tabindex="-1">Voir le plan</button><button class="town-plan town-horse" type="button" tabindex="-1">Cheval</button><div class="town-news" role="status" hidden></div><div class="town-card" hidden><div><b></b><span></span></div><button type="button" tabindex="-1"></button></div>';
    this.find('.town-plan').onclick = () => this.showPlan(!this.plan);
    this.find('.town-horse').onclick = () => this.call();
    this.find('.town-card button').onclick = () => this.act();

    buildHorizon(this.scene);
    for (const o of this.scene.children) if (o instanceof THREE.Mesh && o.geometry instanceof THREE.RingGeometry) o.position.y = -3; // la plaine de l'arène couvrirait la rivière au loin
    this.sun = addLights(this.scene);
    buildTown(this.scene, BOURG);
    this.ambiance = new Ambiance(this.scene); // avant les habitants : il relève les lueurs du décor
    this.ambiance.use(2);
    const texts = box.firstElementChild as HTMLElement;
    this.folk = BOURG.people.map((p) => new Folk(p, this.scene, texts));
    this.mates = new Mates(this.scene, texts, wires.dress);
    this.labels = BOURG.stations.map((s) => {
      const el = document.createElement('div');
      el.className = 'label';
      el.textContent = s.name;
      texts.append(el);
      return { el, wide: 0, station: s, at: new THREE.Vector3(s.at[0], s.at[2] + 3.4, s.at[1]) };
    });
    this.above.up.set(0, 0, -1);
    this.view.goal.view = this.view.now.view = START_VIEW;
    this.wear(look);
    this.appear(false);
  }
  private find(what: string): HTMLElement { return this.box.querySelector<HTMLElement>(what)!; }
  get hero(): Chasseur { return this.me.hero; }
  private get body(): THREE.Object3D { return this.me.root; }

  /** Son arme et son armure ; ne refait rien si elles n'ont pas changé. */
  wear(look: Look): void {
    if (keyOf(look) === this.look) return;
    const before = this.me as Dressed | undefined;
    this.look = keyOf(look);
    this.me = this.wires.dress(look, true);
    if (before) {
      this.scene.remove(before.root);
      before.hero.unhorse();
      this.hero.pos.copy(before.hero.pos);
      this.hero.was.copy(before.hero.pos);
      Object.assign(this.hero, { facing: before.hero.facing });
      const { facing, x, y, action, t, steed } = before.hero.h;
      Object.assign(this.hero.h, { facing, x, y, action, t, steed });
    }
    this.scene.add(this.body);
  }
  /** Le pose à l'arrivée du bourg, ou devant le portail ; n : sa place dans l'équipe. */
  appear(back: boolean, n = 0): void {
    const at = spawn(BOURG, back, n);
    this.go(at.x, at.z, at.y);
    const turn = back ? THREE.MathUtils.degToRad(60) : 0; // de retour : vers le comptoir, le portail sur le côté (devant ou derrière, il cacherait le chasseur)
    this.view.goal.yaw = this.view.now.yaw = turn;
    this.hero.h.facing = this.view.ahead;
    this.hero.facing = Math.PI / 2 - this.view.ahead;
    this.ready = false;
    Object.assign(this.hero.h, { action: 'idle', t: 0, steed: null });
    this.hero.unhorse();
  }
  go(x: number, z: number, y: number): void {
    this.place = this.was = { ...this.place, x, z, y };
    this.hero.pos.set(x, 0, z);
    this.hero.was.copy(this.hero.pos);
    this.climb = y;
  }
  /** Ce que les autres doivent savoir de moi. */
  walk(): Walk { const { mx, my, sprint } = this.going; const { h } = this.hero; return packWalk(this.place, h.facing, mx, my, sprint, this.ready, h.action === 'mount' ? h.t : 0, h.steed); }
  act(): void { if (this.near && !this.plan && this.wires.offer(this.near).act) this.wires.act(this.near); }
  /** Appelle son cheval, ou en descend. Là où la place manque derrière lui, le cheval surgit de plus près. */
  call(): void {
    if (this.plan) return;
    const { place, view: { ahead } } = this;
    const [c, s] = [Math.cos(ahead), Math.sin(ahead)];
    let from = 0;
    for (let y = place.y; from < STEED.from; from += 0.5) {
      const spot = stand(BOURG, place.x - c * (from + 0.5), place.z - s * (from + 0.5), y);
      if (!spot) break;
      ({ y } = spot);
    }
    const aside = [STEED.aside, -STEED.aside].find((a) => stand(BOURG, place.x - s * a, place.z + c * a, place.y)) ?? 0.2;
    whistle(this.hero.h, ahead, Math.max(3, from), aside);
  }
  showPlan(on: boolean): void {
    if (on === this.plan) return;
    this.plan = on;
    this.box.classList.toggle('plan', on);
    this.find('.town-plan').textContent = on ? 'Revenir au jeu' : 'Voir le plan';
    this.wires.planned(on);
  }

  /** Un pas de 1/60 s. x, y : la direction voulue, à l'écran. */
  step(x: number, y: number, sprint: boolean): void {
    const { hero } = this;
    const len = Math.hypot(x, y);
    const yaw = this.plan ? 0 : this.view.goal.yaw;
    const [mx, my] = len ? [(x * Math.cos(yaw) + y * Math.sin(yaw)) / len, (y * Math.cos(yaw) - x * Math.sin(yaw)) / len] : [0, 0];
    const { h } = hero;
    Object.assign(h, { x: this.place.x, y: this.place.z });
    stepSteed(h);
    const on = riding(h);
    if (on) steer(h.steed!, mx, my, sprint);
    const speed = (on ? h.steed!.speed : sprint ? SLAYER.sprint : SLAYER.run) / 60;
    const [dx, dz] = on ? [Math.cos(h.steed!.facing) * speed, Math.sin(h.steed!.facing) * speed] : h.action === 'mount' ? [h.x - this.place.x, h.y - this.place.z] : [mx * speed, my * speed];
    this.was = this.place;
    hero.was.copy(hero.pos);
    this.place = walkIn(BOURG, this.place, dx, dz);
    const { place, was } = this;
    hero.pos.set(place.x, 0, place.z);
    const moved = Math.hypot(place.x - was.x, place.z - was.z);
    Object.assign(h, { x: place.x, y: place.z });
    if (on) Object.assign(h.steed!, { x: place.x, y: place.z, speed: Math.min(h.steed!.speed, moved * 60 + 1) }); // un mur l'arrête
    if (on) h.facing = h.steed!.facing;
    else if (len) h.facing = Math.atan2(my, mx);
    const stuck = moved < speed * 0.1; // contre un mur, il ne court pas sur place
    this.going = stuck ? { mx: 0, my: 0, sprint: false } : { mx, my, sprint };
    hero.mimic(this.going.mx, this.going.my, sprint);
    this.me.steps();
    this.mates.step();
    this.near = stationNear(BOURG, place);
    if (this.ready && !atGate(BOURG, place.x, place.z, place.y)) this.ready = false;
  }

  /** Place le chasseur et la caméra. */
  aim(ms: number): void {
    const { hero, place, was, view, canvas, point } = this;
    hero.place();
    const lift = was.y + (place.y - was.y) * between.k;
    hero.lift(lift, this.plan ? 2.4 : 1, (x, z, y) => floorAt(BOURG, x, z, y)?.y ?? null);
    this.climb += (lift - this.climb) * (1 - Math.exp(-ms / 110));
    const aspect = canvas.width / canvas.height;
    const flat = point.copy(hero.seen).setY(0);
    view.follow(flat, null, ms, aspect);
    const { camera } = view;
    camera.position.y += this.climb;
    // Un mur entre lui et la caméra : elle passe devant.
    const eye = new THREE.Vector3(hero.seen.x, this.climb + 2.4, hero.seen.z);
    const way = camera.position.clone().sub(eye);
    const far = way.length();
    /** Distance libre dans cette direction, avant un mur ou le sol ; `low` : vue depuis ses genoux, pour que tout son corps soit visible. */
    const clear = (dir: THREE.Vector3, low = 0): number => {
      const hidden = (d: number) => { const p = point.copy(eye).addScaledVector(dir, d / far); p.y -= low * (1 - d / far); return buried(BOURG, p.x, p.z, p.y); };
      let free = 0.4;
      while (free < far && !hidden(free)) free += 0.4;
      if (free >= far) return far;
      let [a, b] = [free - 0.4, free]; // précise l'endroit du mur : sans ça, la vue tremblerait par pas de 40 cm
      for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (hidden(m)) b = m; else a = m; }
      return Math.max(0, a - 0.4);
    };
    const right = new THREE.Vector3(Math.cos(view.now.yaw), 0, -Math.sin(view.now.yaw));
    const lifted = (deg: number) => way.clone().applyAxisAngle(right, -THREE.MathUtils.degToRad(deg));
    // Une maison derrière lui : la vue s'élève d'abord au-dessus du toit ; elle ne se rapproche que si ça ne suffit pas.
    const room = Math.max(0, 78 - view.now.tilt);
    const tries = view.goal.tilt < 5 ? [0] : [0, 10, 20, 30, 40, 50].filter((x) => x <= room);
    const best = tries.find((x) => clear(lifted(x), 1.8) >= far * 0.95) ?? tries.map((x) => [x, clear(lifted(x), 1.8)]).reduce((a, b) => (b[1] > a[1] + 1 ? b : a))[0];
    this.hiddenNow = clear(lifted(this.over), 1.8) < far * 0.95;
    this.over += (best - this.over) * (1 - Math.exp(-ms / 260));
    const now = lifted(this.over);
    const goal = Math.max(0.08, Math.min(clear(now), Math.abs(best - this.over) < 2 ? clear(now, 1.8) : far) / far);
    this.pull += goal < this.pull ? (goal - this.pull) * (1 - Math.exp(-ms / 60)) : (goal - this.pull) * (1 - Math.exp(-ms / 300)); // elle avance vite, recule en douceur
    camera.position.copy(eye).addScaledVector(now, this.pull);
    camera.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(right, -THREE.MathUtils.degToRad(this.over)));
    camera.updateMatrixWorld();
    this.reach = far * this.pull;
  }

  draw(ms: number, pixels: Pixels, outline = true): void {
    this.aim(ms);
    const { hero, plan, view, canvas, scene, sun, above, folk, point, place } = this;
    const { camera } = view;
    const aspect = canvas.width / canvas.height;
    hero.veil(!plan && this.reach < 3);
    moveSun(sun, view.focus);
    sun.castShadow = true;
    if (plan) {
      const half = Math.max(62, 72 / aspect);
      Object.assign(above, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
      above.position.set(0, 120, 0);
      above.lookAt(0, 0, 0);
      above.updateProjectionMatrix();
      above.updateMatrixWorld();
      moveSun(sun, new THREE.Vector3());
      sun.castShadow = false; // l'ombre ne couvre pas tout le plan
    }
    const eyeing = plan ? above : camera;
    const taken: { x: number; y: number; w: number }[] = []; // ce qui est déjà écrit à l'écran : le reste s'efface plutôt que de le couvrir
    this.mates.draw(eyeing, hero.seen, plan ? 2.4 : 1, taken);
    for (const f of [...folk].sort((a, b) => a.root.position.distanceToSquared(hero.seen) - b.root.position.distanceToSquared(hero.seen))) f.draw(ms, hero.seen, eyeing, plan, taken);
    const fog = scene.fog;
    if (plan) scene.fog = null;
    const fx = this.ambiance.frame(performance.now(), hero.seen, camera.position);
    const dusk = plan ? this.ambiance.daylight() : null;
    pixels.render(scene, eyeing, outline, plan ? undefined : fx);
    dusk?.();
    scene.fog = fog;

    this.showTexts(plan ? null : this.near);
    for (const label of this.labels) {
      const { el, station, at } = label;
      label.wide ||= el.offsetWidth;
      point.copy(at).project(eyeing);
      const [x, y] = [((point.x + 1) / 2) * innerWidth, ((1 - point.y) / 2) * innerHeight];
      const shown = (plan || station !== this.near) && (plan || station.id === 'quetes' || station.id === 'portail' || Math.hypot(at.x - place.x, at.z - place.z) < 45) && Math.abs(point.z) < 1 && Math.abs(point.x) < 1.05 && Math.abs(point.y) < 1.05
        && !taken.some((t) => Math.abs(t.x - x) < (t.w + label.wide) / 2 + 4 && Math.abs(t.y - y) < 28);
      el.hidden = !shown;
      if (!shown) continue;
      taken.push({ x, y, w: label.wide });
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    }
    point.copy(hero.seen).project(eyeing);
    this.find('.town-me').style.transform = `translate(${((point.x + 1) / 2) * innerWidth}px, ${((1 - point.y) / 2) * innerHeight}px)`;
  }
  private showTexts(near: Station | null): void {
    const write = (what: string, text: string) => { const el = this.find(what); if (el.textContent !== text) el.textContent = text; };
    write('.town-where b', this.place.floor);
    write('.town-where span', this.note);
    write('.town-news', this.news);
    this.find('.town-news').hidden = !this.news;
    this.find('.town-card').hidden = !near;
    if (!near) return;
    const { text, act } = this.wires.offer(near);
    write('.town-card b', near.name);
    write('.town-card span', text);
    write('.town-card button', act ? act[0].toUpperCase() + act.slice(1) : '');
    this.find('.town-card button').hidden = !act;
  }
}
