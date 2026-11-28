import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  publicDir: false,
  css: { postcss: { plugins: [] } },
  server: {
    host: '127.0.0.1',
    port: 4072,
    strictPort: true,
    fs: { allow: [
      fileURLToPath(new URL('.', import.meta.url)),
      fileURLToPath(new URL('../research/junagarh/materials/', import.meta.url)),
      fileURLToPath(new URL('../code-first-phase-04-1/stone/', import.meta.url)),
      fileURLToPath(new URL('../../../node_modules/', import.meta.url)),
    ] },
    watch: { ignored: ['**/review/**'] },
  },
});
