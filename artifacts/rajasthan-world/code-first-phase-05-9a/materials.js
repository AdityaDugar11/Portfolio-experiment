import * as T from 'three'
import available from '../code-first-phase-05-8f-9/prefetch.json'

// Existing CC0 scans, in their original F.9 Vite output. Decode only on selection.
export async function materials(signal,marks){
  const start=performance.now(), textures=[], maps={}
  const periods={wall:4.3,ashlar:3,rock:5,soil:10,paving:3.4}
  try{
    await Promise.all(available[2].filter(n=>n.split('-')[0] in periods&&!n.startsWith('soil-arm')).map(async name=>{
      const [k,channel]=name.split('-')
      const response=await fetch('/assets/'+name,{signal})
      if(!response.ok)throw Error('Missing stone scan '+name)
      const bitmap=await createImageBitmap(await response.blob(),{imageOrientation:'flipY',colorSpaceConversion:'none'})
      if(signal.aborted){bitmap.close();signal.throwIfAborted()}
      const t=new T.Texture(bitmap)
      textures.push(t)
      t.name=name
      t.wrapS=t.wrapT=T.RepeatWrapping
      t.repeat.setScalar(1/periods[k])
      t.anisotropy=4
      if(channel==='color')t.colorSpace=T.SRGBColorSpace
      t.needsUpdate=true
      ;(maps[k]??={})[{color:'map',arm:'roughnessMap',normal:'normalMap'}[channel]]=t
    }))
    marks.stoneDecode=performance.now()-start
    const m={}
    for(const [name,key,hex,gain] of [
      ['stone','wall',0xfff1e5,2.6],['rose','ashlar',0xe4ad8a,1.34],['pale','ashlar',0xffefdc,1.55],
      ['trim','ashlar',0xffe2b4,1.67],['roof','wall',0xbda58f,1.5],['dark',null,0x27190f,1],
      ['plaster','ashlar',0xfffbee,1.96],['timbers',null,0x593220,1],['flag',null,0xf26415,1],
      ['paving','paving',0xf1dbc4,1.75],['rock','rock',0xd8d6cd,.85],['soil','soil',0xb6bc7b,1.15],
    ]){
      const mat=m[name]=new T.MeshStandardMaterial({...maps[key],vertexColors:true,side:T.DoubleSide,
        color:new T.Color(hex).multiplyScalar(gain),normalScale:new T.Vector2().setScalar(key==='wall'?.92:.56),roughness:.96})
      mat.name='Mewar '+name
    }
    landscapeSurface(m)
    return {m,dispose(){for(const t of textures){t.image.close();t.dispose()}for(const mat of Object.values(m))mat.dispose()}}
  }catch(e){for(const t of textures){t.image.close();t.dispose()}throw e}
}

// Project steep faces independently of the ground UVs. Use the same rock scan
// at two physical scales to break up long repeated beds on the scarp.
function landscapeSurface(m){
  const vertex='varying vec3 fieldPoint;\n'
  m.soil.onBeforeCompile=s=>{
    s.uniforms.scarp={value:m.rock.map}
    s.vertexShader=vertex+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfieldPoint=position;')
    s.fragmentShader=vertex+'uniform sampler2D scarp;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 p=fieldPoint;
      vec3 n=abs(normalize(cross(dFdx(p),dFdy(p))));
      vec2 cliffUV=vec2(n.x>n.z?p.z:p.x,p.y);
      vec3 strata=texture2D(scarp,cliffUV/vec2(8.6,5.)).rgb*.6+texture2D(scarp,cliffUV/vec2(26.,17.)).rgb*.4;
      float stone=dot(strata,vec3(.29,.59,.12));
      vec3 gravel=texture2D(map,vMapUv).rgb;
      vec3 macro=texture2D(map,mat2(.71,.71,-.71,.71)*p.xz/186.).rgb;
      float luminance=dot(gravel*.68+macro*.32,vec3(.28,.59,.13));
      float edge=smoothstep(.13,.51,1.-n.y+stone*.35);
      vec3 grass=mix(vec3(.092,.073,.037),vec3(.46,.361,.224),luminance);
      vec3 slope=mix(strata,vec3(stone),.69)*.58+vec3(.025,.014,.008);
      diffuseColor.rgb=mix(grass,slope,edge);
    `)
  }
  for(const mat of [m.stone,m.roof,m.rock,m.paving,m.trim,m.pale,m.rose]){
    mat.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float l=dot(diffuseColor.rgb,vec3(.29,.58,.13));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*vec3(1.09,1.,.9),.36);
        diffuseColor.rgb+=vec3(.033,.027,.019)*(1.-smoothstep(.045,.34,l));
      `)
    }
  }
}
