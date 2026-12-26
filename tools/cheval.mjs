// La monture dans le vrai jeu : en combat, au bourg, au doigt, et vue par un autre joueur au bourg puis en combat.
// node tools/cheval.mjs [prefixe_captures] [combat|bourg|doigt|deux]     (environ 1 min 30 en tout ; Playwright requis)
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { createApp } from '../server/src/app.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , shots, only] = process.argv;
const game = createApp('').listen(0);
await new Promise((ok) => game.once('listening', ok));
const { port } = game.address();
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, strictPort: false, hmr: false, proxy: { '/api': `http://localhost:${port}`, '/ws': { target: `ws://localhost:${port}`, ws: true } } } });
await web.listen();
const browser = await chromium.launch();
let failed = 0;
const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ${what}${detail === '' ? '' : ` : ${detail}`}`); };
const until = (page, what, arg, timeout = 40_000) => page.waitForFunction(what, arg, { timeout }).then(() => true, () => false);
const snap = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}-${name}.png` }); };
async function open(name, query = '', options = {}) {
  const page = await (await browser.newContext({ viewport: { width: 1000, height: 620 }, ...options })).newPage();
  page.setDefaultTimeout(30_000);
  page.on('pageerror', (e) => check(`${name} sans erreur`, false, e.message));
  await page.addInitScript(() => {
    localStorage.sac ??= '{"v":1,"taught":["vu"]}';
    const draw = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => setTimeout(() => draw(f), 150); // sans carte graphique, la page ne répondrait plus
  });
  await page.goto(`${web.resolvedUrls.local[0]}${query}`, { timeout: 60_000 });
  await page.waitForFunction(() => window.maquette3d && !document.getElementById('create').disabled, null, { timeout: 60_000 });
  return page;
}

/** En combat, tick par tick : l'heure de la page ne compte pas. */
async function fight() {
  const page = await open('combat', '?bourg=non');
  await page.click('#foe [value=minotaure]');
  await page.evaluate(() => { document.getElementById('train').addEventListener('click', () => { document.getElementById('auto').checked = false; }); }); // dès le début : sinon il lance une attaque au hasard
  await page.click('#train');
  await until(page, () => document.getElementById('menu').hidden && !window.maquette3d.state().halted);
  await page.evaluate(() => { const m = window.maquette3d; m.stop(); m.place(0, 20, 0, -14, 0); m.view.face(-Math.PI / 2); });
  const close = (yaw, name) => page.evaluate((yaw) => { const { view } = window.maquette3d; const was = { ...view.goal }; Object.assign(view.goal, { yaw: view.goal.yaw + yaw, tilt: 12, view: 13 }); window.was = was; }, yaw).then(() => run(800, name === 'galop-pres' ? { mx: 1, sprint: true } : {})).then(async (s) => { await snap(page, name); await page.evaluate(() => { Object.assign(window.maquette3d.view.goal, window.was); window.was = null; }); return s; });
  const run = (ms, input = {}, press = {}) => page.evaluate(([ms, input, press]) => {
    const m = window.maquette3d;
    for (let i = 0; i < Math.round(ms * 0.06); i++) { m.play({ aim: -Math.PI / 2, ...input, ...(i ? {} : press) }); const left = Math.round(ms * 0.06) - i; if (left > (window.was ? 25 : 3)) m.step(1000 / 60); else m.advance(1000 / 60); } // dessiner est lent sans carte graphique : seulement la fin
    const { h, horse, root } = m.hero;
    return { action: h.action, stage: h.steed?.stage ?? '', hp: h.hp, x: root.position.x, z: root.position.z, up: root.position.y, horse: horse && { z: horse.root.position.z, x: horse.root.position.x, seen: horse.root.visible }, hud: document.getElementById('steed').className, sounds: m.sound.played.splice(0) };
  }, [ms, input, press]);
  let s = await run(400, {}, { call: true });
  check('combat : appelé, il surgit de derrière', s.stage === 'come' && s.horse.z > 27, `à ${(s.horse?.z - s.z).toFixed(1)} m derrière`);
  check('combat : il hennit', s.sounds.includes('hennit'));
  await snap(page, 'arrive');
  s = await run(700);
  await snap(page, 'approche');
  s = await run(560);
  check('combat : il monte', s.action === 'mount' && s.up > 0.2);
  await snap(page, 'monte');
  s = await run(500);
  check('combat : en selle, à bonne hauteur, bouton allumé', s.stage === 'ride' && s.up > 0.75 && s.up < 1 && / on/.test(s.hud), `${s.up.toFixed(2)} m`);
  await snap(page, 'selle');
  await close(-1.9, 'selle-pres');
  await close(0.5, 'galop-pres');
  await close(2.4, 'selle-devant');
  s = await run(600);
  const from = s;
  s = await run(1000, { mx: 1, sprint: true });
  check('combat : au galop', s.x - from.x > 10 && s.sounds.includes('sabots_galop') && Math.abs(s.horse.x - s.x) < 0.01, `${(s.x - from.x).toFixed(1)} m en 1 s, cheval à ${(s.horse.x - s.x).toFixed(2)} m, sons ${[...new Set(s.sounds)].join(' ')}`);
  await snap(page, 'galop');
  await page.evaluate(() => { document.getElementById('training').checked = false; window.maquette3d.hero.h.hp = 40; });
  s = await run(1000, { mx: 0.4, my: 1 }, { drink: 'petite' });
  check('combat : il boit en selle', s.action === 'drink' && s.stage === 'ride' && s.hp > 40, `${s.hp} PV`);
  await snap(page, 'potion');
  s = await run(1100, { mx: -1 });
  s = await run(800);
  await page.evaluate(() => { const m = window.maquette3d; const { x, z } = m.hero.pos; Object.assign(m.sim, { x, y: z - 5, facing: Math.PI / 2 }); m.boss().set(x, 0, z - 5); m.begin('tournoiement'); });
  s = await page.evaluate(() => { const m = window.maquette3d; const hp = m.hero.h.hp; for (let i = 0; i < 240 && m.hero.h.hp === hp; i++) { m.play({ aim: 0 }); m.step(1000 / 60); } return { lost: hp - m.hero.h.hp, stage: m.hero.h.steed?.stage, action: m.hero.h.action }; });
  check('combat : un coup le blesse et le jette à bas', s.lost > 0 && s.stage !== 'ride', `${s.lost} PV, ${s.action}`);
  s = await run(2000);
  check('combat : le cheval a disparu', !s.stage && !s.horse);
  await page.context().close();
}

