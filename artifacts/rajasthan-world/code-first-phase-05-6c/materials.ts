import { MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector2, type Texture } from 'three';
import { makeMaterials as archived } from '../code-first-phase-05-6b/materials';

export type Materials=ReturnType<typeof archived>;
export type Variant='baseline'|'candidate'|'refined';
type Scan={map:Texture;normalMap:Texture;roughnessMap:Texture};
const files=import.meta.glob('./textures/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;

export const wallPeriod=(variant:Variant)=>variant==='candidate'?2:4.72;

export function materialTextures(materials:Materials){
  return new Set(Object.values(materials).flatMap(mat=>
    [mat.map,mat.normalMap,mat.roughnessMap,mat.aoMap,mat.bumpMap].filter((t):t is Texture=>t!==null)));
}

const varying=/* glsl */`
varying vec3 vSurface;
varying vec3 vCraft;
`;
const variation=/* glsl */`
float scanHash(vec2 p){
  return fract(sin(dot(p,vec2(92.71,142.17)))*14758.115);
}
float scanNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(scanHash(i),scanHash(i+vec2(1,0)),f.x),
      mix(scanHash(i+vec2(0,1)),scanHash(i+vec2(1,1)),f.x),f.y);
}
`;
const locate=/* glsl */`
vCraft=position;
vec4 surfacePosition=vec4(position,1.0);
#ifdef USE_INSTANCING
  surfacePosition=instanceMatrix*surfacePosition;
#endif
vSurface=(modelMatrix*surfacePosition).xyz;
`;

function weather(material:MeshStandardMaterial,kind:'wall'|'lime'|'ashlar'|'wood'|'paving',amount:number){
  material.customProgramCacheKey=()=> '056c-photographic-weather-'+kind;
  material.onBeforeCompile=shader=>{
    shader.uniforms.surfaceWeather={value:amount};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\n'+varying)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+locate);
    const term=kind==='wood' ? /* glsl */`
      float dryGrain=scanNoise(vec2(vCraft.x*5.0,vCraft.y*0.23));
      diffuseColor.rgb*=1.15+(dryGrain-0.5)*surfaceWeather;
      diffuseColor.rgb+=vec3(.011,.008,.005);
    ` : /* glsl */`
      vec2 exposed=vec2(vSurface.x+vSurface.z*0.762,vSurface.y);
      float seep=scanNoise(exposed*vec2(0.432,0.105));
      float mineral=scanNoise(exposed*0.139+vec2(10.6,17.4));
      float veil=smoothstep(0.23,0.85,seep*0.62+mineral*0.38);
      diffuseColor.rgb*=mix(vec3(1.12,1.105,1.06),vec3(.63,.65,.65),veil*surfaceWeather);
      ${kind==='wall'?`
        float mineralGray=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(mineralGray),surfaceWeather*.25);
        float bedding=smoothstep(.048,.206,mineralGray);
        diffuseColor.rgb=diffuseColor.rgb*(1.0+surfaceWeather*.73)+vec3(.025,.024,.022)*surfaceWeather;
        diffuseColor.rgb+=vec3(.077,.074,.065)*bedding*surfaceWeather;
      `:kind==='paving'?`diffuseColor.rgb=diffuseColor.rgb*(1.0+surfaceWeather*.48)+vec3(.037,.032,.026)*surfaceWeather;`:''}
    `;
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\n'+varying+variation+'uniform float surfaceWeather;')
      .replace('#include <color_fragment>','#include <color_fragment>\n'+term);
  };
  return material;
}

