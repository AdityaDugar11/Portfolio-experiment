import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vite';
import previous from '../code-first-phase-05-7c/vite.config.mts';

const local=(path:string)=>fileURLToPath(new URL(path,import.meta.url));

export default defineConfig(mergeConfig(previous,{
  root:local('./'),
  cacheDir:local('../../../node_modules/.vite-rajasthan-057d/'),
  server:{port:4089,fs:{allow:[local('./'),local('../code-first-phase-05-7c/')]}},
}));
