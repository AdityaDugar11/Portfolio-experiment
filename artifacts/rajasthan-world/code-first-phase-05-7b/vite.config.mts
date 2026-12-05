import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vite';
import regional from '../code-first-phase-05-7a/vite.config.mts';

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig(mergeConfig(regional, {
  root: local('./'),
  cacheDir: local('../../../node_modules/.vite-rajasthan-057b/'),
  server: {port:4087, fs:{allow:[local('./'),local('../code-first-phase-05-7a/')]}},
}));
