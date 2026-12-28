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
  function face(key,tint,a,b,c,d) {
    let batch = batches.get(key)
    if (!batch) {
      batch = {position:[],color:[],uv:[],index:[]}
      batches.set(key,batch)
    }
    const {position,color,uv,index} = batch
    const start = position.length/3
    const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2]
    const ex=c[0]-a[0], ey=c[1]-a[1], ez=c[2]-a[2]
    const nx=Math.abs(dy*ez-dz*ey), ny=Math.abs(dz*ex-dx*ez), nz=Math.abs(dx*ey-dy*ex)
    const horizontal = ny > Math.max(nx,nz)
    for (const [x,y,z] of d ? [a,b,c,d] : [a,b,c]) {
      position.push(x,y,z)
      uv.push(nx>nz && !horizontal ? z : x,horizontal ? -z : y)
      color.push(tint,tint,tint)
    }
    index.push(start,start+1,start+2)
    if (d) index.push(start,start+2,start+3)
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
      const mesh=new T.Mesh(geometry,materials[key])
      mesh.name=root.name+'/'+key
      mesh.castShadow=mesh.receiveShadow=true
      root.add(mesh)
    }
  }
  return {solid,finish,face,point,rotate:i=>{side=i}}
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
  let box, rotate, face, point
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
    box('trim',0,y+.54,z+.8,w+.09,.09,.19)
    box('trim',0,y+h,z+.4,w+.43,.15,1.23)
    if(near) for(let i=-3;i<=3;i++)box('pale',i*w/8,y+.19,z+.88,.095,.34,.08)
  }
  function frieze(z,y,w,count) {
    // Repeated lozenges stand proud of the lintel and catch grazing light.
    const step=w/count, r=Math.min(step*.45,.145)
    for(let i=0;i<count;i++){
      const x=(i+.5)*step-w/2,tip=point(x,y,z+.1)
      const corners=[point(x-r,y,z),point(x,y-r,z),point(x+r,y,z),point(x,y+r,z)]
      for(let k=0;k<4;k++) face('trim',k%2?1.1:.84,corners[k],corners[(k+1)%4],tip)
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
  function court(w,d,entrance) {
    box('pale',0,-.8,0,w,.853,d,.67)
    if(!mid)return
    for(const s of signs){
      const run=d*(s<0?.67:.36)
      box('stone',s*(w/2-.38),.05,-(d-run)/2,.74,.59,run,.85)
      box('pale',s*(w/2-.38),.64,-(d-run)/2,.82,.11,run,.94)
      const len=(w-entrance)/2
      box('stone',s*(entrance+len)/2,.05,-d/2+.31,len,.79,.62)
      if(near) for(let j=0;j<5;j++)
        box('stone',s*(entrance/2+len*(j+.5)/5),.84,-d/2+.31,len/5,.13+.11*((j+2*s+3)%3),.61,.79+j*.05)
    }
  }
  function vijay() {
    court(24,28,4)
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
    box('stone',0,-3,0,14.32,4.57,14.32,.86)
    box('pale',0,1.57,0,14.46,.26,14.46)
    stairs(0,0,7.1,3.2,1.83,3.8,11)
    if(mid)four(i=>{
      for(const s of signs){
        const w=i===0?5.44:7.1,x=s*(7.1-w/2)
        box('stone',x,1.83,6.84,w,.53,.31)
        box('trim',x,2.36,6.84,w,.1,.41)
        if(near)frieze(7,2.11,w,Math.round(w/.37))
      }
    })
    const floors=[1.83,6.06,10.34,13.95,17.43,20.89,24.38,28.02,32.16,35.25]
    const widths=[10.6,9.3,7.18,6.98,6.95,6.94,7.12,8.14,6.47]
    for(let level=0;level<9;level++){
      const y=floors[level],h=floors[level+1]-y,w=widths[level],z=w/2
      const gallery=level>=7
      const shape=mid?shaft:cut
      if(!gallery) {
        box('stone',0,y,0,w,h-.29,w,.96,1,shape)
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
              box('trim',0,y+.52,z,.59*w,.135,.27,.95)
              box('pale',0,y+.7,z,.30*w,.126,.24,.89)
              frieze(z+.055,y+.62,w*.29,9)
            }
            const door=level===0&&i===0
            const bottom=door?y:y+.93
            const opening=door?2.85:level<2?1.51:1.27
            const span=level<2?1.77:1.12
            niche(0,bottom,z+.027,span,opening)
            if(level===5||level===6) balcony(z,y+.68,2.08,1.85)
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
        box('stone',0,y,0,w*.47,h-.23,w*.47,.56)
        four(()=>{
          box('stone',0,y,z*.80,w*.66,.65,.34,.9)
          box('trim',0,y+.59,z*.80,w*.7,.13,.43)
          for(const s of signs){
            column(s*w*.29,y,z*.8,.26,h-.28)
            column(s*w*.115,y+.62,z*.8,.16,h-.91)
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
      const cornice=w+(gallery?1.25:level<2?.91:.62)
      box('stone',0,y+h-.44,0,cornice*.96,.24,cornice*.96,.74,1.04,shape)
      box('trim',0,y+h-.2,0,cornice,.2,cornice,1.08,1,shape)
    }
    box('pale',0,35.25,0,6.67,.33,6.67,.95,1,cut)
    box('stone',0,35.58,0,6.44,.86,6.44,.92,.49,cut)
    if(mid)four(()=>{
      for(let i=-3;i<=3;i++){
        const h=.29+.45*(1-Math.abs(i)/4)
        box('trim',i*.56,36.10,2.01,.66,h,.65,1,.16,cut)
      }
    })
    disc('trim',0,36.44,0,.54,.75,1,.16)
  }

  function kirti() {
    box('pale',6.7,-.87,0,29,.93,17,.72)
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
      if(mid)four(()=>{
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
          box('trim',0,y+4.75,z+.19,2.32,.85,1.2,1,.19,cut)
          for(const s of signs){
            column(s*1.27,y+.62,z*.92,.28,4.15)
            disc('stone',s*1.88,y+4.1,z*.87,.72,1.99,1,.13)
          }
        } else if (i===3) balcony(z,y+.36,2,1.55)
        else if(i<3) niche(0,y+.69,z+.01,1.01,1.57)
        if(near){
          for(const s of signs) {
            box('stone',s*w*.333,y+.23,w*.423,.42,h-.48,.43,.94)
            for(let j=0;j<4;j++)box('trim',s*w*.333,y+.35+(h-.73)*j/4,w*.43,.57,.125,.5)
          }
          frieze(z+.21,y+.26,w*.31,7)
          if(i===2||i===4||i===5) for(let j=0;j<3;j++)frieze(z+.02,y+.71+j*.33,w*.31,6)
          if(i>1)for(const s of signs)
            for(let j=0;j<3;j++)box('trim',s*w*.29,y+.54+j*.34,z*.87,w*.24,.14,.24,.89,1.13)
        }
      })
    }
    box('stone',0,20.54,0,5.84,.36,5.84,.87,1.15)
    for(let i=0;i<4;i++) {
      rotate(i)
      for(const x of [-2.67,-.89,.89])column(x,20.9,2.67,.2,2.62,'stone')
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
    temple(16,9,10.9,2.57,12)
  }
  function temple(length,width,height,r,offset=0) {
    // West sanctum, east mandapa and stair. The shikhara's curving ribs
    // converge below the fluted amalaka instead of meeting at a cone point.
    const x=offset-length*.22, floor=height*.083, eave=height*.37
    const kali=width===18, meera=width===14, shyam=width===20, samadh=width===19
    const mat=kali?'rose':'pale'
    if(!offset) {
      // The hall opens east. A low broken wall runs along the north and west,
      // returning only part way along the south, clear of the entrance stairs.
      rotate(1)
      court(width+3.6,length+3.3,0)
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
          disc(mat,u,floor+2.41,v,1.03,1.79,.91,.21)
          disc('trim',u,floor+4.2,v,.38,.41,1,.11)
        }
      }
    }
    const top=height*.91,steps=near?8:mid?4:2
    const radius=t=>r*(1-.25*t-.53*t*t)
    for(let i=0;i<steps;i++) {
      const t=i/steps,b=(i+1)/steps,low=radius(t),high=radius(b)
      const y=eave+(top-eave)*t
      box(meera?'pale':samadh?'rose':'stone',x,y,0,2*low,(top-eave)/steps,2*low,.88,high/low,mid?shaft:cut)
      if(near) box(mat,x,y,0,2*low+.15,.1,2*low+.15,.97,1,shaft)
    }
    if(mid){
      for(const [a,b] of oct){
        const h=(top-eave)*(Math.abs(a*b)>.15?(samadh?.28:.45):(meera?.43:.74))
        const u=x+a*r*.81,v=b*r*.81
        disc(mat,u,eave,v,r*.29,h*.72,.91,.64)
        disc(mat,u,eave+h*.72,v,r*.195,h*.28,.97,.17)
        disc('trim',u,eave+h,v,r*.1,.19)
        if(near){
          for(let i=0;i<5;i++){
            const rr=r*(.31-.024*i)
            disc(i%2===0?'trim':mat,u,eave+h*(.1+i*.153),v,rr,.115,.96,.92)
          }
          disc('trim',u,eave+h+.19,v,r*.064,.36,1,.1)
        }
      }
      for(const s of signs) {
        niche(x,eave*.42,s*(r+.012),r*.34,eave*.34)
        for(const j of signs)column(x+j*.56*r,floor,s*.849*r,r*.089,eave-floor)
      }
    }
    disc('trim',x,top,0,r*.33,height*.036,1,1,round)
    disc('trim',x,top+.036*height,0,r*.19,height*.054,1,.11)
    if(near)for(const [a,b] of round)
      disc(mat,x+r*.32*a,top,b*r*.32,r*.071,height*.033,.88,.81)
    const mx=offset+length*.117,mr=width*.328,my=height*.323
    box(mat,offset-length*.051,floor,0,length*.21,my-floor,width*.37,.76)
    box('dark',offset+length*.055,floor,0,.14,(my-floor)*.81,width*.153,.54)
    if(mid){
      for(const s of signs){
        for(let k=-1;k<=1;k++)column(mx+mr*.77*k,floor,s*mr*.77,mr*.106,my-floor,mat)
        column(mx+.77*mr,floor,s*mr*.28,mr*.098,my-floor,mat)
      }
    }else box(mat,mx,floor,0,1.57*mr,my-floor,1.57*mr,.68)
    box('trim',mx,my,0,mr*2.08,.34,mr*2.08)
    if(mid){
      for(const s of signs){
        rail(mx,floor,s*.77*mr,mr*1.5,9,mat)
        for(let k=-1;k<=1;k++)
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
      if(samadh || shyam) {
        const porch=mx+mr*1.06
        for(const s of signs)column(porch+mr*.35,floor,s*mr*.39,mr*.065,(my-floor)*.74)
        box('trim',porch,floor+(my-floor)*.74,0,mr*.98,.28,mr*1.13)
        box(mat,porch,floor+(my-floor)*.74+.28,0,mr*.94,mr*.27,mr*1.06,.91,.51,cut)
      }
    }
    if(kali||meera) dome(mx,my+.34,0,mr*(meera?.8:.92),kali?'rose':'pale')
    else{
      const rings=mid?(samadh?4:7):2
      for(let i=0;i<rings;i++){
        const t=1-.85*i/rings
        const y=my+.34+mr*.8*i/rings
        disc(mat,mx,y,0,mr*t,mr*.8/rings,.9,1-.72/(t*rings),samadh?cut:oct)
        if(mid)disc('trim',mx,y,0,mr*t+.18,.15,.89,.97,samadh?cut:oct)
      }
      disc('trim',mx,my+.34+mr*.8,0,mr*.17,mr*.25,.97,.16)
    }
    if(mid&&shyam) for(const s of signs)for(const u of signs)chhatri(mx+mr*.75*u,my+.34,s*mr*.75,1.12)
    if(mid&&samadh) for(const s of signs) {
      const u=mx+mr*.69, v=s*mr*.69
      disc('pale',u,my+.34,v,1.27,.53,.93)
      disc('trim',u,my+.87,v,1.29,2.34,.89,.16)
    }
    rotate(1)
    stairs(0,0,offset+length*.414,width*.23,floor,length*.088,9)
    rotate(0)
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
      box('stone',x,.38,z,len,h*.59,1.54,.79)
      for(let i=0;i<n;i++){
        const t=Math.sin(seed+i*.82)*.17+Math.cos(i*4.2)*.1+.38
        box('stone',x+((i+.5)/n-.5)*len,.38+h*.59,z,len/n,h*t,1.52,.74+.47*t)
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
    box('stone',-2,4.63,19.4,21.8,.48,6.36,.83)
    stairs(-10,.38,22.48,3.51,4.73,10.67,21)
    stairs(2,0,35.7,11,.38,1.2,3)
  }
  function fateh() {
    // Perimeter follows the OSM bounding box and the open inner court.
    box('pale',0,-3,0,89,3.23,71,.83)
    for(const s of signs){
      box('plaster',s*36,.23,0,17,10.7,70)
      box('pale',s*36,10.93,0,17.79,.35,70.79)
      box('plaster',s*15.54,.23,26.5,24,10.7,17)
      box('pale',s*15.54,10.93,26.5,24.41,.38,17.84)
      windows(s*15.54,6.69,35,24,7,2.43)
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
    chhatri(0,13.94,26.6,4.88,'plaster')
  }
  function padmini() {
    box('stone',0,-4.65,0,56,5.06,38,.83)
    box('plaster',0,.41,-13,54,8.44,10)
    box('trim',0,8.85,-13,54.87,.46,10.8)
    for(const s of signs){
      box('plaster',s*23,.41,4.31,8,6,25)
      box('trim',s*23,6.41,4.31,8.49,.35,25.6)
      chhatri(s*23,6.76,12,2.69,'plaster')
      windows(s*23,2.63,16.81,7,2)
      rotate(s===1?1:3)
      windows(-s*4,2.59,27,22,6)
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
    arcade(0,.41,15.92,38,3.54,10,'plaster')
    box('pale',0,4.19,15.92,38.3,.35,2.04)
    stairs(0,0,17.41,5,.41,1.46,3)
  }
  function island() {
    for(const s of signs){
      box('plaster',s*5.99,-4,0,9.65,7.75,14,.91)
      box('stone',s*5.99,-1,0,9.72,1.61,14.13,.68)
      box('plaster',s*5.99,4.1,6.64,9.6,.52,.53)
      rail(s*5.99,4.62,6.64,9.61,14,'plaster')
      box('trim',s*5.99,3.41,6.98,9.73,.23,.42,.93)
      if(mid) {
        for(let j=0;j<4;j++)box('plaster',s*(1.39+j*2.95),.41,7.04,.42,3.21,.32,.86)
        rotate(s===1?1:3)
        rail(0,4.1,10.57,13.94,14,'plaster')
        rotate(0)
      }
    }
    arch(0,-.39,0,2.37,4.14,14,'plaster')
    box('pale',0,3.75,0,21.79,.35,14.46)
    box('plaster',-2.26,4.1,-.71,8.78,5.53,7.45)
    box('trim',-2.26,9.63,-.71,9.43,.31,8.01)
    windows(-2.26,6.49,3.03,7.41,2,1.63)
    arcade(-2.26,9.94,2.97,8.77,1.35,4,'plaster')
    for(const s of signs) {
      const x=s<0?-8.33:7.22, r=s<0?1.43:2.98
      box('plaster',x,4.1,.41,2.05*r,2.41,r*2.09)
      disc('trim',x,6.51,.41,r*1.12,.24,1,.99,round)
      dome(x,6.75,.41,r,'stone')
    }
    for(const s of signs)chhatri(-2.26+s*3.78,9.94,-3.78,.8,'plaster')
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
    ;({solid:box,rotate,face,point}=kit)
    build()
    kit.finish()
    root.add(group)
  }
}
