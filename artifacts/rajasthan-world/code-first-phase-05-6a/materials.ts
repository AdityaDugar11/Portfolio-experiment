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

function atlas(kind:'rubble'|'dressed'|'paving'){
  const colour=canvas(), normal=canvas(), rough=canvas();
  const image=colour.createImageData(SIZE,SIZE), normals=normal.createImageData(SIZE,SIZE);
  const roughness=rough.createImageData(SIZE,SIZE);
  const relief=new Float32Array(SIZE*SIZE);
  const rubble=kind==='rubble', paving=kind==='paving';
  const courses=rubble?13:paving?9:16, count=rubble?8:paving?8:10;
  const rows=Array.from({length:courses+1},(_,i)=>i*SIZE/courses+(rubble && i%courses ? (noise(i,434)-.5)*15 : 0));
  const stones=Array.from({length:courses},(_,row)=>Array.from({length:count+2},(_,i)=>
    (i-.5-((row%2)*.45))*SIZE/count+(noise((i+count-1)%count,row)*.62-.31)*SIZE/count));
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const warp=(field(x,y,13)-.5)*(rubble?8:3);
    const yy=(y+warp+SIZE)%SIZE;
    let row=0;
    while(yy>=rows[row+1])row++;
    const boundaries=stones[row], xx=(x+warp+SIZE*2-boundaries[0])%SIZE+boundaries[0];
    let index=0;
    while(index<count-1 && xx>=boundaries[index+1])index++;
    const edge=Math.min(yy-rows[row],rows[row+1]-yy,xx-boundaries[index],
      (index===count-1?boundaries[0]+SIZE:boundaries[index+1])-xx);
    const grit=noise(x+562,y), grain=field(x,y,4), blotch=field(x,y,38);
    const stone=noise(index+22,row+483);
    const blend=Math.min(1,Math.max(0,(edge-(rubble?.75:.58))/2.1));
    const base=rubble?[126,108,85]:paving?[151,139,110]:[171,142,108];
    const shade=(stone-.5)*(rubble?35:24)+(blotch-.5)*33+(grain-.5)*21+(grit-.5)*20;
    const mortar=rubble?118:paving?109:142;
    const offset=(y*SIZE+x)*4;
    for(let c=0;c<3;c++){
      image.data[offset+c]=(mortar-c*7+(grit-.5)*23)*(1-blend)+(base[c]+shade)*blend;
      roughness.data[offset+c]=218-23*blend+grit*11;
    }
    image.data[offset+3]=roughness.data[offset+3]=255;
    relief[y*SIZE+x]=blend*1.6+grain*.58+grit*.16;
  }
  const sample=(x:number,y:number)=>relief[((y+SIZE)%SIZE)*SIZE+(x+SIZE)%SIZE];
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const dx=sample(x-1,y)-sample(x+1,y),dy=sample(x,y+1)-sample(x,y-1), n=Math.hypot(dx,dy,2);
    normals.data.set([128+127*dx/n,128+127*dy/n,128+254/n,255],(y*SIZE+x)*4);
  }
  colour.putImageData(image,0,0);
  normal.putImageData(normals,0,0);
  rough.putImageData(roughness,0,0);
  return {map:texture(colour,true),normalMap:texture(normal),roughnessMap:texture(rough)};
}
function grain(kind:'land'|'lime'|'timber'|'leaf'){
  const ctx=canvas(), pixels=ctx.createImageData(SIZE,SIZE);
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const s=noise(x+9,y), a=field(x,y,31), b=field(x,y,6);
    const shade=kind==='timber'? 162+(field(x*5,y*.1,8)-.5)*100+(s-.5)*42:
      kind==='leaf'? 201+(a-.5)*27+(b-.5)*40+(s-.5)*45:
      kind==='land'? 214+(a-.5)*38+(b-.5)*26+(s-.5)*36:
      226+(a-.5)*20+(b-.5)*10+(s-.5)*10;
    pixels.data.set([shade,shade,shade,255],(y*SIZE+x)*4);
  }
  ctx.putImageData(pixels,0,0);
  return texture(ctx,true);
}

export function makeMaterials(){
  const rubble=atlas('rubble'), dressed=atlas('dressed'), paving=atlas('paving');
  const trim=new MeshStandardMaterial({color:0xe3c698,map:dressed.map,roughness:.91});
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
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 groundUV = vGround.xz;
        float foliagePatch = groundNoise(groundUV/9.0 + vec2(7.0,11.0));
        float fleck = groundNoise(groundUV/2.2);
        float footprint = length(fwidth(groundUV));
        float grainWeight = 1.0-smoothstep(2.0,11.0,footprint);
        float mineral = smoothstep(0.58,0.94,groundNoise(vec2(groundUV.x+0.38*groundUV.y,
          vGround.y*1.9+groundUV.y*0.43)/7.0)) * (0.22 + 0.78*fleck);
        diffuseColor.rgb *= mix(vec3(1.0),mix(vec3(0.73,0.78,0.63),vec3(1.12,1.06,0.95),foliagePatch),0.6);
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.32,0.27,0.19),mineral * (0.10+0.29*grainWeight));
        diffuseColor.rgb *= 1.0+(fleck-0.5)*0.19*grainWeight;`);
  };
  return {
    rubble:new MeshStandardMaterial({...rubble,roughness:1}),
    dressed:new MeshStandardMaterial({...dressed, color:0xf9ebd2,roughness:1}),
    paving:new MeshStandardMaterial({...paving,roughness:1}),
    plaster:new MeshStandardMaterial({color:0xe7c492,map:grain('lime'),roughness:.94}),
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
