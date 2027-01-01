// Native metres. The supplied photographs guide profiles, recesses and weathering.
// The individual figures and inscriptions are not traced or reproduced.
import * as T from 'three'

const tau = 2 * Math.PI
const signs = [-1, 1]
const square = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
const circle = n => Array.from({length:n}, (_,i) => [Math.sin(tau*i/n), Math.cos(tau*i/n)])

// Flat-cut faces share a batch per precinct and stone type. Project in metres on
// the dominant plane so small brackets are cut from the same courses as piers.
function masonry(root, materials) {
  const batches = new Map()
  let side = 0
  const point = (x,y,z) => {
    switch (side) {
      case 1: return [z,y,-x]
      case 2: return [-x,y,-z]
      case 3: return [-z,y,x]
      default: return [x,y,z]
    }
  }
  function getBatch(key) {
    let batch = batches.get(key)
    if (!batch) {
      batch = {position:[],color:[],uv:[],index:[]}
      batches.set(key,batch)
    }
    return batch
  }
  function face(key,tint,a,b,c,d) {
    const batch = getBatch(key)
    const {position,color,uv,index} = batch
    const start = position.length/3
    const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2]
    const ex=c[0]-a[0], ey=c[1]-a[1], ez=c[2]-a[2]
    const nx=Math.abs(dy*ez-dz*ey), ny=Math.abs(dz*ex-dx*ez), nz=Math.abs(dx*ey-dy*ex)
    const horizontal = ny > Math.max(nx,nz)
    const normalX=dy*ez-dz*ey,normalZ=dx*ey-dy*ex
    const len=Math.hypot(normalX,normalZ)||1
    // Cut-face metres keep the incised bands at scale round angled returns.
    // Shade sill undersides and recessed work independently of the sun shadow.
    const wear=.945+.055*Math.sin(a[0]*1.92+a[2]*1.36+a[1]*4.1)
    const underside=horizontal&&dz*ex-dx*ez<0
    for (const [x,y,z] of d ? [a,b,c,d] : [a,b,c]) {
      position.push(x,y,z)
      uv.push(horizontal?x:(x*normalZ-z*normalX)/len,horizontal?-z:y)
      const value=tint*wear*(underside?.72:1)*(y<.68?.69+.31*Math.max(0,y)/.68:1)
      color.push(value,value*(1-.23*(1-wear)),value*(1-.49*(1-wear)))
    }
    index.push(start,start+1,start+2)
    if (d) index.push(start,start+2,start+3)
  }
  function clothFace(key,rgb,pts,uvs) {
    const {position,color,uv,index} = getBatch(key)
    const start = position.length/3
    for (let k=0;k<pts.length;k++) {
      const [x,y,z] = pts[k], [u,v] = uvs[k]
      position.push(x,y,z)
      uv.push(u,v)
      color.push(rgb[0],rgb[1],rgb[2])
    }
    index.push(start,start+1,start+2)
    if (pts.length===4) index.push(start,start+2,start+3)
  }
  function solid(mat,x,y,z,w,h,d,tint=1,ratio=1,outline=square) {
    const ring = (level,r) => outline.map(([u,v])=>point(x+u*w*r/2,level,z+v*d*r/2))
    const low=ring(y,1), high=ring(y+h,ratio)
    for(let i=0;i<low.length;i++){
      const j=(i+1)%low.length
      face(mat,tint,low[i],low[j],high[j],high[i])
    }
    if(outline===square){
      face(mat,tint,...high)
      face(mat,tint*.66,...low.reverse())
    }else{
      const bottom=point(x,y,z),top=point(x,y+h,z)
      for(let i=0;i<low.length;i++){
        const j=(i+1)%low.length
        face(mat,tint,top,high[i],high[j])
        face(mat,tint*.66,bottom,low[j],low[i])
      }
    }
  }
  function finish() {
    for (const [key,{position,color,uv,index}] of batches) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
      geometry.setAttribute('color',new T.Float32BufferAttribute(color,3))
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geometry.setIndex(index)
      geometry.computeVertexNormals()
      const mesh=new T.Mesh(geometry,materials[key]??materials.pale)
      mesh.name=root.name+'/'+key
      mesh.castShadow=mesh.receiveShadow=true
      root.add(mesh)
    }
  }
  return {solid,finish,face,clothFace,point,rotate:i=>{side=i}}
}

