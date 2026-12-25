import { readFileSync } from 'node:fs';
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

export default defineConfig({
  plugins: [packedModels],
  assetsInclude: ['**/*.glb'],
  server: { port: 5180, strictPort: true, fs: { allow: ['..'] } }, // shared/ est hors de proto/
});
