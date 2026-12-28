import approved from '../code-first-phase-05-8f-9/vite.config.mts'
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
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
export default {...approved,plugins:[...(approved.plugins??[]),reference],root,cacheDir:resolve(root,'dist/cache')}
