import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vite';
import previous from '../code-first-phase-05-7b/vite.config.mts';

const local=(path:string)=>fileURLToPath(new URL(path,import.meta.url));

export default defineConfig(mergeConfig(previous,{
  root:local('./'),
  cacheDir:local('../../../node_modules/.vite-rajasthan-057c/'),
  server:{port:4088,fs:{allow:[local('./'),local('../code-first-phase-05-7b/')]}},
}));
