import * as T from 'three';
import { entrances, fortifications } from '../code-first-phase-05-6b/fortifications';
import { cinematicEntrance, courts } from '../code-first-phase-05-6b/forecourt';
import { buildings } from '../code-first-phase-05-6b/palaces';
import { outcrops, vegetation } from '../code-first-phase-05-6b/environment';
import { anchor, field, noise, height } from '../code-first-phase-05-6b/site';
import { closeBastionSeams, mapArchReveals, structureEvidence } from '../code-first-phase-05-6c/mapping';
import type { Materials } from '../code-first-phase-05-6c/materials';
import type { seatKumbhalgarh } from './ground';

type Ground=ReturnType<typeof seatKumbhalgarh>;
type Owned={dispose():void};

function inMetres(materials:Materials,origin:T.Vector3,scale:number){
  for(const material of Object.values(materials)){
    const compile=material.onBeforeCompile, key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=> '057a-native-samplers-'+key;
    material.onBeforeCompile=(shader,renderer)=>{
      compile(shader,renderer);
      shader.uniforms.kumbhNativeOrigin={value:origin};
      shader.uniforms.kumbhNativeScale={value:scale};
      shader.vertexShader=shader.vertexShader.replace(
        'vSurface=(modelMatrix*surfacePosition).xyz;',
        'vSurface=((modelMatrix*surfacePosition).xyz-kumbhNativeOrigin)/kumbhNativeScale;');
      if(shader.vertexShader.includes('vSurface=((')){
        shader.vertexShader='uniform vec3 kumbhNativeOrigin; uniform float kumbhNativeScale;\n'+shader.vertexShader;
      }
    };
  }
}

function seatInstances(mesh:T.InstancedMesh,ground:Ground,scale:number,cover:number,small=false,foliage=false){
  const vertex=new T.Matrix4(),color=new T.Color();
  let n=0;
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,vertex);
    const [x,y,z]=vertex.elements.slice(12,15), wx=ground.origin.x+x*scale,wz=ground.origin.z+z*scale;
    const influence=ground.weightAt(wx,y*scale+ground.origin.y,wz);
    let density=cover;
    if(influence<.83)density*=.45+influence*.55;
    if(influence<.09||noise(54+i,791)>density)continue;
    const sampled=ground.sample(wx,wz);
    if(sampled===undefined)continue;
    const stemOffset=small?y-height(x,z):-0.2;
    vertex.elements[13]=(sampled-ground.origin.y)/scale+(small?Math.min(-.15,stemOffset):stemOffset);
    mesh.setMatrixAt(n,vertex);
    mesh.getColorAt(i,color);
    if(influence<.85)color.multiplyScalar(.81+influence*.19);
    if(foliage){
      const woodland=.60+field(x+90,z,106)*.26;
      color.multiplyScalar(woodland);
      color.g*=.9;
    }
    mesh.setColorAt(n,color);
    n++;
  }
  mesh.count=n;
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  mesh.computeBoundingSphere();
}

function transitionCanopy(source:T.InstancedMesh,ground:Ground,scale:number){
  const maximum=1200;
  const grove=new T.InstancedMesh(source.geometry,source.material,maximum), plant=new T.Object3D(), tint=new T.Color();
  grove.name='Aravalli transition woodland';
  let count=0;
  for(let j=-79;j<47&&count<maximum;j++)for(let i=-34;i<77&&count<maximum;i++){
    const x=i*24+(noise(i,61+j)-.5)*25,z=j*24+(noise(j,82+i)-.5)*25;
    const wx=ground.origin.x+x*scale,wz=ground.origin.z+z*scale;
    const y=ground.sample(wx,wz);
    if(y===undefined)continue;
    const w=ground.weightAt(wx,y,wz);
    if(w<.10||w>.88||ground.siteDistance(x,z)<85)continue;
    const cluster=field(x+z*.4,z,131)*.63+field(x,z,57)*.37;
    const sy=ground.sample(wx+.45,wz+.45)??y;
    const grade=Math.abs(sy-y)/.63;
    if(noise(i+341,j)<.38+(1-cluster)*.34+grade*.32)continue;
    const size=3.2+noise(j+41,i)**1.8*4.7;
    plant.position.set(x,(y-ground.origin.y)/scale-.28,z);
    plant.rotation.y=noise(j,i+711)*6.283;
    plant.scale.set(size,size*(.81+noise(i,j)*.23),size);
    plant.updateMatrix();
    grove.setMatrixAt(count,plant.matrix);
    tint.setRGB(.49+cluster*.19,.56+cluster*.14,.43+cluster*.15);
    grove.setColorAt(count,tint);
    count++;
  }
  grove.count=count;
  grove.receiveShadow=true;
  grove.computeBoundingSphere();
  return grove;
}

