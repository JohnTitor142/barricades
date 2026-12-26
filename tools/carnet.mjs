// Filme chaque attaque de chaque monstre dans le vrai jeu, pour le carnet de chasse. À relancer après un changement de monstre.
// node tools/carnet.mjs [monstre,monstre]   → client/src/maquette3d/assets/carnet/<monstre>.webp et films.json   (27 monstres : 3 à 4 min)
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { BOSSES } from '../shared/src/content/bosses.ts';
import { filmOf } from '../shared/src/notes.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = 'client/src/maquette3d/assets/carnet';
const [WIDE, HIGH] = [256, 144]; // taille d'une image
const only = process.argv[2]?.split(',');

/** À quelle distance se tient le chasseur ; négative : derrière lui. */
function spot(a, sheet) {
  const able = (angle) => Array.from({ length: 45 }, (_, d) => d).filter((d) => d >= 6 && a.range(d, angle, () => 0));
  const [ahead, behind] = [able(0), able(Math.PI)];
  if (ahead.length) return ahead[Math.floor(ahead.length * 0.3)];
  if (behind.length) return -behind[Math.floor(behind.length * 0.3)];
  return Math.round(4 * sheet.size) + 4; // il ne vient qu'en suite d'un autre coup
}

const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, strictPort: false, hmr: false } });
await server.listen();
const browser = await chromium.launch();
mkdirSync(OUT, { recursive: true });
const index = existsSync(`${OUT}/films.json`) ? JSON.parse(readFileSync(`${OUT}/films.json`, 'utf8')) : {};
const todo = Object.values(BOSSES).filter((sheet) => !only || only.includes(sheet.id));
/** Trois pages filment en parallèle. */
async function shoot() {
  const page = await browser.newPage({ viewport: { width: 2 * WIDE, height: 2 * HIGH } });
  page.on('pageerror', (e) => { process.exitCode = 1; console.error('ERREUR DE PAGE', e.message); });
  await page.goto(`${server.resolvedUrls.local[0]}?bourg=non`, { timeout: 120_000 });
  await page.waitForFunction(() => window.maquette3d, null, { timeout: 90_000 });
  for (let sheet = todo.shift(); sheet; sheet = todo.shift()) {
    const { id } = sheet;
    await page.evaluate((id) => window.maquette3d.summon(id), id);
    const plan = sheet.attacks.map((a) => ({ id: a.id, far: spot(a, sheet), size: sheet.size, times: filmOf(a).slice(0, -1) }));
    // Au repos : quelles parties une épée atteint, et la hauteur de la tête. Sert à la vue d'ensemble du carnet.
    const rest = await page.evaluate((id) => {
      const m = window.maquette3d;
      m.stop(); m.choose(id); m.play({}); m.place(0, 25, 0, 0, 0); m.sim.cooldown = 1e9;
      for (let i = 0; i < 40; i++) m.step(1000 / 60);
      const low = {};
      for (const p of m.parts()) low[p.name] = Math.min(low[p.name] ?? 99, ...p.discs.map((d) => d.y - d.r));
      return Object.fromEntries(Object.entries(low).map(([name, y]) => [name, Math.round(10 * Math.max(0, y)) / 10]));
    }, id);
    const url = await page.evaluate(([foe, plan, WIDE, HIGH]) => {
      const m = window.maquette3d;
      const sheet = Object.assign(document.createElement('canvas'), { width: WIDE * Math.max(...plan.map((p) => p.times.length)), height: HIGH * plan.length });
      const paper = sheet.getContext('2d');
      const view = document.getElementById('view');
      const follow = m.view.follow.bind(m.view);
      let middle = null;
      m.view.follow = (hero, lean, ms, aspect) => follow(hero.clone().copy(middle ?? hero), null, 1e6, aspect);
      plan.forEach(({ id, far, times, size }, row) => {
        m.stop();
        m.choose(foe);
        document.getElementById('auto').checked = false;
        document.getElementById('training').checked = true;
        m.place(0, 0, 0, -Math.abs(far), far > 0 ? 0 : Math.PI);
        middle = m.hero.seen.clone().set(0, 0, -(Math.abs(far) * 0.5 + 2 * size));
        Object.assign(m.view.goal, { yaw: 1.15, tilt: 17, view: Math.min(84, Math.abs(far) + 13 * size) });
        Object.assign(m.view.now, m.view.goal);
        m.sim.hp = 1e6;
        m.play({});
        m.begin(id);
        times.forEach((t, column) => {
          while (m.state().attack && m.state().time < t) { Object.assign(m.hero.h, { hp: 100, grace: 100 }); m.step(1000 / 60); }
          m.advance(1);
          paper.drawImage(view, column * WIDE, row * HIGH, WIDE, HIGH);
        });
      });
      m.view.follow = follow;
      return sheet.toDataURL('image/webp', 0.72);
    }, [id, plan, WIDE, HIGH]);
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    writeFileSync(`${OUT}/${id}.webp`, bytes);
    index[id] = { rest, films: Object.fromEntries(sheet.attacks.map((a) => [a.id, filmOf(a)])) };
    console.log(`${id} : ${plan.length} films, ${Math.round(bytes.length / 1024)} Ko`);
  }
}
try {
  await Promise.all([shoot(), shoot(), shoot()]);
  writeFileSync(`${OUT}/films.json`, `${JSON.stringify(Object.fromEntries(Object.keys(BOSSES).filter((id) => index[id]).map((id) => [id, index[id]])))}\n`);
} finally {
  await browser.close();
  await server.close();
}
