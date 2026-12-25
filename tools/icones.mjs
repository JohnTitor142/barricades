// Refait les icônes du menu à partir des modèles 3D, après un changement d'arme ou d'objet (tools/blender/armes.py).
// node tools/icones.mjs [pixels]   → client/src/maquette3d/assets/icones.png et icones.json
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const size = Number(process.argv[2] ?? 40);
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
  await page.route('**/objets.glb', (r) => r.fulfill({ body: readFileSync('tools/blender/objets.glb'), contentType: 'model/gltf-binary' }));
  await page.goto(`${server.resolvedUrls.local[0]}atelier.html`);
  await page.waitForFunction(() => window.atelier, null, { timeout: 45_000 });
  const { url, ...map } = await page.evaluate((size) => window.atelier(size), size);
  writeFileSync('client/src/maquette3d/assets/icones.png', Buffer.from(url.split(',')[1], 'base64'));
  writeFileSync('client/src/maquette3d/assets/icones.json', `${JSON.stringify(map)}\n`);
  console.log(`${Object.keys(map.places).length} icônes de ${size} pixels`);
} finally {
  await browser.close();
  await server.close();
}
