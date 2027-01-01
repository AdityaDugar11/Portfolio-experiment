import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { woodland } from '../code-first-phase-05-8f-9/vegetation.js'
import { installLake } from '../code-first-phase-05-8f-9/water.js'
import { optics } from '../code-first-phase-05-8f-2/lake.ts'
import { rim, road, paths, sites, basins, shores } from './layout.js'

const { smoothstep: smooth, lerp, clamp } = T.MathUtils
const { sin, cos, abs, min, max, floor, sqrt } = Math
const reservations = {
  vijay:[12,15], kirti:[23,10], rana:[53,40], padmini:[30,21], island:[12,9],
  fateh:[47,38], meera:[14,9], shyam:[19,12], kalika:[17,11], samadhishvara:[17,12],
}
const pads = Object.entries(sites).filter(([k])=>k!=='island').map(([key,[x,,z]])=>[x,z,...(reservations[key]||[12,12])])
const lakes = Object.entries(shores).map(([id,line])=>{
  const x=line.map(p=>p[0]),z=line.map(p=>p[1])
  return {id,line,y:basins[id][4],west:min(...x),east:max(...x),north:min(...z),south:max(...z)}
})

// Signed distance to the plan, positive inside. Use it for the shelf, bed and bank masks.
function inside(x,z,line){
  let hit=false, best=Infinity
  for(let i=0,j=line.length-1;i<line.length;j=i++){
    const a=line[j], b=line[i], dx=b[0]-a[0], dz=b[1]-a[1], u=x-a[0], v=z-a[1]
    if((a[1]>z)!==(b[1]>z)&&u<v*dx/dz)hit=!hit
    const t=clamp((u*dx+v*dz)/(dx*dx+dz*dz||1),0,1)
    best=min(best,(u-dx*t)**2+(v-dz*t)**2)
  }
  return sqrt(best)*(hit?1:-1)
}
function bank(x,z,range=32){
  for(const b of lakes){
    if(x>b.west-range&&x<b.east+range&&z>b.north-range&&z<b.south+range)return b
  }
}
function court(x,z){
  let gap=Infinity
  for(let i=0;i<pads.length;i++){
    const p=pads[i]
    gap=min(gap,max(abs(x-p[0])-p[2],abs(z-p[1])-p[3]))
  }
  return gap
}

// Bin the approach and precinct paths so most terrain probes skip all road segments.
function corridors(lines){
  const bins=new Map()
  for(const line of lines)for(let j=1;j<line.length;j++){
    const [x,z,h=0]=line[j-1], [u,v,g=0]=line[j], dx=u-x,dz=v-z
    const edge={x,z,h,dx,dz,dh:g-h,l:dx*dx+dz*dz||1}
    for(let a=floor((min(x,u)-60)/64);a<=floor((max(x,u)+60)/64);a++)
      for(let b=floor((min(z,v)-60)/64);b<=floor((max(z,v)+60)/64);b++){
        const key=a*1000+b
        if(!bins.has(key))bins.set(key,[])
        bins.get(key).push(edge)
      }
  }
  return (x,z,result)=>{
    const edges=bins.get(floor(x/64)*1000+floor(z/64))
    let best=Infinity
    if(edges)for(const s of edges){
      const u=x-s.x,v=z-s.z,t=clamp((u*s.dx+v*s.dz)/s.l,0,1)
      const dd=(u-t*s.dx)**2+(v-t*s.dz)**2
      if(dd<best){best=dd;if(result)result.y=s.h+t*s.dh}
    }
    return sqrt(best)
  }
}
const route=corridors([road]), path=corridors(paths)
const stair={x:-245,z:18,dx:6,dz:34,drop:12.34,n:66}
const run=Math.hypot(stair.dx,stair.dz)
function stairCut(x,z,h){
  const a=(x-stair.x)/run,b=(z-stair.z)/run
  const along=a*stair.dx+b*stair.dz, across=abs(a*stair.dz-b*stair.dx)
  if(along<0||along>run+3||across>4.8)return h
  const grade=-stair.drop*min(1,along/run)
  return min(h,lerp(grade-.25,h,smooth(across,2.7,4.8)))
}
function relief(x,z,d){
  // Keep the crest where its curtain and the summit road share a datum.
  // Between them, divide the summit into weathered swales and low rock ribs.
  const broad=patch(x+111,z,265)-.5, joint=patch(x,z,63)-.5
  const fold=patch(x+93,z-18,24)-.5
  let h=(19*broad+5.8*joint+1.8*fold)*smooth(d,5,92)
  if(d< -3){
    // The broken scarp is the terrain itself. A retreating upper lip,
    // two harder sandstone beds and talus below follow one continuous field.
    const fracture=patch(x,z,11)-.5
    const foot=-d*(1+.28*broad+.25*joint+.14*fold+.12*fracture)
    const seam=foot+smooth(foot,5,28)*(7*joint+3*fold+1.9*fracture)
    h=-18*smooth(seam,3,16)-32*smooth(seam,14,26)-7*smooth(seam,23,43)
      -37*smooth(seam,38,71)-86*smooth(foot,53,373)
    h+=(9*fold+7*joint+4*fracture)*smooth(foot,5,33)*(1-smooth(foot,138,360))
    h+=smooth(foot,75,421)*(32*broad+11*joint)
    h+=smooth(foot,390,2400)*(126*(patch(x,z,1250)-.43)+54*(patch(x,z,450)-.5))
  }
  const probe={}, r=route(x,z,probe)
  if(r<55){
    const apron=1-smooth(Math.hypot(x-road[0][0],z-road[0][1]),4,37)
    h=lerp(probe.y-.48+.81*apron,h,smooth(r,6.2,probe.y< -12?54:21))
  }
  const dist=min(path(x,z),court(x,z))
  h*=smooth(dist,8,42)
  if(dist<8&&r>13)h+=.028*(1-smooth(dist,2.5,7))*smooth(court(x,z),.4,4.5)
  const b=bank(x,z)
  if(b){
    const s=inside(x,z,b.line)
    const depth=b.y-.46-min(5,max(0,s*.38))
    const cut=b.id==='gaumukh'?5.9+2.6*fold:b.id==='padmini'&&z<917?4:10+6*joint
    const roll=smooth(-s,.55,cut)
    h=lerp(depth,h,roll)+(patch(x,z,3.45)-.5)*1.75*roll*(1-roll)
    if(b.id==='gaumukh')h=stairCut(x,z,h)
    if(b.id==='padmini'&&abs(x+160)<=11&&z>=900&&z<914)
      h=min(h,-.43-.38*max(0,z-901.75))
  }
  return h
}
export function height(x,z){return relief(x,z,inside(x,z,rim))}

