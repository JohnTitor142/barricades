// Visite du bourg, seul et sans serveur : pour montrer et mesurer le plan. Le jeu ouvre le même bourg depuis maquette3d/main.ts.
import { GREATSWORD } from '../../../shared/src/content/greatsword.ts';
import { LEATHER } from '../../../shared/src/content/armor.ts';
import { stable } from '../maquette3d/cheval.ts';
import { Chasseur } from '../maquette3d/chasseur.ts';
import { addGhost, between, createPixelRenderer, loadActors } from '../maquette3d/scene.ts';
import { Tactile } from '../maquette3d/tactile.ts';
import { Ambiance, MODES } from './ambiance.ts';
import { Bourg } from './bourg.ts';

const $ = (id: string) => document.getElementById(id)!;
const TICK = 1000 / 60;
const canvas = $('view') as HTMLCanvasElement;

async function visit(): Promise<void> {
  const { hunters, cheval } = await loadActors();
  stable(cheval);
  const pixels = createPixelRenderer(canvas);
  const bourg = new Bourg($('town'), canvas, { weapon: 'epee', worn: LEATHER }, {
    dress: () => {
      const { scene: root, animations } = hunters.epee;
      addGhost(root); // on le voit à travers les murs
      return { root, hero: new Chasseur(GREATSWORD, root, animations), steps: () => {} };
    },
    offer: ({ text }) => ({ text }),
    act: () => {},
    planned: (on) => { if (on && document.pointerLockElement) document.exitPointerLock(); },
  });
  const { view } = bourg;
  const ambiance = new Ambiance(bourg.scene);
  const choose = (mode: number) => {
    ambiance.use(mode);
    for (const [i, button] of [...$('ambiance').querySelectorAll('button')].entries()) button.ariaPressed = String(i === mode);
  };
  $('ambiance').prepend(...MODES.map((name, i) => Object.assign(document.createElement('button'), { type: 'button', tabIndex: -1, textContent: `${i + 1} · ${name}`, onclick: () => choose(i) })));
  choose(0);

  const keys = new Set<string>();
  const touch = new Tactile(canvas, { press: () => {}, look: (dx, dy) => { if (!bourg.plan) view.look(dx, dy, 1); }, zoom: (k) => view.scale(k), changed: () => {} });
  let drag = false;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || bourg.plan) return;
    drag = true;
    try { void (canvas.requestPointerLock() as Promise<void> | undefined)?.catch(() => {}); } catch { /* cadre sans ce droit : on fait glisser */ }
  });
  addEventListener('pointerup', () => { drag = false; });
  document.addEventListener('mousemove', (e) => { if (!bourg.plan && !touch.on && (document.pointerLockElement || drag)) view.look(e.movementX, e.movementY, 1); });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.zoom(Math.sign(e.deltaY)); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    const mode = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
    if (mode >= 0) choose(mode);
    if (e.code === 'KeyP' && !e.repeat) bourg.showPlan(!bourg.plan);
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); touch.reset(); });

  function step(): void {
    touch.tick();
    const on = (...codes: string[]) => (codes.some((c) => keys.has(c)) ? 1 : 0);
    let [x, y] = [on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp')]; // position des touches : ZQSD sur un clavier français
    if (touch.on) ({ x, y } = touch.stick);
    bourg.step(x, y, touch.sprint || on('ShiftLeft', 'ShiftRight') > 0);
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
  let last = performance.now();
  let rest = 0;
  let [drawn, since] = [0, last]; // images par seconde, pour juger le coût des effets
  const frame = (now: number) => {
    const ms = Math.min(100, now - last);
    last = now;
    for (rest += ms; rest >= TICK; rest -= TICK) step();
    between.k = rest / TICK;
    bourg.note = bourg.plan ? 'Le point rouge, c’est toi' : touch.on ? 'Pouce gauche : bouger · droit : regarder'
      : document.pointerLockElement ? 'ZQSD ou flèches : bouger · Maj : sprinter · molette : zoom · P : plan · Échap : souris' : 'Clique dans l’image pour tourner la vue à la souris, ou fais glisser';
    bourg.draw(ms, pixels, true, ambiance.frame(now, bourg.hero.seen, view.camera.position));
    drawn++;
    if (now - since >= 1000) { $('rate').textContent = `${Math.round((drawn * 1000) / (now - since))} images/s`; [drawn, since] = [0, now]; }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  $('loading').hidden = true;
  Object.assign(window, { ville: { view, choose, folk: bourg.folk, look: (ms: number) => { for (let i = 0; i < 4; i++) bourg.aim(ms / 4); return { far: view.camera.position.distanceTo(bourg.hero.seen), lost: bourg.hiddenNow }; }, get place() { return bourg.place; }, go: (x: number, z: number, y: number) => bourg.go(x, z, y), showPlan: (on: boolean) => bourg.showPlan(on) } });
}

visit().catch((e: unknown) => { $('loading').textContent = `Impossible d’ouvrir le bourg : ${e instanceof Error ? e.message : String(e)}`; });
