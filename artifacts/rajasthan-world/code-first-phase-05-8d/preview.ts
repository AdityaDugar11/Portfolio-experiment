import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { environment, xyz } from './terrain';
import site from './site.json';

type Vec = [number,number,number];
type Preset = { title:string; eye:Vec; target:Vec; fov:number; section?:number };
const setups: Record<string,Preset> = {
  hero: {title:'Lake-facing exterior',eye:[276,150,146],target:[23,13,47],fov:47},
  comparison: {title:'Matched historic camera',eye:[202,123,155],target:[12,10,47],fov:45},
  approach: {title:'Eastern ascent',eye:[150,113,29],target:[28,88,35],fov:44},
  suraj: {title:'Suraj Pol approach',eye:[57,107,53],target:[31,98,51.2],fov:49},
  'suraj-court': {title:'Suraj Pol courtyard front',eye:[3,91,55.5],target:[32,98,52.3],fov:43},
  chand: {title:'Chand Pol approach',eye:[-63,140,54],target:[-40,122,50.5],fov:49},
  jaleb: {title:'Jaleb Chowk',eye:[-17,155,78],target:[-4,104,50],fov:50},
  public: {title:'Public audience court',eye:[-27,14,71],target:[12,31,55],fov:52},
  ganesh: {title:'Ganesh Pol',eye:[.05,27,65],target:[0,1,60],fov:44},
  private: {title:'Private court and Aram Bagh',eye:[-11,-1,83],target:[-6,-31,60],fov:53},
  mansingh: {title:'Man Singh Palace',eye:[114,-142,106],target:[-1,-94,68],fov:45},
  'west-outer': {title:'West outer terraces',eye:[-112,147,91],target:[-32,105,47],fov:52},
  rear: {title:'Rear palace range',eye:[-125,-180,118],target:[-10,-84,67],fov:46},
  left: {title:'Southern oblique',eye:[206,-228,116],target:[10,-44,50],fov:48},
  right: {title:'Northern oblique',eye:[113,243,119],target:[-6,69,51],fov:47},
  aerial: {title:'Four courts and aerial overview',eye:[87,38,366],target:[4,12,49],fov:55},
  lake: {title:'Maota and Kesar Kyari',eye:[322,-123,134],target:[136,-37,23],fov:56},
  ridge: {title:'Ridge defenses',eye:[-235,-124,183],target:[-83,-118,74],fov:44},
  chhatri: {title:'Roof chhatri',eye:[56,-24,92],target:[34,-15,82],fov:32},
  jharokha: {title:'Lake-side jharokha',eye:[45,-28,79],target:[37,-25,76],fov:35},
  masonry: {title:'Masonry and carved bays',eye:[51,-40,71],target:[36,-39,71],fov:28},
  junction: {title:'Suraj Pol connected returns',eye:[54,118,65],target:[35,102,50],fov:52},
  'chand-junction': {title:'Chand Pol west return',eye:[-60,114,61],target:[-40,119,47],fov:47},
  section: {title:'Suraj Pol passage section',eye:[47,77,62],target:[31,98,49],fov:47,section:98.0},
  'chand-section': {title:'Chand Pol passage section',eye:[-48,104,56],target:[-40,122,48],fov:45,section:122},
};
const query=new URLSearchParams(location.search);
const stage=query.get('stage')==='clay'?'clay':query.get('stage')==='detail'?'detail':'photo';
const raw=query.get('batch')==='off';
const initialView=query.get('view') ?? 'hero';
const photo=stage==='photo';
const file=stage==='clay'?new URL('./assets/clay.glb',import.meta.url).href:
  new URL('./assets/detail.glb',import.meta.url).href;
