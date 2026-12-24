// Photographie un modèle dans le rendu pixel art de la maquette (Playwright doit être installé sur la machine).
// node tools/planche.mjs <modele.glb> <prefixe_sortie> '[["jeu",yaw,tilt,largeur_m,pixels,zoom,hx,hz,clip,ms], ...]'
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const [glb, prefix, views] = process.argv.slice(2);
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1100 } });
  page.on('pageerror', (e) => console.error(e.message));
  await page.route('**/modele.glb', (r) => r.fulfill({ body: readFileSync(glb), contentType: 'model/gltf-binary' }));
  await page.goto(`${server.resolvedUrls.local[0]}planche.html`);
  await page.waitForFunction(() => window.planche, null, { timeout: 45_000 });
  for (const [name, ...args] of JSON.parse(views)) {
    // Même tick : le tampon WebGL est effacé après l'affichage.
    const url = await page.evaluate((a) => { window.planche(...a); return document.querySelector('canvas').toDataURL(); }, args);
    writeFileSync(`${prefix}-${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
  await server.close();
}
