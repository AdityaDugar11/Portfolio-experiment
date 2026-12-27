import * as T from 'three'
import {sizes,ranges} from './field'
import {scales,datum} from './stream'

// Refine only edges inside the site masks. Shared indices include tile borders.
export async function integrate(tiles,sites,signal){
  const fields=await Promise.all(sites.map(async(_,i)=>{
    const r=await fetch('/lod/'+i+'-0.bin?rev=9d',{signal})
    if(!r.ok)throw Error('Missing native heightfield')
    return new Int16Array(await r.arrayBuffer())
  }))
  const centers=sites.map((s,i)=>{
    const [x,y,z]=s.foundation_xyz_km
    return [x,y-datum[i]*scales[i],z]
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
      if(X*X+Z*Z>[40,46,48,64][i]**2)continue
      const size=i===0?1.45:i===2&&Math.abs(X-13)<24&&Math.abs(Z-9)<19?.3:i===3&&X>8&&Z>-20?.39:i===3?.81:i===1&&X> -10&&Z< -14?.41:.65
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
        const extent=Math.min(258-x,344+z,354-z,x+365)
        const spur=Math.max(1-T.MathUtils.smoothstep(Math.hypot((x-3)*.35,z+312),22,33),1-T.MathUtils.smoothstep(Math.hypot((x-103)*.58,z+251),72,112),1-T.MathUtils.smoothstep(Math.hypot(x-216,z),54,94))
        t=Math.max(t,spur*T.MathUtils.smoothstep(extent,1,23))
        t*=T.MathUtils.smoothstep(extent,0,12)
      }
      if(i===2){
        // Elongate along the ridge. Derivative vanishes at both ends of the collar.
        const band=Math.max(Math.abs(x-65)-193,Math.abs(z-55)-208,0)
        t=1-T.MathUtils.smoothstep(band,12,240)
        // Keep the temple shelf, then roll the eastern spur into the source
        // valley. Relative foundation depths travel with this same surface.
        const terrace=Math.hypot(Math.max(0,Math.abs(x-250)-91),Math.max(0,Math.abs(z-158)-42))
        t=Math.max(t,1-T.MathUtils.smoothstep(terrace,10,183))
        t*=T.MathUtils.smoothstep(Math.min(x+598,z+598,658-x,658-z),0,110)
      }
      if(i===3){
        // Preserve the lake valley and palace, release the surrounding DEM at its edges.
        const edge=Math.min(453-x,561-z,x+337,z+297)
        const spine=Math.hypot(Math.max(0,Math.abs(x-102)-128),Math.max(0,Math.abs(z-17)-146))
        const valley=Math.hypot((x-248)*1.25,Math.max(0,Math.abs(z-206)-278))
        t=Math.max(1-T.MathUtils.smoothstep(spine,12,246),1-T.MathUtils.smoothstep(valley,95,230))
        t*=T.MathUtils.smoothstep(edge,0,134)
      }
      if(i===3&&x>137&&z> -140&&y<6)t=Math.max(t,1-T.MathUtils.smoothstep(y,1,6))
      if(t<=0)continue
      if(t<1)boundaries[i]++
      const regional=p[j+1], local=Y+y*s
      // Reduce peripheral relief where high DEM mesas approach the data boundary.
      const shoulder=i===3?T.MathUtils.smoothstep(y,75,165)*T.MathUtils.smoothstep(Math.abs(x-25),55,270):0
      p[j+1]=lerp(regional,local,t*(1-shoulder*.68))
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
  // Keep only the final typed buffers and a compact linked list per occupied cell.
  // Holding the construction arrays here retained millions of boxed JS numbers.
  const xyz=roof.attributes.position.array, indices=roof.index.array
  const cells=new Map()
  let entries=0, links=new Uint32Array(indices.length*2)

  for(let j=0;j<indices.length;j+=3){
    const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3
    for(let x=Math.floor(Math.min(xyz[a],xyz[b],xyz[c])/4);x<=Math.floor(Math.max(xyz[a],xyz[b],xyz[c])/4);x++)
      for(let z=Math.floor(Math.min(xyz[a+2],xyz[b+2],xyz[c+2])/4);z<=Math.floor(Math.max(xyz[a+2],xyz[b+2],xyz[c+2])/4);z++){
        const k=x*10000+z
        if(entries+2>=links.length){
          const larger=new Uint32Array(links.length*2)
          larger.set(links);links=larger
        }
        links[entries]=j
        links[entries+1]=cells.get(k)||0
        cells.set(k,entries+=2)
      }
  }
  function height(x,z){
    for(let item=cells.get(Math.floor(x/4)*10000+Math.floor(z/4));item;item=links[item-1]){
      const j=links[item-2]
      const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3
      const X=xyz[b]-xyz[a],Z=xyz[b+2]-xyz[a+2],U=xyz[c]-xyz[a],V=xyz[c+2]-xyz[a+2],det=X*V-Z*U
      if(!det)continue
      const u=((x-xyz[a])*V-(z-xyz[a+2])*U)/det,v=((z-xyz[a+2])*X-(x-xyz[a])*Z)/det
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return xyz[a+1]*(1-u-v)+xyz[b+1]*u+xyz[c+1]*v
    }
    return -Infinity
  }
  const audit={original,added:cache.size,boundaries,finite:p.every(Number.isFinite),triangles:faces.length/3}
  cache.clear()
  faces.length=0
  for(const a of arrays)a.length=0
  return {height,audit}
}

export function landscapeMaterial(material,sites){
  const [jx,,jz]=sites[0].foundation_xyz_km
  const configure=material.onBeforeCompile
  material.onBeforeCompile=function(shader,r){
    configure.call(this,shader,r)
    shader.vertexShader='attribute vec3 siteBlend;varying vec3 vSite;\n'+shader.vertexShader.replace('void main() {','void main() { vSite=siteBlend;')
    shader.fragmentShader='varying vec3 vSite;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float junagarh=1.-smoothstep(21.,43.,length(vEastSouth-vec2(${jx},${jz})));
      float fleck=texture2D(gravelAlbedo,vEastSouth*.92).r;
      float steep=smoothstep(.15,.84,length(vSlope));
      vec3 rock=mix(vec3(.204,.107,.071),vec3(.107,.056,.036),steep);
      vec3 ridge=mix(vec3(.048,.081,.014),vec3(.136,.082,.036),steep);
      diffuseColor.rgb=mix(diffuseColor.rgb,rock*(.74+fleck),vSite.x*min(.88,.09+steep+max(0.,vAltitude-8.)*.11));
      diffuseColor.rgb=mix(diffuseColor.rgb,ridge*(.68+fleck*1.43),vSite.y*.85);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.245,.172,.086)*(.62+fleck),vSite.z*.28);
      vec3 sand=vec3(.35,.173,.074)*(.72+fleck*.87+groundNoise(vEastSouth*.78)*.28);
      diffuseColor.rgb=mix(diffuseColor.rgb,sand,junagarh*.94);
      #include <roughnessmap_fragment>`)
  }
}
