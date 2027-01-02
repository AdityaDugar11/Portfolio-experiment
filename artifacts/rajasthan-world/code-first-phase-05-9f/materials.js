import * as T from 'three'
import { basins } from './layout.js'
import available from '../code-first-phase-05-8f-9/prefetch.json'

// UVs on built surfaces are metres. The ashlar scan has five to six courses.
// Sharing textures between finishes also shares mip chains and decoded bitmaps.
const period = {wall:4.1, ashlar:1.85, rock:6, soil:3.6, paving:2.45}
const finishes = [
  // Finish, shared set, linear multiplier applied to sRGB tint, relief strength.
  ['stone','wall',0xfffbf2,3.15,1.04],
  ['retaining','wall',0xe5e2ce,3.14,1.08],
  ['roof','wall',0xdfc7b5,2.24,.85],
  ['rose','ashlar',0xffc09b,1.27,.85],
  ['pale','ashlar',0xfff2dc,1.4,.81],
  ['temple','ashlar',0xf7dac3,1.28,.94],
  ['trim','ashlar',0xffe9c7,1.59,.75],
  ['carved','ashlar',0xffddad,1.54,.63],
  ['plaster','ashlar',0xfff9ef,1.76,.17],
  ['paving','paving',0xffedd6,1.98,1.32],
  ['path','paving',0xf9dac0,1.96,1.08],
  ['rock','rock',0xffffff,1,1],
  ['soil','soil',0xffffff,1,.69],
  ['dark',null,0x27190f,1,0],
  ['timbers',null,0x593220,1,0],
  ['flag',null,0xf26415,1,0],
  ['dhwaja',null,0xf26415,1,0],
  // Localized Phase 05.9F Maru-Gurjara sandstone materials strictly for Kirti
  // Stambha & adjacent Jain temple. Reuse existing mineral/soil textures (zero
  // extra allocations) with continuous fine stone grain — no brick courses.
  ['jainStone',null,0xdab892,1,0],
  ['jainSculpt',null,0xd7af86,1,0],
  ['jainCarved',null,0xe1bf94,1,0],
  ['jainDeep',null,0xa8835e,1,0],
]

