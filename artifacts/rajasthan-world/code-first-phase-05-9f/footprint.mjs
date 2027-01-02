// Subpixel triangle union in the fixed map camera. No isolated rendering of other forts.
export function footprint(multiplier){
  const {models,map}=atlas, obj=models[4], factor=multiplier/1000, ground=obj.position.y-180*obj.scale.y
  obj.scale.setScalar(factor)
  obj.position.y=ground+180*factor
  obj.updateMatrixWorld()
  atlas.draw()
  const camera=map.camera,canvas=map.renderer.domElement
  const {width,height}=canvas.getBoundingClientRect()
  return models.map((o,id)=>{
    const p=o.geometry.attributes.position,index=o.geometry.index.array,v=o.position.clone()
    const points=[],s=4,exposed=[]
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,outside=0
    for(let j=0;j<p.count;j++){
      v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld)
      if(id===4&&!Number.isFinite(map.surface.height(v.x,v.z))){outside++;exposed.push([p.getX(j),p.getY(j),p.getZ(j)])}
      v.project(camera)
      const x=(1+v.x)*width/2,y=(1-v.y)*height/2
      points.push([x*s,y*s])
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
    }
    const x0=Math.floor(left*s),y0=Math.floor(top*s),w=Math.ceil(right*s)-x0,h=Math.ceil(bottom*s)-y0
    const coverage=new Uint8Array(w*h)
    for(let i=0;i<index.length;i+=3){
      const [a,b,c]=[points[index[i]],points[index[i+1]],points[index[i+2]]]
      for(let y=Math.ceil(Math.min(a[1],b[1],c[1]));y<Math.max(a[1],b[1],c[1]);y++){
        const ends=[]
        for(const [u,v] of [[a,b],[b,c],[c,a]])if((u[1]>y)!==(v[1]>y))ends.push(u[0]+(v[0]-u[0])*(y-u[1])/(v[1]-u[1]))
        if(ends.length===2)coverage.fill(1,(y-y0)*w+Math.ceil(Math.min(...ends))-x0,(y-y0)*w+Math.ceil(Math.max(...ends))-x0)
      }
    }
    return {id,multiplier:o.scale.x*1000,width:right-left,height:bottom-top,area:coverage.reduce((a,b)=>a+b,0)/s**2,left,top,outside,exposed}
  })
}
