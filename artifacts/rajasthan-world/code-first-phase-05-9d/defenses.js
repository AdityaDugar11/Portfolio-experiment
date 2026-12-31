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
    const flat=ny>Math.max(nx,nz)
    const inv=1/(Math.hypot(u[0],u[2])||1)
    // Project vertical masonry along the cut face. Projecting diagonals onto
    // a cardinal plane foreshortened courses around the octagonal bastions.
    const axisU=u[0]*inv, axisV=u[2]*inv
    for(const [x,y,z] of [a,b,c,d]){
      g.p.push(x,y,z)
      g.uv.push(flat?x:axisU*x+axisV*z,flat?-z:y)
      const weather=key==='stone'?.94+.065*Math.cos(x*.73+z*.87+y*.65):1
      const patina=flat?1:.9+.1*Math.sin(x*.27-z*.17+y*.73)
      const value=tint*weather*patina
      g.c.push(value,value*weather**.25,value*weather**.52)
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
    if(caps&&key!=='stone'&&key!=='path'&&key!=='paving')face(key,tint,...lo.slice().reverse())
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
  // Both the openings and their beds use the same section of the mapped climb.
  // Chainage cuts keep parapet ends independent of OSM vertex spacing.
  const chain=[0],deck=.34
  for(let i=1;i<road.length;i++){
    const [x,z]=road[i],[u,v]=road[i-1]
    chain.push(chain[i-1]+Math.hypot(x-u,z-v))
  }
  const portals=gates.map((i,j)=>({
    name:names[j],frame:gateFrame(j),station:chain[i],depth:j===6?2.52:1.65,
    half:[1.465,1.56,1.605,1.22,1.05,2.25,2.54][j],spring:j===6?4.9:4.16,
  }))
  audit.gates=portals
  const cuts=[0,9,21,42,chain.at(-1)]
  for(const {station,depth} of portals)
    for(const side of [-1,1])for(const gap of [0,.5,3.8,7.8])
      cuts.push(station+side*(depth+gap))
  for(const d of chain)if(cuts.every(x=>Math.abs(x-d)>.12))cuts.push(d)
  cuts.sort((a,b)=>a-b)
  function bed(d){
    let i=1
    while(i<chain.length-1&&chain[i]<d)i++
    const q=mix(section(road,i-1),section(road,i),(d-chain[i-1])/(chain[i]-chain[i-1]))
    const gate=portals.reduce((a,b)=>Math.abs(a.station-d)<Math.abs(b.station-d)?a:b)
    const [x,z,y,nx,nz]=gate.frame,along=d-gate.station,gap=Math.abs(along)-gate.depth
    // Level, straight sill. Ease back to the mapped bend on either side.
    const w=T.MathUtils.smoothstep(gap,.5,7.8)
    const f=mix([x-nz*along,z+nx*along,y-deck,nx,nz],q,w)
    if(d===chain.at(-1)){
      const [u,v]=unit(paths[0][0],paths[0][1])
      f[3]=v;f[4]=-u
    }
    return {f,gate,gap,d}
  }
  // Set the new jamb-side flags back from the carved fillets. They broaden
  // toward each gate and finish in a low bevel before the rising outer rail.
  function shoulder({f,gate,gap},s,top){
    const t=T.MathUtils.smoothstep(gap,.5,3.8)
    const inside=T.MathUtils.lerp(gate.half+.055,2.61,t)
    const h=deck+(top?.165-.07*t:0)
    return [offset(f,s*inside,h),offset(f,s*3,h)]
  }
  const skirt=(a,b)=>[a[0],b[0],b[1],a[1]]
  function segment(a,b){
    const center=(a.d+b.d)/2,gate=a.gate
    const gap=Math.abs(center-gate.station)-gate.depth
    const width=gap<0?gate.half:3,base=bedding(a.f,b.f,width)
    const hue=.92+.061*Math.sin(center*.27)
    audit.decks.push([a.f,b.f,width,base,deck])
    if(center>=21)span(a.f,b.f,-width,width,base,deck-.13,'stone',.82)
    span(a.f,b.f,-width,width,deck-.13,deck,center<21?'path':'paving',hue,true)
    if(gap<.5)return
    for(const s of [-1,1]){
      if(gap<3.8){
        const row=top=>skirt(shoulder(a,s,top),shoulder(b,s,top))
        solid('pale',.93,row(false),row(true))
        continue
      }
      // No loose rail stub on the plateau or at the open valley end.
      if(center>portals[6].station||center<21)continue
      const rise=p=>Math.min(T.MathUtils.smoothstep(p.gap,3.8,7.8),T.MathUtils.smoothstep(p.d,21,42))
      const course=(p,level)=>{
        const y=deck+[0,.025+.745*rise(p),.095+.805*rise(p)][level]
        const lip=level===2?.04:0
        return [offset(p.f,s*(2.61-lip),y),offset(p.f,s*(3+lip),y)]
      }
      const row=level=>skirt(course(a,level),course(b,level))
      solid('stone',.91,row(0),row(1))
      solid('pale',hue,row(1),row(2))
    }
  }
  for(let i=1;i<cuts.length;i++){
    const start=cuts[i-1],end=cuts[i],n=Math.ceil((end-start)/3.8)
    let a=bed(start)
    for(let j=1;j<=n;j++){
      const b=bed(j===n?end:start+(end-start)*j/n)
      segment(a,b)
      a=b
    }
  }
  flush('Western ascent')
  function drum(x,z,r,top,segments=12,key='stone',start=0,gate=-1){
    const circle=(radius,y,j)=>[x+radius*Math.sin(start+j*Math.PI*2/segments),y,z+radius*Math.cos(start+j*Math.PI*2/segments)]
    let foot=surface(x,z)
    for(let j=0;j<segments;j++){
      const [u,,v]=circle(r*1.2,0,j);foot=Math.min(foot,surface(u,v))
    }
    foot-=2.4
    audit.drums.push([x,z,r,foot,top])
    const courses=[[r*1.18,foot],[r*1.05,top-2.7],[r,top-1.58],[r+.14,top-1.52],
      [r+.17,top-1.33],[r,top-1.24],[r,top-.48],[r+.19,top-.28],[r+.19,top-.19],[r,top]]
    if(gate===6)courses.splice(1,1,[r*1.10,top-6.9],[r*1.14,top-6.79],[r*1.14,top-6.59],
      [r*1.09,top-6.48],[r*1.08,top-5.97],[r*1.12,top-5.84],[r*1.08,top-5.7])
    const variation=Math.sin(x+z)
    for(let j=0;j<segments;j++){
      const arc=(u,y,a,b,rad,depth)=>[
        circle(rad,y,j+u+a),circle(rad,y,j+u+b),circle(rad-depth,y,j+u+b),circle(rad-depth,y,j+u+a)]
      for(let k=1;k<courses.length;k++){
        const a=courses[k-1],b=courses[k]
        face((b[1]-a[1])<.22?'trim':key,k===1?.72:.93+.08*Math.sin(j*41+k*.91),circle(...a,j),circle(...a,j+1),circle(...b,j+1),circle(...b,j))
      }
      face(key,1,circle(r,top,j),circle(r,top,j+1),circle(r*.01,top,j+1),circle(r*.01,top,j))
      if(gate===6) {
        // Ram Pol's dressed octagonal cheeks carry a low continuous coping.
        solid('pale',.9,arc(0,top,0,1,r,.55),arc(0,top+.37,0,1,r,.55))
        solid('trim',1,arc(0,top+.37,0,1,r+.11,.74),arc(0,top+.53,0,1,r+.07,.7))
        const elev=top-5.55
        const facet=(lo,hi,a,b,reach,mat,tint=1)=>solid(mat,tint,arc(0,lo,a,b,r+reach,.44),arc(0,hi,a,b,r+reach,.44))
        facet(elev,elev+1.23,.34,.66,.42,'stone',.62)
        for(const s of [.28,.66])facet(elev,elev+1.28,s,s+.061,.51,'carved')
        facet(elev+1.23,elev+1.37,.22,.78,.61,'trim')
        solid('carved',1,arc(0,elev+1.37,.25,.75,r+.55,.44),arc(0,elev+1.94,.457,.543,r+.47,.37))
        continue
      }
      if(j%2===0) {
        const a=top-1.22
        face('stone',.14,circle(r+.037,a,j+.45),circle(r+.037,a,j+.55),circle(r+.037,a+.58,j+.535),circle(r+.037,a+.58,j+.465))
      }
      for(let k=0;k<2;k++){
        const block=(y,f)=>arc(k*.5,y,.035+f,.465-f,r,.57)
        const rise=.47+.095*Math.cos(variation+3.4*j+k)
        solid(key,.92,block(top,0),block(top+rise,.023))
        solid(key,.97,block(top+rise,.023),block(top+rise+.26,.135))
      }
    }
  }
  const ram=gateFrame(6)
  const join=s=>{const [x,,z]=offset(ram,s*6.4,0);return [x,z]}
  const wall=[join(1),...rim.slice(1),join(-1)]
  // The upper defensive walk follows a broad rising and falling parapet line.
  // Sample the same continuous field on both sides of short-section boundaries.
  function grade([x,z,y,nx,nz]){
    const corner=Math.min(1,Math.hypot(x-ram[0],z-ram[1])/30)
    return [x,z,y+corner*(.95*Math.sin(x*.013+z*.023)+.53*Math.cos(z*.048-x*.03)),nx,nz]
  }
  let last=0,run=0,next=94
  runs(wall,7,(a,b,i,k)=>{
    a=grade(a);b=grade(b)
    const base=bedding(a,b,2.4)
    audit.curtains.push([a,b,base])
    const height=5.85
    const faceTint=.95+.10*Math.sin(run*.15)+.08*Math.cos(run*.057)
    solid('stone',faceTint,ring(a,b,-2.4,2.4,base),ring(a,b,-1.6,1.6,height),false)
    span(a,b,1.57,1.82,height-.79,height-.53,'stone',.68)
    span(a,b,1.55,1.88,height-.53,height-.39,'trim',.75)
    span(a,b,.87,1.6,height,height+1,'stone')
    span(a,b,.78,1.72,height+.82,height+1.04,'trim',.84)
    span(a,b,-1.65,-1.21,height,height+.38,'stone')
    run+=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(run-last>next&&Math.hypot(a[0]-ram[0],a[1]-ram[1])>20){
      const r=5.2+1.05*Math.sin(run*.41)+.53*Math.cos(i*3)
      drum(a[0],a[1],r,a[2]+height+1.58+.66*Math.cos(run*.02),r>5.5?14:10)
      last=run
      next=87+23*Math.cos(run*.097)+14*Math.sin(i*.61)
    }
    if(i===wall.length-1||run%300<7)flush('Curtain '+i)
  })
  flush('Southern return')
  // Fine masonry is independently culled in short lengths along the ridge.
  let block=0
  runs(wall,2.3,(a,b,i)=>{
    a=grade(a);b=grade(b)
    const wear=Math.sin(block*51), edge=.085+.025*wear
    const p=mix(a,b,edge),q=mix(a,b,1-edge)
    const tone=.98+.13*wear
    const rise=7.56+.072*wear-(block%37===0?.38:0)
    span(p,q,.89,1.59,6.87,rise,'stone',tone,true)
    solid('stone',tone,ring(p,q,.89,1.59,rise),ring(mix(a,b,.29),mix(a,b,.71),.96,1.52,rise+.29+.08*wear))
    if(block%2===0){
      const left=mix(a,b,.452),right=mix(a,b,.548)
      face('stone',.095,offset(left,1.605,7.02),offset(right,1.605,7.02),offset(right,1.605,rise-.04),offset(left,1.605,rise-.04))
    }
    if(block++%3===0){
      solid('stone',.83,ring(mix(a,b,.27),mix(a,b,.73),1.52,2.05,2.86+.54*wear),ring(p,q,1.46,2.47,5.29))
      span(p,q,1.49,2.51,5.29,5.56,'stone',1.25,true)
    }
    if(block%90===0)flush('Merlons '+i,590)
  })
  flush('Merlons',590)
  const cheeks=[]
  for(let j=0;j<portals.length;j++){
    const {frame:[x,z,h,nx,nz],half,spring,depth}=portals[j],ram=j===6
    const key=ram?'pale':j===1||j===4?'stone':'rose'
    const crown=[7.8,7.15,8,7.2,6.6,7.6,9.25][j]
    // Positive local w faces the downhill arrival.
    const P=(u,y,w)=>[x+nx*u+nz*w,h+y,z+nz*u-nx*w]
    const panel=(l,r,y,d,e)=>[P(l,y,d),P(r,y,d),P(r,y,e),P(l,y,e)]
    const box=(l,r,a,b,d,e,k=key,t=1)=>solid(k,t,panel(l,r,a,d,e),panel(l,r,b,d,e))
    for(const sign of [-1,1]){
      const pier=(a,b,low,high,d,material=key,tint=1)=>box(sign*a,sign*b,low,high,-d,d,material,tint)
      const inner=(j===4||j===5)&&sign===1
      const [u,,v]=P(sign*(ram?7.6:inner?5.28:6.3),0,-.26)
      const radius=ram?4.1:inner?1.85:j===0&&sign===1?2.05:2.94
      if(inner)cheeks.push([u,v,h])
      drum(u,v,radius,h+crown-.76,ram||j===1?8:j===5?6:12,key,Math.atan2(nx,nz),j)
      const floor=Math.min(-3,surface(u,v)-h-2)
      pier(half,ram?7:6,floor,crown,depth)
      for(const [rise,w,thick] of [[.26,.32,.34],[.88,.19,.17],[1.21,.16,.13],[spring-.23,.18,.2],[crown-.44,.31,.31],[crown-.14,.43,.18]])
        pier(half,ram?7:6,rise,rise+thick,depth+w,'trim',rise<1?.81:1)
      for(let k=0;k<3;k++)pier(half+k*.23,half+.155+k*.23,.06,spring,depth+.12+(2-k)*.061,'trim',1.09)
      // Carved jambs, framed guard niches and projecting lintel courses.
      if(ram)for(const front of [-1,1]){
        const plane=front*depth, center=sign*3.97
        const relief=(u,y,w,r,base,reach,k='carved',tone=1)=>
          box(u-w/2,u+w/2,y,y+r,plane+front*base,plane+front*reach,k,tone)
        const mould=(x,y,outer,inner,rise,mat,petals=12)=>{
          const nodes=petals*2
          for(let k=0;k<nodes;k++){
            const pt=(i,r,d)=>P(x+r*Math.cos(2*Math.PI*i/nodes),y+r*Math.sin(2*Math.PI*i/nodes),plane+front*d)
            const tip=i=>pt(i,outer*(i%2?.73:1),rise+(i%2?.01:.111))
            face(mat,k%2?.78:1.09,pt(k,inner,rise+.071),pt(k+1,inner,rise+.071),tip(k+1),tip(k))
          }
        }
        // Several concentric flower and leaf registers flank the lintel.
        for(const [radius,inner,d] of [[.66,.36,.24],[.37,.125,.31],[.123,.01,.34]])
          mould(center,6.97,radius,inner,d,'carved')
        for(let k=0;k<11;k++)mould(sign*(half+.40),1.63+k*.28,.125,.018,.33,'carved',5)
        relief(center,1.41,1.18,2.15,.019,.156,'stone',.53)
        relief(center,1.51,.67,1.84,.153,.18,'dark',.51)
        for(const side of [-1,1]){
          const x=center+side*.52
          relief(x,1.34,.20,2.16,.12,.43)
          relief(x,1.34,.32,.23,.16,.51,'trim')
          relief(x,3.31,.32,.28,.17,.54,'trim')
          for(let k=0;k<4;k++)relief(center+side*(.39-.078*k),3.04+k*.095,.16,.13,.16,.34,'pale')
        }
        relief(center,1.27,1.49,.13,.12,.62,'trim')
        relief(center,3.61,1.56,.19,.12,.61,'carved')
        for(let k=0;k<4;k++)relief(center,3.8+k*.148,1.37-.271*k,.17,.12,.54-k*.039,'carved')
        for(let k=0;k<3;k++)relief(sign*(half+.57),4.32+k*.18,1.02+.25*k,.19,.06,.39+.11*k,'trim')
        for(let n=0;n<3;n++)for(let i=0;i<16;i++){
          const u=sign*(half+.14+i*.233),y=.42+n*.265
          box(u-.074,u+.074,y,y+.145,plane,plane+front*.38,'carved',i%2?.89:1.16)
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
      const n=ram?9:16
      const edge=t=>half*(ram?1-.55*t*t-.45*t**5:Math.cos(t*Math.PI*.5))
      const rise=t=>spring+(crown-spring-1.07)*(ram?t:Math.sin(t*Math.PI*.5))
      for(let k=0;k<n;k++){
        const t=k/n,b=(k+1)/n,L=edge(t),R=edge(b),y=rise(t),Y=rise(b)
        if(ram) pier(L-.005,half+.015,y,Y,depth+.04)
        else solid(key,.96,panel(sign*L,sign*(half+.012),y,-depth,depth),panel(sign*R,sign*(half+.012),Y,-depth,depth))
        const q=ram?L:R
        solid('trim',k%2?.96:1.1,panel(sign*L,sign*(L+.46),y,-depth-.24,depth+.24),panel(sign*q,sign*(q+.46),Y,-depth-.24,depth+.24))
        if(ram){
          pier(R,L+.32,Y-.03,Y+.076,depth+.26,'carved')
          pier(L-.006,L+.24,y+.026,Y-.035,depth+.31,'carved',.88)
          if(k>1)pier(L-.01,L+.55,Y-.13,Y-.022,depth+.37,'trim',1.02)
        }
      }
      if(!ram)for(const w of [-1,1]){
        const count=j===3?1:j===4?2:3
        for(let k=0;k<count;k++){
          const u=sign*(half+.86+k*.8)
          box(u-.23,u+.23,2.2,3.58,w*depth,w*(depth+.045),'dark',.61)
          box(u-.33,u+.33,3.59,3.75,w*depth,w*(depth+.28),'trim')
          for(const edge of [-1,1]) {
            const h=u+edge*.267
            box(h-.053,h+.053,2.12,3.59,w*depth,w*(depth+.12),'carved')
          }
          box(u-.34,u+.34,2.08,2.22,w*depth,w*(depth+.23),'pale')
        }
      }
    }
    box(-half,half,crown-1.08,crown,-depth,depth)
    box(-half-.1,half+.1,crown-.44,crown-.12,-depth-.31,depth+.31,'trim')
    box(-half-.2,half+.2,crown-.14,crown+.04,-depth-.43,depth+.43,'trim')
    if(ram){
      for(const s of [-1,1]){
        box(-2.76,2.76,crown-.93,crown-.52,s*depth,s*(depth+.105),'carved')
        for(let k=-9;k<=9;k++){
          const u=k*.279
          box(u-.077,u+.077,crown-.81,crown-.53,s*(depth+.092),s*(depth+.24),'trim',k%2?.89:1)
        }
      }
      // Stone-framed flagstaff and a folded, static saffron pennant.
      box(-.042,.042,crown,crown+4.8,-.042,.042,'timbers')
      const q=(i,y)=>P(.04+.57*i,crown+4.57-.22*i-y*(1.52-.28*i),.21*Math.sin(i*2))
      for(let i=0;i<5;i++)face('flag',1,q(i,0),q(i+1,0),q(i+1,1),q(i,1))
    }
    flush(names[j]+' Pol')
  }
  // Jorla and Lakshman face opposite ways on the same hairpin. Spring the
  // arch from their inner bastions. The upper shoulder is one road grade higher.
  const [lower,upper]=cheeks
  const bedY=lower[2]
  const link=cheeks.map(([x,z])=>[x,z,bedY])
  const left=section(link,0),right=section(link,1)
  const length=Math.hypot(left[0]-right[0],left[1]-right[1])
  const start=1.42/length,at=t=>mix(left,right,start+(1-2*start)*t)
  const levelChange=upper[2]-bedY
  const spring=t=>T.MathUtils.lerp(3.43,levelChange-.6,t)+2.02*Math.sin(Math.PI*t)
  const crown=t=>T.MathUtils.lerp(5.52,levelChange+1.08,Math.sin(Math.PI*t/2))
  audit.link={lower:at(0),upper:at(1),levelChange,halfDepth:.94}
  for(let k=0;k<12;k++){
    const t=k/12,u=(k+1)/12
    const edge=(p,y,w)=>[offset(at(p),-w,y),offset(at(p),w,y)]
    const arc=(r,w)=>skirt(edge(t,spring(t)+r,w),edge(u,spring(u)+r,w))
    solid('trim',.84,arc(0,.93),arc(.29,.93))
    const cap=(r,w)=>skirt(edge(t,crown(t)+r,w),edge(u,crown(u)+r,w))
    solid('stone',.96,arc(.29,.84),cap(0,.84))
    solid('trim',.88,cap(0,.94),cap(.21,.94))
  }
  flush('Jorla–Lakshman relieving arch')
  return audit
}