/** Au bourg, seul : la touche, la rivière, les murs. */
async function town() {
  const page = await open('bourg');
  await until(page, () => window.maquette3d.bourg);
  const look = () => page.evaluate(() => { const { hero, place } = window.maquette3d.bourg; const { h, horse } = hero; return { stage: h.steed?.stage ?? '', action: h.action, x: place.x, z: place.z, y: place.y, up: hero.root.position.y, horse: horse && [horse.root.position.x, horse.root.position.y, horse.root.position.z] }; });
  const lone = (ms, x, z, sprint) => page.evaluate(([ms, x, z, sprint]) => { const { bourg } = window.maquette3d; for (let i = 0; i < ms * 0.06; i++) bourg.step(x, z, sprint); }, [ms, x, z, sprint]);
  const pass = (ms) => page.evaluate((ms) => { const { bourg } = window.maquette3d; for (let i = 0; i < ms * 0.06; i++) bourg.step(0, 0, false); }, ms); // sans attendre l'image, lente sans carte graphique
  await page.keyboard.press('KeyC');
  check('bourg : C appelle le cheval', await until(page, () => window.maquette3d.bourg.hero.h.steed));
  await pass(2100);
  check('bourg : il arrive et on monte', await until(page, () => window.maquette3d.bourg.hero.h.steed?.stage === 'ride'));
  await page.waitForTimeout(1500);
  const on = await look();
  check('bourg : posé sur la selle', on.up - on.y > 0.7 && on.up - on.y < 1.05, `${(on.up - on.y).toFixed(2)} m`);
  await snap(page, 'bourg');
  // Du portail à toute la ville : au galop, dans toutes les directions, il ne quitte jamais le sol du bourg.
  const lost = await page.evaluate(async () => {
    const { bourg } = window.maquette3d;
    let far = 0; let bad = 0; const where = [];
    for (let k = 0; k < 60; k++) for (let i = 0; i < 90; i++) {
      const before = bourg.place;
      const a = k * 2.4;
      bourg.step(Math.cos(a), Math.sin(a), true);
      far += Math.hypot(bourg.place.x - before.x, bourg.place.z - before.z);
      const { steed } = bourg.hero.h;
      if (steed.stage !== 'ride' || Math.hypot(steed.x - bourg.place.x, steed.y - bourg.place.z) > 0.01 || Math.abs(bourg.place.y - before.y) > 0.6) { bad++; where.push([steed.stage, before.x, before.z, before.y, bourg.place.x, bourg.place.z, bourg.place.y].map((v) => (typeof v === 'number' ? v.toFixed(1) : v)).join(' ')); }
    }
    return { far, bad, where };
  });
  check('bourg : 90 s au galop au hasard sans rien traverser', !lost.bad && lost.far > 300, `${lost.far.toFixed(0)} m, ${lost.bad} anomalie(s) ${lost.where.slice(0, 4).join(' ; ')}`);
  await page.keyboard.press('KeyC');
  check('bourg : C fait descendre', await until(page, () => window.maquette3d.bourg.hero.h.steed?.stage !== 'ride'));
  await until(page, () => !window.maquette3d.bourg.hero.h.steed);
  // Partout où l'on peut s'arrêter, il sait venir.
  const { BOURG } = await import('../shared/src/content/bourg.ts');
  const failedAt = await page.evaluate((stations) => {
    const { bourg } = window.maquette3d;
    return stations.filter(({ at: [x, z, y] }) => {
      bourg.hero.h.steed = null; bourg.hero.h.action = 'idle';
      bourg.go(x, z, y);
      bourg.call();
      for (let i = 0; i < 125; i++) bourg.step(0, 0, false);
      return bourg.hero.h.steed?.stage !== 'ride' || Math.hypot(bourg.place.x - x, bourg.place.z - z) > 2;
    }).map((s) => s.name);
  }, BOURG.stations);
  check('bourg : il vient devant chaque lieu', !failedAt.length, failedAt.join(', '));
  await lone(100, 0, 0, false);
  await page.context().close();
}

