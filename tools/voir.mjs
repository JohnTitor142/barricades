// Planche contact d'un monstre dans le rendu du jeu : sa silhouette sous quatre angles, puis chaque animation à quelques instants.
// node tools/voir.mjs <monstre> <sortie.png> [clip,clip…|silhouette] [largeur visible en m]   (environ 10 s)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const [id, out, some = '', wide = '22'] = process.argv.slice(2);
const view = Number(wide);
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false, hmr: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1100 } });
  page.on('pageerror', (e) => console.error(e.message));
  await page.route('**/modele.glb', (r) => r.fulfill({ body: readFileSync(`client/src/maquette3d/assets/monstres/${id}.glb`), contentType: 'model/gltf-binary' }));
  await page.goto(`${server.resolvedUrls.local[0]}planche.html`);
  await page.waitForFunction(() => window.planche, null, { timeout: 60_000 });
  const { shots, columns } = await page.evaluate(([some, view]) => {
    const shots = [];
    const canvas = document.querySelector('canvas');
    const take = (label, ...args) => { window.planche(...args); shots.push([label, canvas.toDataURL()]); };
    if (!some || some === 'silhouette') for (const [name, yaw, tilt] of [['face', 0, 12], ['trois quarts', 40, 25], ['profil', 90, 10], ['dos', 200, 30]]) take(name, yaw, tilt, view, 400, 1, view * 0.3, view * 0.28);
    const clips = window.planche.clips.filter(([name]) => some !== 'silhouette' && (!some || some.split(',').includes(name)));
    const n = some && some !== 'silhouette' ? 8 : 6;
    for (const [name, ms] of clips) for (let i = 0; i < n; i++) take(`${name} ${Math.round((ms * (i + 0.5)) / n)} ms`, 55, 18, view, some ? 400 : 270, 1, view * 0.3, view * 0.28, name, (ms * (i + 0.5)) / n);
    return { shots, columns: some ? 4 : 0 };
  }, [some, view]);
  const sheet = await browser.newPage({ viewport: { width: 1640, height: 200 } });
  const cell = ([label, url], i) => `<figure style="margin:1px;width:${columns || i < 4 ? 405 : 270}px"><img src="${url}" style="width:100%;display:block"><figcaption style="font:12px sans-serif;color:#eee">${label}</figcaption></figure>`;
  await sheet.setContent(`<body style="margin:0;background:#222;display:flex;flex-wrap:wrap">${shots.map(cell).join('')}`);
  await sheet.screenshot({ path: out, fullPage: true });
} finally {
  await browser.close();
  await server.close();
}
