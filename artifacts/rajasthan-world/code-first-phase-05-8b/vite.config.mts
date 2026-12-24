import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const local=(path:string)=>fileURLToPath(new URL(path,import.meta.url));
export default defineConfig({
  root:local('./'),
  cacheDir:local('../../../node_modules/.vite-rajasthan-058b/'),
  publicDir:false,
  build:{target:'esnext'},
  server:{host:'127.0.0.1',port:4091,strictPort:true,fs:{allow:[local('..'),local('../../..')]}},
});
