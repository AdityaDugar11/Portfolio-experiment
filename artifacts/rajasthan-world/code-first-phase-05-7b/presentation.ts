import * as T from 'three';
import { Batch } from '../code-first-phase-05-6b/geometry';
import { entrances, fortifications } from '../code-first-phase-05-6b/fortifications';
import { cinematicEntrance, courts } from '../code-first-phase-05-6b/forecourt';
import { buildings } from '../code-first-phase-05-6b/palaces';
import { anchor, approach, eastWall, field, gateFloor, height, nearest, noise, pads, perimeter, templeWalk, walls, type Point } from '../code-first-phase-05-6b/site';
import { closeBastionSeams, mapArchReveals } from '../code-first-phase-05-6c/mapping';
import type { Materials } from '../code-first-phase-05-6c/materials';
import wall from '../code-first-phase-05-6c/textures/wall-color.webp?url';
import ashlar from '../code-first-phase-05-6c/textures/ashlar-color.webp?url';
import plaster from '../code-first-phase-05-6c/textures/plaster-color.webp?url';
import paving from '../code-first-phase-05-6c/textures/paving-color.webp?url';
import wood from '../code-first-phase-05-6c/textures/wood-color.webp?url';
import rock from '../code-first-phase-05-6c/textures/rock-color.webp?url';
import soil from '../code-first-phase-05-6c/textures/soil-color.webp?url';
import type { seatPresentation } from './ground';

type Ground=ReturnType<typeof seatPresentation>;
type Own=<Item extends {dispose():void}>(value:Item)=>Item;

export async function presentationMaterials(anisotropy:number,signal:AbortSignal,own:Own){
  const start=performance.now();
  let downloadMs=0,decodeMs=0;
  const load=async(url:string,periodX:number,periodY=periodX)=>{
    const before=performance.now(),response=await fetch(url,{signal});
    if(!response.ok)throw new Error('Could not load regional Kumbhalgarh stone');
    const blob=await response.blob();
    downloadMs=Math.max(downloadMs,performance.now()-before);
    const decode=performance.now(),bitmap=await createImageBitmap(blob,{imageOrientation:'flipY',resizeWidth:1024,resizeHeight:1024,resizeQuality:'high'});
    own({dispose:()=>bitmap.close()});
    decodeMs=Math.max(decodeMs,performance.now()-decode);
    const map=own(new T.Texture(bitmap));
    map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(6/periodX,6/periodY);
    map.anisotropy=Math.min(8,anisotropy);
    map.flipY=false;
    map.needsUpdate=true;
    return map;
  };
  const [rubble,dressed,lime,stone,door,bedrock,loam]=await Promise.all([
    load(wall,4.72,4.44),load(ashlar,1.53),load(plaster,1.8),load(paving,2),load(wood,.61,1.4),
    load(rock,2.7),load(soil,2.15),
  ]);
  const material=(color:number,map?:T.Texture,gain=1)=>{
    const surface=own(new T.MeshStandardMaterial({color,map:map??null,roughness:.96}));
    surface.color.multiplyScalar(gain);
    return surface;
  };
  const materials:Materials={
    rubble:material(0xf1e1ca,rubble,1.27),dressed:material(0xffedcf,dressed,1.18),
    trim:material(0xfff1d9,dressed,1.20),plaster:material(0xf5ddbb,lime,1.22),
    paving:material(0xe2d6c3,stone,1.05),timber:material(0xcebc9f,door),
    iron:material(0x55463d),interior:material(0x4a3e33),terrain:material(0x97825c),
    rock:material(0x8e785e,bedrock),garden:material(0x8a8853,loam),foliage:material(0x546038),
    bark:material(0x554634),water:material(0x4f6444),
  };
  // The native wall scan is dark; keep the 05.6C mineral lift at overview mip levels.
  for(const [surface,veil,deposit] of [
    [materials.rubble,.30,[.242,.184,.128]],[materials.paving,.16,[.24,.174,.11]],
    [materials.dressed,.13,[.47,.369,.23]],[materials.plaster,.12,[.57,.45,.29]],
  ] as const){
    surface.customProgramCacheKey=()=> '057b-albedo-'+veil;
    surface.onBeforeCompile=shader=>{
      shader.uniforms.kDeposit={value:new T.Vector3(...deposit)};
      shader.uniforms.kVeil={value:veil};
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>','#include <common>\nuniform vec3 kDeposit; uniform float kVeil;')
        .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,kDeposit,kVeil);');
    };
  }
  return {materials,loadMs:performance.now()-start,downloadMs,decodeMs};
}

