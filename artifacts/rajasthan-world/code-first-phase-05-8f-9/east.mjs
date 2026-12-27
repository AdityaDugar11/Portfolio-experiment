// Independently sample the actual Mehrangarh terrain, including the F.9 collar.
// The surface ray visits a small bin of real triangles for each x,z.
export function east() {
  const a=atlas.detail, g=a.ground.geometry, p=g.attributes.position, ix=g.index.array
  const cells=new Map(),key=(x,z)=>Math.floor(x/8)*10000+Math.floor(z/8)
  for(let j=0;j<ix.length;j+=3){
    const tri=[ix[j],ix[j+1],ix[j+2]],xs=tri.map(i=>p.getX(i)),zs=tri.map(i=>p.getZ(i))
    if(Math.max(...xs)<-80||Math.min(...zs)>-157)continue
    for(let x=Math.floor(Math.min(...xs)/8);x<=Math.floor(Math.max(...xs)/8);x++)
      for(let z=Math.floor(Math.min(...zs)/8);z<=Math.floor(Math.max(...zs)/8);z++){
        const k=x*10000+z
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(tri)
      }
  }
  function height(x,z){
    for(const [i,j,k] of cells.get(key(x,z))||[]){
      const ax=p.getX(i),az=p.getZ(i),dx=p.getX(j)-ax,dz=p.getZ(j)-az,ex=p.getX(k)-ax,ez=p.getZ(k)-az
      const det=dx*ez-dz*ex
      if(!det)continue
      const u=((x-ax)*ez-(z-az)*ex)/det,v=((z-az)*dx-(x-ax)*dz)/det
      if(Math.min(u,v,1-u-v)>=-1e-6)return p.getY(i)*(1-u-v)+p.getY(j)*u+p.getY(k)*v
    }
    throw Error('No ground at '+x+','+z)
  }
  const line=[[-48,-320,.72],[-25,-319,.68],[-5,-314,.5],[27,-303,9],[65,-298,16],[111,-294,23],[154,-278,34],[181,-251,46],[185,-224,57],[172,-204,68],[151,-192,77],[122,-188,84],[101,-190,84.4],[75,-192,85.4],[57,-188,86.4]]
  const edge=line.map(([x,z,y],i)=>{
    const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)]
    const dx=b[0]-a[0],dz=b[1]-a[1],f=3.9/Math.hypot(dx,dz)
    return side=>[x+side*dz*f,y,z-side*dx*f]
  })
  let samples=0,below=0,minimum=Infinity,worst,maxDeviation=0
  const pts=[]
  a.architecture.traverseVisible(o=>{
    if(!o.isMesh || !/defense|pavement|trim/.test(o.material.name+' '+o.name))return
    const v=o.geometry.attributes.position
    for(let i=0;i<v.count;i++)if(v.getZ(i)<-174&&v.getX(i)>-60)pts.push([v.getX(i),v.getY(i),v.getZ(i)])
  })
  for(let j=1;j<edge.length-1;j++){
    const n=Math.ceil(Math.hypot(line[j][0]-line[j-1][0],line[j][1]-line[j-1][1])*2)
    const L=edge[j-1](-1),R=edge[j-1](1),U=edge[j](-1),V=edge[j](1)
    for(const [x,y,z] of [L,U,R,V]){
      let dist=Infinity
      for(const v of pts)dist=Math.min(dist,Math.hypot(v[0]-x,v[1]-y,v[2]-z))
      maxDeviation=Math.max(maxDeviation,dist)
    }
    for(let b=0;b<=16;b++)for(let s=0;s<=n;s++){
      const t=s/n,q=b/16
      const [x,y,z]=L.map((v,k)=>t>=q?v*(1-t)+U[k]*(t-q)+V[k]*q:v*(1-q)+V[k]*t+R[k]*(q-t))
      const clear=y-height(x,z)
      if(clear<minimum){minimum=clear;worst=[x,y,z,j,q]}
      samples++
      if(clear<0)below++
    }
  }
  return {samples,below,minimum,worst,maxDeviation,vertices:pts.length}
}
