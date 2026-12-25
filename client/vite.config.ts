import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { defineConfig, type Plugin } from 'vite';

/** `import x from './modele.glb?gz'` : le modèle compressé, en base64, dans le code. Trois fois plus léger. */
const packedModels: Plugin = {
  name: 'modeles-compresses',
  enforce: 'pre',
  load(id) {
    if (!id.endsWith('.glb?gz')) return null;
    const file = id.slice(0, -3);
    this.addWatchFile(file);
    return `export default "${gzipSync(readFileSync(file), { level: 9 }).toString('base64')}"`;
  },
};

const page = (name: string) => fileURLToPath(new URL(name, import.meta.url));

export default defineConfig({
  plugins: [packedModels],
  assetsInclude: ['**/*.glb'],
  // Le jeu en accueil, l'ancien prototype 2D sur /p0.html. Seuil : les modèles sont dans le code.
  build: { chunkSizeWarningLimit: 8000, rollupOptions: { input: { index: page('index.html'), p0: page('p0.html') } } },
  server: { port: 5180, strictPort: true, fs: { allow: ['..'] }, proxy: { '/api': 'http://localhost:8000', '/ws': { target: 'ws://localhost:8000', ws: true } } }, // shared/ est hors de proto/
});
