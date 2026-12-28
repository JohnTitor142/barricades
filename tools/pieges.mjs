// Pièges et capture dans la vraie page : vraies touches, monstre qui marche dessus, fumigène, butin.   node tools/pieges.mjs [prefixe_captures]
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const web = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, strictPort: false, hmr: false } });
await web.listen();
const browser = await chromium.launch();
let failed = 0;
const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok ' : 'NON'} ${what}${detail === '' ? '' : ` : ${JSON.stringify(detail)}`}`); };
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: shots ? 2 : 1 });
  page.on('pageerror', (e) => check('page sans erreur', false, e.message));
  await page.addInitScript(() => { try { localStorage.sac ??= '{"v":1,"xp":1100,"taught":["vu"]}'; } catch { /* stockage refusé */ } });
  await page.goto(`${web.resolvedUrls.local[0]}?bourg=non`);
  await page.waitForFunction(() => window.maquette3d && !document.getElementById('fight').disabled, null, { timeout: 45_000 });
  if (await page.isVisible('#teach')) await page.click('#teach-close');
  await page.click('#foe [value=vouivre]');
  await page.click('#fight');
  await page.evaluate(() => { document.getElementById('auto').checked = false; const m = window.maquette3d; m.stop(); for (let i = 0; i < 400; i++) m.step(1000 / 60); m.place(0, 14, 0, 0, 0); });
  const run = (ms) => page.evaluate((n) => { const m = window.maquette3d; for (let i = 0; i < n; i++) m.step(1000 / 60); const { sim, hero: { h } } = m; return { traps: sim.traps.length, held: sim.ailing.held?.kind ?? null, gear: { ...h.gear }, action: h.action, hp: h.hp, t: h.t, over: m.state().over, caught: sim.caught, daze: m.state().gauge }; }, Math.round((ms * 60) / 1000));
  const shot = async (name) => { if (!shots) return; await page.evaluate(() => { window.maquette3d.advance(1); }); await page.waitForTimeout(300); await page.screenshot({ path: `${shots}-${name}.png` }); };

  await page.keyboard.press('Digit3');
  let s = await run(400);
  check('3 : il pose la fosse, à genoux', s.action === 'trap' && s.gear.fosse === 1, s);
  await shot('pose');
  s = await run(2400);
  check('la fosse est au sol', s.traps === 1 && s.gear.fosse === 0, s);
  await page.evaluate(() => { const m = window.maquette3d; const t = m.sim.traps[0]; m.place(t.x, t.y + 9, t.x, t.y - 9, 0); m.hero.h.gear.fosse = 0; });
  await shot('attente');
  let steps = 0;
  while (!(s = await run(250)).held && steps++ < 40);
  check('le monstre marche dessus et tombe dedans', s.held === 'fosse' && !s.traps, { ...s, steps });
  await run(500);
  await shot('fosse');
  const deep = await page.evaluate(() => { const m = window.maquette3d; m.advance(1); return m.actor().position.y; });
  check('il est enfoncé dans le trou', deep < -0.3, deep);
  s = await run(7000);
  check('il en ressort', !s.held, s);

  await page.evaluate(() => { const m = window.maquette3d; m.place(0, 9, 0, -9, 0); });
  await page.keyboard.press('Digit4');
  await run(1100);
  await run(400);
  await page.evaluate(() => { const m = window.maquette3d; const t = m.sim.traps.at(-1); Object.assign(m.sim, { x: t.x, y: t.y, hp: Math.round(0.2 * m.sim.full) }); });
  s = await run(500);
  check('4 : le piège électrique le prend', s.held === 'foudre' && s.daze > 0.25, s);
  await shot('foudre');
  const before = await page.evaluate(() => ({ ...window.maquette3d.bag }));
  await page.keyboard.press('Digit5');
  s = await run(500);
  await shot('lancer');
  s = await run(700);
  check('5 : la fumigène le capture', s.over === 'won' && s.caught, s);
  await run(200);
  await shot('capture');
  const after = await page.evaluate(() => ({ ...window.maquette3d.bag }));
  const gained = Object.values(after).reduce((a, b) => a + b, 0) - Object.values(before).reduce((a, b) => a + b, 0);
  check('trophée et quatre morceaux d’un coup, sans couteau', gained === 7, { before, after }); // Vouivre : 3 écailles sûres
  await run(3500);
  await page.waitForFunction(() => !document.getElementById('report').hidden, null, { timeout: 8000 });
  const title = await page.textContent('#report h2');
  check('le bilan dit « Capture réussie »', title === 'Capture réussie', title);
  await shot('bilan');
} finally {
  await browser.close();
  await web.close();
}
process.exitCode = failed ? 1 : 0;