function wallOnRoof(ground:Ground,materials:Materials,scale:number,path:Point[],outer:boolean){
  const sections=path.map(([x,z])=>ground.site.horizontal(x,z));
  const line:[number,number][]=[sections[0]];
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i],divisions=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(outer?1.1:.59));
    for(let j=1;j<=divisions;j++)line.push([T.MathUtils.lerp(a[0],b[0],j/divisions),T.MathUtils.lerp(a[1],b[1],j/divisions)]);
  }
  const batch=new Batch(),contacts:number[]=[];
  const profile=line.map(([x,z],i)=>{
    const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)];
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    const y=(ground.sample(x+ground.origin.x,z+ground.origin.z)??ground.origin.y)-ground.origin.y;
    const end=T.MathUtils.smoothstep(Math.abs(i-line.length/2),line.length*.44,line.length/2);
    const rise=outer?T.MathUtils.lerp(.54,scale*5.6,end):T.MathUtils.lerp(
      ground.site.level(gateFloor+6.3)-ground.origin.y-y,scale*5.6,T.MathUtils.smoothstep(i,0,17));
    const point=(offset:number,h:number):[number,number,number]=>[x-offset*dz/length,y+h,z+offset*dx/length];
    const width=outer?.43:scale*2.65;
    const footing=(offset:number)=>{
      const foot=point(offset,-.8);
      const roof=ground.sample(foot[0]+ground.origin.x,foot[2]+ground.origin.z);
      if(roof!==undefined)foot[1]=Math.min(foot[1],roof-ground.origin.y-.45);
      return foot;
    };
    const left=footing(width),right=footing(-width);
    for(const p of [left,right]){
      const exact=ground.sample(p[0]+ground.origin.x,p[2]+ground.origin.z);
      if(exact!==undefined)contacts.push(exact-ground.origin.y-p[1]);
    }
    return {left,right,topLeft:point(width*.83,rise),topRight:point(-width*.83,rise)};
  });
  let distance=0;
  for(let i=1;i<profile.length;i++){
    const a=profile[i-1],b=profile[i];
    const start=distance;
    distance+=Math.hypot(b.left[0]-a.left[0],b.left[2]-a.left[2]);
    batch.quad('rubble',[a.left,b.left,b.topLeft,a.topLeft],start/scale,distance/scale);
    batch.quad('rubble',[b.right,a.right,a.topRight,b.topRight],-distance/scale,-start/scale);
    batch.quad('dressed',[a.topLeft,b.topLeft,b.topRight,a.topRight],start/scale,distance/scale);
    if(i%(outer?13:8)===(outer?7:4)){
      const [x,y,z]=b.topLeft;
      const radius=outer?.84:scale*5.2;
      batch.cylinder('rubble',x,z,y-1.72,y+.16,radius,radius*.79,outer?10:18);
      batch.cylinder('dressed',x,z,y+.16,y+.26,radius*.81,radius*.82,outer?10:18);
    }
    if(!outer){
      const [x,y,z]=b.topLeft;
      batch.box('dressed',x,y+.09,z,.23,.18,.22);
    }
  }
  const first=profile[0],last=profile.at(-1)!;
  batch.quad('rubble',[first.right,first.left,first.topLeft,first.topRight]);
  batch.quad('rubble',[last.left,last.right,last.topRight,last.topLeft]);
  return {group:batch.finish(materials,outer?'Simplified distant F1 wall':'Seated east connector',!outer), samples:line.length,
    displayLength:distance,footingMin:Math.min(...contacts),footingBuried:contacts.filter(c=>c>=0).length/contacts.length};
}

