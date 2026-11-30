import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: local('.'),
  base: './',
  publicDir: false,
  cacheDir: local('../../../../node_modules/.vite-rajasthan-052b-junagarh/'),
  css: { postcss: { plugins: [] } },
  server: {
    host: '127.0.0.1',
    port: 4074,
    strictPort: true,
    fs: {
      allow: [local('.'), local('../../research/junagarh/materials/'), local('../../../../node_modules/')],
    },
    watch: { ignored: ['**/review/**'] },
  },
});
