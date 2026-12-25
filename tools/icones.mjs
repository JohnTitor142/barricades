// Refait les icônes du menu à partir des modèles 3D, après un changement d'arme, d'objet (tools/blender/armes.py), de matériau (formes.py) ou de monstre.
// node tools/icones.mjs [pixels]   → client/src/maquette3d/assets/icones.png et icones.json
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const ASSETS = 'client/src/maquette3d/assets';
const size = Number(process.argv[2] ?? 40);
const server = await createServer({ root: 'client', configFile: 'client/vite.config.ts', logLevel: 'warn', server: { port: 0, strictPort: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
  for (const name of ['objets', 'formes']) await page.route(`**/${name}.glb`, (r) => r.fulfill({ body: readFileSync(`tools/blender/${name}.glb`), contentType: 'model/gltf-binary' }));
  await page.route('**/monstres/*.glb', (r) => { // la Vouivre et le Béhémoth sont rangés un dossier plus haut
    const id = new URL(r.request().url()).pathname.split('/').at(-1);
    const [own, old] = [`${ASSETS}/monstres/${id}`, `${ASSETS}/${id}`];
    return r.fulfill({ body: readFileSync(existsSync(own) ? own : old), contentType: 'model/gltf-binary' });
  });
  await page.goto(`${server.resolvedUrls.local[0]}atelier.html`);
  await page.waitForFunction(() => window.atelier, null, { timeout: 45_000 });
  for (const [make, file, pixels] of [['atelier', 'icones', size], ['portraits', 'portraits', 72]]) {
    const { url, ...map } = await page.evaluate(([make, pixels]) => window[make](pixels), [make, pixels]);
    writeFileSync(`${ASSETS}/${file}.png`, Buffer.from(url.split(',')[1], 'base64'));
    writeFileSync(`${ASSETS}/${file}.json`, `${JSON.stringify(map)}\n`);
    console.log(`${file} : ${Object.keys(map.places).length} images de ${pixels} pixels`);
  }
} finally {
  await browser.close();
  await server.close();
}
