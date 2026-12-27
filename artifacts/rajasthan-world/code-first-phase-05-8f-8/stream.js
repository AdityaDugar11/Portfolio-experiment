import * as T from 'three'
import manifest from './evidence/models.json'
export const views = manifest.filter((x) => x.lod === 2).map((x) => x.view)
export const scales = [1, .108, .067, .082]
export const datum=[-1.4,3,103,36]
export async function mesh(id, lod, signal) {
  const response = await fetch('/lod/' + id + '-' + lod + '.pack', { signal, priority: 'high' })
  if (!response.ok) throw Error('Missing derivative ' + id)
  const bytes=new Uint8Array(await response.arrayBuffer()),size=bytes.length/4
  const words=new Uint32Array(size)
  for(let j=0;j<size;j++)words[j]=bytes[j]|bytes[size+j]<<8|bytes[2*size+j]<<16|bytes[3*size+j]<<24
  const count=words[0]
  for(let j=4;j<=count*3;j++)words[j]+=words[j-3]
  for(let j=2+count*4;j<size;j++)words[j]+=words[j-1]
  const buffer = words.buffer,
    start = performance.now()
  const n = new Uint32Array(buffer)[0],
    g = new T.BufferGeometry(),
    colors = new Uint8Array(n * 3)
  const raw = new Uint32Array(buffer, 4 + n * 12, n)
  raw.forEach((c, i) => {
    colors[i * 3] = c >> 16
    colors[i * 3 + 1] = c >> 8
    colors[i * 3 + 2] = c
  })
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(buffer, 4, 3 * n), 3))
  g.setAttribute('color', new T.BufferAttribute(colors, 3, true))
  g.setIndex(new T.BufferAttribute(new Uint32Array(buffer, 4 + 16 * n), 1))
  g.computeVertexNormals()
  const m = new T.MeshStandardMaterial({ flatShading: true, vertexColors: true, roughness: 0.92 })
  // Local-space bedding stays attached during orbit. Fade subpixel joints with derivatives.
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 nativePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n nativePoint=position;')
    shader.fragmentShader='varying vec3 nativePoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=nativePoint*${id===0?'10.0':'1.0'};
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      float y=p.y*1.36;
      float x=(abs(n.x)>abs(n.z)?p.z:p.x)*.63+mod(floor(y),2.)*.5;
      float joints=step(.92,fract(y))+step(.956,fract(x));
      float stone=fract(sin(dot(floor(vec2(x,y)),vec2(13.7,38.2)))*415.1);
      float mask=(1.-smoothstep(.36,.95,fwidth(y)))*(1.-abs(n.y));
      diffuseColor.rgb*=1.+mask*((stone-.5)*.19-joints*.17);
      if(vColor.g>vColor.r*1.45 && abs(nativePoint.y-.04)<.02){
        float gaze=pow(1.-abs(dot(normalize(vViewPosition),normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))))),3.);
        float wave=sin(p.z*.51+sin(p.x*.14))*cos(p.x*.34+p.z*.23);
        diffuseColor.rgb=mix(vec3(.049,.091,.066),vec3(.225,.285,.26),.18+.56*gaze+.035*wave);
      }
    `)
  }
  m.customProgramCacheKey=()=> 'f8-'+id
  const o = new T.Mesh(g,m)
  if(id===2)o.userData.drape=raw.map(v=>v>>>24)
  o.castShadow=o.receiveShadow=true
  o.userData.parse=performance.now()-start
  return o
}

// A spatial subset of the accepted native forest. Resample the feet on the integrated mesh.
export function woodland(buffer,model,surface){
  const rows=new Float32Array(buffer),count=rows.length/3
  const canopy=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:1}),count)
  const dummy=new T.Object3D(),color=new T.Color()
  for(let i=0;i<count;i++){
    const x=rows[3*i]*scales[2]+model.position.x,z=rows[3*i+1]*scales[2]+model.position.z
    const r=rows[3*i+2]*scales[2]*.83
    dummy.position.set(x,surface.height(x,z)+r*.59,z)
    dummy.scale.set(r,r*1.18,r*.94)
    dummy.rotation.y=i*2.4
    dummy.updateMatrix()
    canopy.setMatrixAt(i,dummy.matrix)
    canopy.setColorAt(i,color.setHex([0x667530,0x536522,0x788f37,0x465c22][i%4]))
  }
  canopy.receiveShadow=true
  return canopy
}
