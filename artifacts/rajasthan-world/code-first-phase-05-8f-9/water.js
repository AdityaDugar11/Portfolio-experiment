import * as T from 'three'

// RJW1 stores seven lake meshes, followed by five connected strips of
// five-vertex profiles. Read connectivity from the index, never bridge a gap.
function channels(g) {
  const {depth:d,position:p}=g.attributes,ix=g.index.array
  const first=d.array.findIndex(v=>Math.abs(v-.72)<1e-5)-2
  const cut=ix.findIndex(i=>i>=first),links=new Set()
  if(first<0||cut<0||cut%3)throw Error('Invalid water cache')
  for(let i=cut;i<ix.length;i+=3)links.add(Math.min(ix[i],ix[i+1],ix[i+2]))
  const runs=[]
  for(let i=first;i<p.count;i+=5){
    if(Math.abs(d.getX(i+2)-.72)>1e-5)throw Error('Invalid river row')
    if(i===first||!links.has(i-5))runs.push([])
    const x=p.getX(i+2),z=p.getZ(i+2)
    const width=Math.hypot(x-p.getX(i),z-p.getZ(i))
    runs.at(-1).push({x,z,width})
  }
  if(runs.length!==5)throw Error('River connectivity changed')
  g.setDrawRange(0,cut)
  return runs
}

// A filtered field on the final triangles, shared by the two coordinate systems.
// A river becomes a narrow damp bank at a digitised source, with no extension.
function floodplain(runs){
  const n=2048, data=new Uint8Array(n*n), origin=[-55,46],scale=n/346
  const cells=new Map(),key=(x,z)=>Math.floor(x/6)*1000+Math.floor(z/6)
  const distance=(s,x,z)=>{
    const u=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)/s.l2))
    return Math.hypot(x-s.x-s.dx*u,z-s.z-s.dz*u)/(s.width+s.dw*u)
  }
  for(const [r,line] of runs.entries()){
    const widths=line.map(({width},i)=>width*(.80+.09*Math.sin(i*.31)+.05*Math.cos(i*.87))*
      (r===1?.12+.88*T.MathUtils.smoothstep(i,0,5):1))
    for(let i=1;i<line.length;i++){
      const {x,z}=line[i-1],dx=line[i].x-x,dz=line[i].z-z
      const s={x,z,dx,dz,l2:dx*dx+dz*dz,width:widths[i-1],dw:widths[i]-widths[i-1]}
      if(!s.l2)continue
      const k=key(x,z)
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(s)
      const X=(x-origin[0])*scale,Z=(z-origin[1])*scale
      const reach=Math.ceil((Math.sqrt(s.l2)+1.5)*scale)
      for(let b=Math.max(0,Math.floor(Z)-reach);b<=Math.min(n-1,Z+reach);b++)
        for(let a=Math.max(0,Math.floor(X)-reach);a<=Math.min(n-1,X+reach);a++){
          const d=distance(s,origin[0]+(a+.5)/scale,origin[1]+(b+.5)/scale)
          if(d<2)data[b*n+a]=Math.max(data[b*n+a],Math.round(255*(1-.5*d)))
        }
    }
  }
  const texture=new T.DataTexture(data,n,n,T.RedFormat)
  texture.generateMipmaps=true
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  function bank(x,z){
    const k=key(x,z)
    let d=Infinity
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      const rows=cells.get(k+1000*a+b)
      if(rows)for(const s of rows)d=Math.min(d,(distance(s,x,z)-1)*s.width)
    }
    return d
  }
  return {texture,bank}
}

function applyChannel(material,texture,transform,regional){
  const old=material.onBeforeCompile, key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-river9'+regional
  material.onBeforeCompile=function(shader,renderer){
    old.call(this,shader,renderer)
    shader.uniforms.drainage={value:texture}
    shader.uniforms.fieldFrame={value:transform}
    shader.vertexShader='varying vec2 riverPoint;uniform vec3 fieldFrame;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n riverPoint=position.xz*fieldFrame.z+fieldFrame.xy;')
    shader.fragmentShader='varying vec2 riverPoint;uniform sampler2D drainage;\n'+shader.fragmentShader
      .replace('#include <metalnessmap_fragment>',`
      vec2 riverUV=(riverPoint-vec2(-55.,46.))/346.;
      float wet=texture2D(drainage,clamp(riverUV,0.,1.)).r;
      float wave=sin(riverPoint.x*37.+sin(riverPoint.y*15.))*cos(riverPoint.y*21.+riverPoint.x*13.);
      float fringe=smoothstep(.025,.45,wet);
      float core=smoothstep(.35,.61,wet+.016*wave);
      // Suppress specular water on steep, unresolved terrain. Leave damp
      // gravel along the same line where the relief cannot support a pool.
      vec3 slopeN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)))*mat3(viewMatrix);
      float pool=smoothstep(.72,.986,abs(slopeN.y));
      core*=pool;
      fringe*=.44+.56*pool;
      vec3 bankColor=mix(diffuseColor.rgb,vec3(.125,.101,.052),.67);
      vec3 stream=mix(vec3(.115,.139,.088),vec3(.048,.098,.081),smoothstep(.38,.93,wet));
      diffuseColor.rgb=mix(mix(diffuseColor.rgb,bankColor,fringe),stream*(1.+.035*wave),core);
      roughnessFactor=mix(roughnessFactor,.54,core);
      #include <metalnessmap_fragment>`)
  }
}

