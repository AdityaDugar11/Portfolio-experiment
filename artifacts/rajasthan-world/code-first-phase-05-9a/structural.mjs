export function structural(){
  const {ground,scene,audit,vegetation,waters}=atlas.detail, surface=ground.userData.surface
  const counts={geometry:{triangles:0,invalid:0,degenerate:0,examples:[]},vegetation}
  const V=atlas.map.camera.position.constructor, u=new V(),v=new V(),w=new V()
  scene.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry,ix=g.index,p=g.attributes.position
    const geom=counts.geometry
    for(const a of Object.values(g.attributes))if(a.array.some(n=>!Number.isFinite(n)))geom.invalid++
    for(let i=0;i<(ix||p).count;i+=3){
      const j=n=>ix?ix.getX(i+n):i+n
      w.fromBufferAttribute(p,j(0))
      u.fromBufferAttribute(p,j(1)).sub(w);v.fromBufferAttribute(p,j(2)).sub(w)
      const area=u.cross(v).lengthSq()
      if(!Number.isFinite(area))geom.invalid++
      else if(area<1e-16){geom.degenerate++;if(geom.examples.length<8)geom.examples.push([o.name,i,w.toArray()])}
      geom.triangles++
    }
  })
  function sample(label,x,y,z,foot=false){
    const row=counts[label]??={samples:0,fail:0,min:Infinity}
    const height=surface(x,z),delta=(y-height)*(foot?-1:1)
    row.samples++
    if(delta<row.min){row.min=delta;row.example=[x,y,z,height]}
    if(!Number.isFinite(delta)||delta<-.001) row.fail++
  }
  for(const [label,rows] of [['curtains',audit.curtains],['decks',audit.decks]]){
    for(const [a,b,d,e,f] of rows){
      const wall=label==='curtains',width=wall?2.4:d,base=wall?d:e
      // Evaluate the actual two deck triangles, including splayed miter ends.
      const p=(q,s)=>[q[0]+q[3]*s*width,q[2],q[1]+q[4]*s*width]
      const corners=[p(a,-1),p(b,-1),p(b,1),p(a,1)]
      for(const [l,r,t] of [[0,1,2],[0,2,3]]){
        for(let i=0;i<=12;i++)for(let j=0;j<=12-i;j++){
          const [x,y,z]=corners[l].map((a,k)=>(a*(12-i-j)+corners[r][k]*i+corners[t][k]*j)/12)
          sample(label+'Foot',x,y+base,z,true)
          if(!wall)sample(d===3?'ascent':'summit',x,y+f,z)
        }
      }
    }
  }
  for(const [x,z,r,bottom] of audit.drums)for(let i=0;i<48;i++)for(let j=0;j<=6;j++){
    const angle=i*Math.PI/24
    sample('drums',x+r*1.18*Math.cos(angle)*j/6,bottom,z+r*1.18*Math.sin(angle)*j/6,true)
  }
  counts.gates=audit.gates.map(({name,frame:[x,z,y,nx,nz],half,spring,depth})=>{
    let clearance=Infinity
    for(let k=-4;k<=4;k++)for(let j=-5;j<=5;j++){
      const a=k*.21*half,b=j*depth/5
      clearance=Math.min(clearance,y+spring-Math.max(y,surface(x+a*nx+b*nz,z+a*nz-b*nx)))
    }
    return {name,clearance,width:half*2}
  })
  counts.basins=waters.map(({water})=>{
    const p=water.geometry.attributes.position,ix=water.geometry.index
    let min=Infinity,max=-Infinity
    for(let j=0;j<ix.count;j+=3){
      let x=0,z=0
      for(let i=0;i<3;i++){x+=p.getX(ix.getX(j+i))/3;z-=p.getY(ix.getX(j+i))/3}
      const depth=water.position.y-surface(x,z)
      min=Math.min(min,depth);max=Math.max(max,depth)
    }
    return {name:water.name,level:water.position.y,min,max}
  })
  return counts
}