// Continuous low-frequency patches survive the transition from 1 m bank cells
// to 256 m valley cells without aliasing into a regular planting pattern.
function patch(x,z,period){
  const u=x/period,v=z/period,i=floor(u),j=floor(v)
  const value=(a,b)=>{
    let h=Math.imul(a,1597334677)^Math.imul(b,3812015801)
    h=Math.imul(h^(h>>>16),0x7feb352d)
    return ((h^(h>>>15))>>>0)/4294967296
  }
  const t=smooth(u-i,0,1)
  return lerp(lerp(value(i,j),value(i+1,j),t),lerp(value(i,j+1),value(i+1,j+1),t),smooth(v-j,0,1))
}

// Dyadic cells carry their actual face ranges. Split each shared edge wherever a
// finer neighbour has a vertex, including at corners of the local refinements.
export function terrain(m,tier){
  const pos=[],uv=[],colors=[],indices=[],nodes=[],corners=new Map()
  const key=(x,z)=>x*32768+z
  const shade=new T.Color()
  function vertex(x,z){
    const k=key(x,z)
    if(corners.has(k))return corners.get(k)
    const i=pos.length/3, d=inside(x,z,rim), y=relief(x,z,d)
    corners.set(k,i)
    pos.push(x,y,z)
    uv.push(x+.45*y,z+.71*y)
    const damp=bank(x,z), moisture=damp?smooth(inside(x,z,damp.line),-18,0):0
    const local=1-smooth(abs(d),115,480)
    const field=patch(x,z,470)*.6+patch(x+97,z,970)*.4
    const cover=lerp(field,patch(x,z,113)*.46+patch(x,z,42)*.36+patch(x-30,z,215)*.18,local)
    const worn=smooth(min(path(x,z),route(x,z),court(x,z)),1.4,10)
    const cliff=smooth(-d,0,29)*(1-smooth(-d,62,162))
    const plant=clamp((.14+.99*smooth(cover,.20,.81))*(.14+.86*worn)*(1-.91*cliff)*(1-moisture*.73),0,1)
    shade.setRGB(1.1-.55*plant,.91+.22*plant,.83-.14*plant)
      .multiplyScalar((.73+.39*cover+.11*field)*(1-.53*moisture)
        *(.77+.23*smooth(abs(d),1.7,8))*(.81+.19*smooth(court(x,z),-2,7)))
    colors.push(shade.r,shade.g,shade.b)
    return i
  }
  function divide(x,z,w){
    const i=nodes.length, r=w/2, a=x+r,b=z+r
    nodes.push(null)
    const d=abs(inside(a,b,rim)), margin=d-w*.72
    let target=margin>1600?256:margin>600?128:margin>315?64:margin>170?32:margin>42?16:margin>9?8:4
    if(w>=32&&a>-600-r&&a<450+r&&b>-2100-r&&b<3350+r)target=min(target,16)
    if(w<=32){
      if(route(a,b)<w*.72+8)target=min(target,2)
      if(a< -180&&abs(b)<1230&&margin<66)target=min(target,4)
      if(path(a,b)<w*.72+6||court(a,b)<w*.72+4)target=min(target,8)
      const lake=bank(a,b,w*.72+12)
      if(lake&&abs(inside(a,b,lake.line))<w*.72+8)target=min(target,lake.id==='gaumukh'?1:2)
      if(abs(a+242)<r+7&&abs(b-35)<r+24)target=1
    }
    if(w>target*(tier===1?2:1)){
      nodes[i]=[divide(x,z,r),divide(x+r,z,r),divide(x,z+r,r),divide(x+r,z+r,r)]
    }else{
      nodes[i]={x,z,w,ring:[vertex(x,z),vertex(x,z+w),vertex(x+w,z+w),vertex(x+w,z)]}
    }
    return i
  }
  divide(-8192,-8192,16384)
  function edge(a,b,ring){
    const x=(pos[3*a]+pos[3*b])/2,z=(pos[3*a+2]+pos[3*b+2])/2
    const mid=corners.get(key(x,z))
    if(mid===undefined){ring.push(a);return}
    edge(a,mid,ring)
    edge(mid,b,ring)
  }
  for(const node of nodes){
    if(Array.isArray(node))continue
    const {x,z,w,ring}=node,border=[]
    for(let i=0;i<4;i++)edge(ring[i],ring[(i+1)%4],border)
    node.start=indices.length
    if(border.length===4)indices.push(ring[0],ring[1],ring[2],ring[0],ring[2],ring[3])
    else{
      const center=vertex(x+w/2,z+w/2)
      for(let i=0;i<border.length;i++)indices.push(center,border[i],border[(i+1)%border.length])
    }
    node.end=indices.length
    delete node.ring
  }
  const g=new T.BufferGeometry()
  for(const [k,values,n] of [['position',pos,3],['uv',uv,2],['color',colors,3]])
    g.setAttribute(k,new T.Float32BufferAttribute(values,n))
  g.setIndex(indices)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,m.soil)
  mesh.name='Chittor · plateau, scarps and carved basins'
  mesh.receiveShadow=true
  const tree=new Int32Array(nodes.length*4)
  nodes.forEach((node,i)=>{
    if(Array.isArray(node))tree.set(node,i*4)
    else{tree[4*i]=-node.start-1;tree[4*i+1]=node.end}
  })
  mesh.userData.tree=tree
  mesh.userData.surface=makeSurface(g,tree)
  return mesh
}