export function buildKumbhalgarh(materials:Materials,native:(x:number,z:number)=>number,ground:Ground,
  scale:number,own:<Item extends Owned>(value:Item)=>Item){
  const defense=fortifications(materials,native);
  const {g:access,documented}=entrances(materials);
  const cinematic=cinematicEntrance(materials),plaza=courts(materials),palace=buildings(materials);
  const architecture=[...defense.objects,access,cinematic,plaza,...palace];
  const seams=[cinematic,documented,...defense.objects].map(closeBastionSeams);
  const reveals=mapArchReveals(architecture);
  const trees=vegetation(materials,native), rocks=outcrops(materials,native);
  const plants=trees.group.children.filter((item):item is T.InstancedMesh=>item instanceof T.InstancedMesh);
  for(const [i,item] of plants.entries())seatInstances(item,ground,scale,i===2||i===3?.52:1,false,i!==5);
  seatInstances(rocks.mesh,ground,scale,.66,true);
  const transition=transitionCanopy(plants[2],ground,scale);
  plants.forEach(item=>{item.castShadow=false;});
  rocks.mesh.castShadow=false;
  const detailed=[plants[0],plants[1],plants[4],plants[5],rocks.mesh];
  const root=new T.Group();
  root.name='Kumbhalgarh exterior';
  root.add(...architecture,trees.group,rocks.mesh,transition);
  // Own the native materials, but keep their authored maps and vertex positions.
  root.traverse(object=>{
    if(object instanceof T.Mesh){own(object.geometry);own(object.material);}
    if(object instanceof T.InstancedMesh)own(object);
  });
  own(trees.foliageMap);
  inMetres(materials,ground.origin,scale);
  const broadTone=([
    [materials.rubble,1.31],[materials.dressed,1.24],[materials.trim,1.21],[materials.plaster,1.27],
  ] as const).map(([surface,gain])=>({surface,gain,base:surface.color.clone()}));
  const bounds=new T.Box3();
  for(const group of architecture)bounds.expandByObject(group);
  const wallLength=Object.entries(defense.metrics).filter(([name])=>/Ram Pol|Extended F1/.test(name))
    .reduce((n,[,v])=>n+v.length,0);
  const nativeEvidence=()=>structureEvidence(architecture.map(group=>group.clone()));
  root.position.copy(ground.origin);
  root.scale.setScalar(scale);
  const apronPlants=plants.map(mesh=>{
    const impacted:[number,number,number][]=[];
    for(let i=0;i<mesh.count;i++){
      const off=i*16, x=mesh.instanceMatrix.array[off+12],y=mesh.instanceMatrix.array[off+13],z=mesh.instanceMatrix.array[off+14];
      const rise=ground.localApron(x,z);
      if(Math.abs(rise)>.001)impacted.push([off+13,y,rise]);
    }
    return {mesh,impacted};
  });
  function showDocumented(value:boolean){
    cinematic.visible=plaza.visible=!value;
    documented.visible=value;
    ground.setDocumented(value);
    for(const {mesh,impacted} of apronPlants){
      for(const [slot,y,rise] of impacted)mesh.instanceMatrix.array[slot]=y+(value?rise:0);
      if(impacted.length)mesh.instanceMatrix.needsUpdate=true;
    }
  }
  showDocumented(false);
  return {root,showDocumented,detail:(on:boolean)=>detailed.forEach(object=>{object.visible=on;}),
    broadTone:(enabled:boolean)=>broadTone.forEach(({surface,gain,base})=>surface.color.copy(base).multiplyScalar(enabled?gain:1)),
    stats:{anchor:[anchor.latitude,anchor.longitude],canonical:anchor.foundation_xyz_km,
      rootOrigin:root.position.toArray(),heading:root.rotation.toArray().slice(0,3),
      nativeBounds:[bounds.min.toArray(),bounds.max.toArray()],wallLengthM:wallLength,
      axis:'east +X, up +Y, north -Z',seams,reveals,vegetation:plants.map(item=>item.count),
      rockInstances:rocks.mesh.count,transitionPlants:transition.count},nativeEvidence};
}

/** Temporarily suppress atlas scrub where the continuous roof carries native woodland. */
export function prepareAravalliVegetation(root:T.Group,ground:Ground){
  const undo:(()=>void)[]=[];
  let cleared=0;
  const [min,max]=ground.stats.transitionBounds;
  for(const object of root.children){
    if(!(object instanceof T.InstancedMesh)||!object.visible||!object.count||!object.instanceColor)continue;
    const n=object.count, mat=object.instanceMatrix,col=object.instanceColor;
    let saved:[typeof mat.array,typeof col.array]|undefined;
    let next=0;
    for(let i=0;i<n;i++){
      const offset=i*16,x=mat.array[offset+12],y=mat.array[offset+13],z=mat.array[offset+14];
      const weight=x>=min[0]&&x<=max[0]&&z>=min[2]&&z<=max[2]?ground.weightAt(x,y,z):0;
      const remove=weight>.14+noise(i,43)*.56;
      if(weight>0&&!saved)saved=[mat.array.slice(),col.array.slice()];
      if(remove){cleared++;continue;}
      if(saved){
        mat.array.copyWithin(next*16,offset,offset+16);
        col.array.copyWithin(next*3,i*3,i*3+3);
        if(weight>0)mat.array[next*16+13]=ground.sample(x,z)??y;
      }
      next++;
    }
    if(!saved)continue;
    const [matrices,colors]=saved;
    object.count=next;
    mat.needsUpdate=col.needsUpdate=true;
    undo.push(()=>{
      object.count=n;
      mat.array.set(matrices);
      col.array.set(colors);
      mat.needsUpdate=col.needsUpdate=true;
    });
  }
  return {cleared,restore:()=>undo.forEach(fn=>fn())};
}
