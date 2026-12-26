// La chasse jusqu'au bout, dans la vraie page : victoire, dépeçage du corps et de la queue, gemme, vote de fin.
// node tools/chasse.mjs [seul|deux|monstre,monstre]     seul : le corps des 27 monstres est atteignable ; deux : deux pages, un vrai serveur.
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { createApp } from '../server/src/app.ts';
import { BOSSES } from '../shared/src/content/bosses.ts';
import { CARVE } from '../shared/src/content/harvest.ts';
import { gemOf } from '../shared/src/content/materials.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const what = process.argv[2] ?? 'tout';
const game = createApp('').listen(0);
await new Promise((ok) => game.once('listening', ok));
const port = game.address().port;
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, strictPort: false, hmr: false, proxy: { '/api': `http://localhost:${port}`, '/ws': { target: `ws://localhost:${port}`, ws: true } } } });
await web.listen();
const base = web.resolvedUrls.local[0];
const browser = await chromium.launch();
let failed = 0;
const check = (text, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ${text}${detail === '' ? '' : ` : ${detail}`}`); };
const open = async (query = '', dry = 0) => {
  const context = await browser.newContext({ viewport: { width: 900, height: 600 } }); // chacun son sac
  const page = await context.newPage();
  page.on('pageerror', (e) => check('page sans erreur', false, e.message));
  await page.addInitScript(() => { const draw = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => setTimeout(() => draw(f), 400); }); // sans carte graphique, dessiner bloque tout
  await page.addInitScript((dry) => { localStorage.sac ??= JSON.stringify({ v: 1, xp: 1100, bag: {}, dry }); }, dry ? { vouivre: dry } : {});
  await page.goto(`${base}?retard=0&bourg=non${query}`, { timeout: 120_000 });
  await page.waitForFunction(() => window.maquette3d && !document.getElementById('create').disabled, null, { timeout: 60_000 });
  return page;
};
const total = (bag) => Object.values(bag).reduce((s, n) => s + n, 0);

/** Un monstre, seul : on le tue, on vient à pied de quatre côtés, on prend tout, on termine en tenant G. */
async function alone(page, id) {
  await page.click(`#foe [value=${id}]`);
  await page.click('#fight');
  await page.waitForFunction((id) => document.getElementById('menu').hidden && window.maquette3d.sim.sheet.id === id, id, { timeout: 30_000 });
  const r = await page.evaluate(({ tail, body }) => {
    const m = window.maquette3d;
    const run = (n, each) => { for (let i = 0; i < n; i++) { each?.(i); m.step(1000 / 60); } };
    m.stop();
    document.getElementById('auto').checked = false;
    m.place(0, 12, 0, 0, 0);
    if (tail) { m.sim.wear.queue = 1; run(120, () => { m.hero.h.hp = 100; }); }
    const cut = m.debris.filter((d) => d.skin).length;
    m.sim.hp = 1;
    for (let i = 0; i < 900 && !m.state().over; i++) { // un vrai coup le termine, d'où qu'il soit
      const b = m.targets().balls.toSorted((p, q) => p.h - p.r - q.h + q.r)[0];
      m.hero.h.hp = 100;
      if (i % 90 === 0) m.hero.pos.set(b.x, 0, b.y + b.r + 1.5);
      m.play({ aim: Math.atan2(b.y - m.hero.pos.z, b.x - m.hero.pos.x), left: i % 20 === 0 });
      m.step(1000 / 60);
    }
    m.play({});
    const over = m.state().over;
    run(200);
    const walk = (x, z, near) => { // il marche vers ce point jusqu'à pouvoir dépecer
      for (let i = 0; i < 420; i++) {
        if (near()) { m.play({}); return i; }
        const a = Math.atan2(z - m.hero.pos.z, x - m.hero.pos.x);
        m.play({ aim: a, mx: Math.cos(a), my: Math.sin(a) });
        m.step(1000 / 60);
      }
      m.play({});
      return -1;
    };
    const left = m.gather?.left;
    if (m.gather) m.gather.left = 1e6; // les quatre tours prennent plus d'une minute
    const sides = [0, 1, 2, 3].map((q) => {
      m.hero.pos.set(m.sim.x + 18 * Math.cos(q * Math.PI / 2), 0, m.sim.y + 18 * Math.sin(q * Math.PI / 2));
      return walk(m.sim.x, m.sim.y, () => m.meatNear()?.cut === 'corps');
    });
    const sum = () => Object.values(m.bag).reduce((s, n) => s + n, 0);
    const before = sum();
    const takes = [];
    for (let k = 0; k < body + 1; k++) { m.play({ burst: true }); run(200); takes.push(sum() - before); }
    let queue = null;
    if (cut) {
      const p = m.debris.find((d) => d.skin).piece.position;
      m.hero.pos.set(p.x, 0, p.z + 8);
      walk(p.x, p.z, () => m.meatNear()?.cut === 'queue');
      const n = sum();
      m.play({ burst: true });
      run(150);
      queue = sum() - n;
    }
    m.play(null);
    m.keys.add('KeyG');
    run(70);
    m.keys.delete('KeyG');
    const report = document.getElementById('report');
    const said = { shown: !report.hidden, dealt: m.tally.dealt, loot: report.querySelectorAll('.haul h4').length };
    document.getElementById('report-close').disabled = false;
    document.getElementById('report-close').click();
    return { over, cut, left, sides, takes, queue, said, menu: !document.getElementById('menu').hidden && report.hidden };
  }, { tail: BOSSES[id].parts.some((p) => p.id === 'queue'), body: CARVE.body });
  const tail = BOSSES[id].parts.some((p) => p.id === 'queue');
  const faults = [];
  if (r.over !== 'won') faults.push('pas de victoire');
  if (!(r.left > 50_000)) faults.push(`temps ${r.left}`);
  if (r.sides.some((n) => n < 0)) faults.push(`corps hors d'atteinte : ${r.sides}`);
  if (r.takes.join() !== '1,2,3,3') faults.push(`dépeçages ${r.takes}`);
  if (tail && (r.cut !== 1 || r.queue !== 1)) faults.push(`queue au sol ${r.cut}, dépecée ${r.queue}`);
  if (!r.menu) faults.push('G ne termine pas');
  if (!r.said.shown || r.said.dealt !== 1 || r.said.loot < (tail ? 3 : 2)) faults.push(`bilan ${JSON.stringify(r.said)}`);
  check(`${id}${tail ? ' et sa queue' : ''}`, !faults.length, faults.join(' | '));
}

