import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: local('./'),
  base: './',
  publicDir: false,
  cacheDir: local('../../../node_modules/.vite-rajasthan-054a/'),
  css: { postcss: { plugins: [] } },
  server: {
    host: '127.0.0.1', port: 4078, strictPort: true,
    fs: { allow: [
      local('./'), local('../research/junagarh/materials/'), local('../code-first-phase-04-1/stone/'),
      local('../code-first-phase-05-1/foundation/data/'), local('../../../node_modules/'),
    ] },
    watch: { ignored: ['**/review/**'] },
  },
});