function removeEastRun(geometry:T.BufferGeometry){
  const index=geometry.index!,p=geometry.getAttribute('position');
  const kept:number[]=[];
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
    const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;
    if(x<171||z<182)kept.push(a,b,c);
  }
  geometry.setIndex(new T.Uint32BufferAttribute(kept,1));
}

export function buildPresentation(materials:Materials,ground:Ground,scale:number,own:Own){
  const defense=fortifications(materials,height);
  const [structure,trim,archivedF1]=defense.objects;
  archivedF1.traverse(object=>{if(object instanceof T.Mesh)object.geometry.dispose();});
  const {g:access,documented}=entrances(materials);
  documented.visible=false;
  const gateway=cinematicEntrance(materials),court=courts(materials),palace=buildings(materials);
  const core=[gateway,court,palace[0],palace[1]];
  const archExtras=access.children.filter(object=>/Paving and approach|Entrance bastions|Hanuman Pol/.test(object.name));
  for(const object of [...archExtras,palace[2]]){
    object.traverse(item=>{if(item instanceof T.Mesh)item.geometry.dispose();});
    object.removeFromParent();
  }
  const architecture=[structure,trim,access,...core];
  [gateway,structure,trim].forEach(closeBastionSeams);
  mapArchReveals(architecture);
  const root=new T.Group();
  root.name='Kumbhalgarh regional presentation';
  const point=new T.Vector3();
  const warped=(x:number,y:number,z:number,rigid:boolean)=>{
    const [xx,zz]=ground.site.horizontal(x,z);
    let level=ground.site.level(y);
    if(!rigid&&ground.site.weight(xx,zz)<.995){
      const sampled=ground.sample(ground.origin.x+xx,ground.origin.z+zz);
      if(sampled!==undefined)level=sampled+(y-height(x,z))*scale;
    }
    return point.set(xx,level-ground.origin.y,zz);
  };
  // Bake placements into overview buffers, keeping the gate, courts and palace rigid.
  for(const group of architecture){
    group.updateMatrixWorld(true);
    const replacements:{mesh:T.Mesh;parent:T.Object3D;geometry:T.BufferGeometry;matrix:T.Matrix4}[]=[];
    group.traverse(object=>{
      if(object instanceof T.Mesh)replacements.push({mesh:object,parent:object.parent!,geometry:object.geometry,matrix:object.matrixWorld.clone()});
    });
    group.clear();
    group.position.set(0,0,0);
    group.quaternion.identity();
    group.scale.setScalar(1);
    for(const {mesh,parent,geometry,matrix} of replacements){
      let ancestor:T.Object3D|null=parent;
      let visible=mesh.visible;
      while(ancestor&&ancestor!==group){visible&&=ancestor.visible;ancestor=ancestor.parent;}
      if(!visible){geometry.dispose();continue;}
      geometry.applyMatrix4(matrix);
      if(group===structure||group===trim)removeEastRun(geometry);
      const p=geometry.getAttribute('position') as T.BufferAttribute;
      for(let i=0;i<p.count;i++){
        point.fromBufferAttribute(p,i);
        const v=warped(point.x,point.y,point.z,core.includes(group));
        p.setXYZ(i,v.x,v.y,v.z);
      }
      // Flat UV islands keep their baked normals in the rigid core. The connectors follow the new grade.
      if(!core.includes(group))geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      geometry.computeBoundingBox();
      mesh.position.set(0,0,0);
      mesh.quaternion.identity();
      mesh.scale.setScalar(1);
      own(geometry);
      group.add(mesh);
    }
    root.add(group);
  }
  const outer=wallOnRoof(ground,materials,scale,perimeter,true);
  // The native east trace briefly doubles back near the gate. Collapse the return in this presentation.
  const joined:Point[]=[eastWall[0],eastWall[1],[203,198],...eastWall.slice(5)];
  const connector=wallOnRoof(ground,materials,scale,joined,false);
  for(const route of [outer,connector]){
    route.group.traverse(item=>{if(item instanceof T.Mesh)own(item.geometry);});
    root.add(route.group);
  }
  root.position.copy(ground.origin);
  root.updateMatrixWorld(true);
  const nativeWallLength=Object.entries(defense.metrics).filter(([name])=>/Ram Pol|Extended F1/.test(name))
    .reduce((n,[,v])=>n+v.length,0);
  const extent=(obj:T.Object3D)=>new T.Box3().setFromObject(obj).getSize(new T.Vector3()).toArray();
  const coreBox=core.reduce((box,object)=>box.expandByObject(object),new T.Box3());
  return {root,detail:()=>{},showDocumented:()=>{},broadTone:()=>{},nativeEvidence:undefined,
    stats:{anchor:[anchor.latitude,anchor.longitude],canonical:anchor.foundation_xyz_km,rootOrigin:root.position.toArray(),
      heading:[0,0,0],wallLengthM:nativeWallLength,footprint:extent(root),outerFootprint:extent(outer.group),
      coreExtent:coreBox.getSize(point).toArray(),wallSamples:outer.samples,wallDisplayLength:outer.displayLength,
      wallFootingMin:outer.footingMin,wallFootingBuried:outer.footingBuried,connectorFootingBuried:connector.footingBuried}};
}

