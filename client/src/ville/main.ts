// Visite du bourg : on y marche avec son chasseur, dans le rendu du jeu. Un plan à valider, pas encore relié aux salons ni aux menus.
import * as THREE from 'three';
import { BOURG } from '../../../shared/src/content/bourg.ts';
import { SLAYER } from '../../../shared/src/content/weapon.ts';
import { GREATSWORD } from '../../../shared/src/content/greatsword.ts';
import { type Place, arrival, buried, stationNear, walkIn } from '../../../shared/src/ville.ts';
import { View } from '../maquette3d/camera.ts';
import { Chasseur } from '../maquette3d/chasseur.ts';
import { addGhost, addLights, between, buildHorizon, createPixelRenderer, loadActors, moveSun } from '../maquette3d/scene.ts';
import { Tactile } from '../maquette3d/tactile.ts';
import { buildTown } from './decor.ts';
import { Folk } from './pnj.ts';

const $ = (id: string) => document.getElementById(id)!;
const TICK = 1000 / 60;
const canvas = $('view') as HTMLCanvasElement;
const START_VIEW = 34;

async function visit(): Promise<void> {
  const { hunters } = await loadActors();
  const scene = new THREE.Scene();
  buildHorizon(scene);
  for (const o of scene.children) if (o instanceof THREE.Mesh && o.geometry instanceof THREE.RingGeometry) o.position.y = -3; // la plaine de l'arène couvrirait la rivière au loin
  const sun = addLights(scene);
  buildTown(scene, BOURG);
  const folk = BOURG.people.map((p) => new Folk(p, scene, $('labels')));
  const pixels = createPixelRenderer(canvas);
  const { scene: body, animations } = hunters.epee;
  const hero = new Chasseur(GREATSWORD, body, animations);
  addGhost(body); // on le voit à travers les murs
  scene.add(body);
  const view = new View();
  view.goal.view = view.now.view = START_VIEW;
  const above = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300);
  above.position.set(0, 120, 0);
  above.up.set(0, 0, -1);

  let place: Place = arrival(BOURG);
  let was = place;
  let plan = false;
  let climb = place.y; // hauteur de la caméra, amortie
  let over = 0; // degrés : de combien elle s'élève pour voir par-dessus un toit
  let hiddenNow = false; // un toit le cache encore (pour tools/ville.mjs)
  let reach = 30; // m, de la caméra au chasseur
  let pull = 1; // 1 : à sa distance normale ; moins : un mur la rapproche
  hero.pos.set(place.x, 0, place.z);
  hero.h.facing = -Math.PI / 2;

  const keys = new Set<string>();
  const touch = new Tactile(canvas, { press: () => {}, look: (dx, dy) => { if (!plan) view.look(dx, dy, 1); }, zoom: (k) => view.scale(k), changed: () => queueMicrotask(help) }); // au doigt, il prévient dès sa création : `touch` n'existe pas encore
  const showPlan = (on: boolean) => {
    plan = on;
    if (on && document.pointerLockElement) document.exitPointerLock();
    document.body.classList.toggle('plan', on);
    $('plan').textContent = on ? 'Revenir au jeu' : 'Voir le plan';
    help();
  };
  function help(): void {
    $('help').textContent = plan ? 'Le point rouge, c’est toi' : touch.on ? 'Pouce gauche : bouger · droit : regarder'
      : document.pointerLockElement ? 'ZQSD ou flèches : bouger · Maj : sprinter · molette : zoom · P : plan · Échap : souris' : 'Clique dans l’image pour tourner la vue à la souris, ou fais glisser';
  }
  $('plan').onclick = () => { showPlan(!plan); $('plan').blur(); };
  let drag = false;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || plan) return;
    drag = true;
    try { void (canvas.requestPointerLock() as Promise<void> | undefined)?.catch(() => {}); } catch { /* cadre sans ce droit : on fait glisser */ }
  });
  addEventListener('pointerup', () => { drag = false; });
  document.addEventListener('pointerlockchange', help);
  document.addEventListener('mousemove', (e) => { if (!plan && !touch.on && (document.pointerLockElement || drag)) view.look(e.movementX, e.movementY, 1); });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.zoom(Math.sign(e.deltaY)); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    if (e.code === 'KeyP' && !e.repeat) showPlan(!plan);
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); touch.reset(); });

  const labels = BOURG.stations.map((s) => {
    const el = document.createElement('div');
    el.className = 'label';
    el.textContent = s.name;
    $('labels').append(el);
    return { el, wide: el.offsetWidth, station: s, at: new THREE.Vector3(s.at[0], s.at[2] + 3.4, s.at[1]) };
  });

  function step(): void {
    touch.tick();
    const on = (...codes: string[]) => (codes.some((c) => keys.has(c)) ? 1 : 0);
    let [x, y] = [on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp')]; // position des touches : ZQSD sur un clavier français
    if (touch.on) ({ x, y } = touch.stick);
    const len = Math.hypot(x, y);
    const yaw = plan ? 0 : view.goal.yaw;
    const [mx, my] = len ? [(x * Math.cos(yaw) + y * Math.sin(yaw)) / len, (y * Math.cos(yaw) - x * Math.sin(yaw)) / len] : [0, 0];
    const sprint = touch.sprint || on('ShiftLeft', 'ShiftRight') > 0;
    const speed = (sprint ? SLAYER.sprint : SLAYER.run) / 60;
    was = place;
    hero.was.copy(hero.pos);
    place = walkIn(BOURG, place, mx * speed, my * speed);
    hero.pos.set(place.x, 0, place.z);
    if (len) hero.h.facing = Math.atan2(my, mx);
    const stuck = Math.hypot(place.x - was.x, place.z - was.z) < speed * 0.1; // contre un mur, il ne court pas sur place
    hero.mimic(stuck ? 0 : mx, stuck ? 0 : my, sprint);
  }

  const point = new THREE.Vector3();
  /** Place le chasseur et la caméra. */
  function aim(ms: number): void {
    hero.place();
    const lift = was.y + (place.y - was.y) * between.k;
    hero.seen.y += lift;
    body.scale.setScalar(plan ? 2.4 : 1);
    climb += (lift - climb) * (1 - Math.exp(-ms / 110));
    const aspect = canvas.width / canvas.height;
    const flat = point.copy(hero.seen).setY(0);
    view.follow(flat, null, ms, aspect);
    const { camera } = view;
    camera.position.y += climb;
    // Un mur entre lui et la caméra : elle passe devant.
    const eye = new THREE.Vector3(hero.seen.x, climb + 2.4, hero.seen.z);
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
    hiddenNow = clear(lifted(over), 1.8) < far * 0.95;
    over += (best - over) * (1 - Math.exp(-ms / 260));
    const now = lifted(over);
    const goal = Math.max(0.08, Math.min(clear(now), Math.abs(best - over) < 2 ? clear(now, 1.8) : far) / far);
    pull = goal < pull ? pull + (goal - pull) * (1 - Math.exp(-ms / 60)) : pull + (goal - pull) * (1 - Math.exp(-ms / 300)); // elle avance vite, recule en douceur
    camera.position.copy(eye).addScaledVector(now, pull);
    camera.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(right, -THREE.MathUtils.degToRad(over)));
    camera.updateMatrixWorld();
    reach = far * pull;
  }

  function draw(ms: number): void {
    aim(ms);
    const { camera } = view;
    const aspect = canvas.width / canvas.height;
    hero.veil(!plan && reach < 3);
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
    for (const f of [...folk].sort((a, b) => a.root.position.distanceToSquared(hero.seen) - b.root.position.distanceToSquared(hero.seen))) f.draw(ms, hero.seen, eyeing, plan, taken);
    const fog = scene.fog;
    if (plan) scene.fog = null;
    pixels.render(scene, eyeing, true);
    scene.fog = fog;

    const near = plan ? null : stationNear(BOURG, place);
    $('card').hidden = !near;
    if (near && $('card-name').textContent !== near.name) { $('card-name').textContent = near.name; $('card-text').textContent = near.text; }
    $('where').textContent = place.floor;
    for (const { el, station, at, wide } of labels) {
      point.copy(at).project(eyeing);
      const [x, y] = [((point.x + 1) / 2) * innerWidth, ((1 - point.y) / 2) * innerHeight];
      const shown = station !== near && (plan || station.id === 'quetes' || Math.hypot(at.x - place.x, at.z - place.z) < 45) && Math.abs(point.z) < 1 && Math.abs(point.x) < 1.05 && Math.abs(point.y) < 1.05
        && !taken.some((t) => Math.abs(t.x - x) < (t.w + wide) / 2 + 4 && Math.abs(t.y - y) < 28);
      el.hidden = !shown;
      if (!shown) continue;
      taken.push({ x, y, w: wide });
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    }
    point.copy(hero.seen).project(eyeing);
    $('me').style.transform = `translate(${((point.x + 1) / 2) * innerWidth}px, ${((1 - point.y) / 2) * innerHeight}px)`;
  }

  const resize = () => { // chaque pixel du jeu couvre un nombre entier de pixels d'écran
    const [w, h] = [innerWidth * devicePixelRatio, innerHeight * devicePixelRatio];
    const zoom = Math.max(1, Math.round(h / 480));
    const [columns, rows] = [w, h].map((v) => Math.ceil(v / zoom));
    pixels.resize(columns, rows);
    Object.assign(canvas.style, { width: `${(columns * zoom) / devicePixelRatio}px`, height: `${(rows * zoom) / devicePixelRatio}px` });
  };
  addEventListener('resize', resize);
  resize();
  help();
  let last = performance.now();
  let rest = 0;
  const frame = (now: number) => {
    const ms = Math.min(100, now - last);
    last = now;
    for (rest += ms; rest >= TICK; rest -= TICK) step();
    between.k = rest / TICK;
    draw(ms);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  $('loading').hidden = true;
  Object.assign(window, { ville: { view, folk, look: (ms: number) => { for (let i = 0; i < 4; i++) aim(ms / 4); return { far: view.camera.position.distanceTo(hero.seen), lost: hiddenNow }; }, get place() { return place; }, go: (x: number, z: number, y: number) => { place = was = { ...place, x, z, y }; hero.pos.set(x, 0, z); climb = y; }, showPlan } });
}

visit().catch((e: unknown) => { $('loading').textContent = `Impossible d’ouvrir le bourg : ${e instanceof Error ? e.message : String(e)}`; });
