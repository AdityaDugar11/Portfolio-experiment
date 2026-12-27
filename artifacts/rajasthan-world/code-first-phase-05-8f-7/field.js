// Rasterize native triangles once, offline. Each cell stores signed centimetres.
export const ranges=[[-38,-38,76],[-370,-370,740],[-530,-530,1060],[-340,-300,960]]
export const sizes=[65,257,321,321]
export function raster(mesh,id){
  mesh.updateWorldMatrix(true,false)
  const [x,z,w]=ranges[id], n=sizes[id], g=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
  const p=g.attributes.position, ix=g.index, field=new Int16Array(n*n).fill(-32768)
  const vertex=i=>{
    const j=ix?ix.getX(i):i
    return [(p.getX(j)-x)*(n-1)/w,(p.getZ(j)-z)*(n-1)/w,p.getY(j)]
  }
  for(let i=0;i<(ix||p).count;i+=3){
    const [a,b,h]=vertex(i),[c,d,k]=vertex(i+1),[e,f,l]=vertex(i+2)
    const det=(c-a)*(f-b)-(e-a)*(d-b)
    if(!det)continue
    for(let j=Math.max(0,Math.ceil(Math.min(b,d,f)));j<=Math.min(n-1,Math.max(b,d,f));j++)
      for(let u=Math.max(0,Math.ceil(Math.min(a,c,e)));u<=Math.min(n-1,Math.max(a,c,e));u++){
        const v=((u-a)*(f-b)-(j-b)*(e-a))/det,t=((j-b)*(c-a)-(u-a)*(d-b))/det
        if(v>=-1e-6&&t>=-1e-6&&v+t<=1.000001)field[j*n+u]=Math.round((h+v*(k-h)+t*(l-h))*100)
      }
  }
  g.dispose()
  return field
}