export function monuments(root, sites, m, tier) {
  const near=tier===2, mid=tier>0
  const oct=circle(8), round=circle(near?16:8)
  const cut = [[-.78,1],[.78,1],[1,.78],[1,-.78],[.78,-1],[-.78,-1],[-1,-.78],[-1,.78]]
  // Each face of the shaft steps out in the middle, leaving recessed corners.
  const shaft=[]
  for(let i=0;i<4;i++) for(const [x,z] of [[-.86,.86],[-.49,.86],[-.49,.93],[-.31,.93],[-.31,1],[.31,1],[.31,.93],[.49,.93],[.49,.86]]) {
    shaft.push([[x,z],[z,-x],[-x,-z],[-z,x]][i])
  }
  let box, rotate, face, cloth, point
  const disc=(mat,x,y,z,r,h,tint=1,end=1,poly=oct)=>box(mat,x,y,z,r*2,h,r*2,tint,end,poly)
  const four = fn => { for(let i=0;i<4;i++){rotate(i);fn(i)} rotate(0) }
  function stairs(x,y,z,w,h,run,n) {
    const count=near?n:mid?Math.ceil(n/2):1
    for(let i=0;i<count;i++)
      box('pale',x,y-.38,z+(i+.5)*run/count,w,.38+h*(1-i/count),run/count,.86+.1*(i%2))
  }
  function column(x,y,z,r,h,mat='pale') {
    if(!near) { box(mat,x,y,z,r*2,h,r*2);return }
    disc(mat,x,y,z,r,h,.88,.93)
    for(const [t,w,dh] of [[0,1.4,.09],[.12,1.13,.04],[.76,1.12,.05],[.84,1.35,.08]]){
      box(mat,x,y+h*t,z,2*w*r,h*dh,2*w*r,1.07,1,t===0||t===.84?cut:square)
    }
    box('trim',x,y+.9*h,z,2.6*r,.1*h,2.6*r,1,1.45)
  }
  // Turned polygonal stone with neck, rounded shaft, bead courses and capital.
  // Only the exposed rings need faces. The ends bed into adjacent beams.
  function carvedPillar(x,y,z,r,h,mat='carved') {
    if(!near)return column(x,y,z,r,h,'pale')
    const profile=[[0,1.42],[.08,1.42],[.10,1.13],[.13,1.18],[.16,.93],[.24,.85],
      [.28,1.04],[.31,.83],[.63,.77],[.68,1.03],[.71,.86],[.76,.93],[.79,1.21],
      [.83,1.09],[.86,1.41],[.92,1.49],[.96,1.88],[1,1.93]]
    let previous
    for(const [i,[t,k]] of profile.entries()){
      const row=oct.map(([u,v])=>point(x+u*r*k,y+t*h,z+v*r*k))
      if(i)for(let j=0;j<8;j++){
        const next=(j+1)%8
        face(i===8?'pale':mat,i%3===0?.76:1.03,previous[j],previous[next],row[next],row[j])
      }
      previous=row
    }
  }
  function lotus(x,y,z,r,pairs=8) {
    for(let i=0;i<pairs*2;i++){
      const pt=(k,radius,d)=>point(x+Math.cos(k*Math.PI/pairs)*radius,y+Math.sin(k*Math.PI/pairs)*radius,z+d)
      const leaf=k=>pt(k,k%2?r*.63:r,k%2?.014:.085)
      face('carved',i%2?.78:1.13,pt(i,r*.12,.144),pt(i+1,r*.12,.144),leaf(i+1),leaf(i))
    }
  }
  function dome(x,y,z,r,mat='roof') {
    const profile=mid?[[0,.91],[.1,1],[.29,.95],[.52,.79],[.69,.54],[.81,.23]]:[[0,1],[.63,.56],[.81,.23]]
    for(let i=1;i<profile.length;i++){
      const [a,ra]=profile[i-1], [b,rb]=profile[i]
      disc(mat,x,y+a*r,z,r*ra,(b-a)*r,.93,rb/ra,round)
    }
    if(mid) {
      disc('pale',x,y+.076*r,z,r*1.02,.058*r,.95)
      disc('trim',x,y+.81*r,z,r*.24,.12*r,1,.56)
      disc('trim',x,y+.93*r,z,r*.11,.29*r,1,.09)
    }
  }
  function chhatri(x,y,z,r,mat='pale') {
    disc(mat,x,y,z,1.13*r,.18*r,.93)
    if(mid) {
      for(const [u,v] of oct) column(x+.84*r*u,y+.18*r,z+.84*r*v,.092*r,1.12*r,mat)
    } else disc(mat,x,y+.18*r,z,.91*r,1.12*r,.77)
    disc(mat,x,y+1.3*r,z,1.25*r,.14*r,1.06)
    dome(x,y+1.44*r,z,r,mat==='plaster'?'pale':'roof')
    if(near && r>1.75) {
      disc('trim',x,y+1.17*r,z,1.02*r,.13*r,.87,1.16)
      for(const [u,v] of oct)box(mat,x+.84*r*u,y+1*r,z+.84*r*v,.2*r,.26*r,.2*r,.88,1.95)
    }
  }
  // Recessed niche with stepped stone brow, side jambs and shaped corbels.
  function niche(x,y,z,w,h,mat='trim') {
    box('dark',x,y,z,w,h,.10,.6)
    if(!near)return
    for(const s of signs){
      box(mat,x+s*w*.54,y-.08,z+.06,w*.13,h+.11,.22,.91)
      box(mat,x+s*w*.43,y+.77*h,z+.08,w*.14,h*.23,.25,.98,1.45)
    }
    box(mat,x,y-.08,z+.1,w*1.31,.11,.38,.91)
    box(mat,x,y+h,z+.1,w*1.48,.14,.51,1.07)
  }
  function balcony(z,y,w,h) {
    for(const s of signs){
      box('stone',s*w*.35,y-.48,z+.32,.24,.49,.52,.76,1.75)
      column(s*w*.41,y+.16,z+.62,.115,h-.16)
    }
    box('trim',0,y,z+.42,w+.18,.16,1.03)
    box('stone',0,y+.16,z+.8,w,.38,.14,.95)
    box('carved',0,y+.54,z+.8,w+.09,.09,.19)
    if(near){
      for(const s of signs)for(let j=0;j<3;j++){
        box('carved',s*w*.34,y-.56+j*.143,z+.18+j*.142,.31+j*.08,.145,.61+j*.13,.91,1.16)
      }
      box('carved',0,y-.112,z+.51,w+.09,.126,1.12,.84)
      for(let j=-4;j<=4;j++)box('trim',j*w*.108,y+h-.12,z+.91,.127,.15,.27,.87)
      frieze(z+.889,y+.35,w*.93,12)
    }
    box('trim',0,y+h,z+.4,w+.43,.15,1.23)
    if(near) for(let i=-3;i<=3;i++)box('pale',i*w/8,y+.19,z+.88,.095,.34,.08)
  }
  function frieze(z,y,w,count) {
    // Repeated lozenges stand proud of the lintel and catch grazing light.
    const step=w/count, r=Math.min(step*.45,.145)
    for(let i=0;i<count;i++){
      const x=(i+.5)*step-w/2,tip=point(x,y,z+.1)
      const corners=[point(x-r,y,z),point(x,y-r,z),point(x+r,y,z),point(x,y+r,z)]
      for(let k=0;k<4;k++) face('carved',k%2?1.1:.84,corners[k],corners[(k+1)%4],tip)
    }
  }
  // Shallow bands, open railings and remnants of adjoining court walls share
  // the existing site clearances. Keep the principal thresholds unobstructed.
  function rail(x,y,z,w,n,mat='pale') {
    box(mat,x,y,z,w,.17,.32,.87)
    box('trim',x,y+.69,z,w+.1,.13,.39)
    if(near)for(let i=0;i<=n;i++)
      box(mat,x+w*(i/n-.5),y+.17,z,i%4?.14:.27,.52,.24,.93)
    else box(mat,x,y+.17,z,w,.52,.19,.8)
  }
  // Clear openings measured at the inner coping edge. Returns own the
  // corners. Side lengths exclude both returns, separately for each course.
  function court(w,d,front,{rear=0,cx=0,y=.053,sideOpenings=[]}={}) {
    box('pale',cx,-.87,0,w,.87+y,d,.67)
    if(!mid)return
    for(const [mat,level,h,depth,tint] of [
      ['stone',y,.64-y,.74,.85],['pale',.64,.11,.82,.94]
    ]){
      for(const s of signs){
        const opening=sideOpenings.find(([sign])=>sign===s)
        const x=cx+s*(w/2-.41)
        const len=d/2-.41-depth/2
        if(opening){
          const [,center,gap]=opening
          for(const t of signs){
            const edge=center+t*gap/2
            box(mat,x,level,(t*len+edge)/2,depth,h,len-t*edge,tint)
          }
        }else box(mat,x,level,0,depth,h,2*len,tint)
        const gap=s>0?front:rear
        const z=s*(d/2-.41),half=w/2-.41+depth/2
        if(!gap)box(mat,cx,level,z,2*half,h,depth,tint)
        else for(const t of signs){
          const end=cx+t*half,opening=t*gap/2
          box(mat,(end+opening)/2,level,z,Math.abs(end-opening),h,depth,tint)
        }
      }
    }
  }
  function vijay() {
    court(24,28,5.2,{rear:4})
    if(mid){
      // Small roofed bays and fragmentary cell walls behind the tower.
      for(const s of signs) {
        const x=8.37*s
        box('stone',x,.05,-10.29,5.06,.72,5.04)
        box('trim',x,.77,-10.29,5.23,.21,5.18)
        if(s<0)chhatri(x,.98,-10.29,1.88)
        else {
          box('stone',x,.98,-12.06,4.76,2.05,.74)
          box('stone',x+1.98,.98,-10.29,.78,1.29,4.03)
          column(x-1.77,.98,-8.63,.28,2.03)
        }
      }
    }
    box('pale',0,-3,0,14.32,4.57,14.32,.79)
    if(mid){
      for(const [y,w,h] of [[.12,14.63,.26],[.38,14.49,.11],[1.19,14.45,.21],[1.4,14.58,.17]])
        box('carved',0,y,0,w,h,w,.93)
      for(const s of signs){
        // The side rails descend with the paired stone stair strings.
        for(let j=0;j<6;j++)
          box('pale',s*1.82,-.12,7.41+.62*j,.48,2.29-j*.31,.64,.9)
      }
    }
    box('pale',0,1.57,0,14.46,.26,14.46)
    stairs(0,.053,7.23,3.2,1.83-.053,3.67,11)
    if(mid)four(i=>{
      for(const s of signs){
        const w=i===0?5.44:7.1,x=s*(7.1-w/2)
        box('carved',x,1.83,6.84,w,.53,.31)
        box('trim',x,2.36,6.84,w,.1,.41)
        if(near)frieze(7,2.11,w,Math.round(w/.37))
      }
    })
    const floors=[1.83,6.06,10.34,13.95,17.43,20.89,24.38,28.02,32.16,35.25]
    const widths=[10.32,9.29,7.06,6.77,6.64,6.83,7.09,8.16,6.28]
    for(let level=0;level<9;level++){
      const y=floors[level],h=floors[level+1]-y,w=widths[level],z=w/2
      const gallery=level>=7
      const shape=mid?shaft:cut
      if(!gallery) {
        box('temple',0,y,0,w,h-.29,w,.79,1,shape)
        // Batter the lower stages and corbel out under the two galleries.
        if(mid){
          const depth=level<2?1.05:level===6?1.43:.56
          box('carved',0,y+h-.85,0,w+.13,.22,w+.13,.89,1+depth*.38/w,shape)
          box('pale',0,y+h-.63,0,w+depth*.4,.23,w+depth*.4,.75,1+depth*.45/w,shape)
        }
        if(mid){
          box('pale',0,y,0,w+.57,.33,w+.57,.87,.97,shape)
          box('trim',0,y+h-.69,0,w+.09,.25,w+.09,1,1.067,shape)
          if(near) {
            box('trim',0,y+.41,0,w+.27,.105,w+.27,1,1,shape)
            box('pale',0,y+h-.94,0,w+.16,.115,w+.16,.94,1,shape)
          }
          four(i=>{
            if(near){
              // Projecting porches have individually stepped corbel courses.
              for(const s of signs){
                const x=s*w*.379
                box('trim',x,y+.29,z*.87,.53,.44,.44,.95,.78)
                box('pale',x,y+.73,z*.87,.31,h-1.79,.31,.78)
                box('trim',x,y+h-1.06,z*.87,.36,.43,.34,1,1.62)
                for(let j=0;j<3;j++)
                  box('pale',s*w*.235,y+h-.94+j*.19,z*.94+j*.046,.26+j*.07,.16,.27+j*.1,.91)
              }
              for(const s of signs){
                const x=s*w*.402
                // Recessed sculpture panels beneath miniature projecting canopies.
                const front=z*.86+.28
                box('temple',x,y+.68,front-.17,.53,h-1.59,.43,.75,1,cut)
                box('carved',x,y+.92,front+.035,.40,h-2.25,.16,.92)
                lotus(x,y+h-1.28,front+.136,.185,6)
                box('carved',x,y+h-1.04,front,.72,.24,.72,.97,.51,cut)
                for(const q of [.62,.81,h-1.08])
                  box('carved',x,y+q,front-.11,.59,.12,.64,.92)
              }
              box('carved',0,y+.52,z,.59*w,.135,.27,.95)
              box('pale',0,y+.7,z,.30*w,.126,.24,.89)
              frieze(z+.055,y+.62,w*.29,9)
            }
            const door=level===0&&i===0
            const bottom=door?y:y+.93
            const opening=door?2.85:level<2?1.51:1.27
            const span=level<2?1.77:1.12
            niche(0,bottom,z+.027,span,opening)
            if(level===5||level===6) balcony(z,y+.68,level===6?2.6:2.15,1.85)
            if(near) {
              const above=bottom+opening
              for(const s of signs) {
                const x=s*(span*.5+.18)
                carvedPillar(x,bottom-.09,z+.208,.106,opening+.21)
                box('carved',s*(span*.5+.37),bottom-.18,z+.07,.19,opening+.31,.29,.99)
                box('carved',s*span*.55,above+.12,z+.26,.43,.185,.74,.84,1.22)
              }
              box('carved',0,above+.11,z+.19,span+1.01,.21,.37,.89)
              box('trim',0,above+.32,z+.21,span+1.19,.084,.63)
              if(level>=2&&level<5) {
                frieze(z+.4,above+.22,span+.83,9)
                box('carved',0,bottom-.34,z+.17,span+.91,.21,.56,.86)
                for(const side of signs)box('pale',side*.45,bottom-.51,z+.17,.21,.19,.42,.87,1.32)
              }
              if(level===1 || level===0&&i!==0) {
                for(let k=-3;k<=3;k++)box('trim',k*.25,bottom,z+.105,.087,opening,.14)
                for(let k=1;k<=5;k++)box('trim',0,bottom+opening*k/6,z+.118,span,.09,.13)
              }
            }
            for(const s of signs){
              const offset=s*w*.323
              box('pale',offset,y+.3,z*.86,.48,h-.85,.43,.87)
              box('trim',offset,y+h-.96,z*.86,.67,.24,.64)
              if(!near)continue
              for(const t of [.52,.71,h-1.3])
                box('trim',offset,y+t,z*.86,.6,.13,.52)
              const panel=s*w*.207
              box('stone',panel,y+.57,z*.93,.49,h-1.66,.21,.69)
              box('pale',panel,y+.78,z*.93+.1,.29,h-2.08,.13,.99,1,cut)
              box('trim',panel,y+h-1.42,z*.93+.13,.5,.24,.32,1,.44)
              if(level<2) {
                niche(s*w*.337,y+1,z*.86+.25,.99,1.33)
                for(let k=-2;k<=2;k++) box('pale',s*w*.337+k*.21,y+1,z*.86+.35,.065,1.35,.095)
                for(let k=1;k<=3;k++) box('pale',s*w*.337,y+1+k*.33,z*.86+.37,1,.05,.08)
              }
            }
            if(near){
              frieze(z+.07,y+h-.55,w*.31,8)
              if(level>0 && level<5)for(let k=-1;k<=1;k++)
                box('timbers',k*.25,bottom,z+.13,.047,opening,.07)
            }
          })
        }
      } else {
        // A smaller inner stair head leaves open sight lines between the columns.
        box('temple',0,y,0,w*.393,h-.23,w*.393,.48)
        if(mid){
          box('carved',0,y-.27,0,w+.06,.28,w+.06,.77,1.12,shape)
          box('carved',0,y+.03,0,w*1.12,.22,w*1.12,.89,1,shape)
        }
        four(()=>{
          box('carved',0,y,z*.80,w*.66,.65,.34,.9)
          if(near) {
            niche(0,y+.5,z*.394,w*.19,h*.65,'temple')
            box('carved',0,y+h-.79,z*.831,w*.68,.25,.48,.81)
            box('trim',0,y+h-.54,z*.856,w*.76,.135,.66,.97)
            for(const s of signs){
              lotus(s*w*.247,y+h-.664,z*.831+.26,.14,6)
              for(let j=0;j<4;j++)
                box('carved',s*w*.287,y-.96+j*.21,z*(.753+.041*j),.49+j*.16,.19,.79+j*.13,.91)
            }
          }
          box('trim',0,y+.59,z*.80,w*.7,.13,.43)
          for(const s of signs){
            carvedPillar(s*w*.29,y,z*.8,.292,h-.28)
            carvedPillar(s*w*.115,y+.62,z*.8,.202,h-.91)
            box('trim',s*w*.27,y+h-.88,z*.8,.42,.52,.48,.97,1.94)
          }
          if(near){
            for(const s of signs){
              box('trim',s*w*.36,y-.78,z*.71,.46,.73,.62,.86,1.76)
              box('pale',s*w*.38,y+.01,z*.73,.88,.42,.72,1,.75)
            }
            for(let j=-5;j<=5;j++) box('pale',j*w*.055,y+h-.59,z*.82,.20,.21,.42,.96,1.38)
            frieze(z*.86,y+h-.33,w*.63,16)
          }
          if(level===7)balcony(z*.8,y+.01,3.27,h-.44)
          if(near) frieze(z*.80+.18,y+.31,w*.61,14)
        })
      }
      const cornice=w+(gallery?1.39:level<2?1.13:level===6?1.57:.78)
      box('stone',0,y+h-.44,0,cornice*.96,.24,cornice*.96,.74,1.04,shape)
      box('trim',0,y+h-.2,0,cornice,.2,cornice,1.08,1,shape)
    }
    box('pale',0,35.25,0,6.67,.33,6.67,.95,1,cut)
    box('temple',0,35.58,0,6.44,.86,6.44,.92,.49,cut)
    if(near)for(let j=0;j<4;j++){
      const w=6.49-j*.78
      box('carved',0,35.61+j*.208,0,w,.11,w,.95,.93,cut)
    }
    if(mid)four(()=>{
      for(let i=-3;i<=3;i++){
        const h=.29+.45*(1-Math.abs(i)/4)
        box('carved',i*.56,36.01,2.27,.66,h*1.38,.65,1,.16,cut)
        if(near)lotus(i*.56,36.18,2.52,.165,7)
      }
    })
    disc('trim',0,36.44,0,.54,.75,1,.16)
  }

  function kirti() {
    // The shared platform opens south at the tower and east at the shrine.
    court(29,17,4.4,{cx:6.7,y:.06,sideOpenings:[[1,0,3.8]]})
    stairs(0,.06,6.34,3.45,.85,1.85,5)
    box('stone',0,-2.7,0,12.6,3.42,12.6,.92)
    box('trim',0,.72,0,12.68,.19,12.68)
    // Four deep niches mark the widest stage. Above it the shrine-like shaft
    // narrows through six unequal rises to one broad, flat-roofed pavilion.
    const levels=[.91,4.5,10.85,14.09,16.47,18.71,20.54]
    for(let i=0;i<6;i++){
      const y=levels[i],h=levels[i+1]-y
      const w=[8.36,7.16,5.52,4.73,4.18,4.02][i]
      const shape=mid?shaft:cut
      box('pale',0,y,0,w,h-.2,w,.83,1,shape)
      box('stone',0,y,0,w+.85,.47,w+.85,.96,.92,shape)
      box('trim',0,y+h-.39,0,w+.52,.4,w+.52,1,1.1,shape)
      if(mid)four(side=>{
        const z=w*.5
        if(i===1){
          niche(0,y+1,z+.02,1.6,3.58)
          // Stylised relief standing within each cardinal shrine.
          for(const s of signs){
            box('pale',s*.166,y+1.11,z+.24,.26,1.16,.39,.89,1.15,cut)
            box('pale',s*.43,y+1.99,z+.21,.169,1.45,.26,.87,1.34,cut)
          }
          box('pale',0,y+2.25,z+.26,.58,1.38,.44,.85,1.28,cut)
          disc('trim',0,y+3.63,z+.21,.35,.62,1,.72)
          box('carved',0,y+4.75,z+.19,2.32,.85,1.2,1,.19,cut)
          if(near){
            lotus(0,y+5.04,z+.76,.36,12)
            for(const sign of signs) {
              const u=sign*2.04
              carvedPillar(u,y+.58,z*.86,.22,3.31)
              box('carved',u,y+3.89,z*.86,1.01,.23,1.09)
              for(let j=0;j<4;j++)disc('carved',u,y+4.16+j*.33,z*.87,.74-.11*j,.16)
            }
          }
          for(const s of signs){
            carvedPillar(s*1.27,y+.62,z*.92,.28,4.15)
            disc('stone',s*1.88,y+4.1,z*.87,.72,1.99,1,.13)
          }
        } else if (i===3) balcony(z,y+.36,2,1.55)
        else if(i===0&&side===0) {
          box('carved',0,y,z+.18,1.84,2.45,.46,.89)
          niche(0,y+.08,z+.43,1.24,2.23)
        }else if(i<3) niche(0,y+.69,z+.01,1.01,1.57)
        if(near){
          for(const s of signs) {
            box('stone',s*w*.333,y+.23,w*.423,.42,h-.48,.43,.94)
            for(let j=0;j<4;j++)box('trim',s*w*.333,y+.35+(h-.73)*j/4,w*.43,.57,.125,.5)
          }
          if(i||side)frieze(z+.21,y+.26,w*.31,7)
          if(i===2||i===4||i===5) for(let j=0;j<3;j++)frieze(z+.02,y+.71+j*.33,w*.31,6)
          if(i>1)for(const s of signs)
            for(let j=0;j<3;j++)box('trim',s*w*.29,y+.54+j*.34,z*.87,w*.24,.14,.24,.89,1.13)
        }
      })
    }
    box('stone',0,20.54,0,5.84,.36,5.84,.87,1.15)
    for(let i=0;i<4;i++) {
      rotate(i)
      for(const x of [-2.67,-.89,.89])carvedPillar(x,20.9,2.67,.24,2.62)
      box('trim',0,20.9,2.67,5.36,.47,.21)
      if(near){
        frieze(2.79,21.14,5.23,16)
        for(let k=-1;k<=1;k++)arch(1.78*k,21.35,2.67,1.65,2.17,.37,'trim')
        for(let j=0;j<4;j++)box('pale',0,19.92+j*.20,2.09+.13*j,3.1+.45*j,.18,.56,.91,1.06)
      }
    }
    rotate(0)
    box('stone',0,23.52,0,6.13,.24,6.13,.65,1.16)
    box('trim',0,23.76,0,7.34,.24,7.34)
    temple(13.5,9,10.9,2.57,13.52)
  }
  // A continuous curved stone skin. Only the two exposed ends need caps.
  // Radial offsets cut the projecting courses without nesting solid drums.
  function loft(mat,x,y,z,rx,rz,h,outline,profile) {
    let previous
    for(const [t,r,tint=1] of profile){
      const row=outline.map(([a,b])=>point(x+a*rx*r,y+t*h,z+b*rz*r))
      for(let i=0;i<row.length;i++){
        const j=(i+1)%row.length
        if(previous)face(mat,tint,previous[i],previous[j],row[j],row[i])
        else face(mat,.64,point(x,y,z),row[j],row[i])
      }
      previous=row
    }
    const top=point(x,y+h*profile.at(-1)[0],z)
    for(let i=0;i<previous.length;i++)face(mat,.92,top,previous[i],previous[(i+1)%previous.length])
  }
  const fluted=circle(32).map(([x,z],i)=>i%2?[x*.86,z*.86]:[x,z])
  function crown(x,y,z,r,h,small=false) {
    if(!mid) return disc('trim',x,y,z,r,h,1,.13)
    loft('trim',x,y,z,r,r,h,near&&!small?fluted:oct,
      [[0,.66],[.06,.93],[.15,1],[.26,.96],[.32,.64]])
    loft('pale',x,y+h*.32,z,r*.5,r*.5,h*.68,oct,
      [[0,.82],[.12,.69],[.29,.94],[.51,.77],[.65,.39],[.73,.51],[1,.08]])
  }
  function dhwaja(x,yBase,z,{poleH,poleR,flagL,flagH,phase,rgb=[1,.95,.9],shape='tri',angle=.4014}) {
    const wx=Math.cos(angle), wz=Math.sin(angle)
    disc('timbers',x,yBase,z,poleR,poleH,1,.68,mid?oct:square)
    if(mid) disc('trim',x,yBase+poleH,z,poleR*1.45,poleR*2.1,1.05,.38,oct)
    const n=near?7:mid?5:3, yTop=yBase+poleH-.04, sx=x+wx*poleR*.65, sz=z+wz*poleR*.65
    const top=(u)=>point(sx+wx*flagL*u, yTop-flagH*.14*u, sz+wz*flagL*u)
    const bot=(u)=>{
      const span=shape==='fork'?1-.56*u**1.1:(1-u)**.82
      return point(sx+wx*flagL*u, yTop-flagH*.14*u-flagH*span, sz+wz*flagL*u)
    }
    for(let i=0;i<n;i++){
      const u0=i/n, u1=(i+1)/n
      if(i<n-1){
        cloth('dhwaja',rgb,[top(u0),top(u1),bot(u1),bot(u0)],[[u0,phase],[u1,phase],[u1,phase],[u0,phase]])
      }else if(shape==='fork'){
        const m0=point(sx+wx*flagL*(u0+.4*(1-u0)), yTop-flagH*(.14*u0+.46), sz+wz*flagL*(u0+.4*(1-u0)))
        cloth('dhwaja',rgb,[top(u0),top(1),m0],[[u0,phase],[1,phase],[u0+.4*(1-u0),phase]])
        cloth('dhwaja',rgb,[m0,bot(1),bot(u0)],[[u0+.4*(1-u0),phase],[1,phase],[u0,phase]])
      }else{
        const tip=point(sx+wx*flagL, yTop-flagH*.15, sz+wz*flagL)
        cloth('dhwaja',rgb,[top(u0),tip,bot(u0)],[[u0,phase],[1,phase],[u0,phase]])
      }
    }
  }
  function temple(length,width,height,r,offset=0) {
    // West sanctum, east mandapa and stair. The shikhara's curving ribs
    // converge below the fluted amalaka instead of meeting at a cone point.
    const x=offset-length*.22, floor=height*.083, eave=height*.37
    const kali=width===18, meera=width===14, shyam=width===20, samadh=width===19
    const mat=kali?'pale':'temple'
    if(!offset) {
      // The porch and opening share the same local east axis.
      rotate(1)
      court(samadh?24:width+3.6,length+3.3,width*.23+1.6,
        samadh?{sideOpenings:signs.map(s=>[s,length*.117,5.1])}:{})
      rotate(0)
    }
    box('stone',offset-length*.032,-2.7,0,length*.91,floor+2.45,width,.81)
    box(mat,offset-length*.032,floor-.25,0,length*.924,.25,width*1.014)
    box(mat,x,floor,0,2*r,eave-floor,2*r,.91,1,mid?shaft:cut)
    box('trim',x,eave-.41,0,r*2.28,.45,r*2.28,1,1,mid?shaft:cut)
    if(mid){
      for(const s of signs){
        box('trim',offset-length*.032,floor*.28,s*width*.5,length*.914,.13,.21)
        box('pale',offset-length*.032,floor*.69,s*width*.5,length*.914,.14,.32,.81)
        if(shyam||meera){
          const u=offset-length*.374
          const v=s*width*.39
          box('trim',u,floor,v,2.09,.29,2.09)
          box(mat,u,floor+.29,v,1.67,1.91,1.67,.92)
          niche(u,floor+.57,v+.85,.65,1.2)
          box('trim',u,floor+2.2,v,2.07,.21,2.07)
          loft(mat,u,floor+2.41,v,1.03,1.03,1.79,cut,[[0,1],[.47,.85],[.76,.65],[1,.29]])
          crown(u,floor+4.2,v,.42,.52,true)
        }
      }
    }
    const top=height*(offset?.885:.91),rise=top-eave
    const curve=kali?1.55:offset?1.32:shyam?2.03:samadh?1.87:1.73
    const section=t=>.255+.745*(1-t**curve)**.67
    const n=near?(shyam?16:12):mid?6:3,profile=[[0,1]]
    for(let i=1;i<=n;i++){
      const t=i/n,k=section(t)
      if(near&&!kali&&!offset)profile.push([t-.009,k+.027,.94],[t-.004,k+.033,1.06])
      profile.push([t,k,i%2?.89:.98])
    }
    loft(mat,x,eave,0,r,r,rise,mid?shaft:cut,profile)
    crown(x,top,0,r*(kali?.31:.355),height-top)
    if(mid){
      // Attached urushringas rise in unequal groups. The Jain roof and
      // Kalika's smooth rebuilt tower have only the low shoulder elements.
      const count=offset||kali?4:samadh?12:8
      for(let i=0;i<count;i++){
        const angle=tau*i/count,axis=i%(count/4)===0
        const h=rise*(kali?.23:offset?.29:samadh?(axis?.62:.36):shyam?(axis?.54:.32):(axis?.42:.26))
        const radial=(samadh?.89:.83)*r,rr=r*(samadh?.217:offset?.155:.228)
        const u=x+Math.sin(angle)*radial,v=Math.cos(angle)*radial
        loft(mat,u,eave-.24,v,rr,rr,h,near?cut:oct,
          [[0,1],[.28,.95],[.58,.81],[.79,.61],[1,.32]])
        crown(u,eave-.24+h,v,rr*.48,rr*.72,true)
      }
      for(const s of signs) {
        niche(x,eave*.42,s*(r+.012),r*.34,eave*.34)
        if(near){
          const z=s*(r+.07)
          box('carved',x,eave-.83,z,1.13*r,.42,.38,.91)
          box('trim',x,eave-.43,z,1.34*r,.17,.66,.96)
          for(const a of signs) {
            const u=x+r*a*.353
            carvedPillar(u,floor,z*.906,r*.054,eave-floor-.36)
            box('carved',u,floor+.1,z*.923,r*.25,.38,.67,.82)
            if(s>0)lotus(u,eave-.61,z+.21,r*.04,8)
          }
        }
        for(const j of signs)column(x+j*.56*r,floor,s*.849*r,r*.089,eave-floor)
      }
    }
    const mx=offset+length*.117,mr=width*.328,my=height*.323
    box(mat,offset-length*.051,floor,0,length*.21,my-floor,width*.37,.76)
    box('dark',offset+length*.055,floor,0,.14,(my-floor)*.81,width*.153,.54)
    if(mid){
      for(const s of signs){
        for(let k=-1;k<=1;k++){
          if(samadh&&k===0)continue
          carvedPillar(mx+mr*.77*k,floor,s*mr*.77,mr*.075,my-floor)
        }
        carvedPillar(mx+.77*mr,floor,s*mr*.28,mr*.087,my-floor)
      }
    }else box(mat,mx,floor,0,1.57*mr,my-floor,1.57*mr,.68)
    box('trim',mx,my,0,mr*2.08,.34,mr*2.08)
    if(mid){
      for(const s of signs){
        if(samadh){
          for(const a of signs){
            rail(mx+a*.575*mr,floor,s*.77*mr,mr*.34,3,mat)
            for(const z of [.79,1.35])carvedPillar(mx+a*.39*mr,floor,z*s*mr,.29,(my-floor)*.82)
          }
          const p=my*.82+floor*.18
          box('trim',mx,p,s*mr*1.145,mr*1.04,.29,mr*.85)
          loft(mat,mx,p+.29,s*mr*1.15,mr*.52,mr*.43,mr*.28,cut,
            [[0,1],[.22,.91],[.29,.97],[.48,.79],[.56,.83],[.81,.59],[1,.24]])
        }else if(offset){
          box('temple',mx,floor,s*.76*mr,mr*1.51,my-floor,.35)
          box('trim',mx,my-.56,s*.82*mr,mr*1.57,.26,.39)
        }else rail(mx,floor,s*.77*mr,mr*1.5,9,mat)
        for(const k of samadh?signs:[-1,0,1])
          box('trim',mx+mr*.77*k,my-.63,s*.79*mr,mr*.19,.64,mr*.19,.93,1.68)
        box(mat,mx,my-.38,s*.86*mr,mr*1.89,.36,.44,.83)
      }
      rotate(1)
      const front=mx+mr*.77
      box(mat,0,my-.52,front,mr*1.87,.52,.67,.81)
      if(near){
        frieze(front+.35,my-.27,mr*1.74,22)
        for(const s of signs) {
          box('trim',s*.58*mr,my-1.08,front,.36,.62,.6,.9,1.89)
          box(mat,s*.53*mr,my-.88,front+.24,.44,.31,.48,1,1.33)
        }
      }
      rotate(0)
      const porch=mx+mr*1.09,py=floor+(my-floor)*(shyam?.84:.78)
      for(const s of signs){
        const reach=porch+mr*(offset?.22:.31)
        carvedPillar(reach,floor,s*mr*.39,mr*.059,py-floor,kali?'rose':'carved')
        box('carved',reach,py-.24,s*mr*.39,mr*.29,.25,mr*.24,.97,1.27)
      }
      box('trim',porch,py,0,mr*.94,.28,mr*1.13)
      if(kali||offset)dome(porch+.12*mr,py+.28,0,mr*.3,'pale')
      else loft('carved',porch,py+.28,0,mr*.46,mr*.55,mr*.29,cut,
        [[0,1],[.17,.94],[.3,.98],[.61,.71],[.72,.76],[1,.41]])
    }
    if(kali||offset){
      dome(mx,my+.34,0,mr*(kali?.94:.895),kali?'pale':'roof')
    }else{
      // The main hall reads as a broad ribbed canopy. Meera's smaller
      // hall ends in a steeper octagonal lantern below the sanctuary peak.
      const h=mr*(samadh?.5:shyam?.63:.82),base=my+.34
      const roof=meera?oct:samadh?cut:shaft, bands=near?(meera?6:9):3
      const rows=[[0,1]]
      for(let i=1;i<=bands;i++){
        const t=i/bands,k=1-.81*t**1.27
        if(near)rows.push([t-.035,k+.051,.81],[t-.021,k+.089,1.05])
        rows.push([t,k,.94])
      }
      loft(mat,mx,base,0,mr,mr,h,roof,rows)
      crown(mx,base+h,0,mr*.184,mr*.243,true)
      if(mid&&shyam)for(const sign of signs){
        // Retain an open walk below the eaves around the sanctuary.
        const py=floor+.71*(eave-floor)
        for(let i=0;i<4;i++)column(-length*(.294-i*.083),floor,sign*width*.409,.29,py-floor)
        box('trim',-length*.172,py,sign*width*.392,length*.36,.32,width*.165)
        for(const side of signs){
          const u=mx+mr*.72*side,v=sign*mr*.72
          loft('temple',u,base,v,mr*.215,mr*.215,mr*.39,oct,[[0,1],[.45,.88],[.71,.68],[1,.26]])
          crown(u,base+mr*.39,v,mr*.094,mr*.125,true)
        }
      }
    }
    rotate(1)
    const landing=offset?.06:.053
    // Start at the plinth face, clear of the projecting floor slab.
    stairs(0,landing,offset+length*.43,width*.23,floor-landing,length*.088,Math.ceil((floor-landing)/.17))
    rotate(0)
    if(samadh)for(const s of signs){
      rotate(s===1?0:2)
      stairs(s*mx,.053,width*.507,3.73,floor-.053,2.09,9)
      rotate(0)
    }
    // Traditional Sanatan temple dhwajas: Kalika Mata's active multi-crown flags
    // follow Commons photographic evidence; Kumbha Shyam, Samadhishvara and Meera
    // represent culturally appropriate living-heritage interpretations. The Jain
    // shrine (offset > 0) stays free of Hindu saffron flags.
    if(kali){
      dhwaja(x,height-.55,0,{poleH:3.75,poleR:.036,flagL:2.05,flagH:.84,phase:.4,rgb:[.93,.90,.88]})
      dhwaja(mx,my+.34+mr*1.1468-.45,0,{poleH:2.65,poleR:.030,flagL:1.42,flagH:.62,phase:2.1,rgb:[1,.96,.92]})
      if(mid)dhwaja(mx+mr*1.21,floor+(my-floor)*.78+.28+mr*.366-.30,0,{poleH:1.95,poleR:.025,flagL:1.05,flagH:.46,phase:4.3,rgb:[.90,.86,.84]})
    }else if(shyam){
      dhwaja(x,height-.60,0,{poleH:4.40,poleR:.038,flagL:2.65,flagH:.74,phase:1.3,rgb:[1,.98,.92],shape:'fork'})
    }else if(samadh){
      dhwaja(x,height-.55,0,{poleH:3.50,poleR:.034,flagL:1.72,flagH:.88,phase:3.2,rgb:[.95,.92,.88]})
    }else if(meera){
      dhwaja(x,height-.45,0,{poleH:2.65,poleR:.027,flagL:1.28,flagH:.58,phase:5.0,rgb:[1,1,.95]})
    }
  }

  // Each spandrel bridges two piers. The underside and both reveals stay
  // open to the court, including when the camera looks back out through it.
  function arch(x,y,z,w,h,depth,mat) {
    const n=near?10:4
    const height=i=>y+h*(.63+.3*Math.sin(Math.PI*i/n)**.72)
    for(let i=0;i<n;i++){
      const a=x+w*(i/n-.5), b=x+w*((i+1)/n-.5), f=z+depth/2, back=z-depth/2
      const p=height(i), q=height(i+1)
      face(mat,.95,point(a,p,f),point(b,q,f),point(b,y+h,f),point(a,y+h,f))
      face(mat,.84,point(b,q,back),point(a,p,back),point(a,y+h,back),point(b,y+h,back))
      face(mat,.54,point(a,p,back),point(b,q,back),point(b,q,f),point(a,p,f))
    }
  }
  function arcade(x,y,z,w,h,n,mat) {
    const step=w/n
    if(!mid) {box(mat,x,y,z,w,h,.74,.7);return}
    for(let k=0;k<=n;k++){
      const u=x-w/2+k*step
      box(mat,u,y,z,.55,h,.71)
      if(k<n)arch(u+step/2,y,z,step-.53,h,.7,mat)
    }
    box('trim',x,y+h,z,w+.9,.25,1.26)
  }
  function windows(x,y,z,w,n,h=1.6) {
    if(!mid)return
    for(let k=0;k<n;k++)niche(x+w*((k+.5)/n-.5),y,z,Math.min(1.18,w/n*.44),h)
  }
  function rana() {
    // Roofless courts, half-height party walls and surviving plastered burjs.
    box('stone',0,-3,0,98,3.38,72,.98)
    box('pale',0,.34,0,97.8,.055,71.8,.69)
    function ruin(x,z,len,h,seed) {
      const n=mid?Math.ceil(len/3):1
      box('stone',x,.38,z,len,h*.59,1.54,.88)
      for(let i=0;i<n;i++){
        const t=Math.sin(seed+i*.82)*.17+Math.cos(i*4.2)*.1+.38
        const u=x+((i+.5)/n-.5)*len, span=len/n
        box('stone',u,.38+h*.59,z,span,h*t,1.52,.74+.47*t)
        if(near){
          // Truncated stepped edges expose individual courses at wall breaks.
          for(let j=0;j<3;j++){
            const b=span*(.96-j*.207)
            box('stone',u+Math.sin(i)*j*.135,.38+h*(.59+t)+.181*j,z,b,.192,1.41-j*.14,.97-.09*j)
          }
          if(i%4===2)box('stone',u,.36,z+.72,1.2,h*.61,1.11,.79,.68)
        }
      }
    }
    for(const [x,z,len,h] of [[-4,-33,87,9],[-22,-13,48,6],[25,-8,41,8],[-10,8,57,3.5],[-30,29,32,5.5],[29,29,34,3.4],[25,11,34,2.1]])ruin(x,z,len,h,x)
    rotate(1)
    for(const [x,z,len,h] of [[0,-46,65,8],[3,-29,41,4.9],[10,-9,47,6],[0,45,62,7],[7,18,51,4]])ruin(x,z,len,h,z)
    rotate(0)
    for(const [x,z,w,h] of [[-34,6,12,14],[18,7,14,18],[37,-23,10,11],[-14,-25,11,11]]){
      box('stone',x,.38,z,w+1,h*.43,w+1,.82)
      box('rose',x,.38+h*.43,z,w,h*.57,w,.94)
      for(const t of [.43,.73,1])box('pale',x,.38+h*t,z,w+.8,.28,w+.8,.86)
      windows(x,h*.52,z+w*.5,w*.93,3)
      windows(x,h*.81,z+w*.5,w*.93,4)
      if(mid){
        rotate(1)
        windows(-z,h*.52,x+w*.5,w*.74,3)
        windows(-z,h*.81,x+w*.5,w*.83,3)
        rotate(0)
        rail(x,h+.66,z+w*.465,w*.94,11)
        if(h>13){
          const v=z+w*.5
          box('pale',x,h*.76,v+.52,w*.69,.34,1.9,.83)
          for(const k of [-1,0,1])box('stone',x+w*.24*k,h*.76-1,v+.31,.85,1.01,.89,.76,1.66)
          arcade(x,h*.76+.34,v+1.17,w*.58,h*.24-.15,3,'rose')
          rail(x,h*.76+.34,v+1.26,w*.58,9)
          box('trim',x,h+.43,v+.53,w*.72,.25,2.18)
        }
        box('trim',x,h*.74,z+w*.51,w*.89,.24,1.12,.88)
        for(const s of signs)
          box('pale',x+s*w*.35,h*.67,z+w*.51,.37,h*.07,.56,.95,1.58)
      }
      if(h>13) {
        dome(x,h+.66,z,w*.42,'stone')
        if(near)chhatri(x+w*.43,h+.66,z+w*.41,1.14)
      }
    }
    arcade(-2,.38,22,21,4,4,'stone')
    arcade(-2,.38,16.85,21,4,4,'stone')
    if(mid){
      rotate(1)
      for(const u of [-12.5,8.5]) arch(-19.425,.38,u,4.46,4,.55,'stone')
      for(const u of [-12.5,-7.25,-2,3.25,8.5]) box('trim',-19.425,4.38,u,3.89,.25,u===-12.5||u===8.5?1.1:.55,.94)
      rotate(0)
      stairs(25,.38,16.85,4.11,3.09,7.58,16)
      box('stone',25,.38,14.1,4.53,3.09,5.51,.86)
      for(const s of signs){
        box('stone',s*27,.38,32,12.32,.50,2.46,.88)
        box('pale',s*27,.88,32,12.44,.19,2.61,.85)
      }
    }
    box('stone',-2,4.63,19.4,21.8,.48,6.36,.83)
    stairs(-10,.38,22.48,3.51,4.73,10.67,21)
    stairs(2,.053,36,11,.395-.053,.9,2)
  }
  function fateh() {
    // Perimeter follows the OSM bounding box and the open inner court.
    box('pale',0,-3,0,89,3.23,71,.83)
    stairs(0,.053,35.5,8.5,.23-.053,1.2,2)
    for(const s of signs){
      box('plaster',s*36,.23,0,17,10.7,70)
      box('pale',s*36,10.93,0,17.79,.35,70.79)
      box('plaster',s*15.54,.23,26.5,24,10.7,17)
      box('pale',s*15.54,10.93,26.5,24.41,.38,17.84)
      windows(s*16.625,6.69,35,21.55,7,2.43)
      if(near){
        for(let k=0;k<7;k++){
          const u=s*16.625+21.55*((k+.5)/7-.5)
          box('carved',u,9.34,35.27,1.91,.31,.62)
          lotus(u,9.67,35.46,.31,8)
        }
        for(const u of [-1,1])carvedPillar(s*38+u*4.93,6.15,35.27,.37,7.19)
      }
      if(mid) {
        rail(s*18.86,11.31,34.99,26.11,19,'plaster')
        windows(s*17.14,1.82,35,22,5,1.66)
        box('trim',s*24,5.78,35.16,40.32,.41,1.13)
        for(let j=0;j<6;j++)box('plaster',s*(6+j*3.89),.24,35.19,.54,5.54,.65,.85)
        for(const t of signs){
          box('plaster',s*38+t*5.74,.24,35.24,.81,13.17,.84)
          box('trim',s*38+t*5.74,11.93,35.24,1.17,1.41,1.13,.87,1.41)
        }
      }
      for(const t of signs) {
        box('plaster',s*38,.23,t*28,12.8,13.17,14.33)
        box('trim',s*38,13.4,t*28,13.5,.38,15)
        chhatri(s*38,13.78,t*28,4.4,'plaster')
        windows(s*38,8,t*28+7.17,11.4,3,2.56)
      }
      rotate(s===1?1:3)
      windows(0,6.85,44.5,41.5,11,2.6)
      if(mid){
        rail(0,11.28,44.19,41.7,30,'plaster')
        box('trim',0,5.78,44.52,70.45,.37,1.22)
        windows(0,1.91,44.5,58,9,1.72)
      }
      arcade(0,.23,27.1,40,4.54,10,'plaster')
      rotate(0)
    }
    box('plaster',0,.23,-27,55,10.7,16)
    box('pale',0,10.93,-27,55.8,.38,16.78)
    arcade(0,.23,-18.63,54,4.41,13,'plaster')
    for(const z of [19,34.55])arch(0,.23,z,7.2,6,1,'plaster')
    box('plaster',0,6.23,26.6,11.6,7.31,17,.99)
    windows(0,8.35,35.11,9,3,2.88)
    if(mid){
      rail(0,7.68,35.83,10.21,18,'plaster')
      box('trim',0,7.28,35.31,10.67,.42,1.81)
      box('trim',0,11.56,35.31,10.49,.32,1.82)
      for(const s of signs)column(4.26*s,7.68,35.75,.29,3.92,'plaster')
    }
    box('trim',0,13.54,26.6,12.3,.4,17.72)
    // A narrow five-bay roof pavilion above the projecting central balcony.
    for(const z of [29.68,34.37])arcade(0,13.94,z,10.8,3.54,5,'plaster')
    box('trim',0,17.73,32.025,12.48,.35,6.63)
    for(const j of [-1,0,1])dome(3.67*j,18.08,32, j?1.56:2.14,'pale')
    if(mid)for(const s of signs){
      // The upper gallery has a shallow rhythm of stucco arches. Its
      // balustrade is carried by a shelf beneath the window line.
      box('pale',s*16.625,6.19,35.43,21.55,.23,1.26)
      rail(s*16.625,6.42,35.93,21.46,29,'plaster')
      arcade(s*16.625,6.42,35.69,21.55,3.69,7,'plaster')
      box('trim',s*16.625,10.36,35.39,21.55,.15,1.53)
      box('plaster',s*24.25,-.48,35.8,39.6,1.54,.78,.86)
      rail(s*24.25,1.06,35.8,39.6,43,'plaster')
    }
  }
  function padmini() {
    // Keep the ghat walk clear of the palace plinth. The landing extends
    // west to the actual route and south to the first bathing tread.
    box('stone',0,-4.65,-.5,56,5.06,37,.83)
    box('pale',-31,-4.65,17.75,6,4.73,4,.83)
    box('pale',-8.5,-4.65,18.875,39,4.73,1.75,.83)
    // P3 describes a west-facing gate. A turn off the shore walk and
    // steps rise directly into this opening, between the two wing ends.
    box('pale',-31,-1,8.53,6,1.08,14.44,.83)
    rotate(3)
    stairs(4.31,.08,28,4.86,.33,1.12,2)
    arch(4.31,.41,23,4.22,4.29,8,'plaster')
    rotate(0)
    box('plaster',-23,4.7,4.31,8,1.71,4.22)
    box('plaster',0,.41,-13,54,8.44,10)
    box('trim',0,8.85,-13,54.87,.46,10.8)
    for(const s of signs){
      if(s<0)for(const t of signs)box('plaster',-23,.41,4.31+t*7.305,8,6,10.39)
      else box('plaster',23,.41,4.31,8,6,25)
      box('trim',s*23,6.41,4.31,8.49,.35,25.6)
      chhatri(s*23,6.76,12,2.69,'plaster')
      windows(s*23,2.63,16.81,7,2)
      rotate(s===1?1:3)
      if(s<0)for(const t of signs)windows(4.31+t*7.305,2.59,27,8.5,2)
      else windows(-4,2.59,27,22,6)
      rotate(0)
    }
    windows(0,5.37,-7.99,36,9,1.98)
    if(mid){
      rail(0,4.54,16.58,38,31,'plaster')
      rail(0,9.31,-8.08,54,39,'plaster')
      rail(0,4.67,-4.95,38,28,'plaster')
      for(const s of signs){
        chhatri(s*20,9.31,-13,2.21,'plaster')
        box('pale',s*10,.41,4.23,14.25,.19,12.71,.78)
        box('rose',s*10,.60,4.23,12.14,.13,10.65,.73)
      }
    }
    arcade(0,.41,-5.24,38,3.69,9,'plaster')
    box('pale',0,4.32,-6.44,38.12,.35,4.4)
    arcade(0,.41,15.92,38,3.54,9,'plaster')
    box('pale',0,4.19,15.92,38.3,.35,2.04)
    stairs(0,.08,18,6.8,.33,.74,2)
  }
  function island() {
    for(const s of signs){
      box('plaster',s*5.99,-4,0,9.65,7.75,14,.91)
      if(mid){
        const u=s*5.99
        box('pale',u,.34,0,9.75,.43,14.3,.58)
        box('trim',u,.77,0,9.8,.12,14.39,.68)
        box('carved',u,3.26,0,9.84,.26,14.31,.81)
        box('pale',s*1.36,.07,7.19,.34,2.33,.54,.87)
        for(let i=0;i<12;i++){
          const a=Math.PI*i/24,b=Math.PI*(i+1)/24
          const v=(t,r)=>point(s*(1.23+.22*r)*Math.cos(t),2.29+(1.18+.26*r)*Math.sin(t),7.18)
          face('carved',.86+.08*Math.cos(2.46*i),v(a,0),v(b,0),v(b,1),v(a,1))
        }
      }
      box('stone',s*5.99,-1,0,9.72,1.61,14.13,.68)
      box('trim',s*5.99,3.41,6.98,9.73,.23,.42,.93)
      if(mid) {
        for(let j=0;j<4;j++)box('plaster',s*(1.39+j*2.95),.41,7.04,.42,3.21,.32,.86)
        rotate(s===1?1:3)
        box('plaster',0,4.1,10.57,12.76,.52,.45)
        rail(0,4.62,10.57,12.86,16,'plaster')
        rotate(0)
      }
    }
    arch(0,-.39,0,2.37,4.14,14,'plaster')
    box('pale',0,3.75,0,21.79,.35,14.46)
    // One sight line passes through the upper storey, as in the long
    // elevation. The other bay stays recessed and the short ends solid.
    box('plaster',-2.26,4.1,-.71,8.78,2.39,7.45)
    box('plaster',-2.26,8.12,-.71,8.78,1.51,7.45)
    box('plaster',-5.675,6.49,-.71,1.95,1.63,7.45)
    box('plaster',-.695,6.49,-.71,5.65,1.63,7.45)
    box('trim',-2.26,9.63,-.71,9.43,.31,8.01)
    niche(-.41,6.49,3.03,1.18,1.63)
    box('trim',-4.11,6.36,3.1,1.63,.13,.45)
    box('trim',-4.11,8.12,3.1,1.68,.13,.52)
    for(const s of signs){
      box('plaster',0,4.1,s*6.645,21.59,.52,.53)
      rail(0,4.62,s*6.645,21.49,30,'plaster')
    }
    for(let i=0;i<4;i++)box('retaining',0,-1.8,7.21+i*.42,2.42,2.15-i*.15,.42,.65)
    arcade(-2.26,9.94,2.97,8.77,1.35,4,'plaster')
    if(mid){
      for(const side of signs){
        box('plaster',-2.26+side*4.23,9.94,-.4,.31,.75,6.83)
        box('trim',-2.26+side*4.23,10.69,-.4,.42,.15,6.92)
        box('carved',-2.26+side*4.23,5.36,3,.26,4.19,.37,.86)
      }
      box('carved',-2.26,9.31,3.14,8.96,.28,.55)
      for(let j=0;j<9;j++)box('pale',-6.34+j*1.02,9.1,3.14,.26,.22,.56,.89,1.43)
    }
    for(const s of signs) {
      const x=s<0?-8.33:7.22, r=s<0?1.43:2.98
      box('plaster',x,4.1,.41,2.05*r,2.41,r*2.09)
      disc('trim',x,6.51,.41,r*1.12,.24,1,.99,round)
      dome(x,6.75,.41,r,'stone')
    }
    for(const s of signs){
      box('plaster',-2.26+s*2.47,9.94,-3.95,3.6,1.37,.4,.84)
      if(mid)rail(-2.26+s*2.47,11.31,-3.95,3.6,7,'plaster')
    }
    arch(-2.26,9.94,-3.95,1.34,1.93,.4,'plaster')
    box('trim',-2.26,11.87,-3.95,1.56,.16,.49)
    chhatri(-6.04,9.94,-3.78,.94,'plaster')
  }

  const builders={vijay,kirti,rana,fateh,padmini,island,
    meera:()=>temple(24,14,13.2,3.94),
    shyam:()=>temple(34,20,22.8,5.67),
    kalika:()=>temple(30,18,17.34,4.94),
    samadhishvara:()=>temple(30,19,18.7,5.36)}
  for(const [key,build] of Object.entries(builders)){
    const group=new T.Group()
    group.name=key
    group.position.fromArray(sites[key])
    const kit=masonry(group,m)
    ;({solid:box,rotate,face,clothFace:cloth,point}=kit)
    build()
    kit.finish()
    root.add(group)
  }
}
