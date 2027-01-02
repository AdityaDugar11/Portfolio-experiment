import approved from '../code-first-phase-05-8f-9/vite.config.mts'
import { resolve } from 'node:path'
import { copyFileSync, mkdirSync, existsSync } from 'node:fs'
import type { Plugin } from 'vite'
const root=import.meta.dirname
// The reviewed map packs and native scans are immutable. Keep only code and CSS locally.
const reference:Plugin={name:'reference-existing-packs',enforce:'post',generateBundle(_,bundle){
  for(const [name,file] of Object.entries(bundle)){
    if(file.type!=='asset'||!/^assets\/.*\.(?:bin|jpg|webp|glb|png)$/.test(name))continue
    if(!existsSync(resolve(root,'../code-first-phase-05-9a/dist',name)))this.error('Missing review dependency '+name)
    delete bundle[name]
  }
}}
// Serve the installed Three.js ESM distribution once to the page and module workers.
const vendor='/vendor/three.module.js'
const external=(id:string)=>id===vendor
const runtime:Plugin={name:'local-three',enforce:'pre',resolveId(id){
  if(id==='three')return {id:vendor,external:true}
},writeBundle(){
  const to=resolve(root,'dist/vendor')
  mkdirSync(to,{recursive:true})
  for(const file of ['three.module.js','three.core.js'])copyFileSync(resolve(root,'../../../node_modules/three/build',file),resolve(to,file))
}}
export default {...approved,
 build:{...approved.build,rollupOptions:{external},reportCompressedSize:false},
 worker:{...approved.worker,format:'es',plugins:()=>[runtime,...(approved.worker?.plugins?.()??[])],rollupOptions:{external}},
 plugins:[runtime,...(approved.plugins??[]),reference],root,cacheDir:resolve(root,'dist/cache')}
