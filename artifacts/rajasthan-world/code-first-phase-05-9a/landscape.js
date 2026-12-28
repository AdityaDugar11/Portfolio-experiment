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
  const ledge=sin(.033*x+.073*z)*sin(.051*x-.019*z)
  const broad=sin(.0043*x-.006*z)+.53*cos(.012*x+.0093*z)+.32*ledge
  // The outer scarp drops in ledges, then loosens into a colluvial footslope.
  const foot=-d*(1+.094*broad+.052*ledge)
  let h=2.8*broad*smooth(d,8,100)
  if(foot>4){
    h-=45*smooth(foot,4,37)+51*smooth(foot,22,118)+84*smooth(foot,39,356)
    h+=(6*ledge+7*broad+2.6*sin(z*.33+x*.192))*smooth(foot,7,63)
    h+=min(1,smooth(foot,340,2800))*(21*cos(.0023*z+.001*x)+55*sin(.002*x)*cos(.0023*z))
  }
  const probe={}, r=route(x,z,probe)
  if(r<55)h=lerp(probe.y-.48,h,smooth(r,6.2,probe.y< -12?54:21))
  h*=smooth(min(path(x,z),court(x,z)),5.8,21)
  const b=bank(x,z)
  if(b){
    const s=inside(x,z,b.line)
    const depth=b.y-.46-min(5,max(0,s*.38))
    h=lerp(depth,h,smooth(-s,.85,b.id==='gaumukh'?6.4:b.id==='padmini'?4:9))
    if(b.id==='gaumukh')h=stairCut(x,z,h)
    if(b.id==='padmini'&&abs(x+156)<=11&&z>=900&&z<914)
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
    const plant=clamp((.47+.61*cover)*(.67+.33*worn)*(1-.54*cliff),0,1)
    shade.setRGB(1.15-.69*plant,.95+.25*plant,.99-.26*plant)
      .multiplyScalar((.68+.42*cover+.13*field)*(1-.41*moisture))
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
function waterside(root,m,tier){
  const pieces=new Map()
  function block(kind,x,z,low,top,length,width,angle=0,tint=1,ratio=1){
    if(!pieces.has(kind))pieces.set(kind,{p:[],uv:[],col:[],ix:[]})
    const {p,uv,col,ix}=pieces.get(kind), c=cos(angle),s=sin(angle)
    function corner(u,v,y,r){
      return [x+r*(c*u*length-s*v*width)/2,y,z+r*(s*u*length+c*v*width)/2]
    }
    const points=[[-1,1],[1,1],[1,-1],[-1,-1]]
    const lowRow=points.map(([u,v])=>corner(u,v,low,1))
    const highRow=points.map(([u,v])=>corner(u,v,top,ratio))
    function face(a,b,c,d,w,h,fade){
      const i=p.length/3
      p.push(...a,...b,...c,...d)
      uv.push(0,0,w,0,w,h,0,h)
      for(let j=0;j<4;j++){
        const k=tint*(j<2?fade:1)
        col.push(k,k,k)
      }
      ix.push(i,i+1,i+2,i,i+2,i+3)
    }
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(lowRow[i],lowRow[j],highRow[j],highRow[i],i%2?width:length,top-low,.59)
    }
    face(...highRow,length,width,1)
    face(...lowRow.reverse(),width,length,.7)
  }
  for(const {line,id,y} of lakes){
    const gaumukh=id==='gaumukh'
    for(let j=0;j<line.length;j++){
      const [ax,az]=line[j], [bx,bz]=line[(j+1)%line.length]
      const length=Math.hypot(bx-ax,bz-az), angle=Math.atan2(bz-az,bx-ax)
      const n=Math.ceil(length/(gaumukh?3.6:8))
      for(let i=0;i<n;i++){
        const t=(i+.5)/n,x=lerp(ax,bx,t),z=lerp(az,bz,t)
        if(gaumukh&&z<44&&x< -239&&x> -248)continue
        const east=gaumukh&&x> -240&&z<111
        const crown=east?-.36:gaumukh?y+1.08:y+.52
        const span=length/n
        block('stone',x,z,y-3.4,crown,span+.27,east?2.36:1.28,angle,.82+.12*sin(j*56+i))
        block('trim',x,z,crown,crown+.19,span+.26,east?2.63:1.56,angle,.88)
        if(!gaumukh||tier<2)continue
        if(east){
          block('stone',x,z,y-.18,crown+.08,1.12,4.65,angle,.93,.58)
          block('stone',x,z,y-1.2,y+.78,span+.31,4.52,angle,.8)
          block('trim',x,z,crown+.18,crown+1.05,span+.32,.66,angle)
          for(let k=0;k<3;k++){
            const d=(k-1)*span/3
            block('stone',x+cos(angle)*d,z+sin(angle)*d,crown+1.04,crown+1.76,span*.28,.61,angle,.9,.79)
          }
        }
      }
    }
  }
  const bearing=Math.atan2(stair.dz,stair.dx),width=3.35
  for(let i=0;i<stair.n;i++){
    const t=(i+.5)/stair.n,x=stair.x+t*stair.dx,z=stair.z+t*stair.dz,y=.08-i*stair.drop/stair.n
    block('pale',x,z,min(y-1.16,height(x,z)-2),y,run/stair.n+.014,width,bearing,.83+.09*cos(i*2.3))
    if(i%3===0)for(const sign of [-1,1]){
      const d=sign*1.83
      block('stone',x-sin(bearing)*d,z+cos(bearing)*d,min(y-2,height(x,z)-2),y+.47,run*3/stair.n+.03,.42,bearing)
    }
  }
  const spring=basins.gaumukh[4]
  block('pale',-240,54,spring-3.2,spring+.74,10.5,6.1)
  block('stone',-234,57,spring-4,spring+.72,6.6,4.3)
  for(const x of [-245,-242,-239,-236])for(const z of [55.8,58.6]){
    block('pale',x,z,spring-4,spring+3.8,.55,.62)
    block('trim',x,z,spring+3.4,spring+4.06,1.2,1.24,0,.94,1.26)
  }
  block('pale',-240.5,57.2,spring+3.97,spring+4.45,11.35,4.78)
  block('trim',-240.5,57.2,spring+4.45,spring+4.65,11.86,5.1)
  block('pale',-240.5,57.2,spring-3,spring+.75,11.26,4.55)
  const [x,y,z]=sites.island
  block('stone',x,z,y-6.2,y,22,16,0,.68)
  // Wide north bathing steps descend from the palace court toward the tank.
  for(let i=0;i<16;i++){
    block('pale',-156,902+i*.51,-6.5,.08-i*.19,18,.54,0,.87+.074*cos(i))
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
    const water=new T.Mesh(g,new T.MeshStandardMaterial({color:0x45543c,roughness:.51}))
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

function scrub(root,ground,tier,m,poses=[]){
  const views=corridors(poses.filter(([eye,aim])=>Math.hypot(eye[0]-aim[0],eye[2]-aim[2])<115&&eye[1]<25).map(pair=>pair.slice(0,2).map(([x,,z])=>[x,z])))
  const sample=ground.userData.surface
  const plants=[],rocks=[],audit={clearances:{road:Infinity,path:Infinity,pad:Infinity,water:Infinity,wall:Infinity},south:0,accepted:0,cliff:0}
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
      plant(cx+cos(angle)*d,cz+sin(angle)*d*.76,min(r,10.4))
    }
  }
  for(let i=0;i<(tier===2?1150:490);i++){
    const x=-690+rnd()*1380,z=-2100+rnd()*5520
    grove(x,z,24+48*rnd(),z>1400?18:10,1.16)
  }
  // Denser groups around the citadel, along the wall walk and on sheltered
  // water margins. Paths, stairs and the angle of approach remain clear.
  for(const [x,z,w,h] of pads)for(let i=0;i<28;i++){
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
  for(const b of lakes)for(let i=0;i<130;i++){
    const x=lerp(b.west-24,b.east+24,rnd()),z=lerp(b.north-24,b.south+24,rnd())
    if(inside(x,z,b.line)<-3)grove(x,z,15,6,1.25)
  }
  for(const [x,z] of [[-375,-941],[-341,-987],[-397,-973],[-260,45],[-258,86],[-239,124],[-291,66],[-210,74],[-185,76],[-301,159],[-142,-28],[-126,-115]])grove(x,z,25,37,1.31)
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
  for(const tile of trees.children){
    const mid=tile.levels[1].object
    mid.material.color.setRGB(.24,.32,.22)
    mid.material.alphaTest=.18
    tile.levels[1].distance=244
    tile.levels[2].distance=8400
    const mesh=new T.InstancedMesh(far,mid.material,mid.count)
    mesh.instanceMatrix=mid.instanceMatrix
    mesh.instanceColor=mid.instanceColor
    mesh.name='Distant dry woodland'
    mesh.computeBoundingSphere()
    mesh.visible=false
    tile.addLevel(mesh,655,.12)
  }
  audit.distantTriangles=surface.audit.woodland.accepted*6
  audit.nursery=surface.audit.woodland
  trees.userData.placement=audit
  root.add(trees)

  function stone(x,z,size,angle,cliff=false){
    if(!cliff&&(route(x,z)<size*1.76+7||path(x,z)<size*1.76+3||abs(inside(x,z,rim))<size*.72+4||bank(x,z,12)))return
    const y=sample(x,z)
    if(!Number.isFinite(y))return
    rocks.push([x,y,z,size,angle,cliff])
  }
  // Beds overlap along a sloping seam. Each cross-section includes the
  // recessed joint below an overhanging cap and a foot sunk into the scarp.
  for(let j=0;j<rim.length;j++){
    const [x,z]=rim[j],[a,b]=rim[(j+1)%rim.length]
    const l=Math.hypot(a-x,b-z),angle=Math.atan2(b-z,a-x)
    for(let k=0;k<2;k++)for(let t=0;t<l;t+=tier===2?11+rnd()*7:29){
      const offset=(k?54:22)+10*sin(t*.043+j)+15*rnd()
      const u=x+(a-x)*t/l+(b-z)*offset/l,v=z+(b-z)*t/l-(a-x)*offset/l
      if(inside(u,v,rim)<0&&rnd()>.24)stone(u,v,5.1+9.6*rnd(),angle+.56*rnd()-.28)
    }
  }
  for(let i=13;i<shores.gaumukh.length-1;i++){
    const [x,z]=shores.gaumukh[i+1],[a,b]=shores.gaumukh[i],angle=Math.atan2(b-z,a-x)
    const l=Math.hypot(a-x,b-z)
    for(let k=0;k<3;k++)for(let t=0;t<l;t+=2.15+rnd()){
      const away=1.49+1.34*k+rnd()*.54
      stone(x+cos(angle)*t-sin(angle)*away,z+sin(angle)*t+cos(angle)*away,2.9+rnd()*1.39,angle,true)
    }
  }
  const geo=new T.BufferGeometry(),rp=[],rc=[],ru=[],ri=[]
  function face(a,b,c,d){
    const start=rp.length/3
    for(const [x,y,z] of [a,b,c,d]){
      rp.push(x,y,z)
      const tone=.79+.17*y+.13*sin(x*7+y*13)
      rc.push(tone,tone,tone)
      ru.push(x*8+z*3.7,y*6-z*4)
    }
    ri.push(start,start+1,start+2,start,start+2,start+3)
  }
  const cuts=[[-.76,-.48],[-.23,-.62],[-.16,-.44],[.06,-.58],[.13,-.46],[.36,-.49],[.47,-.29],[.38,.44]]
  const sections=[-1,-.42,.37,1].map((x,j)=>cuts.map(([y,z],k)=>[
    x+.056*sin(9*j-3*k),y+.074*sin(44*j+k*.3),z+.09*sin(j*3.8+k*2.1),
  ]))
  for(let j=1;j<sections.length;j++)for(let k=1;k<cuts.length;k++)
    face(sections[j-1][k-1],sections[j-1][k],sections[j][k],sections[j][k-1])
  for(const section of [sections[0],sections.at(-1)]){
    const anchor=[section[0][0],-.76,.44]
    for(let k=1;k<cuts.length;k++){
      const start=rp.length/3
      for(const [x,y,z] of [anchor,section[k-1],section[k]]){
        rp.push(x,y,z)
        rc.push(.71,.71,.71)
        ru.push(z*5,y*6)
      }
      ri.push(start,start+1,start+2)
    }
  }
  for(const [k,v,n] of [['position',rp,3],['color',rc,3],['uv',ru,2]])geo.setAttribute(k,new T.Float32BufferAttribute(v,n))
  geo.setIndex(ri)
  geo.computeVertexNormals()
  const outcrops=new T.InstancedMesh(geo,m.rock,rocks.length)
  const object=new T.Object3D(),tint=new T.Color()
  rocks.forEach(([x,y,z,size,angle,cliff],i)=>{
    object.position.set(x,y-.08*size,z)
    object.scale.set(size*(.93+rnd()*.36),size*(cliff?1.7:1.36),size*(cliff?.82:1.06))
    object.rotation.set(.11*rnd(),-angle+.22*rnd()-.11,.21*rnd()-.105)
    object.updateMatrix()
    outcrops.setMatrixAt(i,object.matrix)
    outcrops.setColorAt(i,tint.setRGB(1.13,1.13,1.09).multiplyScalar(.69+rnd()*.55))
    if(cliff)audit.cliff++
  })
  outcrops.name='Chittor · projecting weathered beds'
  outcrops.receiveShadow=outcrops.castShadow=true
  outcrops.computeBoundingSphere()
  root.add(outcrops)
  return audit
}

export function landscape(root,m,tier,prebuiltGround,poses){
  const ground=prebuiltGround||terrain(m,tier)
  root.add(ground)
  waterside(root,m,tier)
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
