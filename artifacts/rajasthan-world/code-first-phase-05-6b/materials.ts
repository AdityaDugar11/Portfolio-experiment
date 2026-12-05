import {
  CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Texture,
} from 'three';
import { field, noise } from './site';

const SIZE=512;
function canvas() {
  const image=document.createElement('canvas');
  image.width=image.height=SIZE;
  return image.getContext('2d')!;
}
function texture(context:CanvasRenderingContext2D, colour=false){
  const map=new CanvasTexture(context.canvas);
  if(colour)map.colorSpace=SRGBColorSpace;
  map.wrapS=map.wrapT=RepeatWrapping;
  map.anisotropy=8;
  return map;
}

export type Variant='candidate'|'final';
function atlas(kind:'rubble'|'dressed'|'paving',variant:Variant){
  const size=1024, colour=canvas(), normal=canvas(), rough=canvas();
  for(const ctx of [colour,normal,rough])ctx.canvas.width=ctx.canvas.height=size;
  const image=colour.createImageData(size,size), normals=normal.createImageData(size,size);
  const roughness=rough.createImageData(size,size);
  const relief=new Float32Array(size*size);
  const rubble=kind==='rubble',pave=kind==='paving',final=variant==='final';
  const courses=rubble?(final?26:21):pave?11:19, columns=rubble?14:pave?10:12;
  const rows=Array.from({length:courses+1},(_,i)=>i*size/courses+
    (i===0||i===courses?0:(noise(i,62)-.5)*(rubble?13:4)));
  const coursesX=Array.from({length:courses},(_,r)=>{
    const span=size/columns,shift=noise(r,43)*span;
    const limits=Array.from({length:columns},(_,i)=>shift+span*(i+(noise(i+573,r)-.48)*(rubble?.89:.47)));
    limits.push(limits[0]+size);
    return limits;
  });
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const horizon=(field(x,y*.56,19)-.5)*(rubble?6:2.8)+(field(x,y,7)-.5)*(rubble?3.8:1.35);
    const yy=(y+horizon+size)%size;
    let row=0;
    while(yy>=rows[row+1])row++;
    const boundaries=coursesX[row];
    const xx=(x+(field(x*.72,y,11)-.5)*5+size*2-boundaries[0])%size+boundaries[0];
    let index=0;
    while(xx>=boundaries[index+1])index++;
    const edgeX=Math.min(xx-boundaries[index],boundaries[index+1]-xx);
    const edgeY=Math.min(yy-rows[row],rows[row+1]-yy);
    const mineral=field(x*.41,y*.78,34), speck=field(x,y,3), grit=noise(x+624,y);
    const pitting=(field(x+13,y,6)-.5)*.9;
    const edge=Math.min(edgeX,edgeY) - Math.max(0,3.8-Math.abs(edgeX-edgeY))*.41 + pitting;
    const joint=rubble?(final?.55:1.7):pave?1.1:.55;
    const bevel=Math.min(1,Math.max(0,(edge-joint)/(rubble?3.1:2.6)));
    const rounded=bevel*bevel*(3-2*bevel);
    const stone=noise(index+22,row+138), weather=field(x+y*.44,y-7,66);
    const tonal=rubble?[117,98,77]:pave?[146,130,107]:[177,143,109];
    const mortar=rubble?(final?[139,125,102]:[167,151,128]):pave?[111,97,78]:[123,106,84];
    const shade=(stone-.44)*(rubble?(final?29:42):23)+(mineral-.5)*30+(weather-.5)*23+
      (speck-.5)*19+(grit-.5)*17;
    const offset=(y*size+x)*4;
    for(let c=0;c<3;c++){
      image.data[offset+c]=(mortar[c]+(grit-.58)*21+(weather-.5)*25)*(1-rounded)+(tonal[c]+shade)*rounded;
      roughness.data[offset+c]=232-rounded*(27+stone*16)+(speck-.5)*13;
    }
    image.data[offset+3]=roughness.data[offset+3]=255;
    relief[y*size+x]=rounded*(2.3+stone*.42)+(mineral-.5)*.85+(speck-.5)*.52+(grit-.5)*.14;
  }
  const sample=(x:number,y:number)=>relief[((y+size)%size)*size+(x+size)%size];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=sample(x-1,y)-sample(x+1,y),dy=sample(x,y+1)-sample(x,y-1),z=2.8,n=Math.hypot(dx,dy,z);
    normals.data.set([128+127*dx/n,128+127*dy/n,128+127*z/n,255],(y*size+x)*4);
  }
  colour.putImageData(image,0,0);
  normal.putImageData(normals,0,0);
  rough.putImageData(roughness,0,0);
  return {map:texture(colour,true),normalMap:texture(normal),roughnessMap:texture(rough)};
}

function grain(kind:'land'|'lime'|'timber'|'leaf'|'rock'){
  const ctx=canvas(), pixels=ctx.createImageData(SIZE,SIZE);
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const s=noise(x+9,y), a=field(x,y,31), b=field(x,y,6);
    const shade=kind==='timber'? 162+(field(x*5,y*.1,8)-.5)*100+(s-.5)*42:
      kind==='leaf'? 201+(a-.5)*27+(b-.5)*40+(s-.5)*45:
      kind==='rock'? 185+(field(x+y*.73,y*.51,13)-.5)*63+(a-.5)*34+(s-.5)*31:
      kind==='land'? 214+(a-.5)*38+(b-.5)*26+(s-.5)*36:
      226+(a-.5)*20+(b-.5)*10+(s-.5)*10;
    pixels.data.set([shade,shade,shade,255],(y*SIZE+x)*4);
  }
  ctx.putImageData(pixels,0,0);
  return texture(ctx,true);
}

