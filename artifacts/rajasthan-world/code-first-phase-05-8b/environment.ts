import * as T from 'three';
import type { Materials } from '../code-first-phase-05-6c/materials';
import { Batch } from '../code-first-phase-05-6b/geometry';
import { courts,foldedStone,geology,height,lake,nearest,noise,road,shoreline,wallPaths,westRoad } from './site';

function hillside(materials:Materials){
  const n=222,m=236,geometry=new T.PlaneGeometry(2,2,n,m);
  const positions=geometry.attributes.position,uv=geometry.attributes.uv,colors=[];
  const rock=new T.Color(0x958575),brush=new T.Color(0x77744b),olive=new T.Color(0x4b6134);
  const color=new T.Color(), distanceTint=new T.Color(0x879e99);
  for(let i=0;i<positions.count;i++){
    const u=positions.getX(i),v=-positions.getY(i);
    const x=50+u*(217+Math.abs(u)**3*657),z=v*(272+Math.abs(v)**3*844);
    const y=height(x,z);
    const slope=Math.hypot(height(x+1,z)-y,height(x,z+1)-y);
    const leaves=noise(x-17,z+19,43)*.68+noise(x,z,9)*.32;
    const pasture=noise(x+14,z-16,21)*.71+noise(x,z,8)*.29;
    const exposed=Math.max(T.MathUtils.smoothstep(slope,.33,1.06)*.86,foldedStone(x,z),
      geology(x,z)*T.MathUtils.smoothstep(pasture,.40,.74)*.93);
    color.copy(brush).lerp(olive,T.MathUtils.smoothstep(leaves,.19,.67)).lerp(rock,exposed);
    color.multiplyScalar(.86+leaves*.28);
    const haze=T.MathUtils.smoothstep(Math.hypot(x,z),560,1070);
    color.lerp(distanceTint,haze*.59);
    positions.setXYZ(i,x,y,z);
    uv.setXY(i,x/6,z/6);
    colors.push(color.r,color.g,color.b);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(geometry,materials.terrain);
  mesh.name='Continuous Aravalli slopes, saddle and Maota basin';
  mesh.receiveShadow=true;
  return mesh;
}
function reservoir(materials:Materials){
  const shape=new T.Shape(shoreline.map(([x,z])=>new T.Vector2(x,-z)));
  const geometry=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,2.17,0);
  const water=materials.water;
  water.color.setHex(0x324d48);
  water.roughness=.43;
  water.metalness=.04;
  water.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec2 waterPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nwaterPosition = position.xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(normal+vec3(.021*cos(waterPosition.y*.61),.017*sin(waterPosition.x*.46+waterPosition.y*.18),0.));
    `).replace('#include <common>',
      '#include <common>\nvarying vec2 waterPosition;').replace('#include <color_fragment>',`
        #include <color_fragment>
        float wind = sin(waterPosition.x * .23 + sin(waterPosition.y * .14) * 2.2 + waterPosition.y * .51);
        float wake = sin(waterPosition.y * .82 - waterPosition.x * .21);
        float catchlight = pow(0.5 + wind * 0.26 + wake * 0.18, 4.0);
        float basin=0.5+0.5*sin(waterPosition.x*.036+sin(waterPosition.y*.045)*1.28);
        diffuseColor.rgb *= mix(vec3(.84,.85,.79),vec3(1.12,1.09,1.0),basin);
        diffuseColor.rgb += vec3(.018,.024,.023) * catchlight;
      `);
  };
  const mesh=new T.Mesh(geometry,water);
  mesh.name='Maota Lake · seasonal waterline';
  mesh.receiveShadow=true;
  return mesh;
}
function garden(materials:Materials){
  const b=new Batch();
  b.box('rubble',191,2.68,77,36,2.5,46,.10);
  b.box('dressed',191,3.98,77,36.3,.37,46.3,.10);
  for(const x of [-1,1])for(const z of [-1,1]){
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const X=191+x*(2.4+i*3.64),Z=77+z*(3+j*4.23);
      b.box('garden',X,4.31,Z,2.53,.40,2.77,(x*z)*.46);
      b.box('trim',X,4.09,Z,3.22,.24,3.35,(x*z)*.46);
    }
  }
  return b.finish(materials,'Kesar Kyari garden island',false);
}
function canopy(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const context=canvas.getContext('2d')!;
  for(let i=0;i<720;i++){
    const a=i*2.39996,r=Math.sqrt((i+.5)/720)*98;
    const cluster=.53+.47*Math.sin(a*5)**2;
    const x=128+Math.cos(a)*r*cluster,y=128+Math.sin(a)*r;
    const s=noise(i*2.6,i*5.3,1);
    context.fillStyle=`hsl(${51+s*29},${36+s*18}%,${20+s*20}%)`;
    context.beginPath();
    context.ellipse(x,y,3.2+s*6,2.1+s*3,a*.8,0,Math.PI*2);
    context.fill();
  }
  const texture=new T.CanvasTexture(canvas);
  texture.name='Original Amber scrub crown';
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}
function scatter(materials:Materials){
  const group=new T.Group();
  group.name='Aravalli woodland, courtyard trees and slope bedrock';
  const tex=canopy();
  const leaf=new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,alphaTest:.46,alphaToCoverage:true,roughness:.98});
  const treeGeometry=new T.BufferGeometry();
  const pos:number[]=[],uv:number[]=[],ix:number[]=[];
  for(let i=0;i<21;i++){
    const a=i*2.39996,r=i<3?.2:.78*noise(i*2.63,35.6,1);
    const base=pos.length/3, tilt=.31+noise(i*4.2,24.2,1)*.76;
    const s=.53+noise(i*3.77,33.7,1)*.20;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(Math.cos(a)*r+Math.sin(a)*u*s+Math.cos(a)*v*tilt*.33,
        1.30+(1-r)*.43+v*s*.82,Math.sin(a)*r-Math.cos(a)*u*s+Math.sin(a)*v*tilt*.33);
      uv.push((u+1)/2,(v+1)/2);
    }
    ix.push(base,base+1,base+2,base,base+2,base+3);
  }
  treeGeometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  treeGeometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  treeGeometry.setIndex(ix);
  treeGeometry.computeVertexNormals();
  const draws:Array<[number,number,number,number,number]>=[];
  const stones:Array<[number,number,number,number,number]>=[];
  const paths=[road,westRoad,...wallPaths];
  for(let j=-62;j<63;j++)for(let i=-78;i<79;i++){
    const q=noise(i*3.2,j*5.3,1),p=noise(j*7.1,i*3.7,1);
    const x=i*9.4+(q-.5)*12,z=j*9.7+(p-.5)*12;
    if(courts.some(c=>Math.abs(x-c.x)<c.w/2+8&&Math.abs(z-c.z)<c.d/2+7)||lake(x,z))continue;
    if(paths.some(path=>nearest(x,z,path).distance<8.6))continue;
    const y=height(x,z),slope=Math.hypot(height(x+1,z)-y,height(x,z+1)-y);
    const cluster=noise(x,z,54)*.69+noise(z,x,20)*.31;
    const exposure=geology(x,z);
    if(q>.89&&p>.54&&exposure>.42&&slope>.47)stones.push([x,y-.63,z,1.1+p*p*1.6,.29+q*.17]);
    if(p>.79+Math.max(0,slope-.46)*.29-cluster*.46+exposure*.22){
      const s=(1.0+q*q*2.69)*(Math.hypot(x,z)>460?1.33:1);
      draws.push([x,y-.03,z,s,p*6.28]);
    }
  }
  for(let i=0;i<48;i++)for(let j=0;j<16;j++){
    const q=noise(i*2.54,j*5.1,1),p=noise(i*5.7,j*2.8,1);
    const x=64+j*4.0+(p-.5)*5,z=-144+i*6.4+(q-.5)*6;
    if(lake(x,z)||paths.some(path=>nearest(x,z,path).distance<6.7))continue;
    const y=height(x,z),cover=noise(x+19,z,28)*.64+noise(x,z,13)*.36;
    const exposed=geology(x,z);
    const slope=Math.abs(height(x+1,z)-y)+Math.abs(height(x,z+1)-y);
    if(cover>.26+p*.27+exposed*.09+slope*.072&&foldedStone(x,z)<.39)draws.push([x,y-.19,z,1.13+p*p*2.74,q*6.3]);
    if(p>.89&&q>.63&&exposed>.57)stones.push([x,y-.62,z,.97+q*1.17,.26+q*.23]);
  }
  for(let i=0;i<96;i++){
    const patchX=69+noise(i*6.37,12.2,1)*85,patchZ=-147+noise(i*3.63,74.2,1)*310;
    const cover=noise(patchX+13,patchZ,27);
    if(cover<.34)continue;
    for(let j=0;j<5;j++){
      const q=noise(i*3.1,j*12.25,1),p=noise(i*5.2,j*4.23,1);
      const x=patchX+(q-.5)*10,z=patchZ+(p-.5)*14;
      if(lake(x,z)||paths.some(path=>nearest(x,z,path).distance<5.2))continue;
      draws.push([x,height(x,z)-.33,z,.54+p*p*1.40,q*6.28]);
    }
  }
  draws.push([-29,49.28,-116,4.71,1.1],[28,49.26,-122,5.78,.4],[-19,49.29,-76,3.71,3.1],
    [17,61.5,-44,4.46,.4],[-22,61.5,-6,4.41,2],[22,69.03,82,3.11,4.1]);
  const rockGeometry=new T.DodecahedronGeometry(1,1);
  const rockColor=new T.Color(0xc6b4a0);
  const rockPositions=rockGeometry.attributes.position;
  const tones=[];
  for(let i=0;i<rockPositions.count;i++){
    const x=rockPositions.getX(i),y=rockPositions.getY(i),z=rockPositions.getZ(i);
    const n=noise(x+z,y,1);
    rockPositions.setXYZ(i,x*(1.06+n*.49),y*(1+n*.27),z*(1+n*.29));
    tones.push(rockColor.r,rockColor.g,rockColor.b);
  }
  rockGeometry.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  rockGeometry.computeVertexNormals();
  const body=new T.Object3D();
  function instances(g:T.BufferGeometry,m:T.Material,rows:typeof draws,rock=false){
    const result=new T.InstancedMesh(g,m,rows.length);
    rows.forEach(([x,y,z,s,angle],i)=>{
      body.position.set(x,y,z);
      body.rotation.set(rock?-.28:0,angle,rock?.18:0);
      body.scale.set(s,s*(rock?.36:.77+noise(x,z,13)*.42),s*(rock?.75:1));
      body.updateMatrix();
      result.setMatrixAt(i,body.matrix);
      if(!rock){
        const brightness=.64+noise(x,z,19)*.56;
        result.setColorAt(i,new T.Color().setRGB(brightness,brightness,brightness*.91));
      }
    });
    result.computeBoundingSphere();
    result.castShadow=!rock;
    result.receiveShadow=true;
    group.add(result);
  }
  const stalk=new T.CylinderGeometry(.065,.12,1.48,6).translate(0,.71,0);
  instances(treeGeometry,leaf,draws);
  instances(stalk,materials.bark,draws);
  instances(rockGeometry,materials.rock,stones,true);
  return {group,tex,leaf,trees:draws.length,outcrops:stones.length};
}
export function buildSetting(materials:Materials){
  const plant=scatter(materials),terrain=hillside(materials),water=reservoir(materials),island=garden(materials);
  return {...plant,roots:[terrain,water,island,plant.group]};
}
