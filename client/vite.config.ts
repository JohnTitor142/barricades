import { defineConfig } from 'vite';

export default defineConfig({
  assetsInclude: ['**/*.glb'],
  server: { port: 5180, strictPort: true, fs: { allow: ['..'] } }, // shared/ est hors de proto/
});
