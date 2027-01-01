import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const local=p=>import(pathToFileURL(process.cwd()+'/'+p))
const T=await local('../../../node_modules/three/build/three.module.js')
import fs from 'node:fs'
const {road,paths,rim,shores,sites,basins}=await local('./layout.js')
const veg=fs.readFileSync('../code-first-phase-05-8f-9/vegetation.js','utf8').replace(/^import .*$/gm,'').replaceAll('export ','')
const land=fs.readFileSync('./landscape.js','utf8').replace(/^import .*$/gm,'').replaceAll('export ','')
const {terrain,scrub,waterside,inside,route,court,path,bank,height}=new Function('T','rim','road','paths','sites','shores','basins',veg+'\n'+land+'\n return {terrain,scrub,waterside,inside,route,court,path,bank,height}')(T,rim,road,paths,sites,shores,basins)
const t=performance.now(),g=terrain({},2),s=g.userData.surface
console.log('Terrain',g.geometry.index.count/3,'tris',g.userData.tree.byteLength,'treeBytes',performance.now()-t,'ms')
const root=new T.Group()
const a=performance.now()
const source=fs.readFileSync('chittor.js','utf8')
const {gateFrame}=await local('./defenses.js')
const views=new Function('gateFrame',source.slice(source.indexOf('const ram=gateFrame'),source.indexOf('function sky(')).replace('export const poses','const poses')+'\nreturn Object.values(poses)')(gateFrame)
const vegetation=scrub(root,g,2,{},views)
console.log('placement',vegetation,'time',performance.now()-a)
assert.ok(Object.values(vegetation.clearances).every(c=>c>0&&Number.isFinite(c)))
assert.equal(vegetation.nursery.accepted,vegetation.accepted)
waterside(root,{},2,s)
for(const o of [g,...root.children.filter(o=>o.isMesh)]){
 let deg=0,invalid=0; const {position:p}=o.geometry.attributes,idx=o.geometry.index
 const u=new T.Vector3(),v=new T.Vector3(),w=new T.Vector3()
 for(let i=0;i<(idx||p).count;i+=3){
    const pick=j=>idx?idx.getX(i+j):i+j
    w.fromBufferAttribute(p,pick(0));u.fromBufferAttribute(p,pick(1)).sub(w);v.fromBufferAttribute(p,pick(2)).sub(w)
    const area=u.cross(v).lengthSq()
    if(area<1e-14)deg++
    if(!Number.isFinite(area))invalid++
 }
 console.log(o.name,deg,invalid);assert.equal(deg+invalid,0)
}
function deck(line,width,above){
 let d=Infinity,bad=0,point=null,n=0
 for(let j=1;j<line.length;j++){
  const [x,z,h=0]=line[j-1],[a,b,k=0]=line[j], len=Math.hypot(a-x,b-z)
  for(let t=0;t<1;t+=.25/len)for(let q=-width;q<=width;q+=.5){
   const u=x+(a-x)*t+(b-z)/len*q,v=z+(b-z)*t-(a-x)/len*q, y=h+(k-h)*t+above
   const delta=y-s(u,v)
   if(delta<d){d=delta;point=[u,v,y,s(u,v)]}
   if(delta<0||!Number.isFinite(delta))bad++
   n++
  }
 }
 assert.equal(bad,0,JSON.stringify({point,d,bad,n}))
 return {d,bad,point,n}
}
console.log('road',deck(road,3,.34))
const tested=paths.map(p=>deck(p,1.5,.053));console.log('paths',tested.reduce((n,r)=>n+r.n,0),'checks',Math.min(...tested.map(r=>r.d)),'min')
console.log('stairs',deck([[-245,18,0],[-239,52,-12.34]],1.675,.08))
console.log('palace',deck([[-160,901.75,0],[-160,909.91,-3.04]],9,.08))
console.log('court',Object.entries(sites).map(([k,[x,y,z]])=>[k,s(x,z)]))
const rocks=root.children.find(o=>o.name.includes('folded sandstone')),p=rocks.geometry.attributes.position
let roadClearance=Infinity,pathClearance=Infinity,buried=0,highest=0
for(let j=0;j<p.count;j++){
 const x=p.getX(j),z=p.getZ(j),d=p.getY(j)-s(x,z)
 roadClearance=Math.min(roadClearance,route(x,z)-3)
 pathClearance=Math.min(pathClearance,path(x,z)-1.5)
 if(d<0)buried++
 highest=Math.max(highest,d)
}
console.log('strata',p.count,{roadClearance,pathClearance,buried,highest})
assert.ok(roadClearance>0&&pathClearance>0&&buried>0&&highest>0)
const seen=new Set()
root.traverse(o=>{
 if(!o.isInstancedMesh||seen.has(o.geometry))return
 seen.add(o.geometry)
 const p=o.geometry.attributes.position,ix=o.geometry.index
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 for(let i=0;i<ix.count;i+=3){
  a.fromBufferAttribute(p,ix.getX(i));b.fromBufferAttribute(p,ix.getX(i+1));c.fromBufferAttribute(p,ix.getX(i+2))
  assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-14)
 }
})
console.log('distinct plant geometries verified',seen.size)
{
const {stripTypeScriptTypes}=await import('node:module')
const {Reflector}=await local('../../../node_modules/three/examples/jsm/objects/Reflector.js')
const {installLake}=await local('../code-first-phase-05-8f-9/water.js')
const optics=stripTypeScriptTypes(fs.readFileSync('../code-first-phase-05-8f-2/lake.ts','utf8').replace(/^import .*$/gm,'').replaceAll('export ','')).split('function slopeMap')[1]

globalThis.innerWidth=1366
const {reservoir,lakes}=new Function('T','rim','road','paths','sites','shores','basins','Reflector','installLake',land+'\nfunction slopeMap'+optics+'\n return {reservoir,lakes}')(T,rim,road,paths,sites,shores,basins,Reflector,installLake)
const root=new T.Group()
for(const b of lakes){
  const t=performance.now()
  const w=reservoir(root,b,2)
  if(w){
   const f=w.water.material.fragmentShader
   console.log(b.id,w.lake.info(),'ms',performance.now()-t);assert.ok(f.includes('mirrorWeight')&&f.includes('vec3(p.x,'+b.y.toFixed(3))&&f.includes('bankShade'))
   w.dispose()
  }
}
for(const o of root.children){
 const g=o.geometry,p=g.attributes.position,ix=g.index
 let deg=0,area=0,shallow=Infinity,deep=0
 for(let i=0;i<ix.count;i+=3){
  const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2),size=Math.abs((p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getX(c)-p.getX(a))*(p.getY(b)-p.getY(a)))
  const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=-(p.getY(a)+p.getY(b)+p.getY(c))/3
  const depth=o.position.y-s(x,z)
  shallow=Math.min(shallow,depth);deep=Math.max(deep,depth)
  if(size<1e-9)deg++
  area+=size/2
 }
 console.log(o.name,ix.count/3,'tris',deg,'degenerate',area,'m²',{shallow,deep});assert.equal(deg,0);assert.ok(area>0&&shallow>0)
}
}

