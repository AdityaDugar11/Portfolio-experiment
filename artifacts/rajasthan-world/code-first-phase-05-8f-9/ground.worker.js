import * as T from 'three'
import {buildRelief} from '../code-first-phase-05-8d/terrain'
import {fortifications,entrances} from '../code-first-phase-05-6b/fortifications'
import {cinematicEntrance,courts} from '../code-first-phase-05-6b/forecourt'
import {buildings} from '../code-first-phase-05-6b/palaces'
import {closeBastionSeams,mapArchReveals} from '../code-first-phase-05-6c/mapping'
import {repairJunctions} from '../code-first-phase-05-7d/junctions'
import {terrain,exposedRock,scrub,establishedTrees} from '../code-first-phase-05-4d/geometry'
import {buildFort} from '../code-first-phase-05-4d/architecture'
import {buildReconstruction} from '../code-first-phase-05-4d/reconstruction'
import {terrain as ridge,vegetation,outcrops} from '../code-first-phase-05-6b/environment'

// Only numeric geometry crosses threads. PBR shaders, clipping and lights stay with the renderer.
self.onmessage=async({data:id})=>{
  const start=performance.now(), own=x=>x, transfer=new Set()
  const m=new Proxy({}, {get:(target,k)=>target[k]??={slot:k}})
  const list=[],metrics={}
  const response=await fetch('/lod/'+id+'-4.bin?rev=9d')
  if(!response.ok)throw Error('Missing local grid '+id)
  const samples=new Float32Array(await response.arrayBuffer())
  self.__grid=samples
  metrics.gridBytes=samples.byteLength
  metrics.gridWait=performance.now()-start
  if(id===3)list.push(new T.Mesh(buildRelief(true),m.terrain))
  else if(id===1){
    list.push(...terrain(m,own),exposedRock(m,own),scrub(m,own),establishedTrees(m,own))
    for(const g of [buildFort(m,own),buildReconstruction(m,own)])list.push(...g.children)
  }else{
    const ground=ridge(m)
    const trees=vegetation(m,ground.surface)
    trees.foliage.slot='leaves'
    list.push(ground.mesh,...trees.group.children,outcrops(m,ground.surface).mesh)
    const materials=new Proxy({}, {get:(target,k)=>target[k]??=Object.assign(new T.MeshStandardMaterial(),{slot:k})})
    materials.rubble.map={repeat:{x:6/4.72}}
    const defense=fortifications(materials,ground.surface),{g,documented}=entrances(materials)
    const gate=cinematicEntrance(materials),root=new T.Group()
    documented.visible=false
    root.add(...defense.objects,g,gate,courts(materials),...buildings(materials))
    ;[gate,documented,...defense.objects].forEach(closeBastionSeams)
    mapArchReveals(root.children)
    metrics.footings=defense.metrics
    metrics.junctions=repairJunctions(root,materials,{origin:new T.Vector3(),sample:ground.surface},1,false,own).metrics
    root.updateMatrixWorld(true)
    root.traverseVisible(o=>{
      if(!o.isMesh)return
      o.geometry.applyMatrix4(o.matrixWorld)
      list.push(o)
    })
  }
  if(list[id===1?1:0].geometry.attributes.position.count*2!==samples.length)throw Error('Stale local grid')
  const pack=a=>{
    if(!a)return null
    transfer.add(a.array.buffer)
    return [a.array,a.itemSize,a.normalized]
  }
  const meshes=list.map(o=>({
    attributes:Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,a])=>[k,pack(a)])),
    index:pack(o.geometry.index),matrix:pack(o.instanceMatrix),color:pack(o.instanceColor),
    slot:o.material.slot,name:o.name,receiveShadow:o.receiveShadow,castShadow:o.castShadow
  }))
  self.postMessage({meshes,metrics,workerMs:performance.now()-start,requests:performance.getEntriesByType('resource').map(e=>e.toJSON())},[...transfer])
}
