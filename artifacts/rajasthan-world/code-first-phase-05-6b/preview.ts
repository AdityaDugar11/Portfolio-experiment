import {
  ACESFilmicToneMapping, DirectionalLight, FogExp2, HemisphereLight, InstancedMesh, Mesh, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { entrances, fortifications } from './fortifications';
import { cinematicEntrance, courts } from './forecourt';
import { buildings } from './palaces';
import { anchor, height, ram, walls } from './site';
import { documentedApron, outcrops, sky, terrain, vegetation } from './environment';
import { makeMaterials, materialTextures } from './materials';

type Pose={name:string;eye:[number,number,number];look:[number,number,number];fov:number};
const poses:Record<string,Pose>={
  hero:{name:'Cinematic hero',eye:[260,139.4,320],look:[118,88.4,131],fov:36.4},
  matched:{name:'05.6A matched camera',eye:[207,133,257],look:[148,107,162],fov:43},
  'ram-pol':{name:'Documented Ram Pol',eye:[154,93,225],look:[158,89,187],fov:49},
  overview:{name:'Three-quarter overview',eye:[-130,254,437],look:[112,111,103],fov:39},
  aerial:{name:'Full-site aerial',eye:[650,2450,1590],look:[530,44,-352],fov:45},
  entrance:{name:'Interpreted entrance frontal',eye:[196,100,233],look:[159,94,189],fov:53},
  approach:{name:'Ascending approach',eye:[190,75,225],look:[160,92,192],fov:60},
  palace:{name:'Summit palaces',eye:[113,207,99],look:[10,157,-3],fov:40},
  courtyard:{name:'Courtyards and terraces',eye:[88,171,101],look:[14,152,26],fov:52},
  rampart:{name:'Defensive wall and bastion',eye:[212,101,228],look:[177,90,195],fov:46},
  masonry:{name:'Close masonry',eye:[154,82,214],look:[151,86,199],fov:44},
  terrain:{name:'Exposed shoulder',eye:[188,86,260],look:[147,76,223],fov:47},
  forest:{name:'Wooded eastern ridge',eye:[326,123,257],look:[270,92,173],fov:52},
  'medium-masonry':{name:'Bastion masonry',eye:[188,91,227],look:[178,90,198],fov:47},
  side:{name:'East elevation',eye:[490,176,57],look:[128,119,95],fov:46},
  rear:{name:'Rear elevation',eye:[-154,192,-281],look:[52,119,35],fov:46},
  distant:{name:'Distant silhouette',eye:[786,198,879],look:[112,118,40],fov:25},
  'mobile-overview':{name:'Mobile overview',eye:[254,159,301],look:[143,107,164],fov:48},
  'mobile-entrance':{name:'Mobile entrance',eye:[204,99,241],look:[158,92,189],fov:60},
};
const canvas=document.querySelector<HTMLCanvasElement>('#scene')!;
const choices=document.querySelector<HTMLSelectElement>('#view')!;
const reset=document.querySelector<HTMLButtonElement>('#reset')!;
const status=document.querySelector<HTMLParagraphElement>('#status')!;
function state(name:string,message=''){
  document.body.dataset.state=name;
  status.textContent=message;
}
type GPUResult={gpu:number[];cpu:number[];drawIntervals:number[]};
type TestWindow=Window & { fortTest?: ReturnType<typeof init> };
const testing=import.meta.env.DEV;

function init(){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
  if(!gl){state('fallback','This preview needs WebGL 2 for its 3D views.');return;}
  const renderer=new WebGLRenderer({canvas,context:gl,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.toneMapping=ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.13;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;

  const world=new Scene();
  const haze=new FogExp2(0x98b0bf,.00031);
  world.fog=haze;
  const atmosphere=sky();
  const materials=makeMaterials(), textures=materialTextures(materials);
  const ground=terrain(materials);
  const defensive=fortifications(materials,ground.surface), trees=vegetation(materials,ground.surface);
  const rocks=outcrops(materials,ground.surface);
  textures.add(trees.foliageMap);
  const {g:access,documented}=entrances(materials);
  const interpretation=cinematicEntrance(materials), plaza=courts(materials);
  const apron=documentedApron(materials,ground.surface);
  world.add(atmosphere,ground.mesh,apron,rocks.mesh,...defensive.objects,access,interpretation,plaza,...buildings(materials),trees.group);
  world.add(new HemisphereLight(0xd9e8ff,0x9a815d,1.38));
  const sun=new DirectionalLight(0xffe2b0,3.38);
  sun.position.set(247,399,559);
  sun.target.position.set(121,93,89);
  sun.castShadow=true;
  sun.shadow.mapSize.set(3072,3072);
  Object.assign(sun.shadow.camera,{left:-247,right:247,top:244,bottom:-244,near:50,far:1010});
  sun.shadow.normalBias=.33;
  sun.shadow.bias=-.00012;
  world.add(sun,sun.target);

  const camera=new PerspectiveCamera(40,1,.25,15000);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.enableDamping=false;
  controls.minDistance=6;
  controls.maxDistance=3400;
  controls.maxPolarAngle=Math.PI*.505;
  controls.rotateSpeed=.59;
  controls.zoomSpeed=.74;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');

  for(const [key,p] of Object.entries(poses))choices.add(new Option(p.name,key));
  const requested=new URLSearchParams(location.search).get('view')??'hero';
  let view=Object.hasOwn(poses,requested)?requested:'hero';
  let frame=0, draws=0, disposed=false, lost=false, dpr=1, startupMs=0;
  function render(){
    atmosphere.position.copy(camera.position);
    haze.density=.00030-Math.min(.000212,Math.max(0,camera.position.y-240)*.00000011);
    renderer.render(world,camera);
    draws++;
  }
  function request(){
    if(frame||disposed||lost)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      render();
      if(!startupMs)startupMs=performance.now();
      state('ready');
    });
  }
  function select(key:string){
    view=key;
    const showDocumented=key==='ram-pol';
    if(documented.visible!==showDocumented)renderer.shadowMap.needsUpdate=true;
    documented.visible=apron.visible=showDocumented;
    interpretation.visible=plaza.visible=!showDocumented;
    const p=poses[key];
    choices.value=key;
    camera.position.set(...p.eye);
    controls.target.set(...p.look);
    camera.fov=canvas.clientWidth<canvas.clientHeight&&!key.startsWith('mobile')
      ? Math.min(74,p.fov+16):p.fov;
    camera.updateProjectionMatrix();
    controls.update();
    request();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    dpr=Math.min(devicePixelRatio,1.5,1920/w,1440/h,Math.sqrt(1920*1080/(w*h)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.fov=w<h&&!view.startsWith('mobile')?Math.min(74,poses[view].fov+16):poses[view].fov;
    camera.updateProjectionMatrix();
    request();
  }
  const changed=()=>select(choices.value);
  const resetView=(event:MouseEvent)=>{
    if(event instanceof PointerEvent && event.pointerType==='touch')return;
    select(view);
  };
  const touchReset=(event:PointerEvent)=>{
    if(event.pointerType!=='touch'||!event.isPrimary)return;
    const {top,bottom,left,right}=reset.getBoundingClientRect();
    if(event.clientX>=left&&event.clientX<=right&&event.clientY>=top&&event.clientY<=bottom)select(view);
  };
  const motion=()=>{canvas.dataset.reducedMotion=String(reduced.matches);request();};
  const contextLost=(event:Event)=>{
    event.preventDefault();
    lost=true;
    cancelAnimationFrame(frame);
    frame=0;
    state('lost','The graphics context was interrupted. Waiting for the browser to restore it…');
  };
  const contextRestored=()=>{
    lost=false;
    renderer.shadowMap.needsUpdate=true;
    request();
  };
  function dispose(){
    if(disposed)return;
    disposed=true;
    cancelAnimationFrame(frame);
    controls.removeEventListener('change',request);
    controls.dispose();
    choices.removeEventListener('change',changed);
    reset.removeEventListener('click',resetView);
    reset.removeEventListener('pointerup',touchReset);
    window.removeEventListener('resize',resize);
    reduced.removeEventListener('change',motion);
    canvas.removeEventListener('webglcontextlost',contextLost);
    canvas.removeEventListener('webglcontextrestored',contextRestored);
    window.removeEventListener('pagehide',pageHide);
    world.traverse(object=>{
      if(object instanceof InstancedMesh)object.dispose();
      if(object instanceof Mesh)object.geometry.dispose();
    });
    for(const material of Object.values(materials))material.dispose();
    for(const texture of textures)texture.dispose();
    atmosphere.material.dispose();
    trees.foliage.dispose();
    sun.shadow.dispose();
    world.clear();
    renderer.dispose();
    state('disposed','The inspection scene has closed.');
  }
  const pageHide=(event:PageTransitionEvent)=>{if(!event.persisted)dispose();};
  controls.addEventListener('change',request);
  choices.addEventListener('change',changed);
  reset.addEventListener('click',resetView);
  reset.addEventListener('pointerup',touchReset);
  window.addEventListener('resize',resize);
  reduced.addEventListener('change',motion);
  canvas.addEventListener('webglcontextlost',contextLost);
  canvas.addEventListener('webglcontextrestored',contextRestored);
  window.addEventListener('pagehide',pageHide);
  import.meta.hot?.dispose(dispose);
  resize();
  select(view);
  motion();

  async function measure(count=20):Promise<GPUResult>{
    const timer=gl!.getExtension('EXT_disjoint_timer_query_webgl2');
    const gpu:number[]=[],cpu:number[]=[],drawIntervals:number[]=[];
    let previous:number|undefined;
    for(let i=0;i<count&&!disposed&&!lost;i++){
      const timestamp=await new Promise<number>(requestAnimationFrame);
      if(previous!==undefined)drawIntervals.push(timestamp-previous);
      previous=timestamp;
      const query=timer&&gl!.createQuery();
      if(query)gl!.beginQuery(timer!.TIME_ELAPSED_EXT,query);
      const start=performance.now();
      render();
      cpu.push(performance.now()-start);
      if(!query)continue;
      gl!.endQuery(timer!.TIME_ELAPSED_EXT);
      gl!.flush();
      try{
        for(let tries=0;tries<18&&!disposed&&!lost;tries++){
          await new Promise(requestAnimationFrame);
          if(!gl!.getQueryParameter(query,gl!.QUERY_RESULT_AVAILABLE))continue;
          if(!gl!.getParameter(timer!.GPU_DISJOINT_EXT))gpu.push(gl!.getQueryParameter(query,gl!.QUERY_RESULT)/1e6);
          break;
        }
      }finally{
        gl!.deleteQuery(query);
      }
    }
    return {gpu,cpu,drawIntervals};
  }
  const info=()=>{
    const driver=gl.getExtension('WEBGL_debug_renderer_info');
    const available=!gl.isContextLost();
    return {draws,startupMs,renderer:driver?gl.getParameter(driver.UNMASKED_RENDERER_WEBGL):null,
      webgl:available?gl.getParameter(gl.VERSION):null,buffer:[canvas.width,canvas.height],dpr,render:{...renderer.info.render},
      memory:{...renderer.info.memory},programs:renderer.info.programs?.length,
      view,eye:camera.position.toArray(),look:controls.target.toArray(),fov:camera.fov,exposure:renderer.toneMappingExposure,reduced:reduced.matches,
      textures:[...textures].map(t=>({width:t.image.width,height:t.image.height,colourSpace:t.colorSpace,anisotropy:t.anisotropy})),
      trees:trees.trees,shrubs:trees.shrubs,rocks:rocks.count,anchor,wallMetrics:defensive.metrics,
      walls, terrainSamples:[height(...ram),height(0,-10),height(100,115),height(310,170)]};
  };
  const loss=testing?gl.getExtension('WEBGL_lose_context'):null;
  return {info,measure,dispose,views:Object.keys(poses),
    lose:()=>loss?.loseContext(),
    restore:()=>loss?.restoreContext()};
}
try{
  const runtime=init();
  if(testing)(window as TestWindow).fortTest=runtime;
}catch(error){
  state('fallback','The 3D preview could not initialize.');
  console.error(error);
}
