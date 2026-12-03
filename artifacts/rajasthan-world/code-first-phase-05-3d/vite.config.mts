import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vite';
import historical from '../code-first-phase-05-3c/vite.config.mts';

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig(mergeConfig(historical, {
  root: local('./'),
  cacheDir: local('../../../node_modules/.vite-rajasthan-053d/'),
  server: { port: 4077, fs: { allow: [local('./')] } },
}));
