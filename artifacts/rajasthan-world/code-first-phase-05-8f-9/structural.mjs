// Cross-check generated stations against the rendered terrain. Reconstruct the two
// deck triangles, their projected bottom footprint, and the complete drum fan.
// In both transport meshes match pre-drape XYZ to the post-drape buffer.
export function structural({runs,drums}){
  const labels=['west','east','Kartar','court','F1','lower','upper','Vijay','access','templeA','templeB']
  function inspect(model){
    const heights=new Map(),key=(x,y,z)=>[x,y,z].map(v=>Math.round(Math.fround(v)*100)).join(',')
    if(model){
      const raw=model.userData.undraped,p=model.geometry.attributes.position
      for(let i=0;i<p.count;i++)heights.set(key(...raw.subarray(i*3,i*3+3)),p.getY(i))
    }
    const stats={},origin=model?.position,s=model?.scale.x
    const surface=model?(x,z)=>(atlas.map.surface.height(origin.x+s*x,origin.z+s*z)-origin.y)/s:atlas.detail.ground.userData.surface
    let row
    const point=(x,y,z)=>{
      if(!model)return [x,y,z]
      let h=heights.get(key(x,y,z))
      // Half-centimetre ties can round in either direction after Float32 storage.
      if(h===undefined)for(const dx of [0,.01,-.01])for(const dy of [0,.01,-.01])for(const dz of [0,.01,-.01]){
        h??=heights.get(key(x+dx,y+dy,z+dz))
      }
      if(h===undefined){row.unmatched++;row.example=[x,y,z]}
      return [x,h??y,z]
    }
    const create=label=>stats[label]={samples:0,unmatched:0,holes:0,invalid:0,min:Infinity}
    function check(a,b,c,u,v,foot){
      const w=1-u-v
      const x=a[0]*w+b[0]*u+c[0]*v,y=a[1]*w+b[1]*u+c[1]*v,z=a[2]*w+b[2]*u+c[2]*v
      const clearance=(y-surface(x,z))*(foot?-1:1)
      if(!Number.isFinite(clearance)){row.invalid++;return}
      if(clearance<row.min){row.min=clearance;row.worst=[x,y,z]}
      row.samples++
      if(clearance<-.03)row.holes++
    }
    runs.forEach(({half,batter,line},index)=>{
      for(const foot of [true,false]){
        row=create(labels[index]+(foot?'Foot':'Deck'))
        const width=half+(foot?batter:0),cols=Math.ceil(2*width/.67)
        const at=([x,z,nx,nz,y,base],sign)=>point(x+nx*width*sign,foot?base:y,z+nz*width*sign)
        for(let j=1;j<line.length;j++){
          const a=at(line[j-1],1),b=at(line[j],1),c=at(line[j],-1),d=at(line[j-1],-1)
          const n=Math.ceil(Math.max(Math.hypot(a[0]-b[0],a[2]-b[2]),Math.hypot(c[0]-d[0],c[2]-d[2]))/.67)
          for(let k=0;k<=n;k++)for(let l=0;l<=cols;l++){
            const t=k/n,q=l/cols
            if(t>=q)check(a,b,c,t-q,q,foot)
            else check(a,c,d,t,q-t,foot)
          }
        }
      }
    })
    row=create('drums')
    // Exclude only the two hidden alternative Ram Pol drums from all three tiers.
    for(const [x,z,y,r,sides] of drums.slice(0,-4).concat(drums.slice(-2))){
      const center=point(x,y,z),edge=i=>point(x+r*Math.sin(2*Math.PI*i/sides),y,z+r*Math.cos(2*Math.PI*i/sides))
      const n=Math.ceil(r/.67)
      for(let i=0;i<sides;i++){
        const b=edge(i),c=edge(i+1)
        for(let j=0;j<=n;j++)for(let k=0;k<=j;k++)check(center,b,c,k/n,(j-k)/n,true)
      }
    }
    return stats
  }
  if(!atlas.medium)throw Error('Missing loading mesh')
  return {native:inspect(null),map:inspect(atlas.models[2]),mid:inspect(atlas.medium)}
}
