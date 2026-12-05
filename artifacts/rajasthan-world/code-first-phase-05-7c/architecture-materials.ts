import * as T from 'three';
import type { Materials } from '../code-first-phase-05-6c/materials';

type Own=<Item extends {dispose():void}>(value:Item)=>Item;
const files=import.meta.glob('../code-first-phase-05-6c/textures/*.webp',{
  eager:true,query:'?url',import:'default',
}) as Record<string,string>;
const scannedFamilies=['wall','ashlar','plaster','paving','wood'] as const;
type Family=typeof scannedFamilies[number];
type Channels={normal:T.Texture;arm:T.Texture};
type RegionalChannels=Record<Family,Channels>;

async function decodeData(family:Family,channel:'normal'|'arm',anisotropy:number,signal:AbortSignal,own:Own){
  const filename=family+'-'+channel+'.webp';
  const response=await fetch(files['../code-first-phase-05-6c/textures/'+filename],{signal});
  if(!response.ok)throw new Error('Failed to load '+filename);
  const bitmap=await createImageBitmap(await response.blob(),{
    imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none',
    resizeWidth:512,resizeHeight:512,resizeQuality:'high',
  });
  own({dispose:()=>bitmap.close()});
  const texture=own(new T.Texture(bitmap));
  texture.name=family+'/'+channel;
  texture.colorSpace=T.NoColorSpace;
  texture.flipY=false;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.anisotropy=Math.min(8,anisotropy);
  texture.needsUpdate=true;
  return texture;
}

export async function loadRegionalChannels(anisotropy:number,signal:AbortSignal,own:Own){
  const all=await Promise.all(scannedFamilies.map(async family=>{
    const [normal,arm]=await Promise.all([
      decodeData(family,'normal',anisotropy,signal,own),
      decodeData(family,'arm',anisotropy,signal,own),
    ]);
    return [family,{normal,arm}] as const;
  }));
  return Object.fromEntries(all) as RegionalChannels;
}

const slots=['rubble','dressed','trim','plaster','paving','timber'] as const;
type Slot=typeof slots[number];

const settings={
  rubble:{family:'wall',period:[4.72,5.59],color:0xf4f0e9,normal:.91,ao:.18,rough:[.68,.99],curve:[2.04,.024,.67,.76]},
  dressed:{family:'ashlar',period:[1.66,1.66],color:0xffeacf,normal:.67,ao:0,rough:[.57,.97],curve:[1.29,.010,.14,.35]},
  trim:{family:'ashlar',period:[1.66,1.66],color:0xfff2da,normal:.46,ao:0,rough:[.56,.96],curve:[1.34,.012,.12,.27]},
  plaster:{family:'plaster',period:[1.80,1.80],color:0xf7ead4,normal:.38,ao:0,rough:[.72,.99],curve:[1.22,.009,.16,.31]},
  paving:{family:'paving',period:[2.46,2.46],color:0xf2ebe0,normal:.77,ao:.27,rough:[.61,.99],curve:[1.50,.017,.44,.49]},
  timber:{family:'wood',period:[.61,1.40],color:0xdcceb9,normal:.56,ao:0,rough:[.55,.90],curve:[1.34,.008,.16,.61]},
} as const satisfies Record<Slot,{family:Family;period:readonly [number,number];color:number;normal:number;ao:number;
  rough:readonly [number,number];curve:readonly [number,number,number,number]}>;