export async function materials(signal,marks){
  const start=performance.now(), textures=[], sets={}, m={}
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    for(const t of textures){t.image.close();t.dispose()}
    for(const mat of Object.values(m))mat.dispose()
  }
  try{
    const files=available[2].filter(n=>n.split('-')[0] in period&&!n.startsWith('soil-arm'))
    await Promise.all(files.map(async name=>{
      const [key,channel]=name.split('-')
      const response=await fetch('/assets/'+name,{signal})
      if(!response.ok)throw Error('Missing stone scan '+name)
      const bitmap=await createImageBitmap(await response.blob(),{imageOrientation:'flipY',colorSpaceConversion:'none'})
      // A sibling can fail while this bitmap is decoding.
      if(disposed||signal.aborted){bitmap.close();signal.throwIfAborted();return}
      const t=new T.Texture(bitmap)
      textures.push(t)
      t.name=name
      t.wrapS=t.wrapT=T.RepeatWrapping
      t.repeat.setScalar(1/period[key])
      t.anisotropy=4
      if(channel==='color')t.colorSpace=T.SRGBColorSpace
      t.needsUpdate=true
      const group=sets[key]??={}
      if(channel==='arm')group.aoMap=group.roughnessMap=t
      else group[channel==='color'?'map':'normalMap']=t
    }))
    signal.throwIfAborted()
    marks.stoneDecode=performance.now()-start
    for(const [name,key,hex,gain,strength] of finishes){
      const mat=m[name]=new T.MeshStandardMaterial({...sets[key],vertexColors:true,side:T.DoubleSide,
        color:new T.Color(hex).multiplyScalar(gain),normalScale:new T.Vector2(strength,strength),
        roughness:.98,aoMapIntensity:key==='wall'?1.05:.85})
      mat.name='Mewar '+name
      if(key==='rock'||key==='soil')geology(mat,sets,key==='rock')
      else if(key)weathered(mat,sets,key,name)
      else if(name.startsWith('jain'))jainSandstone(mat,sets,name)
      if(name==='dhwaja'){
        const wind={uWindTime:{value:0},uWindMotion:{value:1}}
        mat.userData.wind=wind
        mat.customProgramCacheKey=()=>'chittor-e-dhwaja'
        mat.onBeforeCompile=s=>{
          Object.assign(s.uniforms,wind)
          s.vertexShader='uniform float uWindTime, uWindMotion;\n'+s.vertexShader
            .replace('#include <beginnormal_vertex>',`
              #include <beginnormal_vertex>
              float dhwU=uv.x, dhwPh=uv.y;
              float dhwT=uWindTime*uWindMotion;
              float dhwAmp=smoothstep(0.0,0.22,dhwU)*pow(dhwU,1.12);
              float dhwSlope=-4.4*cos(dhwT*2.6+dhwPh-dhwU*4.4)*dhwAmp*0.07;
              objectNormal=normalize(objectNormal+vec3(-0.39*dhwSlope,0.0,0.92*dhwSlope));`)
            .replace('#include <begin_vertex>',`
              #include <begin_vertex>
              float w1=sin(dhwT*2.6+dhwPh-dhwU*4.4);
              float w2=cos(dhwT*4.1+dhwPh*1.7-dhwU*7.1)*0.36;
              float dhwSway=(w1+w2)*dhwAmp*0.135;
              float dhwLift=(sin(dhwT*1.9+dhwPh*0.8-dhwU*3.2)*0.05+0.025*sin(dhwT*0.9+dhwPh))*dhwAmp;
              transformed.x+=-0.39*dhwSway;
              transformed.z+= 0.92*dhwSway;
              transformed.y+= dhwLift;`)
        }
      }
      if(name==='path'){
        mat.customProgramCacheKey=()=> 'chittor-d-valley-paving'
        const applyWeather=mat.onBeforeCompile.bind(mat)
        mat.onBeforeCompile=(shader,renderer)=>{
          applyWeather(shader,renderer)
          shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>', `
            #include <alphatest_fragment>
            if(bedPoint.y < -165.){
              float station=dot(bedPoint.xz-vec2(-586.,181.),normalize(vec2(33.,-11.)));
              vec2 cell=floor(bedPoint.xz*9.);
              float stone=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
              if(stone>smoothstep(1.,19.,station))discard;
            }`)
        }
      }
    }
    marks.materials=Object.fromEntries(finishes.filter(([,key])=>key).map(([name,key])=>{
      const mat=m[name]
      return [name,{period:period[key],normalScale:mat.normalScale.x,
        slots:Object.fromEntries(['map','normalMap','roughnessMap','aoMap'].filter(k=>mat[k]).map(k=>[k,mat[k].name])),
        shader:mat.customProgramCacheKey()}]
    }))
    return {m,dispose}
  }catch(e){dispose();throw e}
}

// Localized fine-grain carved sandstone shader for Kirti Stambha & adjacent Jain
// temple only. Reuses the already-loaded rock mineral texture to avoid brick/ashlar
// course lines across sculptural anatomy and fine Maru-Gurjara carvings.
function jainSandstone(mat,sets,name){
  const isSculpt=name==='jainSculpt', isCarved=name==='jainCarved', isDeep=name==='jainDeep'
  mat.roughness=isSculpt?.76:isCarved?.82:isDeep?.94:.86
  mat.metalness=0
  mat.customProgramCacheKey=()=> 'chittor-f-jain-'+name
  mat.onBeforeCompile=s=>{
    worldPosition(s)
    s.uniforms.jMineral={value:sets.rock.map}
    s.uniforms.jParams={value:new T.Vector4(
      isSculpt?.09:isCarved?.14:isDeep?.08:.17,  // grain contrast
      isSculpt?1.9:isCarved?1.5:1.1,            // mineral scale (metres)
      isSculpt?.06:isCarved?.11:isDeep?.05:.13, // broad warm weathering
      isDeep?.18:isSculpt?.22:.32               // bump strength
    )}
    s.fragmentShader='uniform sampler2D jMineral; uniform vec4 jParams;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 jp=bedPoint;
        vec2 jA=jp.xy*jParams.y+vec2(jp.z*.73,jp.z*.31);
        vec2 jB=vec2(jp.x+jp.z*.65,jp.y*1.2)*.28;
        float g1=texture2D(jMineral,jA).r;
        float g2=texture2D(jMineral,jA*2.7+vec2(.37,.61)).g;
        float broad=texture2D(jMineral,jB).r;
        float bedStrata=sin(jp.y*3.2+broad*3.8)*.5+.5;
        float grain=(g1*.55+g2*.45-.5)*2.;
        // Warm golden-buff / soft ochre sandstone tonal drift (no dark grime streaks).
        vec3 warmShift=mix(vec3(.96,.90,.82),vec3(1.06,1.02,.96),smoothstep(.15,.65,broad));
        float patina=1.+grain*jParams.x+(bedStrata-.5)*jParams.z*.35;
        diffuseColor.rgb*=warmShift*patina;
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        {
          vec3 jU=dFdx(-vViewPosition), jV=dFdy(-vViewPosition);
          vec3 jGu=cross(jV,normal), jGv=cross(normal,jU);
          float jJac=dot(jU,jGu);
          vec3 jBump=dFdx(grain)*jGu+dFdy(grain)*jGv;
          normal=normalize(normal+jParams.w*.008*sign(jJac)*jBump/max(abs(jJac),1e-9));
        }
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+grain*.07-(bedStrata-.5)*.04,.64,.96);
      `)
  }
}

// Keep the field continuous across batches, all world-axis cuts and instances.
function worldPosition(s){
  const varying='varying vec3 bedPoint;\n'
  s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec4 localBed=vec4(position,1.);
    #ifdef USE_INSTANCING
      localBed=instanceMatrix*localBed;
    #endif
    bedPoint=(modelMatrix*localBed).xyz;`)
  s.fragmentShader=varying+s.fragmentShader
}

function weathered(mat,sets,key,name){
  // One program across all dressed surfaces. The mineral field is sampled in
  // metres instead of on each unit separately, including around building corners.
  mat.customProgramCacheKey=()=> 'chittor-b-dressed'
  mat.onBeforeCompile=s=>{
    worldPosition(s)
    s.uniforms.mineral={value:sets.rock.map}
    const {gaumukh,bhim,ratan,padmini}=basins
    s.uniforms.waterLevels={value:new T.Vector4(ratan[4],gaumukh[4],bhim[4],padmini[4])}
    s.uniforms.earth={value:sets.soil.map}
    s.uniforms.finish={value:new T.Vector4(+(key==='wall'),+(name==='carved'),+(name==='plaster'),+(name==='retaining'))}
    s.uniforms.wear={value:name==='path'?.78:name==='paving'?.18:0}
    s.fragmentShader='uniform sampler2D mineral, earth; uniform vec4 finish, waterLevels; uniform float wear;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 tint=texture2D(map,vMapUv).rgb;
        vec2 section=vec2(bedPoint.x+.76*bedPoint.z,bedPoint.y+.19*bedPoint.z);
        float bed=texture2D(mineral,section/vec2(13.,21.)).r;
        float runoff=texture2D(mineral,section/vec2(1.85,6.8)).r;
        float stain=smoothstep(.195,.425,.65*bed+.35*runoff);
        float joints=texture2D(aoMap,vAoMapUv).r;
        // Preserve the bright aggregate in rubble but avoid clipping it to white.
        vec3 masonry=tint/(1.+tint*1.36)*1.26;
        vec3 dressed=max(vec3(.025),tint*1.56-vec3(.157,.119,.084));
        vec3 finishColor=mix(dressed,masonry,finish.x);
        if(wear>0.){
          vec3 grit=texture2D(earth,bedPoint.xz/3.6).rgb;
          finishColor=mix(tint,mix(tint,grit*.87+.025,smoothstep(.085,.31,bed)),wear);
        }
        // Optical limewash obscures course seams except in eroded patches.
        finishColor=mix(finishColor,mix(vec3(.325,.292,.251),tint,.19+.36*stain),finish.z);
        float waterY=bedPoint.z< -600.?waterLevels.x:bedPoint.z<350.?waterLevels.y:
                     bedPoint.z<800.?waterLevels.z:waterLevels.w;
        float damp=(1.-smoothstep(.20,1.65,bedPoint.y-waterY+(runoff-.22)*2.4))*finish.w;
        float weather=mix(.93,1.14,smoothstep(.075,.30,runoff));
        finishColor*=weather*mix(vec3(1.045,1.017,.975),vec3(.65,.67,.65),stain);
        finishColor*=mix(vec3(1.),vec3(.60,.69,.54),damp);
        diffuseColor.rgb*=finishColor*mix(.66,1.02,smoothstep(.38,.99,joints));

        // A low-relief repeating quatrefoil in the selected carved bands only.
        // Band-limiting removes tiny cuts when their pitch falls below 5 pixels.
        vec2 pitch=vMapUv*10.;
        vec2 cell=fract(pitch)-.5;
        float detail=finish.y*(1.-smoothstep(.07,.21,length(fwidth(pitch))));
        vec2 lobes=abs(cell);
        float petal=length(vec2(max(lobes.x,lobes.y)-.214,min(lobes.x,lobes.y)*1.26));
        float cut=1.-smoothstep(.021,.063,abs(petal-.133));
        float rim=1.-smoothstep(.014,.045,abs(length(cell)-.421));
        float carving=detail*(cut+.74*rim);
        diffuseColor.rgb*=1.-.35*carving;
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        if(finish.y>.5){
          vec3 axisU=dFdx(-vViewPosition),axisV=dFdy(-vViewPosition);
          vec3 gu=cross(axisV,normal),gv=cross(normal,axisU);
          float jacobian=dot(axisU,gu);
          vec3 incisions=dFdx(carving)*gu+dFdy(carving)*gv;
          normal=normalize(normal+.005*sign(jacobian)*incisions/max(abs(jacobian),1e-9));
        }
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.055*stain-.19*damp,.55,.97);
      `)
  }
}