const textureFiles=import.meta.glob('../code-first-phase-05-6c/textures/*.webp',{
  eager:true,query:'?url',import:'default',
}) as Record<string,string>;
type Maps={map:T.Texture;normal:T.Texture;arm:T.Texture};
const art:Record<string,{source:string;tint:number;scale:number;normal:number}>={
  base:{source:'ashlar',tint:0xf0ce9e,scale:3.8,normal:.47},
  ochre:{source:'plaster',tint:0xeac48a,scale:4.6,normal:.29},
  cream:{source:'plaster',tint:0xf0e1c3,scale:3.25,normal:.18},
  dressed:{source:'ashlar',tint:0xffedca,scale:2.2,normal:.32},
  red:{source:'ashlar',tint:0x9d5c42,scale:1.75,normal:.26},
  roof:{source:'paving',tint:0xe3d6bf,scale:3.5,normal:.32},
  paving:{source:'paving',tint:0xf2e6d5,scale:3.4,normal:.38},
  wood:{source:'wood',tint:0xa87d57,scale:2.1,normal:.32},
  fresco:{source:'plaster',tint:0xc29364,scale:1.7,normal:.14},
  green_inlay:{source:'plaster',tint:0x6e8d79,scale:2.1,normal:.12},
};
const state=document.body.dataset;
const status=document.querySelector('#status') as HTMLElement;
const selection=document.querySelector('#view') as HTMLSelectElement;
const lightChoice=document.querySelector('#light') as HTMLSelectElement;
const reset=document.querySelector('#reset') as HTMLButtonElement;

if(query.has('review')) document.body.setAttribute('data-review','');
for(const [key,{title}] of Object.entries(setups)){
  const opt=document.createElement('option'); opt.value=key; opt.textContent=title; selection.append(opt);
}
selection.value=initialView in setups?initialView:'hero';
lightChoice.value=query.get('light')==='neutral'?'neutral':'cinematic';

function groupPath(mesh:T.Object3D) {
  let current=mesh.parent;
  while(current?.parent && current.parent.name!=='amber') current=current.parent;
  return current?.name || 'site';
}

function project(geometry:T.BufferGeometry,metres:number) {
  const points=geometry.getAttribute('position');
  const uv=new Float32Array(points.count*2);
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),edge=new T.Vector3(),normal=new T.Vector3();
  const group=[a,b,c];
  for(let i=0;i<points.count;i+=3){
    a.fromBufferAttribute(points,i); b.fromBufferAttribute(points,i+1); c.fromBufferAttribute(points,i+2);
    normal.subVectors(b,a).cross(edge.subVectors(c,a));
    const x=Math.abs(normal.x),y=Math.abs(normal.y),z=Math.abs(normal.z);
    const axes=y>=x&&y>=z?['x','z'] as const:x>=z?['z','y'] as const:['x','y'] as const;
    const sign=(y>=x&&y>=z?-normal.y:x>=z?-normal.x:normal.z)<0?-1:1;
    for(let j=0;j<3;j++){
      uv[2*(i+j)]=sign*group[j][axes[0]]/metres;
      uv[2*(i+j)+1]=group[j][axes[1]]/metres;
    }
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
}

async function loadMaps(sources:string[], anisotropy:number) {
  const textures = new Map<string,Maps>();
  const loader=new T.TextureLoader();
  await Promise.all(sources.map(async (source)=>{
    const [map,normal,arm]=await Promise.all(['color','normal','arm'].map(async (kind)=>{
      const asset=textureFiles['../code-first-phase-05-6c/textures/'+source+'-'+kind+'.webp'];
      if(!asset) throw new Error('Missing '+source+' '+kind);
      const texture=await loader.loadAsync(asset);
      texture.colorSpace=kind==='color'?T.SRGBColorSpace:T.NoColorSpace;
      texture.wrapS=texture.wrapT=T.RepeatWrapping;
      texture.anisotropy=anisotropy;
      return texture;
    }));
    textures.set(source,{map,normal,arm});
  }));
  return textures;
}
function sortedTiming(values:number[]) {
  const series=[...values].sort((a,b)=>a-b);
  const center=(series.length-1)/2;
  return { samples:series.length, median:(series[Math.floor(center)]+series[Math.ceil(center)])/2,
           p95:series[Math.ceil(series.length*.95)-1], values };
}

