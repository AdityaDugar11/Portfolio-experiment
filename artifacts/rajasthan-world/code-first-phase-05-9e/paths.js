// A junction is the polygon left between consecutive mitres of the incoming
// roads. Each pair of neighbouring arms owns one shared corner, not two caps.
import * as T from 'three'
import {paths,landings} from './layout.js'
export function pavingGraph(){
  const nodes=new Map(),edges=[]
  function node(point){
    const key=point.join()
    if(!nodes.has(key))nodes.set(key,{point,arms:[]})
    return nodes.get(key)
  }
  function arm(a,b){
    const angle=Math.atan2(b.point[1]-a.point[1],b.point[0]-a.point[0])
    const edge={angle,node:a}
    a.arms.push(edge)
    return edge
  }
  for(const line of paths)for(let i=1;i<line.length;i++){
    const a=node(line[i-1]),b=node(line[i])
    edges.push([arm(a,b),arm(b,a)])
  }
  for(const {point:[x,z],arms} of nodes.values()){
    arms.sort((a,b)=>a.angle-b.angle)
    const n=arms.length
    const landing=Object.values(landings).find(p=>p[0]===x&&p[1]===z)
    const height=landing?.[2]??.053, w=(landing?.[3]??3)*.5
    const tip=(theta,r)=>[x+r*Math.cos(theta),height,z+r*Math.sin(theta)]
    if(n===1){
      const a=arms[0]
      a.left=tip(a.angle-Math.PI/2,w);a.right=tip(a.angle+Math.PI/2,w)
    }else arms.forEach((a,i)=>{
      const b=arms[(i+1)%n]
      const half=((b.angle-a.angle+2*Math.PI)%(2*Math.PI))/2
      a.right=b.left=tip(a.angle+half,w/Math.sin(half))
    })
  }
  return {edges,nodes}
}
export function summit(root,m,surface){
  const {edges,nodes}=pavingGraph()
  const pos=[],uv=[],colors=[],indices=[]
  function vertex([x,y,z],shade){
    const i=pos.length/3
    pos.push(x,y,z);uv.push(x,-z);colors.push(shade,shade,shade)
    return i
  }
  function face(a,b,c,d,shade){
    const i=vertex(a,shade),j=vertex(b,shade),k=vertex(c,shade)
    indices.push(i,j,k)
    if(d)indices.push(i,k,vertex(d,shade))
  }
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  function skirt(a,b){
    const foot=([x,y,z])=>[x,Math.min(y-.18,surface(x,z)-.3),z]
    face(a,b,foot(b),foot(a),.65)
  }
  for(const {arms} of nodes.values())if(arms.length>2){
    const ring=arms.map(a=>a.right)
    const plan=ring.map(([x,,z])=>new T.Vector2(x,z))
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(plan,[]))
      face(ring[k],ring[j],ring[i],null,.93)
  }
  for(const [a,b] of edges){
    const [x,z]=a.node.point,[u,v]=b.node.point
    const n=Math.ceil(Math.hypot(x-u,z-v)/6)
    let l=a.left,r=a.right
    for(let i=1;i<=n;i++){
      const p=mix(a.left,b.right,i/n),q=mix(a.right,b.left,i/n)
      face(l,r,q,p,.93+.035*Math.sin((x+u+z+v)*.17+i*.59))
      skirt(p,l);skirt(r,q)
      l=p;r=q
    }
  }
  const g=new T.BufferGeometry()
  for(const [key,values,size] of [['position',pos,3],['uv',uv,2],['color',colors,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(values,size))
  g.setIndex(indices);g.computeVertexNormals()
  const mesh=new T.Mesh(g,m.path);mesh.name='Summit · joined paths'
  const group=new T.Group();group.userData.range=1700;group.add(mesh);root.add(group)
}
