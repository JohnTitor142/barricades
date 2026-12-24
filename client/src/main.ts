// Boucle du prototype : simulation à pas fixe (60/s), affichage à la cadence de l'écran.
import { Application } from 'pixi.js';
import { ATTACKS, BRUTE, type AttackId } from '../../shared/src/content/brute.ts';
import { HUNTER, MOVES } from '../../shared/src/content/hunter.ts';
import { attackPhase, inRollIframes, isInvincible } from '../../shared/src/hunter.ts';
import { DT, msOf } from '../../shared/src/math.ts';
import { type GameEvent, type World, createWorld, startAttack, step } from '../../shared/src/world.ts';
import { createInput } from './input.ts';
import { createRenderer, poseOf } from './render.ts';
import { sfx, sound } from './sfx.ts';

const HITSTOP = { light: 0.06, heavy: 0.1, hurt: 0.1 }; // « hitstop » : le jeu se fige un instant à l'impact

const app = new Application();
await app.init({ background: 0x0d0b0a, resizeTo: window, antialias: true, resolution: window.devicePixelRatio, autoDensity: true });
document.getElementById('game')!.appendChild(app.canvas);

const renderer = createRenderer(app.stage);
const el = (id: string) => document.getElementById(id)!;

let world: World = createWorld(Date.now() | 0);
let prev = poseOf(world);
let acc = 0;
let freeze = 0;
let debug = false;
let slow = false;
let paused = false;
let stepOnce = false;
let lastHit = 'aucun';
const FORCED: Record<string, AttackId> = { Digit1: 'sweep', Digit2: 'slam', Digit3: 'charge' };

const controls = createInput(app.canvas, (code) => {
  if (code === 'F2') debug = !debug;
  else if (code === 'F4') slow = !slow;
  else if (code === 'KeyP') paused = !paused;
  else if (code === 'KeyO') { paused = true; stepOnce = true; }
  else if (code === 'KeyB') world.passive = !world.passive;
  else if (code === 'Semicolon' || code === 'KeyM') sound.on = !sound.on; // M : AZERTY ou QWERTY
  else if (code === 'KeyR') { const passive = world.passive; world = createWorld(Date.now() | 0); world.passive = passive; prev = poseOf(world); lastHit = 'aucun'; }
  else if (FORCED[code] && world.status === 'fight' && world.boss.state !== 'stunned') { startAttack(world, FORCED[code]); sfx.warn(); }
});

function react(events: GameEvent[]): void {
  for (const e of events) {
    switch (e.type) {
      case 'swing': sfx.swing(); break;
      case 'roll': sfx.roll(); break;
      case 'warn': sfx.warn(); break;
      case 'bossHit':
        renderer.bossHit(e.x, e.y, e.damage, e.heavy);
        sfx.hit(e.heavy);
        freeze = e.heavy ? HITSTOP.heavy : HITSTOP.light;
        break;
      case 'impact': if (e.attack !== 'charge') { sfx.impact(); renderer.quake(e.attack === 'slam' ? 14 : 3); } break;
      case 'wall': sfx.wall(); renderer.quake(18); break;
      case 'hurt':
        renderer.hurt();
        sfx.hurt();
        freeze = HITSTOP.hurt;
        lastHit = `${e.attack}, ${e.damage} PV, à ${e.ms} ms` + (e.sinceIframes === null ? '' : `\n  ${e.sinceIframes} ms après la fin des i-frames`);
        break;
    }
  }
}

function hud(): void {
  const h = world.hunter;
  el('lives').textContent = `Vies de l'équipe : ${'♥'.repeat(world.lives)}${'♡'.repeat(Math.max(0, 3 - world.lives))}`;
  el('hp').style.width = `${(100 * h.hp) / HUNTER.hp}%`;
  el('stamina').style.width = `${(100 * h.stamina) / HUNTER.stamina}%`;
  el('bosshp').style.width = `${(100 * world.boss.hp) / BRUTE.hp}%`;
  el('banner').textContent = world.status === 'won' ? 'Victoire ! (R pour rejouer)' : world.status === 'lost' ? 'Défaite… (R pour rejouer)'
    : paused ? 'Pause' : h.action === 'dead' ? 'À terre…' : '';
  const panel = el('debug');
  panel.style.display = debug ? 'block' : 'none';
  if (!debug) return;
  const b = world.boss;
  panel.textContent = [
    `tick ${world.tick}${slow ? '  RALENTI x0,25' : ''}${world.passive ? '  BOSS PASSIF' : ''}`,
    `${Math.round(app.ticker.FPS)} images/s`,
    `joueur : ${h.action}${h.move ? ` / ${MOVES[h.move].name} / ${attackPhase(h)}` : ''}  ${Math.round(msOf(h.t))} ms`,
    `intouchable : ${isInvincible(h) ? 'OUI' : 'non'}${inRollIframes(h) ? ' (roulade)' : ''}`,
    `mémoire d'entrée : ${h.buffer ? `${h.buffer.press} (${Math.round(msOf(h.buffer.left))} ms)` : '-'}`,
    `endurance ${Math.round(h.stamina)}   PV ${h.hp}`,
    `boss : ${b.state}${b.run ? ` / ${ATTACKS[b.run.id].name}` : ''}  ${Math.round(msOf(b.t))} ms   PV ${b.hp}`,
    `dernier coup reçu : ${lastHit}`,
  ].join('\n');
}

app.ticker.add((ticker) => {
  renderer.resize(app.screen.width, app.screen.height);
  const dt = Math.min(0.1, ticker.deltaMS / 1000); // onglet en arrière-plan : pas de rattrapage géant
  const m = renderer.toWorld(controls.mouse.x, controls.mouse.y);
  const aim = () => Math.atan2(m.y - world.hunter.y, m.x - world.hunter.x);
  const tick = () => {
    prev = poseOf(world);
    react(step(world, controls.read(aim())));
  };
  if (paused) {
    if (stepOnce) tick();
    stepOnce = false;
    acc = 0;
  } else if (freeze > 0) freeze -= dt;
  else {
    acc += dt * (slow ? 0.25 : 1);
    while (acc >= DT && freeze <= 0) { tick(); acc -= DT; }
  }
  renderer.draw(world, prev, paused ? 1 : Math.min(1, acc / DT), paused ? 0 : dt, debug);
  hud();
});

if (import.meta.env.DEV) Object.assign(window, { __boss: { get world() { return world; }, renderer } });