function aged(material:MeshStandardMaterial,amount:number){
  material.customProgramCacheKey=()=> '056b-wall-weathering';
  material.onBeforeCompile=shader=>{
    shader.uniforms.stainStrength={value:amount};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vStone;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvStone = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vStone; uniform float stainStrength;
        float mineralHash(vec2 p){return fract(sin(dot(p,vec2(33.31,71.19)))*43512.7);}
        float mineralNoise(vec2 p){
          vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(mineralHash(i),mineralHash(i+vec2(1,0)),f.x),
                     mix(mineralHash(i+vec2(0,1)),mineralHash(i+vec2(1,1)),f.x),f.y);
        }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 vertical=vec2(vStone.x + vStone.z * 0.78,vStone.y);
        float rain=mineralNoise(vertical*vec2(0.84,0.07));
        float mineral=mineralNoise(vertical*0.34);
        float stain=smoothstep(0.34,0.89,rain*0.57+mineral*0.43);
        diffuseColor.rgb *= mix(vec3(1.05,1.025,1.0),vec3(.53,.56,.51),stain*stainStrength*2.1);`);
  };
  return material;
}
export function makeMaterials(variant:Variant='final'){
  const rubble=atlas('rubble',variant), dressed=atlas('dressed',variant), paving=atlas('paving',variant);
  const trim=new MeshStandardMaterial({color:0xf6d5a5,map:dressed.map,roughness:.91});
  const terrain = new MeshStandardMaterial({vertexColors:true,map:grain('land'),roughness:1});
  terrain.customProgramCacheKey=()=> '056a-terrain-grain';
  terrain.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vGround;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvGround = position;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vGround;
        float groundHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float groundNoise(vec2 p){
          vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(groundHash(i),groundHash(i+vec2(1,0)),f.x),
            mix(groundHash(i+vec2(0,1)),groundHash(i+vec2(1,1)),f.x),f.y);
        }`)
      .replace('#include <map_fragment>',`#ifdef USE_MAP
        vec3 axisWeight = pow(abs(normalize(cross(dFdx(vGround), dFdy(vGround)))), vec3(4.0));
        axisWeight /= max(0.00001,dot(axisWeight,vec3(1.0)));
        vec3 planar = texture2D(map,vGround.zy/9.0).rgb * axisWeight.x
          + texture2D(map,vGround.xz/9.0).rgb * axisWeight.y
          + texture2D(map,vGround.xy/9.0).rgb * axisWeight.z;
        diffuseColor.rgb *= planar;
        #endif`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 groundUV = vGround.xz;
        float foliagePatch = groundNoise(groundUV/9.0 + vec2(7.0,11.0));
        float fleck = groundNoise(groundUV/2.2);
        float footprint = length(fwidth(groundUV));
        float grainWeight = 1.0-smoothstep(2.0,11.0,footprint);
        float mineral = smoothstep(0.58,0.94,groundNoise(vec2(groundUV.x+0.38*groundUV.y,
          vGround.y*1.9+groundUV.y*0.43)/7.0)) * (0.22 + 0.78*fleck);
        diffuseColor.rgb *= mix(vec3(1.0),mix(vec3(0.73,0.78,0.63),vec3(1.12,1.06,0.95),foliagePatch),0.6);
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.34,0.26,0.17),mineral * (0.11+0.49*grainWeight));
        diffuseColor.rgb *= 1.0+(fleck-0.5)*0.19*grainWeight;`);
  };
  const bedrock=grain('rock');
  return {
    rock:new MeshStandardMaterial({color:0x8c806a,map:bedrock,bumpMap:bedrock,bumpScale:.27,roughness:.97,vertexColors:true}),
    garden:new MeshStandardMaterial({color:0x6b7338,map:terrain.map,roughness:1}),
    rubble:aged(new MeshStandardMaterial({...rubble,roughness:1}),.32),
    dressed:new MeshStandardMaterial({...dressed, color:0xffecd0,roughness:1}),
    paving:new MeshStandardMaterial({...paving,roughness:1}),
    plaster:aged(new MeshStandardMaterial({color:0xe3c8a0,map:grain('lime'),roughness:.94}),.24),
    trim,
    timber:new MeshStandardMaterial({color:0x846347,map:grain('timber'),roughness:.95}),
    iron:new MeshStandardMaterial({color:0x332d25,metalness:.35,roughness:.7}),
    interior:new MeshStandardMaterial({color:0x4d4136,roughness:1}),
    terrain,
    foliage:new MeshStandardMaterial({vertexColors:true,map:grain('leaf'),roughness:1}),
    bark:new MeshStandardMaterial({color:0x554634,roughness:1}),
    water:new MeshStandardMaterial({color:0x4f6444,metalness:.07,roughness:.38}),
  };
}

export type Materials=ReturnType<typeof makeMaterials>;
export type Surface=keyof Materials;
export function materialTextures(materials:Materials): Set<Texture>{
  const textures=new Set<Texture>();
  for(const mat of Object.values(materials)){
    for(const tex of [mat.map,mat.normalMap,mat.roughnessMap])if(tex)textures.add(tex);
  }
  return textures;
}
