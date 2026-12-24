import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { sky } from '../code-first-phase-05-6b/environment';
import { makeMaterials, materialTextures } from '../code-first-phase-05-6c/materials';
import { amberMaterials } from './materials';
import { buildPalace } from './architecture';
import { buildSetting } from './environment';
import { amber,courts,road,height,steps,westRoad } from './site';

type Point=[number,number,number];
type Pose={name:string;eye:Point;look:Point;fov:number};
const poses:Record<string,Pose>={
  hero:{name:'Elevated Maota approach',eye:[214,170,-164],look:[24,62,-51],fov:45},
  'matched-058a':{name:'Matched 05.8A hero',eye:[177,109,-181],look:[15,64,-35],fov:42},
  massing:{name:'Palace mass and courtyard levels',eye:[228,238,-155],look:[2,64,4],fov:44},
  junction:{name:'Southern palace and ridge junction',eye:[-113,116,195],look:[-49,74,150],fov:51},
  connectivity:{name:'Wall junction diagnostics',eye:[274,290,317],look:[-33,53,15],fov:53},
  geology:{name:'Exposed Aravalli bedding',eye:[124,58,89],look:[72,42,74],fov:56},
  'elevated-frontal':{name:'Elevated frontal overview',eye:[292,167,-45],look:[15,61,3],fov:42},
  overview:{name:'Full palace complex',eye:[285,258,-288],look:[-22,44,1],fov:47},
  approach:{name:'Main approach from Maota',eye:[148,57,-152],look:[51,58,-105],fov:49},
  'suraj-pol':{name:'Documented outer entrance · Suraj Pol',eye:[91,59,-105],look:[54,58,-105],fov:54},
  'chand-pol':{name:'Western outer entrance · Chand Pol',eye:[-87,56,-108],look:[-56,54,-107],fov:57},
  'jaleb-chowk':{name:'Jaleb Chowk',eye:[27,70,-132],look:[-10,56,-82],fov:71},
  'ganesh-pol':{name:'Ganesh Pol exterior',eye:[1,68,-18],look:[2,74,14.6],fov:58},
  courtyard:{name:'Private court overview',eye:[36,115,11],look:[-1,75,54],fov:59},
  'palace-facade':{name:'Lake-facing palace façade',eye:[159,70,11],look:[48,63,26],fov:57},
  'chhatri-detail':{name:'Chhatri detail',eye:[76,91,20],look:[60,87,15],fov:42},
  'jharokha-detail':{name:'Jharokha detail',eye:[70,76,56],look:[57,72,55],fov:41},
  masonry:{name:'Masonry close-up',eye:[66,51.4,-101.4],look:[60,54,-101.5],fov:49},
  'hillside-lake':{name:'Hillside and Maota Lake',eye:[360,178,210],look:[97,28,20],fov:52},
  'defensive-walls':{name:'Defensive wall overview',eye:[-54,175,323],look:[-104,47,107],fov:54},
  'rear-overview':{name:'Rear architecture',eye:[-201,134,220],look:[-5,61,50],fov:53},
  mobile:{name:'Mobile approach framing',eye:[151,82,-137],look:[56,58,-105],fov:67},
};
const canvas=document.querySelector<HTMLCanvasElement>('#scene')!;
const choices=document.querySelector<HTMLSelectElement>('#view')!;
const reset=document.querySelector<HTMLButtonElement>('#reset')!;
const status=document.querySelector<HTMLParagraphElement>('#status')!;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const setting=new URLSearchParams(location.search);
function state(name:string,message=''){
  document.body.dataset.state=name;
  status.textContent=message;
}

