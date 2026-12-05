import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: local('./'),
  base: './',
  publicDir: false,
  build: { target: "esnext", rollupOptions: { input: { preview: local("./index.html"), diagnostic: local("./diagnostic.html") } } },
  cacheDir: local('../../../node_modules/.vite-rajasthan-056c/'),
  css: { postcss: { plugins: [] } },
  server: {
    host: '127.0.0.1', port: 4085, strictPort: true,
    fs: { allow: [
      local('./'),
      local('../code-first-phase-05-6a/'),
      local('../code-first-phase-05-6b/'),
      local('../code-first-phase-05-1/foundation/data/'), local('../../../node_modules/'),
    ] },
    watch: { ignored: ['**/review/**'] },
  },
});
