import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./', import.meta.url));
const repo = fileURLToPath(new URL('../../../', import.meta.url));

export default defineConfig({
  root,
  base: './',
  server: { host: '127.0.0.1', port: 4093, strictPort: true, fs: { allow: [repo] } },
  build: { outDir: 'dist', assetsInlineLimit: 0 },
});
