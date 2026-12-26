// Le bourg à plusieurs, dans le vrai jeu : deux pages, un vrai serveur. Se voir marcher, choisir au comptoir, partir ensemble par le portail, revenir après la chasse.
// node tools/bourg.mjs [prefixe_captures]     (environ 1 min ; Playwright requis)
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { createApp } from '../server/src/app.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const game = createApp('').listen(0);
await new Promise((ok) => game.once('listening', ok));
const { port } = game.address();
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, strictPort: false, hmr: false, proxy: { '/api': `http://localhost:${port}`, '/ws': { target: `ws://localhost:${port}`, ws: true } } } });
await web.listen();
const base = web.resolvedUrls.local[0];
const browser = await chromium.launch();
let failed = 0;
const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ${what}${detail === '' ? '' : ` : ${detail}`}`); };
const until = (page, what, arg, timeout = 10_000) => page.waitForFunction(what, arg, { timeout }).then(() => true, () => false);
const snap = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}-${name}.png` }); };
const open = async (name, query = '', options = {}) => {
  const page = await (await browser.newContext({ viewport: { width: 900, height: 600 }, ...options })).newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => check(`${name} sans erreur`, false, e.message));
  await page.addInitScript(() => { // sans carte graphique, dessiner bloque le réseau : trois images par seconde suffisent
    const draw = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => setTimeout(() => draw(f), 250);
  });
  await page.addInitScript(() => { localStorage.sac ??= '{"v":1,"taught":["vu"]}'; }); // pas une première visite : tools/lecons.mjs s'en charge
  await page.goto(`${base}${query}`, { timeout: 60_000 });
  await page.waitForFunction(() => window.maquette3d && !document.getElementById('create').disabled, null, { timeout: 60_000 });
  return page;
};
const go = (page, x, z, y) => page.evaluate(([x, z, y]) => { const { bourg } = window.maquette3d; bourg.go(x, z, y); Object.assign(bourg.view.goal, { yaw: 0, tilt: 24 }); }, [x, z, y]); // la vue aussi : le clic qui capture la souris l'a fait tourner
const GATE = await (async () => { const { BOURG } = await import('../shared/src/content/bourg.ts'); return Object.fromEntries(BOURG.stations.map((s) => [s.id, s.at])); })();
const text = (page, what) => page.evaluate((what) => document.querySelector(what)?.textContent ?? '', what);

const menu = async (page) => { if (await page.evaluate(() => document.getElementById('menu').hidden)) await page.keyboard.press('Escape'); };
/** Ce que montre le menu d'Échap : ni monstres, ni équipement, ni combat. */
const bare = (page) => page.evaluate(() => ['foe', 'outfit', 'fight', 'back', 'accept'].every((id) => !document.getElementById(id).checkVisibility()) && ['stroll', 'lobby'].every((id) => document.getElementById(id).checkVisibility()));

