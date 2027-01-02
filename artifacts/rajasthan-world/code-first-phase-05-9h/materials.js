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
  // Localized Phase 05.9H Maru-Gurjara carved sandstone materials strictly for
  // Kirti Stambha & adjacent Digambara Jain temple. Reuse already-loaded real
  // ashlar (Old Sandstone 02) + rock/soil PBR maps via smooth triplanar world
  // projection (zero extra VRAM allocations; harmonizes stone grain with Chittorgarh).
  ['jainStone',null,0xc8a472,1.06,0],
  ['jainWall',null,0xd2b388,1.08,0],
  ['jainCarved',null,0xd9c29e,1.08,0],
  ['jainSculpt',null,0xbca68a,1.10,0],
  ['jainAttendant',null,0xcdb99b,1.08,0],
  ['jainDeep',null,0x4c392b,1.12,0],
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

// Localized triplanar PBR carved sandstone shader strictly for Kirti Stambha &
// adjacent Digambara Jain temple. Reuses the already-loaded scanned rock and soil
// color/normal/ARM maps (zero extra texture memory, zero effect on approved
// Chittorgarh architecture). Fixes 05.9F's flat-beige plastic regression caused
// by missing PBR maps, sRGB-linear mean mismatch, and invisible 0.002 bump.
function jainSandstone(mat,sets,name){
  const isSculpt=name==='jainSculpt'
  const isAtt=name==='jainAttendant'
  const isCarved=name==='jainCarved'
  const isWall=name==='jainWall'
  const isDeep=name==='jainDeep'
  mat.roughness=isSculpt?.88:isAtt?.88:isCarved?.89:isDeep?.97:.91
  mat.metalness=0
  mat.customProgramCacheKey=()=> 'chittor-h-jain-'+name
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 jBedPt;\nvarying vec3 jWNorm;\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        vec3 jLocalN=objectNormal;
        #ifdef USE_INSTANCING
          jLocalN=mat3(instanceMatrix)*jLocalN;
        #endif
        jWNorm=normalize(mat3(modelMatrix)*jLocalN);`)
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec4 jLocalP=vec4(position,1.);
        #ifdef USE_INSTANCING
          jLocalP=instanceMatrix*jLocalP;
        #endif
        jBedPt=(modelMatrix*jLocalP).xyz;`)
    s.uniforms.jAshlarColor={value:sets.ashlar.map}
    s.uniforms.jAshlarNormal={value:sets.ashlar.normalMap}
    s.uniforms.jAshlarArm={value:sets.ashlar.roughnessMap}
    s.uniforms.jRockColor={value:sets.rock.map}
    s.uniforms.jRockNormal={value:sets.rock.normalMap}
    s.uniforms.jRockArm={value:sets.rock.roughnessMap}
    s.uniforms.jSoilColor={value:sets.soil.map}
    s.uniforms.jSoilNormal={value:sets.soil.normalMap}
    // x = fine tile (m), y = normal strength, z = weather/stain contrast, w = ashlar course flag
    s.uniforms.jParams={value:new T.Vector4(
      isSculpt?0.52:isAtt?0.58:isCarved?1.05:isDeep?1.25:isWall?1.65:1.35,
      isSculpt?0.23:isAtt?0.24:isCarved?0.34:isDeep?0.18:isWall?0.42:0.32,
      isSculpt?0.18:isAtt?0.18:isCarved?0.25:isDeep?0.15:isWall?0.34:0.28,
      isWall?1.0:0.0
    )}
    s.uniforms.jSculpt={value:(isSculpt||isAtt)?1.0:0.0}
    s.fragmentShader=`
      varying vec3 jBedPt;
      varying vec3 jWNorm;
      uniform sampler2D jAshlarColor, jAshlarNormal, jAshlarArm;
      uniform sampler2D jRockColor, jRockNormal, jRockArm, jSoilColor, jSoilNormal;
      uniform vec4 jParams;
      uniform float jSculpt;
    `+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 jp=jBedPt;
        vec3 jN=normalize(jWNorm);
        vec3 jW=pow(abs(jN),vec3(4.));
        jW/=max(dot(jW,vec3(1.)),1e-4);

        // World-space triplanar coordinates at authentic carved-sandstone scale
        float jTile=jParams.x;
        vec2 jUvX=vec2(jp.z,jp.y)/jTile;
        vec2 jUvY=jp.xz/jTile;
        vec2 jUvZ=vec2(jp.x,jp.y)/jTile;
        // Fine mineral tooth layer (sandstone pore frequency matching Chittorgarh)
        float jFine=jTile*mix(0.30,0.24,jSculpt);
        vec2 jFx=vec2(jp.z,jp.y)/jFine+vec2(.31,.17);
        vec2 jFy=jp.xz/jFine+vec2(.19,.43);
        vec2 jFz=vec2(jp.x,jp.y)/jFine+vec2(.53,.27);

        // Shared Old Sandstone 02 (ashlar) sample for wall masonry & fine mineral speckle
        vec3 aCol=texture2D(jAshlarColor,jUvX).rgb*jW.x
                 +texture2D(jAshlarColor,jUvY).rgb*jW.y
                 +texture2D(jAshlarColor,jUvZ).rgb*jW.z;
        vec3 aFine=texture2D(jAshlarColor,jFx*1.7+vec2(.27,.61)).rgb*jW.x
                  +texture2D(jAshlarColor,jFy*1.7+vec2(.41,.19)).rgb*jW.y
                  +texture2D(jAshlarColor,jFz*1.7+vec2(.13,.53)).rgb*jW.z;
        vec2 aArm=texture2D(jAshlarArm,jUvX).rg*jW.x
                 +texture2D(jAshlarArm,jUvY).rg*jW.y
                 +texture2D(jAshlarArm,jUvZ).rg*jW.z;

        // Linear-space sample of scanned rock & soil color (normalize around rock mean ~0.162)
        vec3 rCol=texture2D(jRockColor,jUvX).rgb*jW.x
                 +texture2D(jRockColor,jUvY).rgb*jW.y
                 +texture2D(jRockColor,jUvZ).rgb*jW.z;
        vec3 rFine=texture2D(jRockColor,jFx).rgb*jW.x
                  +texture2D(jRockColor,jFy).rgb*jW.y
                  +texture2D(jRockColor,jFz).rgb*jW.z;
        vec3 sFine=texture2D(jSoilColor,jFx*1.2).rgb*jW.x
                  +texture2D(jSoilColor,jFy*1.2).rgb*jW.y
                  +texture2D(jSoilColor,jFz*1.2).rgb*jW.z;
        vec2 jArm=texture2D(jRockArm,jUvX).rg*jW.x
                 +texture2D(jRockArm,jUvY).rg*jW.y
                 +texture2D(jRockArm,jUvZ).rg*jW.z;
        vec2 jArmF=texture2D(jRockArm,jFx).rg*jW.x
                  +texture2D(jRockArm,jFy).rg*jW.y
                  +texture2D(jRockArm,jFz).rg*jW.z;
        float jCavity=clamp(mix(jArm.r,jArmF.r,.50),0.62,1.0);
        float jAshlarJoint=jParams.w>.5?mix(.70,1.03,smoothstep(.36,.98,aArm.r)):1.;
        float jRoughTex=mix(mix(jArm.g,jArmF.g,.55),aArm.g,jParams.w*.45);

        // Broad multi-metre natural weathering field matching weathered() strata
        vec2 bedSec=vec2(jp.x+.76*jp.z,jp.y+.19*jp.z);
        float jMacro=texture2D(jRockColor,bedSec/vec2(13.,21.)).r;
        float jRunoff=texture2D(jRockColor,bedSec/vec2(1.85,6.8)).r;
        float jMacroN=smoothstep(.10,.36,jMacro);
        float jRunoffN=smoothstep(.08,.33,jRunoff);
        float jStrata=sin(jp.y*7.4+jMacro*6.0+jRunoff*2.0)*.5+.5;

        // Fine calibrated sandstone grain (authentic tooth on sculptures + reliefs)
        float rLum=dot(rCol,vec3(.34,.46,.20))/.162;
        float fLum=dot(rFine,vec3(.34,.46,.20))/.162;
        float sLum=dot(sFine,vec3(.34,.46,.20))/.125;
        float aLum=dot(aFine,vec3(.34,.46,.20))/.38;
        float rawVar=mix(rLum,fLum,mix(.52,.78,jSculpt))*.48+sLum*.30+aLum*.22;
        float stoneVar=clamp(mix(1.0,rawVar,mix(.48,.30,jSculpt)),mix(.74,.84,jSculpt),mix(1.20,1.14,jSculpt));

        // Warm weathered Chittorgarh sandstone drift: aged buff-ivory <-> warm ochre patina
        vec3 warmTone=mix(vec3(1.03,.99,.92),vec3(.88,.80,.69),jRunoffN*jParams.z);
        warmTone=mix(warmTone,vec3(1.04,1.01,.96),jMacroN*mix(.30,.16,jSculpt));
        // Subtle horizontal sedimentary bedding bands
        float bedMod=mix(1.-.08*jParams.z,1.+.06*jParams.z,jStrata);
        // Gentle rain-wash / overhang shading without crushing carved niches to black
        float underShade=mix(mix(.72,.80,jSculpt),1.,smoothstep(-.62,.22,jN.y));
        float topDust=smoothstep(.60,.96,jN.y);
        warmTone=mix(warmTone,vec3(1.02,.98,.90),topDust*.05);
        // Subtle damp-earth base weathering near courtyard slab (y ~ 0.2..2.3m)
        float baseAge=(1.-smoothstep(.35,2.30,jp.y+(jRunoffN-.5)*.9))*jParams.z*.38;
        warmTone*=mix(vec3(1.),vec3(.80,.72,.61),baseAge);

        // Old Sandstone 02 block variation on walls & plinths for Chittorgarh harmony
        vec3 ashlarMod=vec3(1.);
        if(jParams.w>.5){
          vec3 dressedA=max(vec3(.025),aCol*1.56-vec3(.157,.119,.084));
          ashlarMod=clamp(mix(vec3(1.),dressedA/.44,.52),.76,1.22);
        }

        // Subtle calibrated mineral tint (aligned with Chittorgarh sandstone)
        vec3 rockTint=clamp(mix(vec3(1.),rCol/vec3(.226,.141,.079),mix(.10,.05,jSculpt)),.88,1.12);
        diffuseColor.rgb*=ashlarMod*rockTint*warmTone*stoneVar*bedMod*underShade*jAshlarJoint*mix(mix(.74,.84,jSculpt),1.03,smoothstep(.62,.99,jCavity));
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        {
          vec2 nRx=texture2D(jRockNormal,jUvX).xy*2.-1.;
          vec2 nRy=texture2D(jRockNormal,jUvY).xy*2.-1.;
          vec2 nRz=texture2D(jRockNormal,jUvZ).xy*2.-1.;
          vec2 nAx=texture2D(jAshlarNormal,jParams.w>.5?jUvX:jFx*1.7).xy*2.-1.;
          vec2 nAy=texture2D(jAshlarNormal,jParams.w>.5?jUvY:jFy*1.7).xy*2.-1.;
          vec2 nAz=texture2D(jAshlarNormal,jParams.w>.5?jUvZ:jFz*1.7).xy*2.-1.;
          vec2 nFx=texture2D(jSoilNormal,jFx).xy*2.-1.;
          vec2 nFy=texture2D(jSoilNormal,jFy).xy*2.-1.;
          vec2 nFz=texture2D(jSoilNormal,jFz).xy*2.-1.;
          float nMix=mix(.46,.72,jSculpt);
          float aW=jParams.w>.5?.48:.24;
          vec2 nx=mix(mix(nRx,nFx,nMix),nAx,aW);
          vec2 ny=mix(mix(nRy,nFy,nMix),nAy,aW);
          vec2 nz=mix(mix(nRz,nFz,nMix),nAz,aW);
          vec3 wGrad=jW.x*vec3(0.,nx.y,nx.x)+jW.y*vec3(ny.x,0.,ny.y)+jW.z*vec3(nz,0.);
          vec3 vGrad=mat3(viewMatrix)*(wGrad*jParams.y);
          normal=normalize(normal+vGrad-dot(vGrad,normal)*normal);
        }
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        // Fine sandstone mineral tooth breakup (no glossy plastic, no wet blotches)
        roughnessFactor=clamp(roughnessFactor*.88+(jRoughTex-.78)*mix(1.0,.62,jSculpt)+(1.-stoneVar)*.18+(1.-jCavity)*.20,.74,.98);
      `)
      .replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        reflectedLight.indirectDiffuse*=jAshlarJoint*mix(mix(.70,.80,jSculpt),1.0,smoothstep(.62,.99,jCavity));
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