/** À deux : la queue pendant le combat, le corps après, chacun son butin, la fin au second vote. */
async function together() {
  const a = await open('', CARVE.sure - 1); // la gemme est due à A
  await a.fill('#pseudo', 'Ana');
  await a.click('#create');
  await a.waitForFunction(() => document.getElementById('room-code').textContent.length === 4);
  const b = await open(`&salon=${await a.textContent('#room-code')}`);
  await b.keyboard.type('Bob');
  await b.keyboard.press('Enter');
  await a.waitForFunction(() => document.getElementById('members').textContent.includes('Bob'));
  await a.click('#foe [value=vouivre]');
  await a.click('#fight');
  const both = (f, arg) => Promise.all([a, b].map((p) => p.evaluate(f, arg)));
  const wait = (p, f, text) => p.waitForFunction(f, null, { timeout: 12_000 }).then(() => true, () => { check(text, false, 'jamais'); return false; });
  for (const p of [a, b]) await p.waitForFunction(() => document.getElementById('menu').hidden && window.maquette3d.allies[0]?.seen, null, { timeout: 15_000 });
  await both(() => {
    const m = window.maquette3d;
    m.stop();
    let last = performance.now();
    let rest = 0;
    setInterval(() => { const now = performance.now(); rest = Math.min(200, rest + now - last); last = now; for (; rest >= 1000 / 60; rest -= 1000 / 60) { Object.assign(m.hero.h, { hp: 100, grace: 30 }); m.step(1000 / 60); } }, 8);
  });
  const hit = (part, damage) => a.evaluate((h) => window.maquette3d.link.send({ t: 'hit', back: true, x: 0, y: 0, h: 1, ...h }), { part, damage });
  for (let i = 0; i < 40 && !(await a.evaluate(() => window.maquette3d.state().shown.includes('queue'))); i++) { await hit('queue', 250); await a.waitForTimeout(120); }
  await wait(b, () => window.maquette3d.debris.some((d) => d.skin && d.piece.position.y <= d.floor + 0.05), 'B voit la queue au sol');
  const go = (p, cut) => p.evaluate((cut) => {
    const m = window.maquette3d;
    const at = cut === 'queue' ? m.debris.find((d) => d.skin).piece.position : { x: m.sim.x, z: m.sim.y + 5 };
    m.hero.pos.set(at.x, 0, at.z);
    window.had = Object.values(m.bag).reduce((s, n) => s + n, 0);
  }, cut);
  const cutUp = async (p, cut) => { await go(p, cut); await p.waitForTimeout(80); await p.evaluate(() => window.maquette3d.play({ burst: true })); return p.waitForFunction(() => Object.values(window.maquette3d.bag).reduce((s, n) => s + n, 0) === window.had + 1, null, { timeout: 6000 }).then(() => true, () => false); };
  check('B dépèce la queue en plein combat', await cutUp(b, 'queue'));
  check('la queue de A est toujours là', await a.evaluate(() => window.maquette3d.debris.some((d) => d.skin)));
  for (let i = 0; i < 40; i++) await hit('corps', 700);
  for (const p of [a, b]) await wait(p, () => window.maquette3d.gather?.ready, 'la récolte commence chez les deux');
  const bags = await both(() => ({ ...window.maquette3d.bag }));
  check('A dépèce le corps', await cutUp(a, 'corps'));
  const gem = gemOf('vouivre');
  check('A avait attendu quatre victoires : sa gemme tombe au premier coup de couteau', (await a.evaluate(() => window.maquette3d.bag))[gem] === 1);
  check('B n’a rien reçu de ce que A a pris', total(await b.evaluate(() => window.maquette3d.bag)) === total(bags[1]));
  await a.evaluate(() => window.maquette3d.keys.add('KeyG'));
  await wait(b, () => window.maquette3d.gather?.votes.length === 1, 'B voit le vote de A');
  await b.waitForTimeout(400);
  check('un seul vote ne suffit pas', (await both(() => Boolean(window.maquette3d.gather))).every(Boolean));
  await b.evaluate(() => window.maquette3d.keys.add('KeyG'));
  for (const p of [a, b]) await wait(p, () => !window.maquette3d.gather && !document.getElementById('menu').hidden, 'le second vote ramène au menu');
  for (const [p, name, dealt] of [[a, 'A', 1], [b, 'B', 0]]) {
    const rows = await p.evaluate(() => [...document.querySelectorAll('#report tr')].map((tr) => [...tr.children].map((c) => c.textContent)));
    const of = (what) => rows.find((r) => r[0] === what)?.slice(1).map(Number);
    check(`${name} : le bilan montre les deux joueurs`, rows[0].join() === ',Ana,Bob' && of('Dégâts')[0] >= dealt && of('Dégâts')[1] === 0 && of('Parties cassées')[0] === 1, `${of('Dégâts')} dégâts`);
  }
  for (const [p, name] of [[a, 'A'], [b, 'B']]) {
    const [food, told] = await p.evaluate(() => [window.maquette3d.vault.save.food, document.getElementById('report').textContent.includes('Chair de reptile×1')]);
    check(`${name} : un coup de couteau, une part de viande, dite au bilan`, food.reptile === 1 && told, JSON.stringify(food));
  }
  await b.waitForTimeout(600);
  for (const p of [a, b]) await p.click('#report-close');
  await b.click('#fight');
  for (const p of [a, b]) await wait(p, () => document.getElementById('menu').hidden && document.getElementById('report').hidden && !window.maquette3d.state().over, 'un nouveau combat repart chez les deux');
  check('A : la gemme remet son attente à zéro', !(await a.evaluate(() => window.maquette3d.vault.save.dry.vouivre)));
}

try {
  const all = Object.keys(BOSSES);
  const jobs = [];
  if (what !== 'deux') {
    const list = ['tout', 'seul'].includes(what) ? all : what.split(',');
    for (let i = 0; i < 3; i++) jobs.push((async () => { const page = await open(); while (list.length) { const id = list.shift(); await alone(page, id).catch((e) => check(id, false, e.message.split('\n')[0])); } await page.context().close(); })());
  }
  await Promise.all(jobs);
  if (what === 'tout' || what === 'deux') await together(); // à part : il lui faut la vraie vitesse
} catch (e) {
  check('déroulé complet', false, e.message.split('\n')[0]);
} finally {
  await browser.close();
  await web.close();
  game.closeAllConnections();
  game.close();
}
console.log(failed ? `${failed} échec(s)` : 'tout est bon');
process.exit(failed ? 1 : 0);
