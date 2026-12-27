import * as T from 'three'
import {terrainNoise as noise} from '../code-first-phase-05-8d/terrain'

// The local grid ends abruptly at Amber. Join its actual boundary to samples
// of the same integrated Rajasthan relief, without mutating the DEM or water.
export function apron(a, model, surface) {
  const attrs=a.ground.geometry.attributes, p=attrs.position
  let cols=1
  while(cols<p.count && p.getZ(cols)===p.getZ(0))cols++
  if(cols<2 || p.count%cols)throw Error('Amber relief layout changed')
  const rim=[],rows=p.count/cols
  for(let x=0;x<cols;x++)rim.push(x)
  for(let z=1;z<rows;z++)rim.push((z+1)*cols-1)
  for(let x=cols-2;x>=0;x--)rim.push((rows-1)*cols+x)
  for(let z=rows-2;z>0;z--)rim.push(z*cols)
  const pos=[],colors=[],uv=[],blend=[],index=[],size=rim.length
  const centerX=(p.getX(0)+p.getX(p.count-1))*.5
  const centerZ=(p.getZ(0)+p.getZ(p.count-1))*.5
  const scale=model.scale.x,{x:X,y:Y,z:Z}=model.position
  const tint=new T.Color(),earth=new T.Color()
  const layers=[0,3,7,12,18,25,33,42,52,64,78,94,112,132,155,182,213,250,295,350,420,510,620,760,955,1220,1570,2010,2600,3400,4400]
  const dry=new T.Color(0xa59471), low=new T.Color(0x586141), strata=new T.Color(0x98795c)
  for(const [k,d] of layers.entries()){
    const t=T.MathUtils.smoothstep(d,0,290)
    const weather=T.MathUtils.smoothstep(d,0,14)
    // The radial intervals grow towards the horizon. Low-pass displacement
    // and pigments before interpolation so sparse rings cannot form rays.
    const medium=T.MathUtils.smoothstep(d,12,128)
    const far=T.MathUtils.smoothstep(d,128,680)
    const lerp=T.MathUtils.lerp
    for(const [j,i] of rim.entries()){
      const x=p.getX(i)+(p.getX(i)-centerX)*d/430
      const z=p.getZ(i)+(p.getZ(i)-centerZ)*d/430
      const h=(surface.height(X+x*scale,Z+z*scale)-Y)/scale
      // Release the colored boundary quickly. Carry only its smoothed relief
      // beyond the join, so individual boulders cannot radiate into long stripes.
      const width=Math.min(46,Math.ceil(d*.28))
      let height=0
      for(let q=-width;q<=width;q++)height+=p.getY(rim[(j+size+q)%size])
      const roll=lerp((noise(x+z*.22,z,54)-.5)*11+(noise(x,z,20)-.5)*3,
        (noise(x+z*.22,z,185)-.5)*17,medium)*(1-far)
      const y=T.MathUtils.lerp(height/(width*2+1),Number.isFinite(h)?h:0,t)+roll*weather
      pos.push(x,y,z)
      uv.push(x/8,-z/8)
      const broad=noise(x*.83-z*.18,-z,152)
      const cover=T.MathUtils.smoothstep(lerp(noise(x*.83-z*.18,-z,22),broad,medium),.21,.84)
      const stone=lerp(noise(x+z*.4,z,38),.5,medium)
      earth.copy(dry).lerp(strata,stone*.52).lerp(low,lerp(cover*.76,.38,far))
        .multiplyScalar(lerp(.70+noise(x-z*.2,-z,11)*.43,.91,medium))
      tint.fromBufferAttribute(attrs.color,i).lerp(earth,weather).toArray(colors,colors.length)
      blend.push(attrs.rockBlend.getX(i)*(1-weather)+.18*weather)
      if(k){
        const u=k*size+j,v=k*size+(j+1)%size
        index.push(u-size,u,v,v,v-size,u-size)
      }
    }
  }
  const g=new T.BufferGeometry().setIndex(index)
  for(const [key,values,n] of [['position',pos,3],['uv',uv,2],['color',colors,3],['rockBlend',blend,1]])
    g.setAttribute(key,new T.Float32BufferAttribute(values,n))
  g.computeVertexNormals()
  const normal=g.attributes.normal
  if(normal.getY(size)<0){
    for(let j=0;j<index.length;j+=3)[index[j],index[j+1]]=[index[j+1],index[j]]
    g.setIndex(index);g.computeVertexNormals()
  }
  for(let j=0;j<size;j++)g.attributes.normal.copyAt(j,attrs.normal,rim[j])
  for(let i=size;i<normal.count;i++){
    const f=T.MathUtils.smoothstep(layers[Math.floor(i/size)],40,780)
    normal.setXYZ(i,normal.getX(i)*(1-f),T.MathUtils.lerp(normal.getY(i),1,f),normal.getZ(i)*(1-f))
  }
  const mesh=new T.Mesh(g,a.ground.material)
  mesh.name='Maota watershed to regional relief'
  mesh.receiveShadow=true
  a.scene.add(mesh)
  a.scene.fog=new T.Fog(a.scene.background,720,3350)
  a.camera.far=6400
}