export function buildWoodland(ground:Ground,atlas:T.Group,own:Own){
  const source=atlas.children.find((object):object is T.InstancedMesh=>object instanceof T.InstancedMesh&&
    /Vegetation group (5|8)$/.test(object.name))??atlas.children.find((object):object is T.InstancedMesh=>object instanceof T.InstancedMesh)!;
  const limit=1050,woodland=own(new T.InstancedMesh(source.geometry,source.material,limit));
  woodland.name='Aravalli slope woodland';
  woodland.receiveShadow=true;
  const plant=new T.Object3D(),color=new T.Color();
  let count=0;
  for(let a=-30;a<=30&&count<limit;a++)for(let b=-29;b<=29&&count<limit;b++){
    const x=a*2.25+2.08*(noise(a,b)-.5),z=b*2.25+2.08*(noise(b,a+31)-.5);
    const wx=x+ground.origin.x,wz=z+ground.origin.z,y=ground.sample(wx,wz);
    if(y===undefined)continue;
    const weight=ground.weightAt(wx,y,wz);
    if(weight<.075)continue;
    const [u,v]=ground.site.native(x,z);
    if(walls.some(line=>nearest(u,v,line)<13)||nearest(u,v,approach)<25||nearest(u,v,templeWalk)<17||
      pads.some(p=>Math.abs(u-p.x)<p.w/2+13&&Math.abs(v-p.z)<p.d/2+13)||
      (u>3&&u<205&&v>-54&&v<225&&Math.abs(u-.75*v)<27))continue;
    const clump=field(x+z*.34,z,10)*.65+field(x,z,4)*.35;
    const grade=Math.abs((ground.sample(wx+1,wz+.7)??y)-y)/1.22;
    if(clump<.34||noise(a+73,b)<.19+(1-clump)*.52+Math.min(1,grade)*.45)continue;
    const size=1.1+noise(b+147,a)**1.6*1.7;
    plant.position.set(x,y-ground.origin.y-.14,z);
    plant.rotation.y=noise(a,b+76)*Math.PI*2;
    plant.scale.set(size,size*(.85+noise(b,a+32)*.36),size);
    plant.updateMatrix();
    woodland.setMatrixAt(count,plant.matrix);
    color.setRGB(.63+clump*.19,.68+clump*.22,.50+clump*.13);
    woodland.setColorAt(count++,color);
  }
  woodland.count=count;
  woodland.computeBoundingSphere();
  return woodland;
}
