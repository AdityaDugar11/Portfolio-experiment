import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vite';
import regional from '../code-first-phase-05-3d/vite.config.mts';

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig(mergeConfig(regional, {
  root: local('./'),
  cacheDir: local('../../../node_modules/.vite-rajasthan-055a/'),
  server: {
    port: 4082,
    fs: { allow: [local('./'), local('../code-first-phase-05-4d/')] },
  },
}));