function colourResponse(material:T.MeshStandardMaterial,key:Slot,origin:T.Vector3,scale:number,overview:boolean){
  const setting=settings[key];
  material.customProgramCacheKey=()=> '057c-photographic-'+key;
  material.onBeforeCompile=shader=>{
    shader.uniforms.kOrigin={value:origin};
    shader.uniforms.kMetres={value:1/scale};
    shader.uniforms.kObjectMetres={value:overview?1/scale:1};
    shader.uniforms.kCurve={value:new T.Vector4(...setting.curve)};
    shader.uniforms.kRough={value:new T.Vector2(...setting.rough)};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`
        #include <common>
        uniform vec3 kOrigin;
        uniform float kMetres,kObjectMetres;
        varying vec3 vKStone;
        varying vec3 vKCraft;
      `).replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vKStone=((modelMatrix*vec4(position,1.0)).xyz-kOrigin)*kMetres;
        vKCraft=position*kObjectMetres;
      `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`
        #include <common>
        uniform vec4 kCurve;
        uniform vec2 kRough;
        varying vec3 vKStone;
        varying vec3 vKCraft;
        float kHash(vec2 q){return fract(sin(dot(q,vec2(92.71,142.17)))*14758.115);}
        float kNoise(vec2 q){
          vec2 i=floor(q),v=fract(q), f=v*v*(3.0-2.0*v);
          return mix(mix(kHash(i),kHash(i+vec2(1,0)),f.x),
            mix(kHash(i+vec2(0,1)),kHash(i+vec2(1,1)),f.x),f.y);
        }
      `).replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 scan=diffuseColor.rgb;
        float lightness=dot(scan,vec3(.2126,.7152,.0722));
        float beds=smoothstep(.045,.245,lightness);
        float remap=lightness*kCurve.x + kCurve.y + beds*(lightness*kCurve.z);
        vec3 chroma=mix(vec3(lightness),scan,${key==='rubble'?'.59':key==='paving'?'.67':'.89'});
        vec2 face=vec2(vKStone.x+vKStone.z*.73,vKStone.y);
        float footprint=length(fwidth(face));
        float across=mix(kNoise(face*vec2(.22,.097)),.5,smoothstep(1.,5.,footprint));
        float patina=mix(kNoise(face*.089+vec2(31.7,18.9)),.5,smoothstep(3.,13.,footprint));
        float deposits=smoothstep(.26,.78,across*.58+patina*.42);
        vec3 mineral=mix(vec3(1.12,1.055,.985),vec3(.92,.97,1.055),patina);
        vec3 stone=chroma*(remap/max(lightness,.012))*mix(vec3(1.0),mineral,kCurve.w);
        stone*=1.06-deposits*kCurve.w*.20;
        ${key==='timber'?'stone*=.93+mix(kNoise(vec2(vKCraft.x*4.8,vKCraft.y*.22)),.5,smoothstep(.1,1.,footprint))*.17;':''}
        diffuseColor.rgb=clamp(stone,0.,.90);
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(kRough.x,kRough.y,roughnessFactor);
      `);
  };
}

export function applyArchitectureMaterials(root:T.Group,base:Materials,regional:RegionalChannels|undefined,
  origin:T.Vector3,scale:number,own:Own){
  const matrixVariants=new Map<T.Texture,T.Texture>();
  function sampling(texture:T.Texture,width:number,height:number){
    const repeatX=6/width,repeatY=6/height;
    if(texture.repeat.x===repeatX&&texture.repeat.y===repeatY)return texture;
    const previous=matrixVariants.get(texture);
    if(previous)return previous;
    const map=own(texture.clone());
    map.repeat.set(repeatX,repeatY);
    matrixVariants.set(texture,map);
    return map;
  }
  const variants=new Map<T.Material,T.MeshStandardMaterial>();
  for(const key of slots){
    const config=settings[key], source=base[key];
    const material=own(source.clone()), region=regional?.[config.family];
    const normal=region?.normal??source.normalMap, packed=region?.arm??source.roughnessMap;
    if(!source.map||!normal||!packed)throw new Error('Missing architectural photo channels for '+key);
    const [u,v]=config.period;
    material.map=sampling(source.map,u,v);
    material.normalMap=sampling(normal,u,v);
    material.roughnessMap=sampling(packed,u,v);
    material.aoMap=config.ao?material.roughnessMap:null;
    material.aoMapIntensity=config.ao;
    material.color.set(config.color);
    material.metalness=0;
    material.roughness=1;
    material.normalScale.setScalar(config.normal);
    colourResponse(material,key,origin,scale,Boolean(regional));
    material.name='Kumbhalgarh '+key;
    variants.set(source,material);
  }
  root.traverse(object=>{
    if(!(object instanceof T.Mesh)||Array.isArray(object.material))return;
    const owner=variants.get(object.material);
    if(owner)object.material=owner;
  });
  return variants;
}
