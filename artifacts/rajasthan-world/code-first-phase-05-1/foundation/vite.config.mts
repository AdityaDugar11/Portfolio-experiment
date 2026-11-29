import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: local('.'),
  base: './',
  publicDir: false,
  cacheDir: local('../../../../node_modules/.vite-rajasthan-051a/'),
  css: { postcss: { plugins: [] } },
  server: {
    host: '127.0.0.1',
    port: 4073,
    strictPort: true,
    fs: { allow: [local('../'), local('../../code-first-phase-04-1/stone/'),
      local('../../code-first-phase-04-1/sand/'), local('../../code-first-phase-04-1/landscape/'), local('../../../../node_modules/')] },
    watch: { ignored: ['**/review/**'] },
  },
});