export function makeSurface(g,tree){
  const p=g.attributes.position.array,ix=g.index.array
  return (x,z)=>{
    let node=0,u=-8192,v=-8192,w=8192
    while(tree[node]>=0){
      const east=x>=u+w,south=z>=v+w
      node=4*tree[node+(+east)+2*south]
      if(east)u+=w
      if(south)v+=w
      w/=2
    }
    for(let j=-tree[node]-1;j<tree[node+1];j+=3){
      const a=ix[j]*3,b=ix[j+1]*3,c=ix[j+2]*3
      const dx=x-p[a],dz=z-p[a+2],bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2]
      const det=bx*cz-bz*cx,t=(dx*cz-dz*cx)/det,s=(dz*bx-dx*bz)/det
      if(t>=-1e-6&&s>=-1e-6&&t+s<=1.000001)return p[a+1]*(1-t-s)+p[b+1]*t+p[c+1]*s
    }
    return NaN
  }
}

// Join each quay to the cut below water. UV distances are measured along the wall.
function waterside(root,m,tier,sample=height){
  const pieces=new Map()
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  function panel(kind,tint,a,b,c,d,fade=1){
    if(!pieces.has(kind))pieces.set(kind,{p:[],uv:[],col:[],ix:[]})
    const {p,uv,col,ix}=pieces.get(kind),i=p.length/3
    const w=distance(a,b),h=distance(a,d)
    p.push(...a,...b,...c,...d)
    uv.push(0,0,w,0,w,h,0,h)
    for(let j=0;j<4;j++){
      const k=tint*(j<2?fade:1)
      col.push(k,k,k)
    }
    ix.push(i,i+1,i+2,i,i+2,i+3)
  }
  function block(kind,x,z,low,top,length,width,angle=0,tint=1,ratio=1){
    const c=cos(angle),s=sin(angle)
    function corner(u,v,y,r){
      return [x+r*(c*u*length-s*v*width)/2,y,z+r*(s*u*length+c*v*width)/2]
    }
    const points=[[-1,1],[1,1],[1,-1],[-1,-1]]
    const lowRow=points.map(([u,v])=>corner(u,v,low,1))
    const highRow=points.map(([u,v])=>corner(u,v,top,ratio))
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      panel(kind,tint,lowRow[i],lowRow[j],highRow[j],highRow[i],.59)
    }
    panel(kind,tint,...highRow)
    panel(kind,tint,...lowRow.reverse())
  }
  // Positive offset is toward the water for all four mapped rings. Both ends
  // of each course use the very same section, including the turn at a corner.
  function sections(line,spacing,closed=false){
    const n=line.length
    const axes=line.map(([x,z],i)=>{
      const [u,v]=line[(i+1)%n],len=Math.hypot(u-x,v-z)
      return [(z-v)/len,(u-x)/len,len]
    })
    const joints=line.map(([x,z],i)=>{
      const a=axes[(i+n-1)%n],b=axes[i]
      if(!closed&&(i===0||i===n-1))return [x,z,...(i? a:b).slice(0,2)]
      const u=a[0]+b[0],v=a[1]+b[1]
      // Cap the inside bevel at the very sharp inlet of Ratan Singh tank.
      const k=1/max(1+a[0]*b[0]+a[1]*b[1],Math.hypot(u,v)/1.55)
      return [x,z,u*k,v*k]
    })
    const rows=[]
    for(let i=0;i<(closed?n:n-1);i++){
      const count=Math.ceil(axes[i][2]/spacing)
      for(let j=0;j<count;j++)rows.push(joints[i].map((v,k)=>lerp(v,joints[(i+1)%n][k],j/count)))
    }
    rows.push(closed?joints[0]:joints[n-1])
    return rows
  }
  const at=([x,z,u,v],d,y)=>[x+u*d,y,z+v*d]
  function apron(line,y,closed,cliff=false){
    // The terrain cut is below the water at the mapped edge. Tuck the outer
    // lip under the actual triangulated slope and immerse the irregular toe.
    let last
    for(const q of sections(line,cliff?1.12:2.45,closed)){
      const [x,z]=q, rock=patch(x,z,9), wash=patch(x,z,3.3)
      const reach=.85+1.74*rock+.63*wash
      const lip=(d,lift,minimum=-Infinity)=>{
        const p=at(q,d,0)
        p[1]=max(minimum,sample(p[0],p[2])+lift)
        return p
      }
      const edge=y+.16+.35*rock+.2*wash
      const row=[at(q,reach,y-.73),at(q,.32*reach,y-.18+.47*wash),
        at(q,0,edge),lip(-1.32,.34+.22*wash,edge+.12),
        lip(-3.2,.17,edge+.24),lip(-5.2,-.36)]
      if(last)for(let k=1;k<row.length;k++){
        const key=cliff||rock>.54?'rock':'soil'
        panel(key,.56+.24*rock+.09*wash,last[k-1],row[k-1],row[k],last[k])
      }
      last=row
    }
  }
  function span(a,b,key,low,top,half,tint=1,first=true,last=true){
    const ring=h=>[at(a,half,h+(a[4]||0)),at(b,half,h+(b[4]||0)),
      at(b,-half,h+(b[4]||0)),at(a,-half,h+(a[4]||0))]
    const base=ring(low),cap=ring(top)
    for(const j of [0,1,2,3]){
      if((j===1&&!last)||(j===3&&!first))continue
      const k=(j+1)%4
      panel(key,tint,base[j],base[k],cap[k],cap[j],.64)
    }
    panel(key,tint,...cap)
    if(key==='trim'||key==='paving')panel(key,tint*.64,...base.reverse())
  }
  function quay(line,y,kund,bankEnd){
    const rows=sections(line,kund?3.3:5.4)
    if(bankEnd){
      // Set the free return below the bank. Preserve the level ghat abutment.
      const end=bankEnd==='start'?rows[0]:rows.at(-1)
      const endHeight=min(.08,sample(end[0],end[1])-.32)
      for(const q of rows){
        const run=Math.hypot(q[0]-end[0],q[1]-end[1])
        q[4]=(endHeight-.08)*(1-smooth(run,0,12))
      }
    }
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i]
      const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
      const patina=.79+.19*patch(x,z,11)
      const crest=kund?-.17:.08, w=kund?1.18:.82
      const course=(key,low,top,half,tint=1,stepped=false)=>
        span(a,b,key,low,top,half,tint,stepped||i===1,stepped||i===rows.length-1)
      course('retaining',y-4.3,crest-.31,w,patina)
      course('trim',crest-.31,crest-.14,w+.14,.9*patina)
      course('paving',crest-.14,crest,w+.23,.9)
      // Backfill the cut behind the cap. Return the last wall bays inland
      // into the bluff rather than dropping a freestanding end to water level.
      const shoulder=q=>{
        const [u,,v]=at(q,kund?-5.8:-4.6,0)
        return [u,sample(u,v)-.21,v]
      }
      panel(kund?'rock':'soil',.77,at(a,-w,crest-.21+(a[4]||0)),at(b,-w,crest-.21+(b[4]||0)),shoulder(b),shoulder(a))
      if(!kund||tier<2)continue
      course('retaining',y-3.5,y+1.02,2.36,.58)
      course('paving',y+1.02,y+1.16,2.4,.94)
      course('stone',crest-1.84,crest-1.53,1.49,.76)
      course('trim',crest-1.53,crest-1.43,1.55,.88)
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]),angle=Math.atan2(b[1]-a[1],b[0]-a[0])
      if(i>1&&i<rows.length-1)
        block('retaining',x,z,y+.89,crest-.31,.9+.27*patch(x,z,4),4.4,angle,patina,.6)
      // A descending, capped parapet turns into the rock at each end.
      const end=min(i,rows.length-i)
      const top=crest+min(1,end/3)*.89
      course('stone',crest,top,.36,.95,true)
      course('trim',top,top+.12,.41,.87,true)
      if(end>2)for(let j=0;j<3;j++){
        const d=(j-1)*length/3
        block('stone',x+cos(angle)*d,z+sin(angle)*d,top+.12,top+.79,length*.28,.61,angle,.9,.79)
      }
    }
  }
  for(const {line,id,y} of lakes){
    if(id==='gaumukh'){
      // Straighten the small re-entrant at the spring hall for its lower
      // landing. The west and south sides remain rock, with no false curb.
      quay([[-221,47],line[3],[-231,55],[-231,60],...line.slice(5,10),[-230,126]],y,true)
      apron([...line.slice(9),...line.slice(0,4)],y,false,true)
    }else if(id==='padmini'){
      // Split the mapped north bank exactly at both sides of the ghat.
      const [a,b]=line.slice(22,24)
      const cut=x=>[x,lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]))]
      const west=[lerp(a[0],line[21][0],10/47),916]
      quay([[-188,918],west,a,cut(-169.76)],y,false,'start')
      quay([cut(-150.24),...line.slice(23),line[0],line[1],[-62,925]],y,false,'end')
      apron([...line.slice(1,22),west],y,false)
    }else apron(line,y,true)
  }
  const bearing=Math.atan2(stair.dz,stair.dx),width=3.35
  // The upper landing begins square to the footpath and ends exactly on
  // the first tread, which is oblique to the path.
  const head=[stair.x,15,-1,0],foot=[stair.x,stair.z,-sin(bearing),cos(bearing)]
  span(head,foot,'paving',-1.2,.08,width/2)
  for(const sign of [-1,1]){
    const cheek=q=>{
      const [x,,z]=at(q,sign*1.89,0)
      return [x,z,q[2],q[3]]
    }
    span(cheek(head),cheek(foot),'stone',-1,.48,.23)
    span(cheek(head),cheek(foot),'trim',.48,.59,.265,.89)
  }
  for(let i=0;i<stair.n;i++){
    const t=(i+.5)/stair.n,x=stair.x+t*stair.dx,z=stair.z+t*stair.dz,y=.08-i*stair.drop/stair.n
    block('paving',x,z,min(y-1.16,sample(x,z)-2),y,run/stair.n,width,bearing,.94+.09*cos(i*2.3))
    block('trim',x+cos(bearing)*.226,z+sin(bearing)*.226,y-.071,y+.009,.099,width+.023,bearing,.86+.11*cos(i*1.4))
    if(i%3===0)for(const sign of [-1,1]){
      // Each stringer is centred on three treads, not on the first one.
      const d=sign*1.89,len=run*3/stair.n
      const u=x-sin(bearing)*d+cos(bearing)*len/3,v=z+cos(bearing)*d+sin(bearing)*len/3
      block('stone',u,v,min(y-2,sample(u,v)-2),y+.4,len,.46,bearing)
      block('trim',u,v,y+.4,y+.51,len,.53,bearing,.89)
    }
  }
  const spring=basins.gaumukh[4]
  block('pale',-240,54,spring-3.2,spring+.74,10.5,6.1)
  block('stone',-234.35,57.1,spring-4,spring+.72,6.4,5)
  for(const x of [-245,-242,-239,-236])for(const z of [55.8,58.6]){
    block('pale',x,z,spring-4,spring+3.8,.55,.62)
    block('trim',x,z,spring+3.4,spring+4.06,.81,.87,0,.94,1.63)
    for(const [level,width,depth] of [[.75,.88,.24],[.99,.7,.19],[1.32,.66,.12],[3.08,.72,.14],[3.31,.86,.14],[3.91,1.44,.13]])
      block('trim',x,z,spring+level,spring+level+depth,width,width,0,.95)
    for(const sign of [-1,1])for(let j=0;j<4;j++)
      block('pale',x+sign*(.48+j*.17),z,spring+3.38+.14*j,spring+4,.23,.45)
  }
  block('pale',-240.5,57.2,spring+3.97,spring+4.45,11.35,4.78)
  block('trim',-240.5,57.2,spring+4.45,spring+4.65,11.86,5.1)
  block('retaining',-240.5,57.2,spring-3,spring+.75,11.26,4.55)
  for(let i=0;i<6;i++)block('paving',-240.5,59.64+.38*i,spring-2,spring+.76-i*.17,9.34,.4,0,.89)
  for(let i=0;i<36;i++)block('trim',-246+i*.316,59.59,spring+4.1,spring+4.39,.17,.37,0,.94)
  for(let i=0;i<3;i++)block('trim',-240.5,57.2,spring+4.65+i*.14,spring+4.8+i*.14,11.37-.44*i,4.73-.41*i,0,.94)
  const [x,y,z]=sites.island
  block('retaining',x,z,y-6.2,y+.035,22,16,0,.64)
  block('retaining',x,z,y-.38,y+.14,22.32,16.32,0,.55)
  for(const sign of [-1,1])for(let i=0;i<14;i++)
    block('retaining',x-10.17+1.57*i,z+sign*8.12,y-.4,y+.095+.13*patch(i,sign,3),1.55,.32,0,.48+.18*patch(i,sign,2))
  // Paved wings bridge the cut between the mainland landing and quay,
  // but stop outside both cheeks. The last tread is deliberately submerged.
  for(const sign of [-1,1]){
    const x=-160+sign*10.54
    block('retaining',x,904.54,-6.5,-.06,1.56,5.58,0,.84)
    block('paving',x,904.54,-.06,.078,1.56,5.58,0,.94)
  }
  for(let i=0;i<18;i++){
    const z=901.75+(i+.5)*.51,h=.08-i*.19
    block('paving',-160,z,-6.5,h,18,.51,0,.87+.074*cos(i))
    for(const sign of [-1,1]){
      const x=-160+9.38*sign
      block('retaining',x,z,-6.5,h+.27,.76,.51,0,.85)
      block('trim',x,z,h+.27,h+.38,.83,.51,0,.91)
    }
  }
  for(const [kind,{p,uv,col,ix}] of pieces){
    const g=new T.BufferGeometry()
    for(const [k,v,n] of [['position',p,3],['uv',uv,2],['color',col,3]])
      g.setAttribute(k,new T.Float32BufferAttribute(v,n))
    g.setIndex(ix)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,m[kind])
    mesh.name='Kund · retaining courses, ghats and spring hall · '+kind
    mesh.receiveShadow=mesh.castShadow=true
    root.add(mesh)
  }
}

