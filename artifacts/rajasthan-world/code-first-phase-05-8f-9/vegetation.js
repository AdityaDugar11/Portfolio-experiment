import * as T from 'three'
import positions from '../code-first-phase-05-1/foundation/data/vegetation.bin?url'

// Growth forms in local plant units. Each branch tip anchors the same spray in both LODs.
const forms = {
  khejri: { fork:.27, leaf:0x8a9252, tips:[[-.44,.67,.1,.37],[.36,.76,.16,.41],[.08,.92,-.18,.32],[-.22,.74,-.32,.29]] },
  thorn: { fork:.16, leaf:0x928845, tips:[[-.39,.43,.15,.3],[.26,.62,.13,.35],[.04,.48,-.31,.31],[-.1,.74,.05,.25]] },
  dhok: { fork:.37, leaf:0x84933e, tips:[[-.27,.64,.04,.35],[.28,.76,.1,.34],[-.09,.95,-.13,.36],[.04,.67,-.28,.3]] },
  broadleaf: { fork:.44, leaf:0x657c3c, tips:[[-.33,.7,.07,.41],[.31,.76,.08,.4],[.04,1,-.08,.39],[-.08,.7,-.31,.38]] },
}
const hash = i => (Math.imul((Math.imul(i,0x9e3779b9)>>>0)^0x713a3c5d,0x85ebca6b)>>>0)/4294967296

// An original cutout, shared by the whole map. Keep colour in transparent texels to
// prevent dark fringes under linear filtering. The centre also supplies opaque bark UVs.
function spray(){
  const n=128, pixels=new Uint8Array(n*n*4).fill(255)
  for(let i=3;i<pixels.length;i+=4)pixels[i]=0
  function dab(x,z,r,c){
    for(let j=Math.max(0,Math.floor(z-r));j<=Math.min(n-1,z+r);j++)
      for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(n-1,x+r);i++){
        if((i-x)**2+(j-z)**2>r*r)continue
        const k=(i+j*n)*4
        pixels[k]=pixels[k+1]=pixels[k+2]=c
        pixels[k+3]=255
      }
  }
  for(let i=0;i<23;i++){
    const a=i*2.4, distance=22+hash(i+10)*31
    for(let j=0;j<56;j++){
      const s=i*56+j, t=.18+hash(s)*.81
      const bend=(hash(s+1300)-.5)*(.22+.6*t)
      dab(64+Math.cos(a+bend)*distance*t,64+Math.sin(a+bend)*distance*t,
        1.25+hash(s+4121)*2.6,102+hash(s+89)*153)
    }
  }
  dab(64,64,5,240)
  const texture=new T.DataTexture(pixels,n,n)
  texture.name='Dryland leaf sprays'
  texture.generateMipmaps=true
  texture.minFilter=T.LinearMipMapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.anisotropy=2
  texture.needsUpdate=true
  return texture
}

