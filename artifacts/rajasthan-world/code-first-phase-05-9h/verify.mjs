// Verify the generated surfaces, not just nominal distances between centres.
import * as T from 'three'
import assert from 'node:assert/strict'
import {landings,sites,paths,shores,rim} from './layout.js'
import {pavingGraph,summit} from './paths.js'
import {monuments} from './monuments.js'
const {nodes,edges}=pavingGraph()
const reached=new Set()
function visit(n){
  if(reached.has(n))return
  reached.add(n)
  for(const [a,b] of edges){
    if(a.node===n)visit(b.node)
    if(b.node===n)visit(a.node)
  }
}
visit(nodes.values().next().value)
assert.equal(reached.size,nodes.size)
assert.deepEqual([...nodes.values()].filter(n=>n.arms.length===1).map(n=>n.point.join()).sort(),
  Object.values(landings).map(l=>l.slice(0,2).join()).sort())
const group=new T.Group()
summit(group,{},()=>0)
const g=group.children[0].children[0].geometry,p=g.attributes.position
const top=[],segments=new Map()
for(let i=0;i<g.index.count;i+=3){
  const verts=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,g.index.getX(i+k)))
  if(verts.some(v=>v.y<0))continue
  const [a,b,c]=verts,ny=b.clone().sub(a).cross(c.clone().sub(a)).y
  assert(ny>1e-5,'folded pavement '+JSON.stringify(verts))
  top.push(verts)
  for(let j=0;j<3;j++){
    const ends=[verts[j],verts[(j+1)%3]]
    const key=ends.map(v=>v.toArray().join()).sort().join('/')
    const row=segments.get(key)||{ends,count:0}
    row.count++;segments.set(key,row)
    assert(row.count<=2)
  }
}
function side(a,b,c){return (b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)}
const border=[...segments.values()].filter(s=>s.count===1)
for(const [i,{ends:[a,b]}] of border.entries()){
  for(let j=i+1;j<border.length;j++){
    const [c,d]=border[j].ends
    if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)
      throw Error('overlap '+JSON.stringify([a,b,c,d]))
  }
}
console.log('connected',nodes.size,'nodes',edges.length,'links',top.length,'surface triangles',border.length,'boundary edges')
const m=new T.MeshBasicMaterial({side:T.DoubleSide}),site=new T.Group()
monuments(site,sites,new Proxy({},{get:()=>m}),2)
site.updateMatrixWorld(true)
// Phase 05.9H regression check: verify open recessed Jain temple East entrance across all LOD tiers
// (detects blocking East mandapa walls, misaligned sills, or occluded portal openings before filtering).
const entranceRay=new T.Raycaster(),[kx,,kz]=sites.kirti
for(const tier of [2,1,0]){
  let kGroup
  if(tier===2){kGroup=site.getObjectByName('kirti')}
  else{
    const g=new T.Group()
    monuments(g,sites,new Proxy({},{get:()=>m}),tier)
    g.updateMatrixWorld(true)
    kGroup=g.getObjectByName('kirti')
  }
  for(const ey of [1.65,2.45,3.35])for(const ez of [-0.40,0,0.40]){
    entranceRay.set(new T.Vector3(kx+20.4,ey,kz+ez),new T.Vector3(-1,0,0))
    const hit=entranceRay.intersectObject(kGroup,true)[0]
    assert(hit,'no entrance hit at tier '+tier+' y='+ey+' z='+ez)
    const lx=hit.point.x-kx
    assert(lx<17.2,'blocked entrance at tier '+tier+' x='+lx.toFixed(3)+' hit='+hit.object.name)
    assert(/jainDeep$/.test(hit.object.name),'expected recessed jainDeep backdrop, got '+hit.object.name)
  }
  for(const sx of [19.8,19.0,18.42,17.5]){
    entranceRay.set(new T.Vector3(kx+sx,3.5,kz),new T.Vector3(0,-1,0))
    const hit=entranceRay.intersectObject(kGroup,true)[0]
    assert(hit&&hit.point.y>=1.18&&hit.point.y<=1.42,'entrance floor step mismatch at tier '+tier+' x='+sx+' y='+(hit?.point.y))
  }
}
console.log('jain temple entrance open-portal verified across LOD tiers 0/1/2')
// Restrict downward tests to the foundation and low courses.
site.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,p=g.attributes.position,out=[]
  for(let i=0;i<g.index.count;i+=3){
    const a=Array.from(g.index.array.subarray(i,i+3))
    if(a.some(j=>p.getY(j)<1.01))out.push(...a)
  }
  g.setIndex(out)
})
const ray=new T.Raycaster()
function sample(key,x,z){
  ray.set(new T.Vector3(x,1.01,z),new T.Vector3(0,-1,0))
  return ray.intersectObject(site.getObjectByName(key),true)[0]?.point.y
}
for(const [key,width,depth,dx,east] of [['vijay',24,28,0,false],['kirti',29,17,6.7,false],
  ['meera',27.3,17.6,0,true],['shyam',37.3,23.6,0,true],['samadhishvara',33.3,24,0,true],['kalika',33.3,21.6,0,true]]){
  const [x,,z]=sites[key],cx=x+dx
  const gate={vijay:5.2,kirti:4.4,meera:4.82,shyam:6.2,samadhishvara:5.97,kalika:5.74}[key]
  let count=0,open=0
  for(const s of [-1,1])for(const horiz of [true,false]){
    const run=(horiz?width:depth)-.82
    for(let j=0;j<=Math.ceil(run*20);j++){
      const t=run*(j/Math.ceil(run*20)-.5)
      const u=horiz?cx+t:cx+s*(width/2-.41),v=horiz?z+s*(depth/2-.41):z+t
      const [gap,offset]=horiz===!east?[s===1?gate:key==='vijay'?4:0,0]:
        key==='kirti'&&s===1?[3.8,0]:key==='samadhishvara'?[5.1,3.51]:[0,0]
      if(Math.abs(Math.abs(t+(horiz?dx:0)-offset)-gap/2)<.002)continue
      const opening=Math.abs(t+(horiz?dx:0)-offset)<gap/2
      const y=sample(key,u,v)
      assert(opening?(y>=.052&&y<=.24):Math.abs(y-.75)<.001,JSON.stringify({key,u,v,y,opening}))
      count++;if(opening)open++
    }
  }
  console.log(key,'coping samples',count-open,'open samples',open)
}
const bounds=line=>[0,1].map(i=>{const a=line.map(p=>p[i]);return [Math.min(...a),Math.max(...a)]})
console.log('summit bounds',bounds(rim),'paths',paths.length,'tanks',Object.keys(shores))
