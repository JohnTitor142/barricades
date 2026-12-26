// Peut-on casser chaque partie à l'épée ? Combien de temps chacune descend à hauteur de lame, attaque par attaque et étourdi.
// node tools/portee.mjs [monstre,monstre]      Une partie jamais à portée ne donne ses matériaux qu'à l'arc.
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { BOSSES } from '../shared/src/content/bosses.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const only = process.argv[2]?.split(',');
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'error', server: { port: 0, hmr: false } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${server.resolvedUrls.local[0]}?bourg=non`, { timeout: 120_000 });
await page.waitForFunction(() => window.maquette3d, null, { timeout: 90_000 });
let never = 0;
for (const [id, sheet] of Object.entries(BOSSES)) {
  if (only && !only.includes(id)) continue;
  await page.evaluate((id) => window.maquette3d.summon(id), id);
  const seen = await page.evaluate(([id, attacks]) => {
    const m = window.maquette3d;
    const TOP = 3.4; // BLADE_TOP de main.ts
    const STEP = 1000 / 60;
    const out = {};
    const look = (what) => { for (const p of m.parts()) if (p.discs.some((d) => d.y - d.r < TOP && d.y + d.r > 0)) { out[p.name] ??= {}; out[p.name][what] = (out[p.name][what] ?? 0) + STEP * 6; } };
    const fresh = () => { m.stop(); m.choose(id); m.play({}); m.place(0, 25, 0, 0, 0); m.sim.cooldown = 1e9; };
    const run = (what, ms) => { for (let t = 0, n = 0; t < ms; t += STEP, n++) { Object.assign(m.hero.h, { hp: 100, grace: 100 }); m.step(STEP); if (n % 6 === 0) look(what); } };
    fresh(); run('repos', 600);
    for (const [name, total] of attacks) { fresh(); m.begin(name); run(name, total - STEP); }
    fresh(); Object.assign(m.sim.stagger, { left: 5000, whole: 5000 }); run('étourdi', 3900);
    return out;
  }, [id, sheet.attacks.map((a) => [a.id, a.total])]);
  for (const name of ['tête', ...sheet.parts.map((p) => p.id).filter((p) => p !== 'tête')]) {
    const when = Object.entries(seen[name] ?? {}).map(([what, ms]) => (what === 'repos' ? 'au repos' : `${what} ${(ms / 1000).toFixed(1)} s`));
    if (!when.length) never++;
    console.log(`${when.length ? 'ok ' : 'NON'} ${id.padEnd(11)} ${name.padEnd(9)} ${when.join(', ') || 'jamais à portée'}`);
  }
}
await browser.close();
await server.close();
console.log(never ? `${never} partie(s) hors de portée d'épée` : 'tout est bon');
process.exit(never ? 1 : 0);
