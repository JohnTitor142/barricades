import { createRequire } from 'node:module'; import { createServer } from 'vite'; import { BOSSES } from '../shared/src/content/bosses.ts';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, hmr: false } }); await server.listen();
const b = await chromium.launch(); const p = await b.newPage(); await p.goto(server.resolvedUrls.local[0], { timeout: 120000 }); await p.waitForFunction(() => window.maquette3d, null, { timeout: 90000 });
for (const id of ['cyclope','golem','meduse','spectre','strige','treant','hydre']) { await p.evaluate((id) => window.maquette3d.summon(id), id);
 const o = await p.evaluate(([id, at]) => { const m = window.maquette3d; const out = [];
  for (const [n, total] of at) { m.stop(); m.choose(id); m.play({}); m.place(0, 12, 0, 0, 0); m.sim.cooldown = 1e9; m.begin(n); let best = [99]; for (let t = 0; t < total - 20; t += 1000/60) { Object.assign(m.hero.h, { hp: 100, grace: 100 }); m.step(1000/60); const h = Math.min(...m.parts().find((q) => q.name === 'tête').discs.map((d) => d.y - d.r)); if (h < best[0]) best = [h, m.sim.time]; } out.push(`${n} ${best[0].toFixed(1)}m@${Math.round(best[1])}/${total}`); }
  return out.join('  '); }, [id, BOSSES[id].attacks.map((a) => [a.id, a.total])]); console.log(id, o); }
await b.close(); await server.close();
