import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vite';
import regional from '../code-first-phase-05-5a/vite.config.mts';

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig(mergeConfig(regional, {
  root: local('./'),
  cacheDir: local('../../../node_modules/.vite-rajasthan-057a/'),
  server: {
    port: 4086, strictPort:true,
    fs: { allow: [local('./'), local('../code-first-phase-05-5a/'), local('../code-first-phase-05-6a/'), local('../code-first-phase-05-6b/'), local('../code-first-phase-05-6c/')] },
  },
}));