function reservoir(root,b,tier){
  const {id,line,y,west,east,north,south}=b
  const shape=new T.Shape(line.map(([x,z])=>new T.Vector2(x,-z)))
  if(id==='padmini'){
    const [x,,z]=sites.island
    shape.holes.push(new T.Path([[-11,-8],[11,-8],[11,8],[-11,8]].map(([a,c])=>new T.Vector2(x+a,-z+c))))
  }
  const g=new T.ShapeGeometry(shape)
  if(tier<2||!['gaumukh','padmini'].includes(id)){
    // The smaller tanks use the nearest mapped bank for attenuation and
    // a rough sky lobe instead of allocating another planar reflection.
    const simple=new T.MeshStandardMaterial({color:0x45543c,roughness:.52})
    simple.customProgramCacheKey=()=> 'chittor-tank-'+id
    simple.onBeforeCompile=shader=>{
      shader.uniforms.edgePoints={value:line.map(([x,z])=>new T.Vector2(x,z))}
      shader.vertexShader='varying vec2 shorePoint;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nshorePoint=vec2(position.x,-position.y);')
      shader.fragmentShader='varying vec2 shorePoint;uniform vec2 edgePoints['+line.length+'];\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`
          vec2 a=edgePoints[${line.length-1}];
          float shore=100.;
          for(int i=0;i<${line.length};i++){
            vec2 b=edgePoints[i],s=b-a,q=shorePoint-a;
            shore=min(shore,length(q-s*clamp(dot(q,s)/max(dot(s,s),.001),0.,1.)));
            a=b;
          }
          vec2 p=shorePoint;
          float wave=sin(4.7*p.x+3.2*p.y+.74*sin(p.y))*sin(1.2*p.x-3.1*p.y);
          float facing=abs(dot(normalize(vViewPosition),normalize(vNormal)));
          vec3 body=mix(vec3(.095,.10,.061),vec3(.027,.056,.039),smoothstep(.2,7.,shore));
          diffuseColor.rgb=mix(body,vec3(.32,.38,.37),.11+.27*pow(1.-facing,4.)+.018*wave);
          diffuseColor.rgb*=mix(.46,1.,smoothstep(0.,1.7,shore));`)
    }
    const water=new T.Mesh(g,simple)
    water.rotation.x=-Math.PI/2
    water.position.y=y
    water.name=id+' · sheltered water'
    root.add(water)
    return
  }
  // F.2's absorption, filtered slopes and F.9's bounded mirror. Reproject the
  // bank field and optical ray to each local outline and its independent level.
  const n=128, depth=new Uint8Array(n*n),w=east-west,h=south-north
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=west+(i+.5)*w/n,z=north+(j+.5)*h/n
    let d=inside(x,z,line)
    if(id==='padmini')d=min(d,max(abs(x-sites.island[0])-11,abs(z-sites.island[2])-8))
    depth[j*n+i]=Math.round(255*clamp(d/48,0,1))
  }
  const bankField=new T.DataTexture(depth,n,n,T.RedFormat)
  bankField.magFilter=bankField.minFilter=T.LinearFilter
  bankField.needsUpdate=true
  const water=new Reflector(g,{multisample:0,clipBias:.0003})
  water.name=id+' · bank absorption and filtered mirror'
  water.position.y=y
  water.rotation.x=-Math.PI/2
  const mat=water.material
  mat.vertexShader='varying vec2 vWater;\n'+mat.vertexShader.replace('vUv = textureMatrix','vWater=position.xy; vUv = textureMatrix')
  mat.fragmentShader='varying vec2 vWater;\n'+mat.fragmentShader.replace('vec4 base =','vec4 ripple =').replace('base.rgb','ripple.rgb')
  const compact=globalThis.innerWidth<760
  const lake=optics(water,bankField,compact)
  mat.fragmentShader=mat.fragmentShader
    .replace('(p+vec2(-120.,600.))/vec2(384.,768.)','(vec2(p.x,-p.y)-vec2('+west+'.,'+north+'.))/vec2('+w+'.,'+h+'.)')
    .replace('vec3(p.x,.04,-p.y)','vec3(p.x,'+y.toFixed(3)+',-p.y)')
  const owner={water,dispose(){lake.dispose();bankField.dispose();water.getRenderTarget().dispose()}}
  installLake(owner)
  // Keep the F.9 slope spectrum and five-tap filter. A sheltered well has
  // darker olive water than the wider lake and a distinct damp margin.
  mat.fragmentShader=mat.fragmentShader
    .replace('vec3(.029,.053,.031)',id==='gaumukh'?'vec3(.012,.038,.024)':'vec3(.026,.063,.064)')
    .replace('vec3(.059,.085,.044)',id==='gaumukh'?'vec3(.036,.072,.032)':'vec3(.058,.092,.068)')
    .replace('vec3 body=mix(volume,bed,trans)',`float bankShade=mix(.39,1.,smoothstep(.0,3.1,shoreM));
      vec3 body=bankShade*mix(volume,bed,trans)`)
    .replace('.65*mirrorWeight','.81*mirrorWeight')
    .replace('clamp(.65*F+.019*wind,0.,.42)','clamp(.091+.98*F+.023*wind,.08,.52)')
    .replace('vec2(.121,.157)','vec2(.104,.145)')
  let activeCamera
  const render=water.onBeforeRender
  water.onBeforeRender=function(renderer,scene,camera,...rest){
    const eye=camera.position
    if(camera!==activeCamera||eye.y-y>112||eye.x<west-185||eye.x>east+185||eye.z<north-185||eye.z>south+185){
      mat.uniforms.mirrorWeight.value=0
      return
    }
    render.call(this,renderer,scene,camera,...rest)
  }
  root.add(water)
  return {water,lake,dispose:owner.dispose,setCamera(c){activeCamera=c}}
}

// A forked woody silhouette beneath the existing mipmapped leaf sprays. The
// top fans sit on real branch tips. Thorn and dhok have separate proportions.
function branching(thorn){
  const pos=[],uv=[],colors=[],ix=[],v=(x,y,z)=>new T.Vector3(x,y,z)
  function quad(a,b,c,d,tint,bark=false){
    const n=pos.length/3
    for(const [i,p] of [a,b,c,d].entries()){
      pos.push(p.x,p.y,p.z)
      const light=i<2?.77:1.16
      colors.push(tint.r*light,tint.g*light,tint.b*light)
      uv.push(...(bark?[.5,.5]:[[0,0],[1,0],[1,1],[0,1]][i]))
    }
    ix.push(n,n+1,n+2,n,n+2,n+3)
  }
  const bark=new T.Color(0x8d6b4a)
  function limb(a,b,width,thickness,sides){
    const axis=b.clone().sub(a).normalize()
    const u=axis.clone().cross(v(1,0,0)).normalize(),w=u.clone().cross(axis).normalize()
    const at=(base,r,j)=>base.clone().addScaledVector(u,r*cos(j)).addScaledVector(w,r*sin(j))
    for(let i=0;i<sides;i++){
      const j=i*6.283185307179586/sides,k=(i+1)*6.283185307179586/sides
      quad(at(a,width,j),at(a,width,k),at(b,thickness,k),at(b,thickness,j),bark,true)
    }
  }
  const start=v(0,-.075,0),fork=v(-.031,thorn?.115:.24,.018),crown=v(.062,thorn?.27:.51,-.054)
  limb(start,fork,.035,.026,6)
  limb(fork,crown,.025,.016,5)
  for(let i=0;i<7;i++){
    const a=i*2.4+.6,r=i<4?.39:.24,b=i<4?fork:crown
    const tip=v(cos(a)*r,(thorn?.52:.68)+.078*(i%3)+.12*(i>=4),sin(a)*r)
    const knee=b.clone().lerp(tip,.57)
    knee.y-=.056
    limb(b,knee,.018,.013,3)
    limb(knee,tip,.013,.005,3)
    for(let j=0;j<4;j++){
      const angle=a+j*1.81,pitch=[.72,-.83,1.22,-.21][j]
      const u=v(cos(angle),0,sin(angle)).multiplyScalar(.36+.049*cos(i*5+j))
      const w=v(-sin(angle)*sin(pitch),cos(pitch),cos(angle)*sin(pitch)).multiplyScalar(.28+.046*sin(i))
      const center=tip.clone().addScaledVector(u,.24*cos(j+i)).addScaledVector(w,.43*sin(j*1.7))
      const pt=(l,h)=>center.clone().addScaledVector(u,l).addScaledVector(w,h)
      const tint=new T.Color(thorn?0x908441:0x788843).multiplyScalar(.66+.48*(i/7)+.21*sin(i*2+j))
      quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),tint)
    }
  }
  const g=new T.BufferGeometry()
  for(const [key,arr,n] of [['position',pos,3],['uv',uv,2],['color',colors,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,n))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}

function escarpment(root,m,sample){
  const points=[],uv=[],colors=[],indices=[]
  // Loft broken seams along the wall, bedded into the sampled terrain at both
  // ends and on both lips. Never scatter separate blocks over a smooth slope.
  function seam(a,b,water){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
    const ux=dx/len,uz=dz/len,n=Math.ceil(len/(water?.74:5.7))
    if(n<2)return
    const cuts=water?[.62,1.1,1.52,1.8,2.07,2.52,3.05,3.41,3.59,4.12,4.7,5.4,6.9,8.4]:[7,11,13,16,17,20,22,25,28,32,39,47]
    let previous
    for(let i=0;i<=n;i++){
      const x=a[0]+dx*i/n,z=a[1]+dz*i/n
      const joint=patch(x,z,water?1.3:13)-.5,fold=patch(x+1,z,water?4.7:39)-.5
      const row=[]
      for(let j=0;j<cuts.length;j++){
        const edge=j===0||j===cuts.length-1
        const bed=cuts[j]*(1+.2*fold+.125*joint)
        const u=x+uz*bed,v=z-ux*bed
        if(!water&&(route(u,v)<14||path(u,v)<7||inside(u,v,rim)>-4)){row.length=0;break}
        const rock=patch(u,v,water?.61:4.37)
        const cap=[0,.28,.99,.49,.84,.32,1,.62,.95,.4,.6,.82,.44,0][j]
        const depth=water?1.46:5.5
        const h=sample(u,v)+(edge||i===0||i===n?-depth*.45:depth*(cap+rock*.64-.19+joint*.58))
        const tint=(.82+.35*fold+.19*joint+.24*rock)*(edge?.73:.86+cap*.25)
        row.push([u,h,v,tint])
      }
      if(!row.length){previous=null;continue}
      const base=points.length/3
      for(let j=0;j<row.length;j++){
        const [u,h,v,tint]=row[j]
        points.push(u,h,v)
        uv.push(ux*u+uz*v,h+.23*cuts[j])
        colors.push(tint*1.07,tint,tint*.9)
        if(previous!==undefined&&previous!==null&&j){
          const p=previous+j,q=base+j
          indices.push(p-1,p,q,q,q-1,p-1)
        }
      }
      previous=base
    }
  }
  for(let k=0;k<rim.length;k++)seam(rim[k],rim[(k+1)%rim.length],false)
  for(let k=13;k<shores.gaumukh.length-1;k++)seam(shores.gaumukh[k],shores.gaumukh[k+1],true)
  const g=new T.BufferGeometry()
  for(const [key,arr,n] of [['position',points,3],['uv',uv,2],['color',colors,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,n))
  g.setIndex(indices)
  g.computeVertexNormals()
  const o=new T.Mesh(g,m.rock)
  o.castShadow=o.receiveShadow=true
  o.name='Chittor · folded sandstone escarpment and spring bluff'
  root.add(o)
  return indices.length/3
}

function scrub(root,ground,tier,m,poses=[]){
  const views=corridors(poses.filter(([eye,aim])=>Math.hypot(eye[0]-aim[0],eye[2]-aim[2])<115&&eye[1]<25).map(pair=>pair.slice(0,2).map(([x,,z])=>[x,z])))
  const sample=ground.userData.surface
  const plants=[],audit={clearances:{road:Infinity,path:Infinity,pad:Infinity,water:Infinity,wall:Infinity},south:0,accepted:0,cliff:0}
  let seed=159709
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function plant(x,z,r){
    const d=inside(x,z,rim)
    if(d< -388||abs(d)<r*1.4+5)return
    const b=bank(x,z)
    const water=b?-inside(x,z,b.line):Infinity
    const rd=route(x,z), trail=path(x,z), pad=court(x,z)
    if(rd<8.8+r*1.3||trail<3.2+r*1.3||pad<1.1+r*1.3||water<r*1.3+1.7||views(x,z)<r*1.3+3.4)return
    if(x> -250&&x< -231&&z>=0&&z<=58)return
    const y=sample(x,z)
    if(!Number.isFinite(y))throw Error('Invalid root height')
    if(abs(sample(x+1,z)-y)>1.03||abs(sample(x,z+1)-y)>1.03)return
    const reach=max(1.2,.42*r)
    if(Math.hypot(sample(x+reach,z)-y,sample(x,z+reach)-y)>1.3*reach)return
    plants.push(x,z,r)
    audit.accepted++
    audit.south+=z>1400?1:0
    const c=audit.clearances
    c.road=min(c.road,rd-r*1.3-3)
    c.path=min(c.path,trail-r*1.3-1.5)
    c.pad=min(c.pad,pad-r*1.3)
    c.water=min(c.water,water-r*1.3)
    c.wall=min(c.wall,abs(d)-r*1.3)
  }
  function grove(cx,cz,radius,n,scale){
    const seed=2.8+4.75*rnd()
    for(let j=0;j<n;j++){
      const angle=rnd()*6.283,d=radius*Math.sqrt(rnd())
      const r=(j%5===0?1.24+rnd()*.73:seed*(.56+rnd()*.86))*scale
      plant(cx+cos(angle)*d,cz+sin(angle)*d*.76,min(r*.89,7.4))
    }
  }
  for(let i=0;i<(tier===2?850:425);i++){
    const x=-690+rnd()*1380,z=-2100+rnd()*5520
    grove(x,z,24+48*rnd(),z>1400?18:10,1.16)
  }
  // Denser groups around the citadel, along the wall walk and on sheltered
  // water margins. Paths, stairs and the angle of approach remain clear.
  for(const [x,z,w,h] of pads)for(let i=0;i<22;i++){
    const a=rnd()*6.283,d=8+59*rnd()
    grove(x+cos(a)*(w+d),z+sin(a)*(h+d),11+rnd()*22,12,1.28)
  }
  for(let i=0;i<rim.length;i++){
    const [x,z]=rim[i],[u,v]=rim[(i+1)%rim.length],l=Math.hypot(u-x,v-z)
    for(let t=rnd()*18;t<l;t+=15+rnd()*28){
      const offset=rnd()<.65?14+rnd()*34:-65-rnd()*108
      grove(x+((u-x)*t-(v-z)*offset)/l,z+((v-z)*t+(u-x)*offset)/l,24,8,1.09)
    }
  }
  for(const b of lakes)for(let i=0;i<88;i++){
    const x=lerp(b.west-24,b.east+24,rnd()),z=lerp(b.north-24,b.south+24,rnd())
    if(inside(x,z,b.line)<-3)grove(x,z,15,6,1.25)
  }
  for(const [x,z] of [[-375,-941],[-341,-987],[-397,-973],[-260,45],[-258,86],[-239,124],[-291,66],[-210,74],[-185,76],[-301,159],[-142,-28],[-126,-115]])grove(x,z,25,37,1.31)
  // Redistribute short understory to exposed ledges and worn shoulders.
  for(const line of [...paths,road]){
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i],length=Math.hypot(u-x,v-z)
      for(let t=0;t<length;t+=11+24*rnd()){
        const side=(rnd()<.5?-1:1)*((line===road?10:4.8)+rnd()*4)
        for(let j=0;j<4;j++)
          plant(x+((u-x)*(t+j*.9)-(v-z)*side)/length,z+((v-z)*(t+j*.9)+(u-x)*side)/length,.29+rnd()*.9)
      }
    }
  }
  for(let i=0;i<320;i++){
    const z=21+112*rnd(),x=-271+58*rnd()
    if(inside(x,z,shores.gaumukh)<-1.5)plant(x,z,.47+1.1*rnd())
  }
  // Preserve F.9's growth forms and batching. A temporary nursery scale maps
  // its regional cell widths to native metres. LOD distances use scene units.
  const s=.046
  const surface={height:(x,z)=>sample(x/s,z/s)*s,audit:{}}
  const trees=woodland(new Float32Array(plants),{scale:{x:s},position:{x:0,z:0}},surface)
  trees.scale.setScalar(1/s)
  // Below a few pixels reuse each tree's placement, pose, tint and leaf
  // cutout on three crossed crowns, saving 22 triangles per distant tree.
  const far=new T.BufferGeometry(),positions=[],colors=[],uv=[],indices=[]
  for(const [u,v] of [[[1,0,0],[0,1,0]],[[0,0,1],[0,1,0]],[[1,0,0],[0,0,1]]]){
    const start=positions.length/3
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      positions.push(.89*(a*u[0]+b*v[0]),.71+.63*b*v[1],.89*(a*u[2]+b*v[2]))
      colors.push(.20+.05*b,.29+.08*b,.06+.02*b)
      uv.push((1+a)/2,(1+b)/2)
    }
    indices.push(start,start+1,start+2,start,start+2,start+3)
  }
  for(const [k,v,n] of [['position',positions,3],['color',colors,3],['uv',uv,2]])far.setAttribute(k,new T.Float32BufferAttribute(v,n))
  far.setIndex(indices)
  far.computeVertexNormals()
  const crowns=new Map()
  // Chittor owns this nursery instance. Retain F.9's cutout and cell hierarchy,
  // with a lower branched habit, secondary forks and a wrap-lit leaf normal.
  const footShade=new Map(),cellKey=(x,z)=>floor(x/11)*10000+floor(z/11)
  for(const tile of trees.children){
    const near=tile.levels[0].object
    if(!crowns.has(near.geometry)){
      const thorn=near.name.includes('thorn')
      const g=branching(thorn)
      crowns.set(near.geometry,g)
      near.geometry.dispose()
    }
    near.geometry=crowns.get(near.geometry)
    near.computeBoundingSphere()
    const mid=tile.levels[1].object
    mid.material.color.setRGB(.38,.39,.31)
    mid.material.alphaTest=.31
    mid.material.onBeforeCompile=shader=>{
      // Leaf cards share crown lighting. A back face is still a lit leaf.
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        vec3 worldUp=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));
        normal=normalize(mix(normal,worldUp,.68));`)
    }
    const p=new T.Matrix4(),t=new T.Color()
    for(let j=0;j<near.count;j++){
      near.getMatrixAt(j,p)
      const x=(p.elements[12]+tile.position.x)/s,z=(p.elements[14]+tile.position.z)/s
      const b=bank(x,z),wet=b?1-smooth(-inside(x,z,b.line),1,34):0
      const dry=patch(x,z,37)
      t.setRGB(.77+.49*dry-.18*wet,.83+.25*wet,.76+.48*wet+.24*dry)
        .multiplyScalar(.76+.48*rnd())
      const key=cellKey(x,z),r=p.elements[0]**2+p.elements[2]**2
      if(!footShade.has(key))footShade.set(key,[])
      footShade.get(key).push([x,z,1/(2+r*1.41/(s*s))])
      const short=p.elements[5]/s<2.74
      p.scale(new T.Vector3(1,short?.68:.76+.16*rnd(),1))
      for(const tree of [near,mid]){
        tree.setMatrixAt(j,p)
        tree.setColorAt(j,t)
      }
    }
    tile.levels[1].distance=320
    tile.levels[2].distance=8400
    const mesh=new T.InstancedMesh(far,mid.material,mid.count)
    mesh.instanceMatrix=mid.instanceMatrix
    mesh.instanceColor=mid.instanceColor
    mesh.name='Distant dry woodland'
    mesh.computeBoundingSphere()
    mesh.visible=false
    tile.addLevel(mesh,655,.12)
  }
  // Bake broad, soft canopy occlusion onto the delivered terrain. Only tint
  // vertices near actual roots, leaving the PBR normal and UVs unchanged.
  const attrs=ground.geometry.attributes,c=attrs.color,p=attrs.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)
    if(abs(x)>830||z< -2250||z>3590)continue
    const key=cellKey(x,z)
    let shade=0
    for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++){
      const list=footShade.get(key+10000*k+j)
      if(list)for(const row of list){
        const d=((x-row[0])**2+(z-row[1])**2)*row[2]
        if(d<1)shade=max(shade,(1-d)**2)
      }
    }
    const tint=1-.49*shade
    c.setXYZ(i,c.getX(i)*tint,c.getY(i)*tint,c.getZ(i)*tint)
  }
  c.needsUpdate=true
  audit.distantTriangles=surface.audit.woodland.accepted*6
  audit.nursery=surface.audit.woodland
  trees.userData.placement=audit
  root.add(trees)

  audit.nearGeometryTriangles=[...crowns.values()].map(g=>g.index.count/3)
  audit.nursery.nearTriangles=trees.children.reduce((total,tile)=>{
    const mesh=tile.levels[0].object
    return total+mesh.count*mesh.geometry.index.count/3
  },0)
  audit.cliff=escarpment(root,m,sample)
  return audit
}

export function landscape(root,m,tier,prebuiltGround,poses){
  const ground=prebuiltGround||terrain(m,tier)
  root.add(ground)
  waterside(root,m,tier,ground.userData.surface)
  const vegetation=scrub(root,ground,tier,m,poses)
  const waters=lakes.map(b=>reservoir(root,b,tier)).filter(Boolean)
  let configured=false
  function update(camera){
    let scene=root
    while(scene.parent)scene=scene.parent
    if(!configured){
      const sun=scene.children.find(o=>o.isDirectionalLight)
      if(sun){
        for(const {lake} of waters)lake.configure('fresnel',sun,scene.background?.isColor?scene.background:new T.Color(0xc9d6dc))
        configured=true
      }
    }
    for(const w of waters)w.setCamera(camera)
  }
  return {ground,waters,vegetation,update,dispose(){for(const w of waters)w.dispose()}}
}
