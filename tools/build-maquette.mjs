// Fabrique une page unique (JavaScript et modèles inclus) d'une maquette.
// node tools/build-maquette.mjs <sortie.html> [client/maquette3d.html]
import { readFileSync, writeFileSync } from 'node:fs';
import { build } from 'vite';

const page = process.argv[3] ?? 'client/maquette.html';
const out = await build({ root: 'client', logLevel: 'warn', build: { outDir: 'dist-maquette', write: false, modulePreload: false, rollupOptions: { input: page } } });
const js = out.output.filter((o) => o.type === 'chunk').map((o) => o.code).join('\n');
const html = readFileSync(page, 'utf8').replace(/\s*<script type="module" src="[^"]+"><\/script>/, () => '').replace('</body>', () => `<script type="module">${js}</script>\n</body>`);
writeFileSync(process.argv[2], html);
console.log(process.argv[2], Math.round(html.length / 1024), 'Ko');