export function installRivers({scene,surface,streams,resources}){
  const runs=channels(streams.geometry),field=floodplain(runs)
  const roof=scene.children.find(o=>o.geometry?.attributes.siteBlend)
  resources.add(field.texture)
  surface.drainage=field.texture
  applyChannel(roof.material,field.texture,new T.Vector3(0,0,1),true)
  surface.audit.channels=runs.map(line=>({rows:line.length,start:line[0],end:line.at(-1)}))
  const original=streams.material.onBeforeCompile
  streams.material.onBeforeCompile=function(shader,r){
    original.call(this,shader,r)
    shader.uniforms.shallowWater.value.setHex(0x8f9069)
    shader.uniforms.deepWater.value.setHex(0x526d61)
  }
  streams.material.roughness=.59
  scene.add(streams)
  return field.bank
}

export function installChannel(map,model,rig){
  const {x,z}=model.position,s=model.scale.x
  applyChannel(rig.ground.material,map.surface.drainage,new T.Vector3(x,z,s),false)
  const mat=new T.Matrix4()
  rig.scene.traverse(o=>{
    if(!o.isInstancedMesh)return
    let kept=0
    for(let j=0;j<o.count;j++){
      o.getMatrixAt(j,mat)
      if(map.surface.channelDistance(x+s*mat.elements[12],z+s*mat.elements[14])<.18)continue
      o.setMatrixAt(kept,mat)
      if(o.instanceColor)o.instanceColor.copyAt(kept,o.instanceColor,j)
      kept++
    }
    o.count=kept
    o.computeBoundingSphere()
  })
}

// Retain F.4's island cut-out, depth field, absorption and three slope bands.
// Bound the reflected scene by projected need. The high view uses only skylight.
export function installLake(a){
  const w=a.water,m=w.material,rt=w.getRenderTarget()
  rt.samples=0
  rt.setSize(innerWidth<760?288:448,innerWidth<760?216:336)
  const uniform=m.uniforms.mirrorWeight={value:0}
  function edit(from,to){
    if(!m.fragmentShader.includes(from))throw Error('Maota shader changed: '+from)
    m.fragmentShader=m.fragmentShader.replace(from,to)
  }
  edit('uniform float seconds;', 'uniform float seconds, mirrorWeight;')
  edit('vec2(.093,.136)','vec2(.121,.157)')
  edit('mix(.37,1.,sheltered)','mix(.68,1.,sheltered)')
  edit('mix(.061,.19,1.-nv)','mix(.042,.138,1.-nv)')
  edit('vec3 reflected=texture2D(tDiffuse,refUV).rgb;',`
    vec3 reflected=vec3(0.);
    if(mirrorWeight>0.){
      vec2 blur=vec2(.0017,.0043)*(.52+wind*.6);
      reflected=.36*texture2D(tDiffuse,refUV).rgb
        +.16*(texture2D(tDiffuse,refUV+blur).rgb+texture2D(tDiffuse,refUV-blur).rgb
        +texture2D(tDiffuse,refUV+vec2(-blur.x,blur.y)).rgb+texture2D(tDiffuse,refUV+vec2(blur.x,-blur.y)).rgb);
    }`)
  edit('reflected=mix(sky,reflected,.88);','reflected=mix(sky*.72,reflected,.65*mirrorWeight);')
  edit('clamp(F+.024*wind,0.,.96)','clamp(.65*F+.019*wind,0.,.42)')
  edit('solarColor*gleam*.26','solarColor*gleam*.11')
  const render=w.onBeforeRender
  let last=-Infinity, timer=0,disposed=false
  w.onBeforeRender=function(...args){
    const camera=args[2],time=performance.now()
    uniform.value=1-T.MathUtils.smoothstep(camera.position.y,47,110)
    if(uniform.value===0||disposed)return
    if(time-last<65){
      if(!timer)timer=setTimeout(()=>{timer=0;if(!disposed&&window.atlas?.detail===a&&atlas.level===0&&!atlas.paused)atlas.draw()},68-(time-last))
      return
    }
    last=time
    render.apply(this,args)
  }
  const dispose=a.dispose
  a.dispose=()=>{disposed=true;clearTimeout(timer);dispose()}
}