/** Téléphone : le bouton du bourg, puis celui du combat. */
async function finger() {
  const page = await open('téléphone', '', { viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true });
  await until(page, () => window.maquette3d.bourg);
  await page.tap('.town-horse');
  check('téléphone : le bouton du bourg l’appelle', await until(page, () => window.maquette3d.bourg.hero.h.steed?.stage === 'ride'));
  await snap(page, 'tel-bourg');
  await page.tap('#pad-menu');
  await page.evaluate(() => { document.getElementById('train').addEventListener('click', () => { document.getElementById('auto').checked = false; }); document.getElementById('train').click(); });
  await until(page, () => document.getElementById('menu').hidden && !window.maquette3d.bourg);
  const clash = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll('#steed, #flasks .spell, #pad button, #spells .spell, #boss-bar, #vitals, #trainer')].filter((e) => e.checkVisibility()).map((e) => [e.id || e.dataset.press || e.title, e.getBoundingClientRect()]);
    const [, r] = boxes.find(([id]) => id === 'steed');
    return boxes.filter(([id, b]) => id !== 'steed' && b.left < r.right - 1 && r.left < b.right - 1 && b.top < r.bottom - 1 && r.top < b.bottom - 1).map(([id]) => id).concat(r.width < 38 ? 'trop petit' : []);
  });
  check('téléphone : le bouton du combat ne chevauche rien', !clash.length, clash.join());
  await page.tap('#steed');
  check('téléphone : il l’appelle', await until(page, () => window.maquette3d.hero.h.steed?.stage === 'ride'));
  await snap(page, 'tel-combat');
  await page.context().close();
}

/** Deux joueurs : chacun voit l'autre à cheval, au bourg puis en combat. */
async function both() {
  const a = await open('Ana');
  await a.keyboard.press('Escape');
  await a.fill('#pseudo', 'Ana');
  await a.click('#create');
  await until(a, () => window.maquette3d.bourg && document.getElementById('menu').hidden);
  const code = await a.evaluate(() => document.getElementById('room-code').textContent);
  const b = await open('Bob', `?salon=${code}`);
  await b.fill('#pseudo', 'Bob');
  await b.click('#join');
  await until(b, () => window.maquette3d.bourg);
  await b.evaluate(() => window.maquette3d.bourg.go(3, 27, 0));
  await a.evaluate(() => window.maquette3d.bourg.go(5, 31, 0));
  await b.keyboard.press('KeyC');
  const mate = () => { const m = [...window.maquette3d.bourg.mates.list.values()][0]; return m?.hero.h.steed?.stage === 'ride' && m.hero.horse?.root.visible && m.hero.root.position.y - m.y > 0.6; };
  check('à deux : Ana voit Bob en selle au bourg', await until(a, mate));
  await a.waitForTimeout(700);
  await snap(a, 'deux-bourg');
  await a.evaluate(() => { for (const what of ['#foe [value=minotaure]', '#fight']) document.querySelector(what).click(); }); // sans marcher jusqu'au portail
  check('à deux : le combat commence, sans cheval', await until(b, () => !window.maquette3d.bourg && window.maquette3d.sim.hp && !window.maquette3d.hero.h.steed, null, 30_000));
  await b.evaluate(() => { document.getElementById('menu').hidden || document.getElementById('resume').click(); });
  await b.keyboard.press('KeyC');
  const mounted = await until(a, () => { const [x] = window.maquette3d.riders; return x?.stage === 'ride' && x.seen; }, null, 25_000);
  check('à deux : Ana voit Bob en selle au combat', mounted, mounted ? '' : JSON.stringify(await a.evaluate(() => window.maquette3d.riders)));
  await a.context().close();
  await b.context().close();
}

try {
  const parts = { combat: fight, bourg: town, doigt: finger, deux: both };
  for (const [name, part] of Object.entries(parts)) if (!only || only === name) await part();
} catch (e) {
  check('déroulé complet', false, e.message.split('\n').slice(0, 3).join(' '));
} finally {
  await browser.close();
  await web.close();
  game.close();
}
console.log(failed ? `${failed} échec(s)` : 'tout est bon');
process.exit(failed ? 1 : 0);