function plant({fork,leaf,tips},near){
  const positions=[], colors=[], uv=[], indices=[]
  function quad(points,color,foliage){
    const base=positions.length/3
    for(const [j,p] of points.entries()){
      positions.push(...p)
      const c=color.clone().multiplyScalar(foliage?(j<2?.62:1.32):1)
      colors.push(c.r,c.g,c.b)
      uv.push(...(foliage?[[0,0],[1,0],[1,1],[0,1]][j]:[.5,.5]))
    }
    indices.push(base,base+1,base+2,base,base+2,base+3)
  }
  const bark=new T.Color(0x614931)
  function branch(start,end,width,angle){
    const side=new T.Vector3(Math.cos(angle),0,Math.sin(angle))
    quad([start.clone().addScaledVector(side,-width),start.clone().addScaledVector(side,width),
      end.clone().addScaledVector(side,width*.4),end.clone().addScaledVector(side,-width*.4)],bark,false)
  }
  const foot=new T.Vector3(0,-.11,0), split=new T.Vector3(.028,fork,-.02)
  branch(foot,split,.041,0)
  branch(foot,split,.04,Math.PI/2)
  for(const [i,[x,y,z,r]] of tips.entries()){
    const tip=new T.Vector3(x,y,z), a=i*2.4+.7
    branch(split,tip,.023,Math.atan2(z,x)+Math.PI/2)
    if(near)branch(split,tip,.018,Math.atan2(z,x))
    for(let j=0;j<(near?4:2);j++){
      const angle=a+j*1.57, pitch=[.37,1.14,-.49,-1.04][j]
      const u=new T.Vector3(Math.cos(angle),0,Math.sin(angle)).multiplyScalar(r*1.27)
      const v=new T.Vector3(-Math.sin(angle)*Math.sin(pitch),Math.cos(pitch),Math.cos(angle)*Math.sin(pitch)).multiplyScalar(r*1.18)
      const center=tip.clone().addScaledVector(u,j<2?0:.31)
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>center.clone().addScaledVector(u,s).addScaledVector(v,t))
      quad(corners,new T.Color(leaf).multiplyScalar(.79+i*.14),true)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

const shared=new WeakMap()
function nursery(surface,local){
  if(!shared.has(surface))shared.set(surface,{
    material:new T.MeshLambertMaterial({map:spray(),side:T.DoubleSide,vertexColors:true,alphaTest:.29}),
    geometry:new Map(),
  })
  const {material,geometry}=shared.get(surface), cells=new Map(), root=new T.Group()
  root.name=local?'Aravalli understory and dhok':'Rajasthan dryland and riverbank trees'
  const stats=root.userData.vegetation={accepted:0,forms:{},rejected:{site:0,water:0,slope:0,edge:0},bank:0,nearTriangles:0,farTriangles:0}
  function add(x,z,width,height,rotation,variation,form,distance){
    const y=surface.height(x,z), r=Math.max(.055,width*.35)
    if(!Number.isFinite(y))return stats.rejected.edge++
    const slope=Math.hypot(surface.height(x+r,z)-y,surface.height(x,z+r)-y)/r
    if(!Number.isFinite(slope)||slope>(local?1.56:1.06))return stats.rejected.slope++
    if(distance<width*.86+.035)return stats.rejected.water++
    if(distance<width*3)stats.bank++
    const size=local?23:200, key=[form,Math.floor(x/size),Math.floor(z/size)].join('/')
    if(!cells.has(key))cells.set(key,{form,rows:[],center:new T.Vector3()})
    const cell=cells.get(key), p=new T.Vector3(x,y,z)
    cell.center.add(p)
    cell.rows.push({p,width,height,rotation,variation})
    stats.forms[form]=(stats.forms[form]||0)+1
    stats.accepted++
  }
  function build(){
    const body=new T.Object3D(), tint=new T.Color()
    for(const {form,center,rows} of cells.values()){
      const tile=new T.LOD()
      tile.position.copy(center.divideScalar(rows.length))
      for(const near of [true,false]){
        const key=form+near
        if(!geometry.has(key))geometry.set(key,plant(forms[form],near))
        const g=geometry.get(key), mesh=new T.InstancedMesh(g,material,rows.length)
        mesh.name='Vegetation '+form+(near?' near':' far')
        for(const [i,{p,width,height,rotation,variation}] of rows.entries()){
          body.position.copy(p).sub(center)
          body.rotation.y=rotation
          body.scale.set(width,height,width*(.79+variation*.35))
          body.updateMatrix()
          mesh.setMatrixAt(i,body.matrix)
          tint.setRGB(.89+variation*.32,.74+variation*.55,.8+variation*.41)
          mesh.setColorAt(i,tint)
        }
        mesh.computeBoundingSphere()
        mesh.receiveShadow=true
        mesh.castShadow=near
        tile.addLevel(mesh,near?0:local?53:184,.13)
        mesh.visible=!near
        stats[near?'nearTriangles':'farTriangles']+=rows.length*g.index.count/3
      }
      // Small ridge shrubs project to less than a pixel from the state overview.
      if(local)tile.addLevel(new T.Group(),525,.12)
      root.add(tile)
    }
    stats.cells=cells.size
    return root
  }
  return {add,build,stats}
}

export async function vegetation(signal,surface,sites,channelDistance=()=>Infinity){
  const response=await fetch(positions,{signal})
  if(!response.ok)throw Error('Regional vegetation missing')
  const bytes=await response.arrayBuffer(), header=new DataView(bytes)
  if(bytes.byteLength<8||header.getUint32(0)!==0x524a5631)throw Error('Invalid vegetation header')
  const count=header.getUint32(4,true)
  if(!count||count>4000||bytes.byteLength!==8+32*count)throw Error('Invalid vegetation count')
  const rows=new Float32Array(bytes,8), batch=nursery(surface,false)
  if(rows.some(v=>!Number.isFinite(v)))throw Error('Invalid plant coordinate')
  const anchors=sites.map(s=>s.foundation_xyz_km)
  for(let i=0;i<count;i++){
    const [x,,z,width,height,rotation,kind,variation]=rows.subarray(i*8,i*8+8)
    if(width<=0||height<=0||![0,1,2].includes(kind))throw Error('Invalid growth form')
    const [a,,b]=anchors[3]
    const lake=x-a>9&&x-a<40&&z-b> -15&&z-b<48
    if(lake||anchors.some(([u,,v],j)=>Math.hypot(x-u,z-v)<[24,33,35,39][j]+width)){
      batch.stats.rejected.site++
      continue
    }
    const bank=channelDistance(x,z), wet=bank<width*3
    const arid=x< -76 || (x<55&&z<35)
    const form=wet&&x> -76?'broadleaf':arid?(kind===0||variation<.39?'khejri':'thorn'):
      kind===1?'thorn':(x>70&&z>54&&variation<.5?'broadleaf':'dhok')
    const shape=form==='thorn'?.74:form==='khejri'?.89:1
    batch.add(x,z,width*.87,height*shape,rotation,variation,form,bank)
  }
  const root=batch.build()
  surface.audit.vegetation=batch.stats
  return {root}
}

export function woodland(buffer,model,surface){
  const rows=new Float32Array(buffer), batch=nursery(surface,true)
  if(!rows.length||rows.length%3||rows.some(v=>!Number.isFinite(v)))throw Error('Invalid woodland')
  const scale=model.scale.x
  for(let j=0;j<rows.length;j+=3){
    const x=rows[j]*scale+model.position.x,z=rows[j+1]*scale+model.position.z
    const s=rows[j+2]*scale
    if(s<=0)throw Error('Invalid canopy scale')
    const bank=surface.channelDistance?.(x,z)??Infinity
    const form=rows[j+2]<2.02?'thorn':'dhok'
    batch.add(x,z,s*1.19,s*(1.24+hash(j+47)*.54),hash(j)*6.283,hash(j+72),form,bank)
  }
  const root=batch.build()
  surface.audit.woodland=batch.stats
  return root
}