function groundMaterial(rock:Scan,soil:Scan,bedrock:boolean){
  const material=new MeshStandardMaterial({map:rock.map,normalMap:rock.normalMap,roughnessMap:rock.roughnessMap,roughness:.98,
    vertexColors:true,color:bedrock?0xe2dccf:0xf6f3e9,normalScale:new Vector2(.68,.68)});
  material.customProgramCacheKey=()=> '056c-ground-projection-'+(bedrock?'rock':'mixed');
  material.onBeforeCompile=shader=>{
    shader.uniforms.soilColor={value:soil.map};
    shader.uniforms.soilNormal={value:soil.normalMap};
    shader.uniforms.soilRough={value:soil.roughnessMap};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\n'+varying)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+locate);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        ${varying}
        ${variation}
        uniform sampler2D soilColor;
        uniform sampler2D soilNormal;
        uniform sampler2D soilRough;
        vec3 weightsFor(vec3 n){
          vec3 a=pow(abs(n),vec3(5.0));
          return a/max(dot(a,vec3(1.0)),0.00001);
        }
        vec3 faceNormal(){return normalize(cross(dFdx(vSurface),dFdy(vSurface)));}
        vec3 triplanar(sampler2D t,vec3 p,vec3 w){
          return texture2D(t,p.zy).rgb*w.x + texture2D(t,p.xz).rgb*w.y + texture2D(t,p.xy).rgb*w.z;
        }
        mat3 getTangentFrame(vec3 eye_pos,vec3 surf_norm,vec2 uv);
        vec3 relief(vec2 uv,vec3 n,vec3 bump){
          mat3 tangents=getTangentFrame(-vViewPosition,n,uv);
          return tangents[0]*bump.x + tangents[1]*bump.y;
        }
      `)
      .replace('#include <map_fragment>',`
        vec3 nWorld=faceNormal();
        vec3 rockUV=vSurface/2.7;
        vec2 dirtUV=vSurface.xz/2.15;
        vec3 projection=weightsFor(nWorld);
        float heightExposure = smoothstep(48.0,140.0,vSurface.y)*0.095;
        float mineralPatch=scanNoise(vSurface.xz*0.115);
        float rockCover=${bedrock?'1.0': 'smoothstep(0.24,0.79,1.0-abs(nWorld.y)+mineralPatch*0.27+heightExposure)'};
        vec3 rockAlbedo=triplanar(map,rockUV,projection);
        vec3 soilAlbedo=texture2D(soilColor,dirtUV).rgb;
        vec3 soilRock=mix(soilAlbedo,rockAlbedo,rockCover);
        float mineralLum=dot(soilRock,vec3(.2126,.7152,.0722));
        float rockLum=dot(rockAlbedo,vec3(.2126,.7152,.0722));
        diffuseColor.rgb *= ${bedrock?'mix(vec3(rockLum),rockAlbedo,.65)':'mix(vec3(.88), min(vec3(1.31),mix(vec3(mineralLum),soilRock,.21)*3.16),.61)'};
      `)
      .replace('#include <normal_fragment_maps>',`
        vec3 nx=texture2D(normalMap,rockUV.zy).xyz*2.0-1.0;
        vec3 ny=texture2D(normalMap,rockUV.xz).xyz*2.0-1.0;
        vec3 nz=texture2D(normalMap,rockUV.xy).xyz*2.0-1.0;
        vec3 ns=texture2D(soilNormal,dirtUV).xyz*2.0-1.0;
        vec3 rockDetail=relief(rockUV.zy,normal,nx)*projection.x
                      + relief(rockUV.xz,normal,ny)*projection.y
                      + relief(rockUV.xy,normal,nz)*projection.z;
        vec3 groundDetail=mix(relief(dirtUV,normal,ns),rockDetail,rockCover);
        float fineDetail=1.0-smoothstep(1.35,5.8,length(fwidth(vSurface)));
        normal=normalize(normal+groundDetail*normalScale.x*fineDetail*${bedrock?'1.0':'0.52'});
      `)
      .replace('#include <roughnessmap_fragment>',`
        float scanRough=mix(texture2D(soilRough,dirtUV).g,triplanar(roughnessMap,rockUV,projection).g,rockCover);
        float roughnessFactor=mix(${bedrock?'0.66':'0.90'},roughness,scanRough);
      `);
  };
  return material;
}

export async function makeMaterials(variant:Variant,maxAnisotropy:number){
  if(variant==='baseline'){
    const start=performance.now(), materials=archived();
    return {materials,loadMs:0,generationMs:performance.now()-start};
  }
  const start=performance.now(),loader=new TextureLoader(), loaded=new Set<Texture>();
  async function scan(name:string,x:number,y=x):Promise<Scan>{
    const maps=await Promise.allSettled(['color','normal','arm'].map(async channel=>{
      const path='./textures/'+name+'-'+channel+'.webp';
      const texture=await loader.loadAsync(files[path]);
      loaded.add(texture);
      texture.name=name+'/'+channel;
      if(channel==='color')texture.colorSpace=SRGBColorSpace;
      texture.wrapS=texture.wrapT=RepeatWrapping;
      texture.anisotropy=Math.min(8,maxAnisotropy);
      texture.repeat.set(6/x,6/y);
      return texture;
    }));
    const failure=maps.find(result=>result.status==='rejected');
    if(failure?.status==='rejected')throw new Error('Failed to load '+name,{cause:failure.reason});
    const [map,normalMap,roughnessMap]=maps.map(result=>(result as PromiseFulfilledResult<Texture>).value);
    return {map,normalMap,roughnessMap};
  }
  const result=await Promise.allSettled([
    scan('wall',wallPeriod(variant),variant==='candidate'?2:4.44),scan('ashlar',1.53),scan('plaster',1.8),
    scan('paving',2.0),scan('wood',.61,1.40),scan('rock',2.7),scan('soil',2.15),
  ]);
  const failure=result.find(r=>r.status==='rejected');
  if(failure?.status==='rejected'){
    loaded.forEach(t=>t.dispose());
    throw failure.reason;
  }
  const [wall,ashlar,plaster,paving,wood,rock,soil]=result.map(r=>(r as PromiseFulfilledResult<Scan>).value);
  const isRefined=variant==='refined';
  const normal=(value:number)=>new Vector2(value,value);
  const materials:Materials={
    rubble:weather(new MeshStandardMaterial({...wall,roughness:.99,color:isRefined?0xf6eddd:0xffffff,
      aoMap:wall.roughnessMap,aoMapIntensity:.21,normalScale:normal(isRefined?.84:1)}),'wall',isRefined?.60:0),
    dressed:weather(new MeshStandardMaterial({...ashlar,roughness:1,color:0xf8ecdc,normalScale:normal(.57)}),'ashlar',isRefined?.47:0),
    trim:weather(new MeshStandardMaterial({...ashlar,roughness:.97,color:0xfff7eb,normalScale:normal(.4)}),'ashlar',isRefined?.33:0),
    plaster:weather(new MeshStandardMaterial({...plaster,color:0xeed8b8,roughness:1,normalScale:normal(.31)}),'lime',isRefined?.55:0),
    paving:weather(new MeshStandardMaterial({...paving,color:0xf2eade,aoMap:paving.roughnessMap,aoMapIntensity:.32,roughness:1,normalScale:normal(.68)}),'paving',isRefined?.75:0),
    timber:weather(new MeshStandardMaterial({...wood,color:isRefined?0xd4c4ae:0xb6a291,roughness:1,normalScale:normal(.49)}),'wood',.26),
    iron:new MeshStandardMaterial({color:0x3e352a,metalness:.55,roughness:.76}),
    interior:new MeshStandardMaterial({color:0x4a3e33,roughness:1}),
    terrain:groundMaterial(rock,soil,false),
    rock:groundMaterial(rock,soil,true),
    garden:new MeshStandardMaterial({...soil,color:0x9ba76a,roughness:1,normalScale:normal(.25)}),
    foliage:new MeshStandardMaterial({roughness:1,vertexColors:true}),
    bark:new MeshStandardMaterial({color:0x554634,roughness:1}),
    water:new MeshStandardMaterial({color:0x4f6444,metalness:.07,roughness:.38}),
  };
  return {materials,loadMs:performance.now()-start,generationMs:0};
}