// Use projected feature size, not a preset label. Remove only subpixel
// ornament groups while the same selected walls and mapped surfaces stay live.
export function detailBudget(a,id){
  const fine=[]
  const detail=[/iron-studs|rounded-merlons|jharokhas/,/carving|iron/,/iron|timber/,/\/near$|_jali_|_baluster_/][id]
  a.architecture.traverseVisible(o=>{if(o.isMesh&&detail.test(o.name))fine.push(o)})
  let near=true
  return (height)=>{
    const d=a.camera.position.distanceTo(a.controls.target)
    const px=height*(id===0?.07:.37)/(2*d*Math.tan(T.MathUtils.degToRad(a.camera.fov/2)))
    const next=near?px>.29:px>.39
    if(next!==near){
      near=next
      for(const o of fine)o.visible=near
      a.renderer.shadowMap.needsUpdate=true
    }
    return {px,near,groups:fine.length}
  }
}

// An opaque same-eye handoff. Copy only the last rendered color once.
// No parallel live fort scenes or extra DOM canvases.
export function handoff(r){
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const overlay=new T.Scene()
  const mat=new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,
    uniforms:{frame:{value:null},weight:{value:1}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D frame;uniform float weight;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(frame,v).rgb,weight);}'
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  overlay.add(quad)
  let previous
  return {
    capture(){
      const {width,height}=r.domElement
      if(previous?.image.width!==width||previous?.image.height!==height){
        previous?.dispose()
        previous=new T.FramebufferTexture(width,height)
        mat.uniforms.frame.value=previous
      }
      r.copyFramebufferToTexture(previous)
    },
    over(weight){
      const auto=r.autoClear
      mat.uniforms.weight.value=weight
      r.autoClear=false
      try{r.render(overlay,camera)}finally{r.autoClear=auto}
    },
    clear(){previous?.dispose();previous=null;mat.uniforms.frame.value=null},
    dispose(){this.clear();quad.geometry.dispose();mat.dispose()}
  }
}

// Blend the exposed rock grid to the exact height and tint of the existing
// lowland triangles. Preserve the ramp beds and ridge. Only the collar moves.
export function rockMargin(a) {
  const plain=a.scene.children.find(o=>o.isMesh&&o!==a.ground&&o.material===a.ground.material)
  const g=a.ground.geometry,p=g.attributes.position,colors=g.attributes.color
  if(!plain)throw Error('Missing Mehrangarh valley')
  const {position:b,color:c}=plain.geometry.attributes
  const point=new T.Vector3()
  const v=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3(),bary=new T.Vector3()
  plain.updateMatrixWorld(true)
  // PlaneGeometry's local grid indices are deterministic. Sample exactly the
  // same triangle diagonal and barycentric interpolation as the GPU.
  // The underlying horizon must also yield to the two low road ends.
  for(let j=0;j<b.count;j++){
    const x=b.getX(j),z=b.getZ(j)
    if((z< -252&&z> -396&&x> -110&&x<175)||(x>96&&x<320&&z> -122&&z<137))
      b.setY(j,Math.min(b.getY(j),-.65))
  }
  plain.geometry.computeVertexNormals()
  const cols=Math.round(Math.sqrt(b.count))
  const dx=b.getX(1)-b.getX(0),dz=b.getZ(cols)-b.getZ(0)
  const low=new T.Color(),tint=new T.Color(),tmp=new T.Color()
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)
    const edge=Math.max(Math.abs(x+95),Math.abs(z-10))
    const ramp=(z< -170&&x> -80)||(x>145&&Math.abs(z)<95)
    const t=T.MathUtils.smoothstep(edge,ramp?343:259,353)
    if(!t)continue
    const px=(x-b.getX(0))/dx,pz=(z-b.getZ(0))/dz
    const j=Math.floor(pz)*cols+Math.floor(px)
    const ids=px%1+pz%1<1?[j,j+cols,j+1]:[j+1,j+cols,j+cols+1]
    v.fromBufferAttribute(b,ids[0]);u.fromBufferAttribute(b,ids[1]);w.fromBufferAttribute(b,ids[2])
    const y=[v.y,u.y,w.y]
    v.y=u.y=w.y=0
    T.Triangle.getBarycoord(point.set(x,0,z),v,u,w,bary)
    const ground=bary.x*y[0]+bary.y*y[1]+bary.z*y[2]
    low.setRGB(0,0,0)
    ids.forEach((k,j)=>low.add(tmp.fromBufferAttribute(c,k).multiplyScalar(bary.getComponent(j))))
    tint.fromBufferAttribute(colors,i).lerp(low,t)
    colors.setXYZ(i,tint.r,tint.g,tint.b)
    p.setY(i,T.MathUtils.lerp(p.getY(i),ground-.14,t))
  }
  g.computeVertexNormals()
}
