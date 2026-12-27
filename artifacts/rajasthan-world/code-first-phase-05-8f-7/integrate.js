import * as T from 'three'
import {sizes,ranges} from './field'
import {scales} from './stream'

// Refine only edges inside the site masks. Shared indices include tile borders.
export async function integrate(tiles,sites,signal){
  const fields=await Promise.all(sites.map(async(_,i)=>{
    const r=await fetch('/lod/'+i+'-0.bin',{signal})
    if(!r.ok)throw Error('Missing native heightfield')
    return new Int16Array(await r.arrayBuffer())
  }))
  const centers=sites.map((s,i)=>{
    const [x,y,z]=s.foundation_xyz_km
    return [x,y+(i===0?1.4:0),z]
  })
  const attrs=tiles[0].attributes
  const keys=['position','color','duneAmount','rockAmount','rimAmount']
  const arrays=keys.map(k=>Array.from(attrs[k].array)),p=arrays[0]
  const original=p.length/3, cache=new Map(),faces=[],boundaries=[0,0,0,0]
  const edge=(a,b)=>{
    const x=(p[a*3]+p[b*3])*.5,z=(p[a*3+2]+p[b*3+2])*.5
    const dx=p[a*3]-p[b*3],dz=p[a*3+2]-p[b*3+2],len=dx*dx+dz*dz
    for(let i=0;i<4;i++){
      const X=x-centers[i][0],Z=z-centers[i][2]
      if(X*X+Z*Z>[43,49,70,98][i]**2)continue
      const size=i===0?1.45:i===3&&X>17&&Z>-22?.58:i===3?.98:.72
      if(len>size*size)return len
    }
    return 0
  }
  function split(a,b,c,out){
    const u=edge(a,b),v=edge(b,c),w=edge(c,a)
    if(!(u||v||w)){out.push(a,b,c);return}
    if(v>u&&v>=w)[a,b,c]=[b,c,a]
    else if(w>u&&w>v)[a,b,c]=[c,a,b]
    const key=Math.min(a,b)*1e7+Math.max(a,b)
    let m=cache.get(key)
    if(m===undefined){
      m=p.length/3
      cache.set(key,m)
      arrays.forEach((arr,k)=>{
        const n=k<2?3:1
        for(let j=0;j<n;j++)arr.push((arr[n*a+j]+arr[n*b+j])*.5)
      })
    }
    split(a,m,c,out);split(m,b,c,out)
  }
  for(const tile of tiles){
    const ix=tile.index.array, out=[]
    for(let j=0;j<ix.length;j+=3)split(ix[j],ix[j+1],ix[j+2],out)
    tile.setIndex(new T.Uint32BufferAttribute(out,1))
    for(const j of out)faces.push(j)
  }
  const patches=new Float32Array(p.length/3*3)
  for(let j=0;j<p.length;j+=3){
    for(let i=0;i<4;i++){
      const [X,Y,Z]=centers[i],s=scales[i], [a,b,w]=ranges[i], n=sizes[i]
      const x=(p[j]-X)/s,z=(p[j+2]-Z)/s,u=(x-a)*(n-1)/w,v=(z-b)*(n-1)/w
      if(u<0||v<0||u>=n-1||v>=n-1)continue
      const k=Math.floor(u)+Math.floor(v)*n,f=fields[i]
      const h=[f[k],f[k+1],f[k+n],f[k+n+1]]
      if(h.includes(-32768))continue
      const lerp=T.MathUtils.lerp
      const y=lerp(lerp(h[0],h[1],u%1),lerp(h[2],h[3],u%1),v%1)*.01
      const d=[Math.hypot(x,z),Math.hypot(x+55,z),Math.hypot(x-50,z-50),Math.hypot((x-75)*.88,(z-100)*.78)][i]
      let t=1-T.MathUtils.smoothstep(d,[26,243,335,325][i],[37,307,470,421][i])
      if(i===1){
        const extent=Math.min(258-x,342+z,354-z,x+365)
        const spur=Math.max(1-T.MathUtils.smoothstep(Math.hypot((x-103)*.58,z+251),72,112),1-T.MathUtils.smoothstep(Math.hypot(x-216,z),54,94))
        t=Math.max(t,spur*T.MathUtils.smoothstep(extent,1,23))
        t*=T.MathUtils.smoothstep(extent,0,12)
      }
      if(i===3)t*=T.MathUtils.smoothstep(Math.min(456-x,564-z,x+338,z+298),0,44)
      if(t<=0)continue
      if(t<1)boundaries[i]++
      p[j+1]=lerp(p[j+1],Y+y*s,t)
      if(i)patches[j+i-1]=t
    }
  }
  const roof=new T.BufferGeometry()
  keys.forEach((key,i)=>roof.setAttribute(key,new T.Float32BufferAttribute(arrays[i],i<2?3:1)))
  roof.setAttribute('siteBlend',new T.BufferAttribute(patches,3))
  roof.setIndex(new T.Uint32BufferAttribute(faces,1))
  roof.computeVertexNormals()
  for(const tile of tiles){
    for(const [k,attr] of Object.entries(roof.attributes))tile.setAttribute(k,attr)
    tile.boundingSphere=null;tile.boundingBox=null
  }
  // Spatial lookup for the distant F1 wall and camera checks.
  const cells=new Map()
  for(let j=0;j<faces.length;j+=3){
    const a=faces[j]*3,b=faces[j+1]*3,c=faces[j+2]*3
    for(let x=Math.floor(Math.min(p[a],p[b],p[c])/4);x<=Math.floor(Math.max(p[a],p[b],p[c])/4);x++)
      for(let z=Math.floor(Math.min(p[a+2],p[b+2],p[c+2])/4);z<=Math.floor(Math.max(p[a+2],p[b+2],p[c+2])/4);z++){
        const k=x*10000+z
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(j)
      }
  }
  function height(x,z){
    for(const j of cells.get(Math.floor(x/4)*10000+Math.floor(z/4))||[]){
      const a=faces[j]*3,b=faces[j+1]*3,c=faces[j+2]*3
      const X=p[b]-p[a],Z=p[b+2]-p[a+2],U=p[c]-p[a],V=p[c+2]-p[a+2],det=X*V-Z*U
      if(!det)continue
      const u=((x-p[a])*V-(z-p[a+2])*U)/det,v=((z-p[a+2])*X-(x-p[a])*Z)/det
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v
    }
    return -Infinity
  }
  return {height,audit:{original,added:cache.size,boundaries,finite:p.every(Number.isFinite),triangles:faces.length/3}}
}

export function landscapeMaterial(material){
  const configure=material.onBeforeCompile
  material.onBeforeCompile=function(shader,r){
    configure.call(this,shader,r)
    shader.vertexShader='attribute vec3 siteBlend;varying vec3 vSite;\n'+shader.vertexShader.replace('void main() {','void main() { vSite=siteBlend;')
    shader.fragmentShader='varying vec3 vSite;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float fleck=texture2D(gravelAlbedo,vEastSouth*.92).r;
      float steep=smoothstep(.15,.84,length(vSlope));
      vec3 rock=mix(vec3(.204,.107,.071),vec3(.107,.056,.036),steep);
      vec3 ridge=mix(vec3(.072,.111,.022),vec3(.188,.111,.053),steep);
      diffuseColor.rgb=mix(diffuseColor.rgb,rock*(.74+fleck),vSite.x*min(.88,.09+steep+max(0.,vAltitude-8.)*.11));
      diffuseColor.rgb=mix(diffuseColor.rgb,ridge*(.68+fleck*1.43),vSite.y*.73);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.245,.172,.086)*(.62+fleck),vSite.z*.43);
      #include <roughnessmap_fragment>`)
  }
}