async function init(){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
  if(!gl){state('fallback','This preview needs WebGL 2 for its 3D views.');return;}
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  const world=new T.Scene();
  world.fog=new T.FogExp2(0xb3c5cc,.00064);
  const atmosphere=sky();
  let leftDuringLoad=false;
  const leave=()=>{leftDuringLoad=true;};
  window.addEventListener('pagehide',leave,{once:true});
  import.meta.hot?.dispose(leave);
  const loaded=await makeMaterials('refined',renderer.capabilities.getMaxAnisotropy()).catch(error=>{
    atmosphere.geometry.dispose();
    atmosphere.material.dispose();
    renderer.dispose();
    throw error;
  }).finally(()=>window.removeEventListener('pagehide',leave));
  const {materials,loadMs}=loaded, textures=materialTextures(materials);
  const resources=new Set<{dispose():void}>([
    ...Object.values(materials),...textures,atmosphere.geometry,atmosphere.material,
  ]);
  if(leftDuringLoad){resources.forEach(resource=>resource.dispose());renderer.dispose();return;}
  const mural=amberMaterials(materials,renderer.capabilities.getMaxAnisotropy());
  resources.add(mural);
  textures.add(mural);
  const {root:palace,bases,links}=buildPalace(materials);
  const context=buildSetting(materials);
  world.add(atmosphere,palace,links.overlay,...context.roots);
  textures.add(context.tex);
  resources.add(context.tex);
  resources.add(context.leaf);
  for(const root of [palace,links.overlay,...context.roots])root.traverse(object=>{
    if(object instanceof T.InstancedMesh)resources.add(object);
    if(object instanceof T.Mesh||object instanceof T.Line)resources.add(object.geometry);
    if(root===links.overlay&&(object instanceof T.Mesh||object instanceof T.Line))resources.add(object.material as T.Material);
  });
  const sun=new T.DirectionalLight(0xffead1,3.48);
  sun.position.set(435,387,-305);
  sun.target.position.set(0,48,3);
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(innerWidth<600?1536:3072);
  Object.assign(sun.shadow.camera,{left:-295,right:295,top:255,bottom:-255,near:71,far:1180});
  sun.shadow.normalBias=.18;
  sun.shadow.bias=-.00015;
  const fill=new T.DirectionalLight(0xd3e3ec,.31);
  fill.position.set(-310,170,205);
  world.add(sun,sun.target,fill,new T.HemisphereLight(0xd5e6ff,0xa78e77,1.17));
  resources.add(sun.shadow);
  atmosphere.material.uniforms.sun.value.copy(sun.position).normalize();

  const camera=new T.PerspectiveCamera(40,1,.25,3600);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.enableDamping=false;
  controls.minDistance=3.5;
  controls.maxDistance=1080;
  controls.maxPolarAngle=Math.PI*.50;
  controls.rotateSpeed=.60;
  controls.zoomSpeed=.78;
  for(const [key,p] of Object.entries(poses))choices.add(new Option(p.name,key));
  const requested=setting.get('view')??(innerWidth<600?'mobile':'hero');
  let view=Object.hasOwn(poses,requested)?requested:'hero';
  let frame=0,draws=0,disposed=false,lost=false,dpr=1,startupMs=0;
  function render(){
    atmosphere.position.copy(camera.position);
    renderer.render(world,camera);
    draws++;
  }
  function invalidate(){
    if(frame||disposed||lost)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      render();
      if(!startupMs)startupMs=performance.now();
      state('ready');
    });
  }
  function projection(){
    const p=poses[view];
    camera.fov=canvas.clientWidth<canvas.clientHeight&&view!=='mobile'?Math.min(75,p.fov+14):p.fov;
    camera.updateProjectionMatrix();
  }
  function select(key:string){
    view=key;
    links.overlay.visible=key==='connectivity';
    const {eye,look}=poses[key];
    choices.value=key;
    camera.position.set(...eye);
    controls.target.set(...look);
    projection();
    controls.update();
    invalidate();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    dpr=Math.min(devicePixelRatio,w<600?1.35:1.60,1920/w,1440/h,Math.sqrt(1920*1080/(w*h)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    projection();
    invalidate();
  }
  const change=()=>select(choices.value);
  const resetView=(event:MouseEvent)=>{
    if(!(event instanceof PointerEvent&&event.pointerType==='touch'))select(view);
  };
  const touchReset=(event:PointerEvent)=>{
    if(event.isPrimary&&event.pointerType==='touch')select(view);
  };
  const contextLoss=(event:Event)=>{
    event.preventDefault();
    lost=true;
    cancelAnimationFrame(frame);
    frame=0;
    state('lost','Waiting for the browser to restore the graphics context…');
  };
  const contextRestored=()=>{
    lost=false;
    renderer.shadowMap.needsUpdate=true;
    invalidate();
  };
  function dispose(){
    if(disposed)return;
    disposed=true;
    cancelAnimationFrame(frame);
    controls.removeEventListener('change',invalidate);
    controls.dispose();
    choices.removeEventListener('change',change);
    reset.removeEventListener('click',resetView);
    reset.removeEventListener('pointerup',touchReset);
    window.removeEventListener('resize',resize);
    canvas.removeEventListener('webglcontextlost',contextLoss);
    canvas.removeEventListener('webglcontextrestored',contextRestored);
    window.removeEventListener('pagehide',hide);
    resources.forEach(resource=>resource.dispose());
    resources.clear();
    renderer.dispose();
    world.clear();
    state('disposed','The inspection scene has closed.');
  }
  const hide=(event:PageTransitionEvent)=>{if(!event.persisted)dispose();};
  choices.addEventListener('change',change);
  reset.addEventListener('click',resetView);
  reset.addEventListener('pointerup',touchReset);
  window.addEventListener('resize',resize);
  canvas.addEventListener('webglcontextlost',contextLoss);
  canvas.addEventListener('webglcontextrestored',contextRestored);
  window.addEventListener('pagehide',hide);
  controls.addEventListener('change',invalidate);
  import.meta.hot?.dispose(dispose);
  resize();
  select(view);

  async function measure(){
    const timer=gl!.getExtension('EXT_disjoint_timer_query_webgl2');
    const gpu:number[]=[],cpu:number[]=[];
    for(let i=0;i<20&&!disposed&&!lost;i++){
      await new Promise(requestAnimationFrame);
      const query=timer&&gl!.createQuery();
      if(query)gl!.beginQuery(timer!.TIME_ELAPSED_EXT,query);
      const start=performance.now();
      render();
      if(i>1)cpu.push(performance.now()-start);
      if(!query)continue;
      gl!.endQuery(timer!.TIME_ELAPSED_EXT);
      gl!.flush();
      try{
        for(let tries=0;tries<18&&!disposed&&!lost;tries++){
          await new Promise(requestAnimationFrame);
          if(!gl!.getQueryParameter(query,gl!.QUERY_RESULT_AVAILABLE))continue;
          if(i>1&&!gl!.getParameter(timer!.GPU_DISJOINT_EXT))gpu.push(gl!.getQueryParameter(query,gl!.QUERY_RESULT)/1e6);
          break;
        }
      }finally{gl!.deleteQuery(query);}
    }
    return {gpu,cpu};
  }
  function junctionEvidence(){
    const ray=new T.Raycaster();
    const gravity=new T.Vector3(0,-1,0);
    const facade=palace.children.filter(item=>item!==links.group);
    const endpoints=links.nodes.map(({id,point:[x,z],deck,kind})=>{
      const origin=new T.Vector3(x,deck+2,z);
      ray.set(origin,gravity);
      const hit=ray.intersectObject(links.group,true).find(i=>Math.abs(i.point.y-deck)<.92);
      return {id,kind,deck,top:hit?.point.y??null};
    });
    const openings=[
      {name:'Suraj Pol',origin:[63,51.3,-105],direction:[-1,0,0],distance:12},
      {name:'Chand Pol',origin:[-63,51.2,-107],direction:[1,0,0],distance:12},
      {name:'First Singh Pol',origin:[-10,58.3,-73],direction:[0,0,1],distance:5},
      {name:'Upper Singh Pol',origin:[-10,63.7,-61],direction:[0,0,1],distance:6},
      {name:'Ganesh Pol',origin:[3,71.36,11.5],direction:[0,0,1],distance:8},
    ].map(({name,origin,direction,distance})=>{
      ray.set(new T.Vector3().fromArray(origin),new T.Vector3().fromArray(direction));
      ray.far=distance;
      const crossed=ray.intersectObjects(facade,true);
      ray.far=Infinity;
      return {name,obstructions:crossed.map(hit=>({height:hit.point.y, distance:hit.distance,surface:hit.object.name}))};
    });
    const landings=Object.entries({...steps,suraj:road,chand:westRoad}).map(([name,path])=>{
      const [x,z,y]=path.at(-1)!;
      ray.set(new T.Vector3(x,y+.45,z),gravity);
      const hit=ray.intersectObjects(facade,true).find(i=>i.distance<1.1);
      return {name,planned:y,measured:hit?.point.y??null};
    });
    return {endpoints,openings,landings};
  }
  const inspect=()=>{
    const bad:string[]=[];
    let triangles=0;
    palace.traverse(object=>{
      if(!(object instanceof T.Mesh))return;
      const attrs=object.geometry.attributes;
      for(const key of ['position','normal','uv']){
        if(!attrs[key]||attrs[key].array.some((n:number)=>!Number.isFinite(n)))bad.push(object.name+' '+key);
      }
      const index=object.geometry.index;
      if(!index||index.count%3||index.array.some((n:number)=>n>=attrs.position.count))bad.push(object.name+' index');
      triangles+=(index?.count??0)/3;
    });
    const box=new T.Box3().setFromObject(palace);
    return {box:[box.min.toArray(),box.max.toArray()],bad,triangles,
      groups:palace.children.map(object=>object.name),courts,road,
      grade:[height(52,-105),height(200,-13)],bases,connections:{edges:links.edges,nodes:links.nodes,...junctionEvidence()},anchor:amber,trees:context.trees,outcrops:context.outcrops};
  };
  const info=()=>{
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    const channels=Object.entries(materials).map(([name,m])=>({name,colour:m.map?.colorSpace,normal:m.normalMap?.colorSpace,
      roughness:m.roughnessMap?.colorSpace,packedAO:m.aoMap===m.roughnessMap&&m.aoMap!==null,metalness:m.metalness}));
    return {draws,startupMs,loadMs,renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,
      webgl:gl.getParameter(gl.VERSION),buffer:[canvas.width,canvas.height],dpr,render:{...renderer.info.render},
      memory:{...renderer.info.memory},programs:renderer.info.programs?.length,
      view,eye:camera.position.toArray(),look:controls.target.toArray(),fov:camera.fov,reduced:reduced.matches,
      channels,resources:resources.size,images:[...textures].map(t=>({name:t.name,width:t.image.width,height:t.image.height,
        colour:t.colorSpace,anisotropy:t.anisotropy,mipmaps:t.generateMipmaps}))};
  };
  const loss=gl.getExtension('WEBGL_lose_context');
  return {info,measure,inspect,dispose,views:Object.keys(poses),lose:()=>loss?.loseContext(),restore:()=>loss?.restoreContext()};
}
try{
  const runtime=await init();
  if(import.meta.env.DEV)Object.assign(window,{amberTest:runtime});
}catch(error){
  console.error(error);
  state('fallback','The 3D preview could not initialize.');
}
