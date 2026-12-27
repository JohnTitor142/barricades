// Coop contre les monstres téléchargés à la demande : deux vraies pages, un vrai serveur. Le combat s'ouvre-t-il chez les deux,
// les parties cassent-elles, l'altération prend-elle, la victoire paie-t-elle les bons matériaux ?
// node tools/meute.mjs [monstre,monstre]      Environ 10 s par monstre.
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { createApp } from '../server/src/app.ts';
import { MONSTRES } from '../shared/src/content/monstres/index.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const only = process.argv[2]?.split(',');
const game = createApp('').listen(0);
await new Promise((ok) => game.once('listening', ok));
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, strictPort: false, hmr: false, proxy: { '/api': `http://localhost:${game.address().port}`, '/ws': { target: `ws://localhost:${game.address().port}`, ws: true } } } });
await web.listen();
const base = web.resolvedUrls.local[0];
const browser = await chromium.launch();
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
let bad = 0;
const errors = [];
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { const draw = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => setTimeout(() => draw(f), 250); }); // sans carte graphique, dessiner bloque tout
  await page.addInitScript(() => { localStorage.sac ??= '{"v":1,"xp":1100}'; }); // tous les monstres ouverts
  if (query) await page.addInitScript(() => localStorage.setItem('sac', JSON.stringify({ v: 1, bag: {}, made: ['epee_cocatrix'], weapon: 'epee_cocatrix', worn: { casque: 'cuir_casque', plastron: 'cuir_plastron', bottes: 'cuir_bottes' } }))); // B : une épée empoisonnée
  await page.goto(`${base}?retard=0&bourg=non${query}`, { timeout: 120_000 });
  await page.waitForFunction(() => window.maquette3d && !document.getElementById('create').disabled, null, { timeout: 60_000 });
  return page;
};
const drive = (page) => page.evaluate(() => {
  const m = window.maquette3d;
  m.stop();
  let last = performance.now();
  let rest = 0;
  setInterval(() => { const now = performance.now(); rest = Math.min(200, rest + now - last); last = now; for (; rest >= 1000 / 60; rest -= 1000 / 60) { Object.assign(m.hero.h, { hp: 100, grace: 30 }); m.step(1000 / 60); } }, 8);
});
try {
  for (const { sheet, materials } of MONSTRES.filter((m) => !only || only.includes(m.sheet.id))) {
    const { id, parts, hp } = sheet;
    const faults = [];
    errors.length = 0;
    const a = await open('');
    await a.fill('#pseudo', 'Ana');
    await a.click('#create');
    await a.waitForFunction(() => document.getElementById('room-code').textContent.length === 4);
    const b = await open(`&salon=${await a.textContent('#room-code')}`);
    await b.keyboard.type('Bob');
    await b.keyboard.press('Enter');
    await a.waitForFunction(() => document.getElementById('members').textContent.includes('Bob'));
    await a.click(`#foe [value=${id}]`);
    await a.click('#fight');
    try {
      for (const p of [a, b]) await p.waitForFunction((id) => document.getElementById('menu').hidden && window.maquette3d.allies[0]?.seen && window.maquette3d.sim.sheet.id === id, id, { timeout: 15_000 });
      for (const p of [a, b]) await drive(p);
      const both = (f, arg) => Promise.all([a, b].map((p) => p.evaluate(f, arg)));
      const hit = (part, damage, more = {}) => b.evaluate((h) => window.maquette3d.link.send({ t: 'hit', back: true, x: 0, y: 0, h: 1, ...h }), { part, damage, ...more });
      for (const p of parts) { // B casse tout : chaque partie s'use de ce qu'elle prend
        for (let i = 0; i < 40 && !(await b.evaluate((part) => window.maquette3d.state().shown.includes(part), p.id)); i++) { await hit(p.id, 250); await sleep(120); }
      }
      await sleep(400);
      const shown = await both(() => window.maquette3d.state().shown.join());
      if (shown.some((s) => s.split(',').length !== parts.length)) faults.push(`parties cassées : ${shown.join(' et ')}`);
      if (sheet.frail.poison) { // des coups légers, jusqu'à ce que le poison prenne
        for (let i = 0; i < 200 && !(await b.evaluate(() => window.maquette3d.sim.ailing.flare.n)); i++) { await hit('corps', 5); await sleep(60); }
        await Promise.all([a, b].map((p) => p.waitForFunction(() => window.maquette3d.sim.ailing.flare.kind === 'poison', null, { timeout: 3000 }).catch(() => {}))); // une page qui dessine lentement l'apprend un peu plus tard
        const flares = await both(() => window.maquette3d.sim.ailing.flare.kind);
        if (flares.some((k) => k !== 'poison')) faults.push(`poison : ${JSON.stringify(flares)}`);
      }
      for (let left = await b.evaluate(() => window.maquette3d.sim.hp); left > 0; left -= 700) await hit('corps', 700);
      await Promise.all([a, b].map((p) => p.waitForFunction(() => window.maquette3d.state().over === 'won', null, { timeout: 6000 }))).catch(() => faults.push('pas de victoire'));
      await sleep(400);
      const want = JSON.stringify(Object.entries([sheet.trophy, ...parts.map((p) => p.gives)].reduce((s, g) => { for (const [k, n] of Object.entries(g ?? {})) s[k] = (s[k] ?? 0) + n; return s; }, {})).sort());
      const bags = await both(() => JSON.stringify(Object.entries(window.maquette3d.bag).sort()));
      if (bags.some((x) => x !== want)) faults.push(`butin ${bags.join(' et ')}, attendu ${want}`);
    } catch (e) { faults.push(e.message.split('\n')[0]); }
    if (errors.length) faults.push(`erreurs : ${[...new Set(errors)].join(' ; ')}`);
    if (faults.length) bad++;
    console.log(`${faults.length ? 'NON' : 'ok '} ${id} (${hp} PV, ${Object.keys(materials).length} matériaux) ${faults.join(' | ')}`);
    await a.close();
    await b.close();
  }
} finally {
  await browser.close();
  await web.close();
  game.closeAllConnections();
  game.close();
}
console.log(bad ? `${bad} échec(s)` : 'tout est bon');
process.exit(bad ? 1 : 0);
