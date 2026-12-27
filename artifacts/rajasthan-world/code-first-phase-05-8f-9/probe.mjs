export function probe(){
 const {map,models}=atlas
 const stats=models.map((o,i)=>{
   const p=o.geometry.attributes.position,ix=o.geometry.index.array
   const heights=[],outside=[]
   const v=o.position.clone()
   let maxEdge=0,edge
   for(let j=0;j<p.count;j++){
     v.fromBufferAttribute(p,j).multiplyScalar(o.scale.x).add(o.position)
     const h=map.surface.height(v.x,v.z)
     if(!Number.isFinite(h)){outside.push(v.toArray());continue}
     heights.push(v.y-h)
   }
   for(let j=0;j<ix.length;j++){
     const a=ix[j],b=ix[j%3===2?j-2:j+1],dy=Math.abs(p.getY(a)-p.getY(b))*o.scale.x
     if(dy>maxEdge){maxEdge=dy;edge=[a,b].map(k=>v.fromBufferAttribute(p,k).multiplyScalar(o.scale.x).add(o.position).toArray())}
   }
   return {i,origin:o.position.toArray(),scale:o.scale.toArray(),count:p.count,outside:outside.length,examples:outside.slice(0,4),maxEdge,edge,highest:Math.max(...heights)}
 })
 const roof=map.scene.children.filter(o=>o.geometry?.attributes.siteBlend)
 const normal=roof[0].geometry.attributes.normal
 const edges=new Map(),pos=roof[0].geometry.attributes.position
 let rim=0,invalid=0,boundary=0,interiorBoundary=0,nonmanifold=0
 for(let j=0;j<normal.count;j++)if(!Number.isFinite(normal.getY(j)))invalid++
 for(const o of roof){
  const ix=o.geometry.index.array
  for(let j=0;j<ix.length;j++){
    const a=ix[j],b=ix[j%3===2?j-2:j+1],key=Math.min(a,b)*1e6+Math.max(a,b)
    edges.set(key,(edges.get(key)||0)+1)
  }
 }
 for(const [key,n] of edges){
   if(n>2)nonmanifold++
   if(n===1){boundary++;if(key%1e6>=map.surface.audit.original){interiorBoundary++;if(roof[0].geometry.attributes.rimAmount.getX(key%1e6)>.99)rim++}}
 }
 const offsets=[]
 for(let x=25;x<=100;x+=2){
   const missing=[]
   for(let z=155;z<234;z++)if(!Number.isFinite(map.surface.height(x,z)))missing.push(z)
   if(missing.length)offsets.push([x,missing[0],missing.at(-1)])
 }
 return {offsets,rim,stats,roof:map.surface.audit,invalid,boundary,newOpenEdges:interiorBoundary-rim,nonmanifold,vertices:pos.count}
}