function geology(mat,sets,rockOnly){
  mat.customProgramCacheKey=()=> 'chittor-b-strata'
  mat.onBeforeCompile=s=>{
    worldPosition(s)
    s.uniforms.bedColor={value:sets.rock.map}
    s.uniforms.bedNormal={value:sets.rock.normalMap}
    s.uniforms.bedArm={value:sets.rock.roughnessMap}
    s.uniforms.loam={value:sets.soil.map}
    s.uniforms.soilNormal={value:sets.soil.normalMap}
    s.uniforms.rockOnly={value:+rockOnly}
    s.fragmentShader=`
      uniform sampler2D bedColor,bedNormal,bedArm,loam,soilNormal;
      uniform float rockOnly;
    `+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 p=bedPoint;
        vec3 axis=abs(normalize(cross(dFdx(p),dFdy(p))));
        vec3 weight=pow(axis,vec3(4.));
        weight/=max(dot(weight,vec3(1.)),.001);
        // Bed dip varies over tens of metres. The same projection is used for
        // albedo, cavity, roughness and normal samples on all three axes.
        vec2 field=mat2(.8,.6,-.6,.8)*p.xz;
        float deposit=texture2D(bedColor,field/127.).r;
        float breakUp=texture2D(loam,field/32.).r;
        float bedY=p.y+.037*p.x+.023*p.z+1.45*deposit+.21*breakUp;
        vec2 uvX=vec2(p.z/7.7,bedY/3.9),uvY=p.xz/6.,uvZ=vec2(p.x/7.7,bedY/3.9);
        vec3 stone=texture2D(bedColor,uvX).rgb*weight.x+
                   texture2D(bedColor,uvY).rgb*weight.y+texture2D(bedColor,uvZ).rgb*weight.z;
        vec2 arm=texture2D(bedArm,uvX).rg*weight.x+
                 texture2D(bedArm,uvY).rg*weight.y+texture2D(bedArm,uvZ).rg*weight.z;
        float strata=texture2D(bedColor,vec2((p.x+p.z)/23.,bedY/1.85)).r;
        float exposure=smoothstep(.075,.42,1.-axis.y+.42*(deposit-.22)+.19*(breakUp-.15));
        float rock=max(rockOnly,exposure);
        float joints=smoothstep(.09,.23,strata);
        vec3 cliff=stone*vec3(1.01,.94,.88)*(.58+.38*joints+.21*deposit);
        // Iron-rich bands vary with bedding stand-off and the existing scan.
        float fracture=texture2D(loam,field/53.+vec2(.31,.17)).r;
        float seam=.5+.5*sin(bedY*.94+deposit*8.7+breakUp*4.1+strata*3.2);
        float outcrop=smoothstep(.09,.36,fracture)*smoothstep(.1,.5,exposure);
        cliff*=mix(vec3(.98,.95,.90),vec3(.80,.76,.71),outcrop*smoothstep(.61,.95,seam));
        cliff=mix(cliff,vec3(.13,.074,.04),.076);
        vec2 patchUv=field/3.6;
        vec3 grit=texture2D(loam,patchUv).rgb;
        float cover=smoothstep(-.09,.58,(vColor.g-vColor.r)/max(vColor.g,.12)
                    +1.36*(deposit-.21)+.81*(breakUp-.17));
        vec3 earth=grit*vec3(.78,.74,.65)+vec3(.034,.022,.014);
        vec3 grass=mix(vec3(.057,.081,.027),vec3(.197,.181,.061),
                       smoothstep(.08,.37,breakUp))*(.70+min(grit.r,.7)*1.56);
        vec3 surface=mix(earth,grass,cover);
        surface*=clamp(vColor.g*.95,.48,1.12)*(.69+deposit);
        diffuseColor.rgb=mix(surface,cliff*mix(vec3(1.),vColor.rgb,rockOnly),rock);
      `)
      .replace('#include <color_fragment>','')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.91,arm.g,rock);')
      .replace('#include <normal_fragment_maps>',`
        vec2 nx=texture2D(bedNormal,uvX).xy*2.-1.;
        vec2 ny=texture2D(bedNormal,uvY).xy*2.-1.;
        vec2 nz=texture2D(bedNormal,uvZ).xy*2.-1.;
        vec3 relief=weight.x*vec3(0.,nx.y,nx.x)+weight.y*vec3(ny.x,0.,ny.y)+weight.z*vec3(nz,0.);
        vec2 soilN=texture2D(soilNormal,patchUv).xy*2.-1.;
        vec2 fieldN=mat2(.8,-.6,.6,.8)*soilN;
        vec3 grad=mat3(viewMatrix)*mix(.61*vec3(fieldN.x,0.,fieldN.y),relief,rock);
        normal=normalize(normal+grad-dot(grad,normal)*normal);
      `)
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=mix(1.,arm.r,rock);')
  }
}
