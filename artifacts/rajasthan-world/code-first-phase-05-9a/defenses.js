import * as T from 'three'
import {rim,road,gates,paths,names} from './layout.js'

const unit=([a,b],[c,d])=>{const l=Math.hypot(c-a,d-b);return [(c-a)/l,(d-b)/l]}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
function section(line,i){
  const p=line[i],a=i?unit(line[i-1],p):unit(p,line[1])
  const b=i+1<line.length?unit(p,line[i+1]):a
  const d=1+a[0]*b[0]+a[1]*b[1]
  return [p[0],p[1],p[2]||0,(a[1]+b[1])/d,-(a[0]+b[0])/d]
}
const offset=([x,z,h,nx,nz],s,y)=>[x+nx*s,h+y,z+nz*s]
export function gateFrame(j){
  const [x,z,h,a,b]=section(road,gates[j]), l=Math.hypot(a,b)
  return [x,z,h+.34,a/l,b/l]
}
export function defenses(root,m,surface){
  // Straight-sided masonry strips share the exact miter at each station.
  const audit={decks:[],curtains:[],gates:[],drums:[]}
  const batches=new Map()
  function face(key,tint,a,b,c,d){
    let g=batches.get(key)
    if(!g){g={p:[],uv:[],c:[],index:[]};batches.set(key,g)}
    const start=g.p.length/3
    const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i])
    const nx=Math.abs(u[1]*v[2]-u[2]*v[1]),ny=Math.abs(u[2]*v[0]-u[0]*v[2]),nz=Math.abs(u[0]*v[1]-u[1]*v[0])
    for(const [x,y,z] of [a,b,c,d]){
      g.p.push(x,y,z)
      g.uv.push(ny>Math.max(nx,nz)?x:nx>nz?z:x,ny>Math.max(nx,nz)?-z:y)
      g.c.push(tint,tint,tint)
    }
    g.index.push(start,start+1,start+2,start,start+2,start+3)
  }
  function flush(name,range=0){
    const group=new T.Group()
    group.name=name
    for(const [key,b] of batches){
      const g=new T.BufferGeometry()
      for(const [k,data,n] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(data,n))
      g.setIndex(b.index);g.computeVertexNormals();g.computeBoundingSphere()
      const o=new T.Mesh(g,m[key]);o.name=name+' '+key
      o.castShadow=o.receiveShadow=true
      group.add(o)
    }
    group.userData.range=range
    root.add(group);batches.clear()
  }
  function solid(key,tint,lo,hi,caps=true){
    for(let i=0;i<4;i++){
      if(!caps&&(i===1||i===3))continue
      const j=(i+1)%4
      face(key,tint,lo[i],lo[j],hi[j],hi[i])
    }
    face(key,tint,...hi)
    if(caps)face(key,tint,...lo.slice().reverse())
  }
  const ring=(a,b,l,r,y)=>[offset(a,l,y),offset(b,l,y),offset(b,r,y),offset(a,r,y)]
  function span(a,b,l,r,bottom,top,key,tint=1,caps=false){
    solid(key,tint,ring(a,b,l,r,bottom),ring(a,b,l,r,top),caps)
  }
  function runs(line,step,callback){
    for(let i=1;i<line.length;i++){
      const a=section(line,i-1),b=section(line,i)
      const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step)
      for(let k=0;k<n;k++) callback(mix(a,b,k/n),mix(a,b,(k+1)/n),i,k)
    }
  }
  function bedding(a,b,w){
    let low=Infinity
    for(let j=0;j<=4;j++){
      const p=mix(a,b,j/4)
      for(let k=-2;k<=2;k++){
        const [x,y,z]=offset(p,k*w/2,0)
        low=Math.min(low,surface(x,z)-y)
      }
    }
    return low-1.8
  }
  for(const line of [road,...paths]){
    const main=line===road,w=main?3:1.5,deck=main?.34:.20
    runs(line,main?4:8,(a,b,i,k)=>{
      const base=bedding(a,b,w)
      audit.decks.push([a,b,w,base,deck])
      span(a,b,-w,w,base,deck-.13,'stone',.82)
      span(a,b,-w,w,deck-.13,deck,'paving',.96,true)
      if(main)for(const s of [-1,1]){
        const l=s===1?w-.39:-w
        span(a,b,l,l+.39,deck,deck+.77,'stone',.91,true)
        span(a,b,l-.04,l+.43,deck+.77,deck+.9,'pale',1,true)
      }
    })
    flush(main?'Western ascent':'Summit path',main?0:1700)
  }
  function drum(x,z,r,top,segments=12,key='stone',start=0){
    const circle=(radius,y,j)=>[x+radius*Math.sin(start+j*Math.PI*2/segments),y,z+radius*Math.cos(start+j*Math.PI*2/segments)]
    let foot=surface(x,z)
    for(let j=0;j<segments;j++){
      const [u,,v]=circle(r*1.2,0,j);foot=Math.min(foot,surface(u,v))
    }
    foot-=2.4
    audit.drums.push([x,z,r,foot,top])
    const courses=[[r*1.18,foot],[r,top-.84],[r+.15,top-.75],[r+.15,top-.53],[r,top-.47],[r,top]]
    for(let j=0;j<segments;j++){
      for(let k=1;k<courses.length;k++){
        const a=courses[k-1],b=courses[k]
        face(k===3?'trim':key,k===1?.87:1,circle(...a,j),circle(...a,j+1),circle(...b,j+1),circle(...b,j))
      }
      face(key,1,circle(r,top,j),circle(r,top,j+1),circle(r*.01,top,j+1),circle(r*.01,top,j))
      for(let k=0;k<2;k++){
        const block=(y,f)=>[circle(r,y,j+k*.5+.04+f),circle(r,y,j+k*.5+.46-f),circle(r-.51,y,j+k*.5+.46-f),circle(r-.51,y,j+k*.5+.04+f)]
        solid(key,1,block(top,0),block(top+.67,.052))
      }
    }
  }
  const ram=gateFrame(6)
  const join=s=>{const [x,,z]=offset(ram,s*6.4,0);return [x,z]}
  const wall=[join(1),...rim.slice(1),join(-1)]
  let last=0,run=0
  runs(wall,7,(a,b,i,k)=>{
    const base=bedding(a,b,2.4)
    audit.curtains.push([a,b,base])
    const height=5.85
    solid('stone',.86,ring(a,b,-2.4,2.4,base),ring(a,b,-1.6,1.6,height),false)
    span(a,b,.87,1.6,height,height+1,'stone')
    span(a,b,.78,1.72,height+.82,height+1.04,'trim',.84)
    span(a,b,-1.65,-1.21,height,height+.38,'stone')
    run+=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(run-last>115&&Math.hypot(a[0]-ram[0],a[1]-ram[1])>20){
      drum(a[0],a[1],5+1.5*Math.sin(i),height+1.4)
      last=run
    }
    if(i===wall.length-1||run%300<7)flush('Curtain '+i)
  })
  flush('Southern return')
  // Fine masonry is independently culled in short lengths along the ridge.
  let block=0
  runs(wall,2.3,(a,b,i)=>{
    const p=mix(a,b,.12),q=mix(a,b,.88)
    const tone=.89+.12*Math.sin(block*51)
    span(p,q,.91,1.55,6.88,7.42,'stone',tone,true)
    solid('stone',tone,ring(p,q,.91,1.55,7.42),ring(mix(a,b,.26),mix(a,b,.74),.96,1.5,7.73))
    if(block++%3===0)solid('stone',.83,ring(p,q,1.49,1.95,4.1),ring(p,q,1.46,2.27,6.45))
    if(block%90===0)flush('Merlons '+i,590)
  })
  flush('Merlons',590)
  for(let j=0;j<7;j++){
    const f=gateFrame(j),[x,z,h,nx,nz]=f,ram=j===6
    const key=ram?'pale':j===1||j===4?'stone':'rose'
    const half=[1.465,1.56,1.605,1.22,1.05,2.25,2.54][j]
    const crown=[7.8,7.15,8,7.2,6.6,7.6,9.25][j]
    const depth=ram?2.52:1.65
    // Positive local w faces the downhill arrival.
    const P=(u,y,w)=>[x+nx*u+nz*w,h+y,z+nz*u-nx*w]
    const panel=(l,r,y,d,e)=>[P(l,y,d),P(r,y,d),P(r,y,e),P(l,y,e)]
    const box=(l,r,a,b,d,e,k=key,t=1)=>solid(k,t,panel(l,r,a,d,e),panel(l,r,b,d,e))
    const spring=ram?4.9:4.16
    audit.gates.push({name:names[j],frame:f,half,spring,depth})
    for(const sign of [-1,1]){
      const pier=(a,b,low,high,d,material=key,tint=1)=>box(sign*a,sign*b,low,high,-d,d,material,tint)
      const [u,,v]=P(sign*(ram?7.6:6.3),0,-.26)
      const radius=ram?4.1:j===0&&sign===1?2.05:2.94
      drum(u,v,radius,h+crown-.76,ram||j===1?8:j===5?6:12,key,Math.atan2(nx,nz))
      const floor=Math.min(-3,surface(u,v)-h-2)
      pier(half,ram?7:6,floor,crown,depth)
      for(const [rise,w,thick] of [[.26,.32,.34],[.88,.19,.17],[1.21,.16,.13],[spring-.23,.18,.2],[crown-.44,.31,.31],[crown-.14,.43,.18]])
        pier(half,ram?7:6,rise,rise+thick,depth+w,'trim',rise<1?.81:1)
      for(let k=0;k<3;k++)pier(half+k*.23,half+.155+k*.23,.06,spring,depth+.12+(2-k)*.061,'trim',1.09)
      // Carved jambs, framed guard niches and projecting lintel courses.
      if(ram)for(const front of [-1,1]){
        const plane=front*depth, center=sign*4.13
        for(let n=0;n<3;n++)for(let i=0;i<16;i++){
          const u=sign*(half+.14+i*.233),y=.42+n*.265
          box(u-.074,u+.074,y,y+.145,plane,plane+front*.38,'trim',i%2?.89:1.16)
        }
        for(let i=0;i<22;i++){
          const u=sign*(half+.29),y=1.49+i*.146
          box(u-.106,u+.106,y,y+.097,plane,plane+front*.31,'pale',.9)
        }
        for(let i=0;i<24;i++){
          const a=6.2831853*i/24,b=6.2831853*(i+1)/24
          const rosette=(t,r)=>P(center+Math.cos(t)*r,6.97+Math.sin(t)*r,plane+front*.12)
          face('trim',i%2?.78:1.1,rosette(a,.17),rosette(b,.17),rosette(b,.62),rosette(a,.62))
        }
        for(const side of [-1,1]){
          const u=center+side*1.04
          box(u-.11,u+.11,1.32,4.24,plane,plane+front*.22,'trim')
        }
        box(center-1.19,center+1.19,4.21,4.45,plane,plane+front*.47,'trim')
      }
      const n=ram?6:12
      const edge=t=>half*(ram?1-.55*t*t-.45*t**5:Math.cos(t*Math.PI*.5))
      const rise=t=>spring+(crown-spring-1.07)*(ram?t:Math.sin(t*Math.PI*.5))
      for(let k=0;k<n;k++){
        const t=k/n,b=(k+1)/n,L=edge(t),R=edge(b),y=rise(t),Y=rise(b)
        if(ram) pier(L-.005,half+.015,y,Y,depth+.04)
        else solid(key,.96,panel(sign*L,sign*(half+.012),y,-depth,depth),panel(sign*R,sign*(half+.012),Y,-depth,depth))
        const q=ram?L:R
        solid('trim',k%2?.96:1.1,panel(sign*L,sign*(L+.46),y,-depth-.24,depth+.24),panel(sign*q,sign*(q+.46),Y,-depth-.24,depth+.24))
        if(ram)pier(R,L+.32,Y-.02,Y+.13,depth+.25,'trim')
      }
      for(const w of [-1,1]){
        for(let k=0;k<3;k++){
          const u=sign*(half+.86+k*.8)
          box(u-.23,u+.23,2.2,3.58,w*depth,w*(depth+.045),'dark',.61)
          box(u-.33,u+.33,3.59,3.75,w*depth,w*(depth+.28),'trim')
        }
      }
    }
    box(-half,half,crown-1.08,crown,-depth,depth)
    box(-half-.1,half+.1,crown-.44,crown-.12,-depth-.31,depth+.31,'trim')
    box(-half-.2,half+.2,crown-.14,crown+.04,-depth-.43,depth+.43,'trim')
    if(ram){
      // Stone-framed flagstaff and a folded, static saffron pennant.
      box(-.042,.042,crown,crown+4.8,-.042,.042,'timbers')
      const q=(i,y)=>P(.04+.57*i,crown+4.57-.22*i-y*(1.52-.28*i),.21*Math.sin(i*2))
      for(let i=0;i<5;i++)face('flag',1,q(i,0),q(i+1,0),q(i+1,1),q(i,1))
    }
    flush(names[j]+' Pol')
  }
  // High cross-gallery over the narrow turn between the Jorla and Lakshman gates.
  const a=gateFrame(4),b=gateFrame(5)
  const link=[a,b].map(([x,z,h])=>[x,z,h])
  span(section(link,0),section(link,1),-.88,.88,5.75,6.53,'stone',1,true)
  flush('Jorla–Lakshman cross-gallery')
  return audit
}
