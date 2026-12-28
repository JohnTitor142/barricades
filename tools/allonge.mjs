// L'arme qu'on voit va-t-elle aussi loin que les règles ? Pour chaque coup : distance maximale de la pointe pendant la frappe, contre `reach`.
// node tools/allonge.mjs   (longueurs de la poignée à la pointe : LENGTHS, à tenir d'accord avec tools/blender/)
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const LENGTHS = JSON.parse(process.argv[2] ?? '{"sword":2.5,"blade_R":1.55,"blade_L":1.55,"lance":3.35}');
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
  page.on('pageerror', (e) => console.error(e.message));
  await page.goto(`${server.resolvedUrls.local[0]}?bourg=non`);
  await page.waitForFunction(() => window.maquette3d, null, { timeout: 60_000 });
  const rows = await page.evaluate((lengths) => {
    const m = window.maquette3d;
    m.stop();
    const out = [];
    for (const id of ['epee', 'lames', 'lance']) {
      m.pick(id);
      const { weapon } = m.hero;
      for (const [name, move] of Object.entries(weapon.moves)) {
        if (name === 'tackle') continue; // coup d'épaule
        for (const charge of move.charges ? [0, 90] : [0]) { // 90 ticks : dernier palier, la frappe part d'une autre pose
          m.place(0, 0, 0, 40, 0);
          const { hero } = m;
          const row = { coup: `${id}/${name}${charge ? ' chargé' : ''}`, portee: move.reach, pointe: 0, 'plus bas': 9 };
          Object.assign(hero.h, { action: 'attack', move: name, drawn: true, facing: 0, t: 0, charge });
          for (let i = 0; i < 30; i++) hero.mimic(0, 0, false);
          for (const hit of move.hits) {
            for (let ms = move.windup + hit.from; ms <= move.windup + hit.to; ms += 1000 / 60) {
              hero.h.t = Math.round((ms * 60) / 1000);
              hero.mimic(0, 0, false);
              hero.place();
              hero.root.updateMatrixWorld(true);
              hero.root.traverse((o) => {
                if (!o.isBone || !lengths[o.name]) return;
                const tip = o.localToWorld(o.position.clone().set(0, lengths[o.name], 0));
                row.pointe = Math.max(row.pointe, Math.hypot(tip.x - hero.pos.x, tip.z - hero.pos.z));
                row['plus bas'] = Math.min(row['plus bas'], tip.y);
              });
            }
          }
          row.manque = +(row.portee - row.pointe).toFixed(2);
          row.pointe = +row.pointe.toFixed(2);
          row['plus bas'] = +row['plus bas'].toFixed(2);
          out.push(row);
        }
      }
    }
    return out;
  }, LENGTHS);
  console.table(rows);
} finally {
  await browser.close();
  await server.close();
}
