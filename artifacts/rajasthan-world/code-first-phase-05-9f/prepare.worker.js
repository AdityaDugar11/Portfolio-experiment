import * as T from 'three'
import { sites } from './layout.js'
import { terrain } from './landscape.js'
import { monuments } from './monuments.js'
import { defenses } from './defenses.js'
import { summit } from './paths.js'

self.onmessage=({data:verify})=>{
  const start=performance.now(),m=new Proxy({},{get:(o,k)=>o[k]??={key:k}})
  const ground=terrain(m,2),tree=ground.userData.tree
  const relief=performance.now()-start
  const walls=new T.Group(), audit=defenses(walls,m,ground.userData.surface)
  summit(walls,m,ground.userData.surface)
  const curtain=performance.now()-start-relief
  const transfer=[tree.buffer]
  const attribute=a=>{transfer.push(a.array.buffer);return [a.array,a.itemSize]}
  function encode(o){
    const g=o.geometry
    return {name:o.name,position:o.position.toArray(),range:o.userData.range,
      mesh:g&&{key:o.material.key,index:attribute(g.index),attributes:Object.entries(g.attributes).map(([k,a])=>[k,attribute(a)])},
      children:o.children.map(encode)}
  }
  const precincts=[1,2].map(tier=>{
    const root=new T.Group()
    monuments(root,sites,m,tier)
    return encode(root)
  })
  const data={ground:encode(ground),tree,walls:encode(walls),precincts,audit:verify?audit:null}
  self.postMessage({...data,relief,curtain,workerMs:performance.now()-start},transfer)
}