let dispose:()=>void=()=>{};
export const previewReady=async()=>{
  const start=performance.now();
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  const canvas=renderer.domElement;
  document.body.append(canvas);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.localClippingEnabled=true;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.03;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(46,1,.35,1600);
  const controls=new OrbitControls(camera,canvas);
  controls.minDistance=2.4;
  controls.maxDistance=690;
  controls.maxPolarAngle=Math.PI*.53;
  controls.enableDamping=false;
  const gl=renderer.getContext() as WebGL2RenderingContext;
  const source=await new GLTFLoader().loadAsync(file);
  const sources=new Set<string>();
  source.scene.traverse(obj=>{
    if(obj instanceof T.Mesh && art[obj.material.name]) sources.add(art[obj.material.name].source);
  });
  const maps=photo?await loadMaps([...sources,'rock'],Math.min(6,renderer.capabilities.getMaxAnisotropy())):new Map<string,Maps>();
  const env=environment(photo,maps.get('rock')??null);
  scene.add(env.group);
  const hemi=new T.HemisphereLight(0xf2f3ff,0xa78c68,2.05);
  const sun=new T.DirectionalLight(0xffdfae,2.85);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-242,right:242,top:237,bottom:-237,near:12,far:850});
  sun.shadow.normalBias=.26;
  sun.shadow.bias=-.00009;
  scene.add(hemi,sun,sun.target);

  const architecture=new T.Group();
  const materialByName=new Map<string,T.MeshStandardMaterial>();
  const old=new Set<T.BufferGeometry|T.Material>();
  const materialSets=new Map<string,{material:T.MeshStandardMaterial;parts:T.BufferGeometry[]}>();
  const objects:{name:string;region:string;material:string;triangles:number}[]=[];
  const localFaces:T.Mesh[]=[];
  const nearDetails=new Set<T.Mesh>();
  const repeated=new Map<string,{geometry:T.BufferGeometry;material:T.MeshStandardMaterial;transforms:T.Matrix4[]}>();
  const isSmallDetail=(name:string)=>/(_jali_|_frieze_ornament_|_screen_)/.test(name);
  const canInstance=(name:string)=>/(_merlon|_frieze_ornament_)/.test(name);
  const glb=source.parser.json;
  source.scene.updateMatrixWorld(true);
  source.scene.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return;
    const {geometry,material}=obj;
    const name=material.name;
    const region=groupPath(obj);
    const tri=(geometry.index?.count??geometry.getAttribute('position').count)/3;
    objects.push({name:obj.name,region,material:name,triangles:tri});
    old.add(geometry); old.add(material);
    const spec=art[name];
    let mat=materialByName.get(name);
    if(!mat){
      const tex=spec&&maps.get(spec.source);
      mat=new T.MeshStandardMaterial({
        name,color:photo?(spec?.tint??0x76804a):0xbab29f,roughness:.91,
        map:tex?.map??null,normalMap:tex?.normal??null,roughnessMap:tex?.arm??null,
        aoMap:tex?.arm??null,aoMapIntensity:name==='base'?.64:.42,
        normalScale:new T.Vector2(spec?.normal??.2,spec?.normal??.2),
      });
      if(tex && (name==='cream'||name==='paving'||name==='ochre'||name==='base'||name==='roof'||name==='wood')){
        mat.onBeforeCompile=shader=>{
          shader.vertexShader='varying vec3 vMasonry;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>','#include <begin_vertex>\nvMasonry = position;');
          const brightness=name==='paving'?2.15:name==='base'?1.48:name==='roof'?1.82:name==='wood'?1.45:1.20;
          shader.fragmentShader='varying vec3 vMasonry;\n'+shader.fragmentShader.replace('#include <map_fragment>',
            '#include <map_fragment>\n'+
            'float runoff=0.98+0.023*sin(vMasonry.x*4.27+vMasonry.z*7.18+sin(vMasonry.z*.7+vMasonry.y*.23))*sin(vMasonry.y*.87+vMasonry.x*.41);'+
            'float exposed=0.94+0.10*smoothstep(21.0,74.0,vMasonry.y);'+
            'diffuseColor.rgb *= '+brightness.toFixed(3)+' * runoff * exposed;');
        };
        mat.customProgramCacheKey=()=>name;
      }
      materialByName.set(name,mat);
    }
    if(!raw&&canInstance(obj.name)){
      const center=obj.getWorldPosition(new T.Vector3());
      const key=region+'/'+Math.floor(center.x/46)+'/'+Math.floor(center.z/48)+'/'+name+'/'+geometry.uuid;
      if(!repeated.has(key)) repeated.set(key,{geometry,material:mat,transforms:[]});
      repeated.get(key)!.transforms.push(obj.matrixWorld.clone());
      return;
    }
    const g=(geometry.index?geometry.toNonIndexed():geometry.clone()) as T.BufferGeometry;
    g.applyMatrix4(obj.matrixWorld);
    for(const attribute of Object.keys(g.attributes)){
      if(attribute!=='position'&&attribute!=='normal')g.deleteAttribute(attribute);
    }
    project(g,spec?.scale??2.7);
    g.computeBoundingSphere();
    if(raw||name==='wood'){
      const part=new T.Mesh(g,mat);
      part.name=obj.name;
      if(isSmallDetail(obj.name))nearDetails.add(part);
      localFaces.push(part);
      return;
    }
    const center=g.boundingSphere!.center;
    const suffix=isSmallDetail(obj.name)?'/near':'';
    const key=region+'/'+Math.floor(center.x/46)+'/'+Math.floor(center.z/48)+'/'+name+suffix;
    if(!materialSets.has(key))materialSets.set(key,{material:mat,parts:[]});
    materialSets.get(key)!.parts.push(g);
  });
  for(const [label,{material,parts}] of materialSets){
    const packed=mergeGeometries(parts);
    if(!packed)throw new Error('Batch attributes differ in '+label);
    parts.forEach(g=>g.dispose());
    packed.computeBoundingSphere();
    const batch=new T.Mesh(packed,material); batch.name=label;
    if(label.endsWith('/near'))nearDetails.add(batch);
    localFaces.push(batch);
  }
  for(const [label,{geometry,material,transforms}] of repeated){
    const g=geometry.index?geometry.toNonIndexed():geometry.clone();
    for(const attr of Object.keys(g.attributes)){
      if(attr!=='position'&&attr!=='normal')g.deleteAttribute(attr);
    }
    project(g,art[material.name]?.scale??2.2);
    const inst=new T.InstancedMesh(g,material,transforms.length);
    transforms.forEach((matrix,i)=>inst.setMatrixAt(i,matrix));
    inst.computeBoundingSphere();
    inst.name=label;
    if(label.includes('frieze_ornament'))nearDetails.add(inst);
    localFaces.push(inst);
  }
  for(const mesh of localFaces){
    mesh.castShadow=true; mesh.receiveShadow=true;
    architecture.add(mesh);
  }
  scene.add(architecture);
  // Keep originals only long enough to test the unbatched portal meshes.
  const rayClear=(name:string,from:Vec,to:Vec)=>{
    const named=source.scene.getObjectByName(name);
    if(!named) return null;
    const a=xyz(from),b=xyz(to);
    const dir=b.clone().sub(a);
    const ray=(h:number)=>new T.Raycaster(a.clone().add(new T.Vector3(0,h,0)),dir.clone().normalize(),0,dir.length())
      .intersectObject(named,true).length;
    return {forward:ray(0),above:ray(7),
      reverse:new T.Raycaster(b,dir.normalize().negate(),0,a.distanceTo(b)).intersectObject(named,true).length};
  };
  const portal={
    suraj:rayClear('suraj_pol',[40,98,47.2],[28,98,47.2]),
    chand:rayClear('chand_pol',[-46,122,46.7],[-34,122,46.7]),
    ganesh:rayClear('ganesh_pol',[0,5,56],[0,-4,56]),
  };
  const routeAudit=Object.fromEntries((['suraj','chand'] as const).map(name=>{
    const {points}=site.routes[name];
    const paving=source.scene.getObjectByName(name+'_route');
    const blockers:string[]=[];
    let maxStepError=0, maxGrade=0, samples=0, hits=0;
    for(let i=1;i<points.length;i++){
      const a=xyz(points[i-1] as Vec),b=xyz(points[i] as Vec),delta=b.clone().sub(a);
      const horizontal=Math.hypot(delta.x,delta.z);
      maxGrade=Math.max(maxGrade,Math.abs(delta.y)/horizontal);
      const direction=delta.clone().normalize();
      const above=new T.Vector3(0,1.45,0);
      const found=new T.Raycaster(a.clone().add(above),direction,.01,delta.length()-.01)
        .intersectObject(source.scene,true);
      for(const hit of found)blockers.push(hit.object.name);
      const sampleCount=Math.ceil(horizontal/2.2);
      for(let j=0;j<sampleCount;j++){
        const position=a.clone().lerp(b,(j+.5)/sampleCount);
        samples++;
        if(!paving)continue;
        const visible=new T.Raycaster(position.clone().add(new T.Vector3(0,1,0)),new T.Vector3(0,-1,0),0,3)
          .intersectObject(paving,true)[0];
        if(visible){
          hits++;
          maxStepError=Math.max(maxStepError,Math.abs(visible.point.y-position.y));
        }
      }
    }
    return [name,{samples,hits,maxStepError,maxGrade,blockers:[...new Set(blockers)]}];
  }));
  for(const item of old) item.dispose();

  let lost=false, frame=0, requested=false, restored=0;
  const first={submitted:null as number|null,postDraw:null as number|null};
  const modelDiameter=185;
  let near=true;
  function draw(){
    if(lost)return;
    requested=false;
    const showDetails=camera.position.distanceTo(controls.target)<modelDiameter;
    if(showDetails!==near){
      near=showDetails;
      for(const mesh of nearDetails)mesh.visible=near;
      renderer.shadowMap.needsUpdate=true;
    }
    renderer.render(scene,camera);
    if(first.submitted===null){
      first.submitted=performance.now()-start;
      requestAnimationFrame(()=>{if(first.postDraw===null)first.postDraw=performance.now()-start;});
    }
  }
  function invalidate(){ if(!requested){requested=true;frame=requestAnimationFrame(draw);} }
  function lighting(){
    const neutral=lightChoice.value==='neutral'||!photo;
    scene.background=new T.Color(neutral?0xd9dfe3:0xd6e3e5);
    scene.fog=new T.FogExp2(neutral?0xd9dfe3:0xd6e3e5,.00122);
    sun.color.set(neutral?0xfff7ed:0xffe0b0);
    sun.intensity=neutral?2.42:3.16;
    hemi.intensity=neutral?1.82:1.84;
    sun.position.copy(neutral?xyz([190,140,194]):xyz([291,-146,150]));
    sun.target.position.set(0,34,0);
    renderer.shadowMap.needsUpdate=true;
    invalidate();
  }
  function setView(key:string){
    const setup=setups[key]??setups.hero;
    camera.position.copy(xyz(setup.eye));
    controls.target.copy(xyz(setup.target));
    const portrait=innerWidth/innerHeight<0.85;
    if(portrait && ['hero','comparison','aerial','left','right','lake','rear','ridge'].includes(key)){
      const cameraOffset=camera.position.clone().sub(controls.target);
      const back=T.MathUtils.clamp(0.99*innerHeight/innerWidth,1,2.28);
      camera.position.copy(controls.target).addScaledVector(cameraOffset,back);
    }
    camera.fov=setup.fov+(portrait?7:0);
    camera.updateProjectionMatrix();
    controls.update();
    const cut=setup.section===undefined?[]:[new T.Plane(new T.Vector3(0,0,-1),-setup.section)];
    for(const mat of materialByName.values()){
      mat.clippingPlanes=cut;
      mat.clipShadows=true;
      mat.needsUpdate=true;
    }
    renderer.shadowMap.needsUpdate=true;
    invalidate();
  }
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));
    renderer.setSize(innerWidth,innerHeight);
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
    invalidate();
  }
  function contextLost(event:Event){
    event.preventDefault();
    lost=true; requested=false; cancelAnimationFrame(frame);
    state.state='lost'; status.textContent='WebGL paused. Restoring renderer…';
  }
  function contextRestored(){
    lost=false;
    restored++;
    state.state='ready';
    renderer.shadowMap.needsUpdate=true;
    invalidate();
  }
  const onSelect=()=>setView(selection.value);
  selection.addEventListener('change',onSelect);
  lightChoice.addEventListener('change',lighting);
  reset.addEventListener('click',onSelect);
  window.addEventListener('resize',resize);
  controls.addEventListener('change',invalidate);
  canvas.addEventListener('webglcontextlost',contextLost);
  canvas.addEventListener('webglcontextrestored',contextRestored);
  resize();
  lighting();
  onSelect();
  draw();
  state.state='ready';

  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const vendor=gl.getExtension('WEBGL_debug_renderer_info');
  const review={
    info:()=>({
      stage,raw,view:selection.value,three:T.REVISION,webgl:gl.getParameter(gl.VERSION),
      renderer:vendor?gl.getParameter(vendor.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
      nodes:glb.nodes.length,meshDefinitions:glb.meshes.length,placementCount:objects.length,
      placedTriangles:objects.reduce((sum,o)=>sum+o.triangles,0),
      meshTriangles:glb.meshes.reduce((sum:number,m:{primitives:{indices:number}[]})=>sum+
        m.primitives.reduce((n,p)=>n+glb.accessors[p.indices].count/3,0),0),
      packed:localFaces.length,instancedBatches:repeated.size,nearDetailsVisible:near,drawCalls:renderer.info.render.calls,  triangles:renderer.info.render.triangles,
      residentTextures:renderer.info.memory.textures,terrainTriangles:env.terrainTriangles,first,portal,routeAudit,restored,
      camera:camera.position.toArray(),target:controls.target.toArray(),
      estimatedSourceTextures:Array.from(maps,([name,value])=>{
        const {width,height}=value.map.image;
        return {name,width,height,bytes:Math.round(width*height*4*3*4/3)};
      }),
      assets:performance.getEntriesByType('resource').filter(e=>/\.(glb|webp)$/.test(e.name))
        .map(e=>({name:new URL(e.name).pathname,bytes:(e as PerformanceResourceTiming).encodedBodySize})),
    }),
    measure:async()=>{
      if(!ext)return { reason:'GPU timer query unavailable' };
      renderer.render(scene,camera);
      const values:number[]=[];
      for(let sample=0;sample<21;sample++){
        const q=gl.createQuery();
        if(!q) continue;
        gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
        renderer.render(scene,camera);
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        for(let attempt=0;attempt<9;attempt++){
          await new Promise(requestAnimationFrame);
          if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
            if(!gl.getParameter(ext.GPU_DISJOINT_EXT)&&sample>2)values.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);
            break;
          }
        }
        gl.deleteQuery(q);
      }
      return values.length?sortedTiming(values):{reason:'no valid GPU timer samples'};
    },
    context:async()=>{
      const context=gl.getExtension('WEBGL_lose_context');
      if(!context) return false;
      canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>context.restoreContext(),80),{once:true});
      context.loseContext();
      return true;
    },
    dispose:()=>{
      dispose();
      return {geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};
    },
  };
  Object.assign(window,{amberReview:review});

  dispose=()=>{
    if(state.state==='disposed')return;
    cancelAnimationFrame(frame);
    window.removeEventListener('resize',resize);
    controls.removeEventListener('change',invalidate);
    controls.dispose();
    selection.removeEventListener('change',onSelect);
    lightChoice.removeEventListener('change',lighting);
    reset.removeEventListener('click',onSelect);
    canvas.removeEventListener('webglcontextlost',contextLost);
    canvas.removeEventListener('webglcontextrestored',contextRestored);
    const assets=new Set<{dispose:()=>void}>();
    scene.traverse(obj=>{
      if(obj instanceof T.InstancedMesh) assets.add(obj);
      if(obj instanceof T.Mesh){assets.add(obj.geometry);assets.add(obj.material);}
    });
    for(const map of maps.values())for(const texture of Object.values(map))assets.add(texture);
    assets.add(sun.shadow);
    for(const asset of assets) asset.dispose();
    if('getRenderTarget' in env.water && typeof env.water.getRenderTarget==='function'){
      (env.water.getRenderTarget() as T.WebGLRenderTarget).dispose();
    }
    renderer.dispose();
    canvas.remove();
    state.state='disposed';
    status.textContent='Preview closed.';
  };
};

window.addEventListener('pagehide',event=>{if(!event.persisted)dispose();});

previewReady().catch((error)=>{
  state.state='error'; status.textContent=String(error); console.error(error);
});