try {
  const a = await open('Ana');
  check('le jeu s’ouvre au bourg, sans menu', await until(a, () => window.maquette3d.bourg && document.getElementById('menu').hidden));
  await menu(a);
  check('Échap : salon et réglages, ni monstres ni équipement', await bare(a));
  await snap(a, 'menu');
  await a.waitForTimeout(400);
  await a.keyboard.press('Escape');
  await a.waitForTimeout(2500); // la souris est reprise après 1,4 s : cela ne doit rien rouvrir
  check('Échap deux fois : le bourg, et le menu reste fermé', await a.evaluate(() => Boolean(window.maquette3d.bourg) && document.getElementById('menu').hidden));
  await menu(a);
  await a.fill('#pseudo', 'Ana');
  await a.click('#create');
  check('créer un salon ouvre le bourg', await until(a, () => window.maquette3d.bourg && document.getElementById('menu').hidden));
  const code = await text(a, '#room-code');
  check('le code du salon se lit au bourg', await until(a, (code) => document.querySelector('.town-where span').textContent.includes(code), code), code);
  const b = await open('Bob', `?salon=${code}`);
  await b.fill('#pseudo', 'Bob');
  await b.click('#join');
  check('rejoindre ouvre le bourg', await until(b, () => window.maquette3d.bourg));
  const mate = (page) => page.evaluate(() => { const m = [...window.maquette3d.bourg.mates.list.values()][0]; return m && { x: m.hero.pos.x, z: m.hero.pos.z, y: m.y, seen: Boolean(m.goal), tag: m.tag.textContent }; });
  const sees = (page) => until(page, () => [...(window.maquette3d.bourg?.mates.list.values() ?? [])].some((m) => m.goal));
  check('chacun voit l’autre', await sees(a) && await sees(b));
  await go(b, 2, 25, 0);
  await go(a, 4, 30, 0);
  await a.waitForTimeout(1200);
  await snap(a, 'ensemble');
  const from = (await mate(a)).z;
  await b.keyboard.down('KeyW');
  check('Ana voit Bob marcher', await until(a, (z) => [...window.maquette3d.bourg.mates.list.values()][0].hero.pos.z < z - 1.5, from), `${from.toFixed(1)} m au départ`);
  await b.keyboard.up('KeyW');

  // Au comptoir : F ouvre le menu, et le monstre choisi vaut pour les deux.
  await go(a, GATE.quetes[0], GATE.quetes[1], GATE.quetes[2]);
  await until(a, () => !document.querySelector('.town-card').hidden);
  await snap(a, 'comptoir');
  await a.keyboard.press('KeyF');
  check('F au comptoir ouvre le choix du monstre', await until(a, () => !document.getElementById('menu').hidden));
  await a.click('#foe [value=minotaure]');
  check('la cible est la même pour Bob', await until(b, () => /minotaure/i.test(document.querySelector('.town-where span').textContent)));
  await a.click('#accept');
  check('« Accepter la chasse » ramène au bourg', await a.evaluate(() => document.getElementById('menu').hidden));

  // Au portail : un seul prêt attend ; les deux partent.
  for (const p of [a, b]) await go(p, GATE.portail[0], GATE.portail[1], GATE.portail[2]);
  await until(a, () => /prêt/.test(document.querySelector('.town-card button').textContent));
  await a.keyboard.press('KeyF');
  await a.evaluate(() => { const { vault } = window.maquette3d; vault.save = { ...vault.save, gold: 30, meal: 'rouge+chou+sel' }; });
  const [mine, his] = await Promise.all([a, b].map((p) => p.evaluate(() => window.maquette3d.vault.save.orders.list)));
  check('six commandes chacun, pas les mêmes', mine.length === 6 && his.length === 6 && mine.join() !== his.join());
  check('le premier prêt attend l’autre, qui le sait', await until(b, () => /1\/2 au portail · on attend toi/.test(document.querySelector('.town-news').textContent)), await text(b, '.town-news'));
  await snap(b, 'portail');
  await b.waitForTimeout(3500);
  check('pas de départ sans lui', await a.evaluate(() => Boolean(window.maquette3d.bourg)));
  await b.keyboard.press('KeyF');
  check('le décompte s’affiche', await until(a, () => /Départ dans/.test(document.querySelector('.town-news').textContent)));
  const fights = (page) => until(page, () => !window.maquette3d.bourg && document.getElementById('menu').hidden && document.getElementById('town').hidden && window.maquette3d.allies[0]?.seen, null, 15_000);
  check('tous deux partent en chasse et s’y voient', await fights(a) && await fights(b));
  await snap(a, 'chasse');

  const force = (page) => page.evaluate(() => Math.round(1000 * window.maquette3d.hero.h.kit.power));
  check('le repas compte dans la chasse, pour elle seule', await force(a) === 1080 && await force(b) === 1000, `${await force(a)} et ${await force(b)}`);

  // Victoire, récolte votée : le bilan, puis le bourg.
  const [room] = game.rooms.all.values();
  room.boss.hp = 0;
  await until(a, () => window.maquette3d.gather);
  room.harvest.left = 100;
  const report = (page) => until(page, () => !document.getElementById('report').hidden && window.maquette3d.bourg);
  check('après la récolte, le bilan s’ouvre', await report(a) && await report(b));
  await a.waitForTimeout(700);
  await snap(a, 'bilan');
  check('aucun menu derrière le bilan', await a.evaluate(() => !document.getElementById('sheet').checkVisibility({ visibilityProperty: true })));
  const paid = await a.evaluate(() => ({ told: Number(/\+(\d+) écus/.exec(document.getElementById('report').textContent)?.[1]), eaten: /Repas digéré/.test(document.getElementById('report').textContent), gold: window.maquette3d.vault.save.gold, meal: window.maquette3d.vault.save.meal }));
  check('la prime est versée et le repas digéré', paid.told >= 120 && paid.gold === 30 + paid.told && paid.eaten && paid.meal === null, JSON.stringify(paid));
  check('son bouton ramène au bourg', await text(a, '#report-close') === 'Au bourg');
  await a.click('#report-close');
  await b.waitForTimeout(100);
  await b.keyboard.press('Escape');
  const back = (page) => until(page, () => window.maquette3d.bourg && document.getElementById('menu').hidden && document.getElementById('report').hidden);
  check('le bilan fermé, on est au bourg', await back(a) && await back(b));
  const place = await a.evaluate(() => window.maquette3d.bourg.place);
  check('devant le portail', Math.hypot(place.x - GATE.portail[0], place.z - GATE.portail[1]) < 4);
  check('et on s’y revoit', await sees(a) && await sees(b));
  await a.waitForTimeout(800);
  await snap(a, 'retour');
  await b.context().close();
  check('Bob parti, Ana ne le voit plus', await until(a, () => !window.maquette3d.bourg.mates.list.size));

  // Seul, sans salon : aller, partir, abandonner, revenir.
  await a.keyboard.press('Escape');
  await a.click('#leave');
  check('quitter le salon garde le bourg derrière le menu', await a.evaluate(() => Boolean(window.maquette3d.bourg) && !window.maquette3d.link));
  await a.click('#stroll');
  await go(a, GATE.portail[0], GATE.portail[1], GATE.portail[2]);
  await until(a, () => /partir en chasse/.test(document.querySelector('.town-card button').textContent));
  await a.keyboard.press('KeyF');
  check('seul, le portail fait partir tout de suite', await until(a, () => !window.maquette3d.bourg && document.getElementById('menu').hidden));
  await a.keyboard.press('Escape');
  await until(a, () => !document.getElementById('menu').hidden);
  await a.waitForTimeout(400);
  await a.click('#stroll');
  check('on peut abandonner la chasse pour revenir au bourg', await until(a, () => window.maquette3d.bourg && document.getElementById('menu').hidden));
  await menu(a);
  await a.click('#train');
  check('l’entraînement part du menu', await until(a, () => !window.maquette3d.bourg && document.getElementById('menu').hidden));
  await a.waitForTimeout(400);
  await menu(a);
  check('en combat aussi, Échap ne montre que le menu réduit', await bare(a));
  await a.click('#stroll');
  check('de l’entraînement, retour au bourg', await until(a, () => window.maquette3d.bourg && document.getElementById('menu').hidden));
  await a.context().close();

  // Au doigt : le bouton de la fiche remplace la touche F, les boutons d'attaque sont rangés.
  const c = await open('Téléphone', '', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  await until(c, () => window.maquette3d.bourg);
  await go(c, GATE.portail[0], GATE.portail[1], GATE.portail[2]);
  await until(c, () => !document.querySelector('.town-card').hidden);
  await snap(c, 'telephone');
  const seen = await c.evaluate(() => { const shown = (e) => e.getClientRects().length > 0; return { hits: [...document.querySelectorAll('#pad [data-press]')].filter(shown).length, menu: shown(document.getElementById('pad-menu')), tall: document.querySelector('.town-card button').getBoundingClientRect().height }; });
  check('au doigt : ni boutons d’attaque, ni bouton trop petit', !seen.hits && seen.menu && seen.tall >= 40, JSON.stringify(seen));
  await c.tap('.town-card button');
  check('au doigt : partir par le portail', await until(c, () => !window.maquette3d.bourg && document.getElementById('menu').hidden));
} catch (e) { check('déroulé complet', false, e.message.split('\n')[0]); } finally {
  await browser.close();
  await web.close();
  game.closeAllConnections();
  game.close();
}
console.log(failed ? `${failed} échec(s)` : 'tout est bon');
process.exit(failed ? 1 : 0);
