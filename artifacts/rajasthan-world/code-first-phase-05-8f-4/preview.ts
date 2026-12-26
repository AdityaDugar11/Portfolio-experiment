import sections from './assets/sections.json';
import outlines from '../code-first-phase-05-8d/assets/osm-outlines.json';
import {gardenMaps as oldMaps, weather,planting as oldPlants,quayDepth,sectionModel} from '../code-first-phase-05-8f-3/garden';
import {gardenMaps,surface,mineral,diagnostic,relief} from './garden';
import {planting} from './planting';
import { courses, approaches } from '../code-first-phase-05-8f-2/continuity';
import { bank, optics } from '../code-first-phase-05-8f-2/lake';
import { shelter, shoreline, waterLight, visibleLake } from '../code-first-phase-05-8f-2/daylight';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { environment, xyz } from '../code-first-phase-05-8d/terrain';
import site from '../code-first-phase-05-8d/site.json';
import {profiles, calibration} from '../code-first-phase-05-8f-1/profiles';
import {refineMaterial, refineTerrain, treatments} from '../code-first-phase-05-8f-1/multiscale';

type Vec = [number,number,number];
type Preset = { title:string; eye:Vec; target:Vec; fov:number; section?:number };
const setups: Record<string,Preset> = {
  plaster:{title:'Lime • water table',eye:[187.4,-21,2.8],target:[195,-25,2.25],fov:38},
  rail:{title:'Coping • pierced rail',eye:[192,-11,6.4],target:[195.38,-14,5.15],fov:44},
  path:{title:'Walk • stone edging',eye:[225,-32.9,9.4],target:[222,-30.7,7.36],fov:52},
  flower:{title:'Planting • flower court',eye:[226.5,-23,10.1],target:[223.2,-22,7.41],fov:48},
  tree:{title:'Tree • eastern walk',eye:[243,-19,9.3],target:[258.6,-26,9.12],fov:43},
  steps:{title:'Stairs • landing',eye:[202,1,8.2],target:[210.55,-6,5.86],fov:45},
  kyari:{title:'Kesar Kyari • terraces',eye:[114,4,73],target:[229,-26,4.4],fov:39},
  reference:{title:'Terraces • west elevation',eye:[59,-19,72],target:[228,-27,4],fov:26},
  parterres:{title:'Parterres • from the rampart',eye:[154,-28,42],target:[225,-22,5],fov:30},
  gardenPlan:{title:'Garden • plan',eye:[228.2,-31.76,118],target:[228.2,-31.75,4],fov:58},
  oblique:{title:'Garden • low oblique',eye:[138,49,22],target:[226,-12,4],fov:40},
  perimeterClose:{title:'Garden • water level',eye:[160,18,1.36],target:[195,-6,2.9],fov:49},
  corner:{title:'Garden • north corner',eye:[179,38,6.1],target:[195.9,23,1.98],fov:46},
  beds:{title:'Garden • upper beds',eye:[215,-25,13.6],target:[227,-33,7.36],fov:52},
  access:{title:'Garden • arched approach',eye:[209,-99,13.2],target:[237,-77,4.1],fov:53},
  mirror:{title:'Garden • reflection',eye:[165,-2,4.6],target:[198,-17,1],fov:48},
  bedrock:{title:'Garden • underwater',eye:[177,-14,-2.12],target:[195,-19,-1.46],fov:39},
  cutaway:{title:'Garden • bearing section',eye:[229,72,7],target:[229,-19,1.4],fov:36,section:-19},
  panorama:{title:'Lake and ridge',eye:[360,178,93],target:[90,20,38],fov:49},
  low:{title:'Maota • low oblique',eye:[307,75,4.4],target:[95,24,23],fov:50},
  waterline:{title:'Water surface',eye:[281,63,1.35],target:[239,52,-2],fov:54},
  overhead:{title:'Maota • plan',eye:[241,2,294],target:[240,1,0],fov:51},
  margin:{title:'Western bank',eye:[184,41,8.8],target:[159,38,1.5],fov:55},
  kesar:{title:'Kesar Kyari • quay',eye:[179,-17,6.7],target:[194,-42,2.2],fov:53},
  grazing:{title:'Maota • grazing',eye:[309,17,1.6],target:[148,58,15],fov:47},
  perimeter:{title:'Defences • plan',eye:[-9,61,312],target:[-10,60,35],fov:63},
  towerjoin:{title:'Bend • tower seat',eye:[74,101,51],target:[52,94,42],fov:51},
  upstream:{title:'Bend • retaining return',eye:[72,65,50],target:[54,78,40],fov:49},
  abutment:{title:'Palace • footing',eye:[75,128,52],target:[41,109,43],fov:48},
  returns:{title:'Chand • return',eye:[-115,180,86],target:[-53,135,41],fov:48},
  ridgewall:{title:'South • ridge contact',eye:[109,-105,77],target:[76,-157,37],fov:50},
  landingwall:{title:'Lower landing',eye:[194,144,19],target:[162,112,6],fov:53},
  through:{title:'Cross section • turning tower',eye:[82,100,49],target:[51,94,41],fov:47,section:94.65},
  'lab-stone':{title:'Sandstone specimen',eye:[4,-3.975,4.25],target:[0,-3.975,4.25],fov:42},
  'lab-ochre':{title:'Ochre plaster specimen',eye:[4,-1.325,4.25],target:[0,-1.325,4.25],fov:42},
  'lab-cream':{title:'Cream plaster specimen',eye:[4,1.325,4.25],target:[0,1.325,4.25],fov:42},
  'lab-wood':{title:'Timber specimen',eye:[4,-3.975,1.62],target:[0,-3.975,1.62],fov:42},
  'chand-court':{title:'Chand courtyard-facing elevation',eye:[-17,122,55],target:[-39.6,122,50],fov:45},
  'chand-door':{title:'Chand door assembly',eye:[-46.5,122,48.3],target:[-40.1,122,48.3],fov:66},
  'marked':{title:'Marked approach structure',eye:[79,55,64],target:[48.7,73.6,41.6],fov:41},
  'marked-top':{title:'Gate and road plan',eye:[49,73.5,102],target:[49,73.6,39],fov:34},
  'ramp-eye':{title:'Pedestrian lower approach',eye:[58,60,39.5],target:[49,74,40.1],fov:55},
  'ramp-drone':{title:'Connected approach from above',eye:[85,70,77],target:[39,86,46],fov:44},
  'suraj-facade':{title:'Suraj façade and roof',eye:[60,98,58.7],target:[35,98,52.5],fov:45},
  'suraj-door':{title:'Door assembly',eye:[40.4,98,49.1],target:[34.2,98,49.1],fov:66},
  'proof-facade':{title:'Adjacent east palace section',eye:[73,77,62],target:[41,77,50],fov:45},
  lab:{title:'Surface specimens and neutral cards',eye:[10.8,.8,5.2],target:[0,0,2.9],fov:48},
  'suraj-eye':{title:'Suraj Pol pedestrian diagnostic',eye:[49,98,46.65],target:[34,98,50.3],fov:52},
  'chand-eye':{title:'Chand Pol pedestrian diagnostic',eye:[-52,122,46.07],target:[-40,122,48.7],fov:52},
  terraces:{title:'Palace • lake galleries',eye:[143,32,102],target:[24,-24,62],fov:43},
  gatehouse:{title:'Eastern gatehouse and ascent',eye:[106,80,73],target:[35,97,48],fov:45},
  painting:{title:'Ganesh courtyard • portal detail',eye:[-5,14,58.75],target:[-2,3,59.3],fov:52},
  maota:{title:'Maota • palace elevation',eye:[254,55,125],target:[8,19,55],fov:48},
  plan:{title:'North-up court plan',eye:[0,12,420],target:[0,12.01,50],fov:49},
  bend:{title:'Lower gate and retaining arm',eye:[69,67,52],target:[52,80,42],fov:46},
  defence:{title:'Western curtain return',eye:[-82,115,62],target:[-47,104,46],fov:47},
  west:{title:'Western elevation',eye:[-252,10,118],target:[0,10,54],fov:48},
  south:{title:'South range',eye:[9,-267,108],target:[0,-92,68],fov:46},
  north:{title:'Northern enclosure',eye:[8,271,95],target:[0,109,47],fov:46},
  balcony:{title:'Jas upper gallery',eye:[47,-27,76],target:[32,-27,74],fov:39},
  detail:{title:'Kacheri at eye height',eye:[47,33,55.72],target:[42,34,56.72],fov:55},
  pavilion:{title:'Corner pavilion',eye:[49,-27,86],target:[34,-15.5,81],fov:33},
  landing:{title:'Sun Gate from the ramp',eye:[50,91,49.4],target:[35,98,50.5],fov:55},
  overview:{title:'Fortress from the lake',eye:[294,-16,42],target:[0,10,49],fov:39},
  hero: {title:'Lake-facing exterior',eye:[276,150,146],target:[23,13,47],fov:47},
  comparison: {title:'Matched historic camera',eye:[202,123,155],target:[12,10,47],fov:45},
  approach: {title:'Eastern ascent',eye:[150,113,29],target:[28,88,35],fov:44},
  suraj: {title:'Suraj Pol approach',eye:[57,107,53],target:[31,98,51.2],fov:49},
  'suraj-court': {title:'Suraj Pol courtyard front',eye:[3,91,55.5],target:[32,98,52.3],fov:43},
  chand: {title:'Chand Pol approach',eye:[-63,140,54],target:[-40,122,50.5],fov:49},
  jaleb: {title:'Jaleb Chowk',eye:[-17,155,78],target:[-4,104,50],fov:50},
  public: {title:'Public audience court',eye:[-27,14,71],target:[12,31,55],fov:52},
  ganesh: {title:'Ganesh Pol',eye:[.05,26,62],target:[0,1,62],fov:47},
  private: {title:'Private court and Aram Bagh',eye:[-11,-1,83],target:[-6,-31,60],fov:53},
  mansingh: {title:'Man Singh Palace',eye:[114,-142,106],target:[-1,-94,68],fov:45},
  'west-outer': {title:'West outer terraces',eye:[-112,147,91],target:[-32,105,47],fov:52},
  rear: {title:'Rear palace range',eye:[-125,-180,118],target:[-10,-84,67],fov:46},
  left: {title:'Southern oblique',eye:[206,-228,116],target:[10,-44,50],fov:48},
  right: {title:'Northern oblique',eye:[113,243,119],target:[-6,69,51],fov:47},
  aerial: {title:'Four courts and aerial overview',eye:[87,38,366],target:[4,12,49],fov:55},
  'lake-edge':{title:'Maota low-angle diagnostic',eye:[307,-35,7.2],target:[41,42,31],fov:48},
  'terrain-edge':{title:'Terrain extent diagnostic',eye:[450,-415,305],target:[-30,-50,25],fov:58},
  lake: {title:'Maota and Kesar Kyari',eye:[322,-123,134],target:[136,-37,23],fov:56},
  ridge: {title:'Ridge defenses',eye:[-235,-124,183],target:[-83,-118,74],fov:44},
  chhatri: {title:'Roof chhatri',eye:[48,-24,88],target:[34.5,-15.5,82],fov:32},
  jharokha: {title:'Lake-side jharokha',eye:[43,-31.4,76.8],target:[32,-28,75.9],fov:35},
  masonry: {title:'Masonry and carved bays',eye:[51,-40,71],target:[36,-39,71],fov:28},
  junction: {title:'Suraj Pol connected returns',eye:[54,118,65],target:[35,102,50],fov:52},
  'chand-junction': {title:'Chand Pol west return',eye:[-60,114,61],target:[-40,119,47],fov:47},
  section: {title:'Suraj Pol passage section',eye:[47,77,62],target:[31,98,49],fov:47,section:98.0},
  'chand-section': {title:'Chand Pol passage section',eye:[-48,104,56],target:[-40,122,48],fov:45,section:122},
};
const query=new URLSearchParams(location.search);
const stage=query.get('stage')==='clay'?'clay':query.get('stage')==='detail'?'detail':'photo';
const raw=query.get('batch')==='off';
const prior=query.get('model')==='before';
const closed=query.get('doors')==='closed';
const darkTerrain=false;
const initialView=query.get('view') ?? 'kyari';
const photo=stage==='photo';
const file=prior?new URL('../code-first-phase-05-8f-3/assets/proof.glb',import.meta.url).href:closed?new URL('./assets/closed.glb',import.meta.url).href:new URL('./assets/proof.glb',import.meta.url).href;
const textureFiles=import.meta.glob('../code-first-phase-05-6c/textures/*.webp',{
  eager:true,query:'?url',import:'default',
}) as Record<string,string>;
type Maps={map:T.Texture;normal:T.Texture;arm:T.Texture};
const art:Record<string,{source:string;tint:number;scale:number;normal:number}>={
  ...(prior?oldMaps:gardenMaps),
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
const baselineButton=document.querySelector('#baseline') as HTMLButtonElement;
const surfaceChoice=document.querySelector('#surface') as HTMLSelectElement;
const fogChoice=document.querySelector('#fog') as HTMLSelectElement;
const channelChoice=document.querySelector('#channel') as HTMLSelectElement;
const detailChoice=document.querySelector('#details') as HTMLSelectElement;
const waterChoice=document.querySelector('#water') as HTMLSelectElement;
const batchButton=document.querySelector('#batch') as HTMLButtonElement;
type Config={view:string;profile:string;surface:string;fog:string;channel:string;details:string;water:string};
const config:Config={view:initialView in setups?initialView:'hero',
  profile:query.get('profile')??'K',surface:query.get('surface')??'combined',fog:query.get('fog')??'profile',
  channel:query.get('channel')??'pbr',details:query.get('details')??'full',water:query.get('water')??'fresnel'};
function syncControls(){
  selection.value=config.view; lightChoice.value=config.profile;
  surfaceChoice.value=config.surface; fogChoice.value=config.fog; channelChoice.value=config.channel;
  detailChoice.value=config.details; waterChoice.value=config.water;
}
for(const [key,value] of Object.entries(profiles)){
  const opt=document.createElement('option'); opt.value=key; opt.textContent=value.label; lightChoice.append(opt);
}
batchButton.textContent=raw?'Use batched':'Use raw';
const changeBatch=()=>{
  const url=new URL(location.href);url.searchParams.set('view',config.view);
  url.searchParams.set('profile',config.profile);url.searchParams.set('surface',config.surface);
  for(const field of ['details','water','fog','channel'] as const)url.searchParams.set(field,config[field]);
  if(raw)url.searchParams.delete('batch');else url.searchParams.set('batch','off');
  location.href=url.href;
};
batchButton.addEventListener('click',changeBatch);


if(query.has('review')) document.body.setAttribute('data-review','');
for(const [key,{title}] of Object.entries(setups)){
  const opt=document.createElement('option'); opt.value=key; opt.textContent=title; selection.append(opt);
}
syncControls();

function groupPath(mesh:T.Object3D) {
  let current=mesh.parent;
  while(current?.parent && current.parent.name!=='amber') current=current.parent;
  return current?.name || 'site';
}

function project(geometry:T.BufferGeometry,metres:number,scale?:T.Vector3) {
  const points=geometry.getAttribute('position');
  const uv=new Float32Array(points.count*2);
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),edge=new T.Vector3(),normal=new T.Vector3();
  const group=[a,b,c];
  for(let i=0;i<points.count;i+=3){
    a.fromBufferAttribute(points,i); b.fromBufferAttribute(points,i+1); c.fromBufferAttribute(points,i+2);
    if(scale){a.multiply(scale);b.multiply(scale);c.multiply(scale);}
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
  const excluded:T.Object3D[]=[];
  source.scene.traverse(obj=>{
    if(obj.name.includes(closed?'_door_open_':'_door_closed_'))excluded.push(obj);
  });
  excluded.forEach(obj=>obj.removeFromParent());

  const sources=new Set<string>();
  source.scene.traverse(obj=>{
    if(obj instanceof T.Mesh && art[obj.material.name]) sources.add(art[obj.material.name].source);
  });
  const maps=photo?await loadMaps([...sources,'rock','soil','wall'],Math.min(6,renderer.capabilities.getMaxAnisotropy())):new Map<string,Maps>();
  const env=environment(photo,maps.get('rock')??null);
  const hills=env.group.getObjectByName('resampled relief') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
  const oldTerrainCompile=hills.material.onBeforeCompile;
  const oldTerrainAO=hills.material.aoMap;
  scene.add(env.group);
  const section=sectionModel(sections['-19'],prior);scene.add(section);
  const current=prior?null:planting(env.group,photo);
  const plants=current??oldPlants(env.group,photo);
  const noise=current&&photo?mineral():null;
  if(plants)scene.add(plants.group);
  const hemi=new T.HemisphereLight(0xf2f3ff,0xa78c68,2.05);
  const sun=new T.DirectionalLight(0xffdfae,2.85);
  sun.castShadow=true;
  const mobile=innerWidth<760;
  sun.shadow.mapSize.setScalar(mobile?1024:2048);
  Object.assign(sun.shadow.camera,{left:-242,right:242,top:237,bottom:-237,near:12,far:850});
  sun.shadow.normalBias=.26;
  sun.shadow.bias=-.00009;
  scene.add(hemi,sun,sun.target);

  const architecture=new T.Group();
  const materialByName=new Map<string,T.MeshStandardMaterial>();
  const uvSource=new Map<T.BufferGeometry,{original:Float32Array;material:string;calibratedOriginal?:Float32Array}>();
  const shaderGain:Record<string,number>={base:1.48,roof:1.82,paving:2.15,wood:1.45,cream:1.2,ochre:1.2};
  const materialBaseline=new Map<string,{color:T.Color;normal:T.Vector2;ao:number;tex:Maps|undefined}>();
  const rails:Record<string,ReturnType<typeof courses>>={};
  const measuredTextureMappings:Record<string,{instances:number;triangles:number}>={};
  const repeatScales:number[][]=[];
  function addBaseMask(g:T.BufferGeometry,scale=1,name='',horizontal=false){
    g.computeBoundingBox();
    const bounds=g.boundingBox!;
    const floor=bounds.min.y;
    const pos=g.getAttribute('position');
    const mask=new Float32Array(pos.count);
    for(let i=0;i<pos.count;i++)mask[i]=horizontal?Math.min(pos.getX(i)-bounds.min.x,bounds.max.x-pos.getX(i),pos.getZ(i)-bounds.min.z,bounds.max.z-pos.getZ(i)):(pos.getY(i)-floor)*scale;
    g.setAttribute('partBase',new T.BufferAttribute(mask,1));
    const exposure= /retaining|retainer|skirt|buttress|lower_terrace/.test(name)?1.3:/corbel|frieze|ornament|chajja|sill|arch|reveal/.test(name)?.62:/parapet|merlon|coping/.test(name)?1.1:1;
    g.setAttribute('exposureClass',new T.BufferAttribute(new Float32Array(pos.count).fill(exposure),1));
  }
  const repeatUV=new Map<T.BufferGeometry,Float32Array>();
  function correctRepeat(g:T.BufferGeometry,period:number,scale:T.Vector3){
    const original=g.getAttribute("uv");
    project(g,period,scale);
    repeatUV.set(g,Float32Array.from(g.getAttribute("uv").array));
    g.setAttribute("uv",original);
  }


  const old=new Set<T.BufferGeometry|T.Material>();
  const materialSets=new Map<string,{material:T.MeshStandardMaterial;parts:T.BufferGeometry[]}>();
  const objects:{name:string;region:string;material:string;triangles:number}[]=[];
  const localFaces:T.Mesh[]=[];
  const nearDetails=new Set<T.Mesh>();
  const repeated=new Map<string,{geometry:T.BufferGeometry;material:T.MeshStandardMaterial;transforms:T.Matrix4[];scale:T.Vector3;partName:string}>();
  const isSmallDetail=(name:string)=>/(_jali_|_frieze_ornament_|_screen_)/.test(name)||/_baluster_/.test(name);
  const canInstance=(name:string)=>
    name.startsWith("ky_i_")||/(_merlon|_frieze_ornament_|_archivolt_|_jali_|_baluster_)/.test(name);
  const glb=source.parser.json;
  source.scene.updateMatrixWorld(true);
  const markedBounds=Object.fromEntries(source.scene.children.length?['bhairav_pol','bhairav_pol_cap','bhairav_pol_rim','bhairav_west_foundation_return','suraj_pol','suraj_route'].flatMap(name=>{
    const node=source.scene.getObjectByName(name);
    if(!node)return [];
    const b=new T.Box3().setFromObject(node);
    return [[name,{min:b.min.toArray(),max:b.max.toArray(),matrix:node.matrixWorld.toArray()}]];
  }):[]);

  source.scene.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return;
    const {geometry,material}=obj;
    const name=material.name;
    const region=groupPath(obj);
    const tri=(geometry.index?.count??geometry.getAttribute('position').count)/3;
    objects.push({name:obj.name,region,material:name,triangles:tri});
    const counts=measuredTextureMappings[name]??{instances:0,triangles:0};
    counts.instances++;counts.triangles+=tri;measuredTextureMappings[name]=counts;
    old.add(geometry); old.add(material);
    const spec=art[name];
    let mat=materialByName.get(name);
    if(!mat){
      const tex=spec&&maps.get(spec.source);
      mat=new T.MeshStandardMaterial({
        name,color:photo?(name==='iron'?0x493e34:spec?.tint??0x76804a):0xbab29f,roughness:name==='iron'?.78:.91,metalness:photo&&name==='iron'?.65:0,
        map:tex?.map??null,normalMap:tex?.normal??null,roughnessMap:tex?.arm??null,
        aoMap:tex?.arm??null,aoMapIntensity:name==='base'?.64:.42,
        normalScale:new T.Vector2(spec?.normal??.2,spec?.normal??.2),
      });
      materialBaseline.set(name,{color:mat.color.clone(),normal:mat.normalScale.clone(),ao:mat.aoMapIntensity,tex});
      materialByName.set(name,mat);
    }
    if(canInstance(obj.name)){
      const scale=new T.Vector3().setFromMatrixScale(obj.matrixWorld);
      repeatScales.push(scale.toArray());
    }
    if(!raw&&canInstance(obj.name)){
      const center=obj.getWorldPosition(new T.Vector3());
      const scale=new T.Vector3().setFromMatrixScale(obj.matrixWorld);
      const key=obj.name.startsWith('ky_i_')?'ky/'+geometry.uuid:region+'/'+Math.floor((center.x+(28))/(72))+'/'+Math.floor((center.z+(21))/(60))+'/'+name+'/'+geometry.uuid+'/'+(obj.name.includes('_frieze_ornament_')?'frieze':'merlon')+'/'+scale.toArray().map(v=>v.toPrecision(7)).join('/');
      if(!repeated.has(key)) repeated.set(key,{geometry,material:mat,transforms:[],scale,partName:obj.name});
      repeated.get(key)!.transforms.push(obj.matrixWorld.clone());
      return;
    }
    const g=(geometry.index?geometry.toNonIndexed():geometry.clone()) as T.BufferGeometry;
    const repeatedLocal=raw&&canInstance(obj.name);
    if(!repeatedLocal)g.applyMatrix4(obj.matrixWorld);
    for(const attribute of Object.keys(g.attributes)){
      if(attribute!=='position'&&attribute!=='normal')g.deleteAttribute(attribute);
    }
    project(g,repeatedLocal?(spec?.scale??2.2):(spec?.scale??2.7));
    if(/(?:_retaining|_edge[01]|_parapet|_walk)$/.test(obj.name)&&/^(?:north_apron|west_apron|north_lake|south_lake|south_toe|bend_rampart|descent|ascent_cheek|north_spur|private_toe|west_garden_guard|apartment_toe|audience_link|forecourt_link|north_lower_enclosure|south_spur|west_spur|suraj_edge|chand_edge)/.test(obj.name)){
      rails[obj.name]=courses(g,spec?.scale??2.7);
    }
    if(/^ky_(spread|plinth|string|lower|middle)$/.test(obj.name))rails[obj.name]=courses(g,spec.scale);
    if(repeatedLocal){
      correctRepeat(g,spec?.scale??2.2,new T.Vector3().setFromMatrixScale(obj.matrixWorld));
      g.applyMatrix4(obj.matrixWorld);
    }
    addBaseMask(g,1,obj.name,name==='roof'||name==='paving');
    g.computeBoundingSphere();
    const doorFamily=obj.name.match(/^(suraj|chand)_door_(open|closed)_[02]/)?.[0];
    if(raw||((name==='wood'||name==='iron')&&!doorFamily)){
      const part=new T.Mesh(g,mat);
      part.name=obj.name;
      if(isSmallDetail(obj.name))nearDetails.add(part);
      localFaces.push(part);
      return;
    }
    const center=g.boundingSphere!.center;
    const suffix=isSmallDetail(obj.name)?'/near':'';
    const key=obj.name.startsWith('ky_')?'ky/'+name:doorFamily?region+'/'+doorFamily+'/'+name:region+'/'+Math.floor((center.x+(28))/(72))+'/'+Math.floor((center.z+(21))/(60))+'/'+name+suffix;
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
  for(const [label,{geometry,material,transforms,scale,partName}] of repeated){
    const g=geometry.index?geometry.toNonIndexed():geometry.clone();
    for(const attr of Object.keys(g.attributes)){
      if(attr!=='position'&&attr!=='normal')g.deleteAttribute(attr);
    }
    project(g,art[material.name]?.scale??2.2);
    correctRepeat(g,art[material.name]?.scale??2.2,scale);
    addBaseMask(g,scale.y,partName);
    const inst=new T.InstancedMesh(g,material,transforms.length);
    transforms.forEach((matrix,i)=>inst.setMatrixAt(i,matrix));
    inst.computeBoundingSphere();
    inst.name=label;
    if(isSmallDetail(partName))nearDetails.add(inst);
    localFaces.push(inst);
  }
  for(const mesh of localFaces){
    mesh.castShadow=true; mesh.receiveShadow=true;
    architecture.add(mesh);
  }
  scene.add(architecture);
  for(const mesh of localFaces){
    const uv=mesh.geometry.getAttribute('uv');
    uvSource.set(mesh.geometry,{original:Float32Array.from(uv.array),material:(mesh.material as T.Material).name,calibratedOriginal:repeatUV.get(mesh.geometry)});
  }
  const lab=new T.Group(); lab.name='Material test assembly';
  let rock=materialByName.get('rock');
  if(!rock){
    const tex=maps.get('rock');
    rock=new T.MeshStandardMaterial({name:'rock',color:0xcdb59b,roughness:.91,map:tex?.map??null,
      normalMap:tex?.normal??null,roughnessMap:tex?.arm??null,aoMap:tex?.arm??null,
      normalScale:new T.Vector2(.62,.62),aoMapIntensity:.34});
    materialByName.set('rock',rock);
    materialBaseline.set('rock',{color:rock.color.clone(),normal:rock.normalScale.clone(),ao:.34,tex});
  }
  function labPiece(g:T.BufferGeometry,mat:T.MeshStandardMaterial,x:number,y:number,z:number){
    const geo=g.index?g.toNonIndexed():g;
    if(geo!==g)g.dispose();
    geo.translate(x,y,z);
    addBaseMask(geo);
    project(geo,art[mat.name]?.scale??(mat.name==='rock'?3:2.7));
    const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;mesh.castShadow=true;lab.add(mesh);
    uvSource.set(geo,{original:Float32Array.from(geo.getAttribute('uv').array),material:mat.name});
  }
  const specimen=['base','ochre','cream','dressed','wood','roof','paving','rock'];
  specimen.forEach((name,i)=>{
    const mat=materialByName.get(name)!;
    const x=(i%4-1.5)*2.65,y=i<4?4.25:1.62;
    labPiece(new T.BoxGeometry(2.50,2.37,.52),mat,x,y,0);
    labPiece(new T.BoxGeometry(.38,1.64,.27),mat,x-.68,y-.18,.34);
    labPiece(new T.BoxGeometry(2.36,.18,.35),mat,x,y-1.10,.34);
  });
  for(const [i,reflectance] of [.04,.18,.50,.80].entries()){
    const material=new T.MeshStandardMaterial({color:new T.Color().setRGB(reflectance,reflectance,reflectance),roughness:.85});
    labPiece(new T.BoxGeometry(1,.55,.12),material,(i-1.5)*1.22,.05,.24);
  }
  lab.rotation.y=Math.PI/2;lab.visible=false;scene.add(lab);
  const waterMat=(env.water as T.Mesh).material as T.ShaderMaterial;
  const originalWaterShader=waterMat.fragmentShader;
  const local=current&&photo?relief(renderer,architecture,mobile):null;
  const atlas=photo?shelter(renderer,architecture,mobile):undefined;
  atlas?.refresh();local?.refresh();
  const basin=bank(hills.geometry,env.water);
  const lakeInView=visibleLake(env.water);
  const shore=basin?.map??(photo?shoreline():undefined);
  const lake=photo&&basin?optics(env.water as import('three/addons/objects/Reflector.js').Reflector,basin.map,mobile||query.get('quality')==='mobile'):undefined;
  if(lake)quayDepth(waterMat,outlines.island);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let timer=0;
  if(shore&&photo)waterMat.uniforms.shoreBand={value:shore};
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
  const markedCrossing=Object.fromEntries([-2.5,0,2.5].map(offset=>{
    const from=xyz([48.85+offset,75.8,39.82]),to=xyz([48.63+offset,80.2,41.02]);
    const delta=to.clone().sub(from);
    const hits=new T.Raycaster(from,delta.clone().normalize(),.01,delta.length()-.01)
      .intersectObject(source.scene,true).map(h=>h.object.name);
    return [offset,hits];
  }));
  const doorProbe=Object.fromEntries(['suraj','chand'].map(name=>{
    const x=name==='suraj'?34.2:-40.1,n=name==='suraj'?98:122,z=name==='suraj'?47.2:46.7;
    const values=[-1,1].map(offset=>{
      const a=xyz([x+6,n+offset,z]),b=xyz([x-6,n+offset,z]);
      const d=b.clone().sub(a);
      return new T.Raycaster(a,d.clone().normalize(),0,d.length()).intersectObject(source.scene,true)
        .filter(hit=>hit.object.name.startsWith(name+'_door_')).map(hit=>hit.object.name);
    });
    return [name,values];
  }));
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
  let shadowKey='';
  function fitShadow(){
    const p=profiles[config.profile]??profiles.A;
    const distance=camera.position.distanceTo(controls.target);
    const garden=!prior&&p.shadowFit&&controls.target.x>184&&controls.target.x<269&&controls.target.z>-33&&controls.target.z<93;
    const fit=Boolean(garden||(p.shadowFit&&distance<100));
    const wide=garden&&distance>54;
    const extent=garden?(wide?79:Math.max(9,Math.ceil(distance*1.15/4)*4)):fit?Math.max(18,Math.ceil(distance*1.25/8)*8):242;
    const target=wide?new T.Vector3(228,5,31):fit?controls.target.clone():new T.Vector3(0,34,0);
    const key=[p.neutral,extent,...target.toArray()].join('/');
    if(key===shadowKey)return;
    shadowKey=key;
    const original= p.neutral?xyz([190,140,194]):xyz([291,-146,150]);
    const offset=target.clone().sub(new T.Vector3(0,34,0));
    sun.position.copy(original).add(offset);
    sun.target.position.copy(target);
    Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:fit?extent:237,bottom:fit?-extent:-237});
    sun.shadow.normalBias=garden?Math.min(.061,extent*.0014):.26*extent/242;
    sun.shadow.bias=garden?-.000024:-.00009;
    sun.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate=true;
  }
  function draw(){
    if(lost)return;
    requested=false;
    const showDetails=config.details==='full'||camera.position.distanceTo(controls.target)<modelDiameter;
    if(showDetails!==near){
      near=showDetails;
      for(const mesh of nearDetails)mesh.visible=near;
      renderer.shadowMap.needsUpdate=true;
    }
    if(plants){
      plants.group.visible=architecture.visible&&!['cutaway','bedrock'].includes(config.view);
      if(plants.update(camera))renderer.shadowMap.needsUpdate=true;
    }
    fitShadow();
    env.water.visible=!['cutaway','bedrock'].includes(config.view)&&config.water!=='off'&&lakeInView(camera);
    clearTimeout(timer);
    if(lake&&env.water.visible&&env.group.visible&&!motion.matches&&!query.has('review')&&!document.hidden){
      lake.time((performance.now()-start)/1000);
      timer=window.setTimeout(invalidate,mobile?60:32);
    }
    renderer.render(scene,camera);
    if(first.submitted===null){
      first.submitted=performance.now()-start;
      requestAnimationFrame(()=>{if(first.postDraw===null)first.postDraw=performance.now()-start;});
    }
  }
  function invalidate(){ if(!requested){requested=true;frame=requestAnimationFrame(draw);} }
  function lighting(){
    const p=profiles[config.profile]??profiles.A;
    scene.background=new T.Color(p.neutral?0xd9dfe3:0xd6e3e5);
    const fog=config.fog==='profile'?p.fog:config.fog==='on';
    scene.fog=fog?new T.FogExp2(p.neutral?0xd9dfe3:0xd6e3e5,p.fogDensity??.00122):null;
    renderer.toneMapping=p.tone==='neutral'?T.NeutralToneMapping:T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=p.exposure;
    sun.color.set(p.neutral?0xfff7ed:0xffe0b0);
    sun.intensity=p.sun;
    hemi.intensity=p.hemi;
    shadowKey='';fitShadow();
    renderer.shadowMap.needsUpdate=true;
    invalidate();
  }
  let materialSignature='';
  function applyMaterials(){
    const p=profiles[config.profile]??profiles.A;
    const refined=photo&&['base','macro','medium','micro','combined'].includes(config.surface);
    const calibrated=photo&&(config.surface==='calibrated'||refined);
    const layer=config.surface as 'base'|'macro'|'medium'|'micro'|'combined';
    const all=!['albedo','normal','roughness','ao'].includes(config.channel);
    // r174 keeps one uniform dictionary per material; invalidate cached variants on a diagnostic switch.
    const signature=[config.surface,config.channel,p.brightness].join('/');
    if(signature!==materialSignature){
      materialSignature=signature;
      for(const mat of materialByName.values())mat.dispose();
      hills.material.dispose();
    }
    for(const [name,mat] of materialByName){
      const base=materialBaseline.get(name)!;
      const tex=base.tex, spec=calibrated?calibration[name]:undefined;
      mat.color.copy(base.color);
      if(spec&&photo)mat.color.set(spec.tint);
      if(!photo)mat.color.set(0xbab29f);
      mat.normalScale.set(spec?.normal??base.normal.x,spec?.normal??base.normal.y);
      mat.roughness=name==='iron'?.78:.91;
      mat.map=tex?.map??null;
      mat.normalMap=(all||config.channel==='normal')?tex?.normal??null:null;
      mat.roughnessMap=(all||config.channel==='roughness')?tex?.arm??null:null;
      mat.aoMap=(all||config.channel==='ao')&&!(calibrated&&name==='wood')?tex?.arm??null:null;
      mat.aoMapIntensity=spec?.ao??base.ao;
      const gain=spec?.gain??(p.brightness?(shaderGain[name]??1):1);
      if(tex&&(spec||name in shaderGain)){
        mat.onBeforeCompile=shader=>{
          // A preserves the exact committed diffuse code. B changes its multiplier only.
          shader.vertexShader='varying vec3 vMasonry;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>','#include <begin_vertex>\nvMasonry = position;');
          const modulation=calibrated?
            'diffuseColor.rgb *= '+gain.toFixed(3)+';':
            'float runoff=0.98+0.023*sin(vMasonry.x*4.27+vMasonry.z*7.18+sin(vMasonry.z*.7+vMasonry.y*.23))*sin(vMasonry.y*.87+vMasonry.x*.41);'+
            'float exposed=0.94+0.10*smoothstep(21.0,74.0,vMasonry.y);'+
            'diffuseColor.rgb *= '+gain.toFixed(3)+' * runoff * exposed;';
          shader.fragmentShader='varying vec3 vMasonry;\n'+shader.fragmentShader.replace(
            '#include <map_fragment>','#include <map_fragment>\n'+modulation);
        };
        mat.customProgramCacheKey=()=>name+'-'+gain.toFixed(3)+'-'+calibrated;
      } else {
        mat.onBeforeCompile=()=>{}; mat.customProgramCacheKey=()=>name+'-plain';
      }
      if(refined&&tex&&treatments[name])refineMaterial(mat,layer,tex,maps.get('wall'),maps.get('plaster'),atlas?.texture);
      if(photo&&name==='earth'){mat.roughnessMap=null;mat.roughness=.99;mat.normalScale.setScalar(.32);}
      if(photo&&name==='path')mat.color.multiplyScalar(2.75);
      if(photo&&name==='jali')mat.color.multiplyScalar(1.6);
      if(photo&&name in gardenMaps){
        if(current&&noise&&local)surface(mat,env.water.position.y,noise,current.contact,local.texture);
        else if(['quay','toe','court'].includes(name))weather(mat,env.water.position.y,maps.get('wall')!.map);
        diagnostic(mat,config.channel);
      }
      mat.needsUpdate=true;
    }
    for(const [g,{original,material,calibratedOriginal}] of uvSource){
      const originalScale=art[material]?.scale??(material==='rock'?3:2.7);
      const spec=calibrated?calibration[material]:undefined;
      const ratio=originalScale/(spec?.scale??originalScale);
      const vertical=originalScale/(spec?.vertical??spec?.scale??originalScale);
      const uv=g.getAttribute('uv');
      const source=calibrated&&calibratedOriginal?calibratedOriginal:original;
      for(let i=0;i<source.length;i+=2)uv.setXY(i/2,source[i]*ratio,source[i+1]*vertical);
      uv.needsUpdate=true;
    }
    // The ground's authored vertex colour and height are retained.
    hills.material.normalScale.setScalar(calibrated?.82:.62);
    hills.material.onBeforeCompile=oldTerrainCompile;
    hills.material.customProgramCacheKey=()=> 'terrain-E';
    hills.material.aoMap=oldTerrainAO;
    if(refined&&darkTerrain&&maps.has('soil'))refineTerrain(hills.material,maps.get('soil')!,layer);
    hills.material.needsUpdate=true;
    invalidate();
  }
  function applyWater(){
    if(!photo)return;
    if(lake){lake.configure(config.water,sun,scene.background as T.Color);return;}
    const blend=config.water==='reflection'||config.water==='balanced'?.67:.23;
    const color=['base','balanced','fresnel'].includes(config.water)?0x465a49:0x66715d;
    waterMat.uniforms.color.value.set(color);
    // At a grazing angle the surface reflects more of the surroundings;
    // at a high angle it should retain its muted water colour.
    const factor=config.water==='fresnel'?
      'mix(0.16,0.72,pow(1.0-abs(normalize(cameraPosition-vec3(vWater.x,0.04,-vWater.y)).y),3.0))':
      blend.toFixed(2);
    let code=originalWaterShader.replace('mix(color,base.rgb,0.23)','mix(color,base.rgb,'+factor+')');
    if(shore&&config.water==='fresnel'){
      const start=originalWaterShader.indexOf('vec4 ripple');
      const end=originalWaterShader.indexOf('gl_FragColor',start);
      if(start<0||end<0)throw Error('Reflector shader changed');
      code='uniform sampler2D shoreBand;\n'+originalWaterShader.slice(0,start)+waterLight+
        'gl_FragColor=vec4(lakeRGB,1.);'+originalWaterShader.slice(originalWaterShader.indexOf(';',end)+1);
    }
    if(waterMat.fragmentShader!==code){waterMat.fragmentShader=code;waterMat.needsUpdate=true;}
    invalidate();
  }
  function configure(change:Partial<Config>){
    const previousView=config.view;
    Object.assign(config,change);
    syncControls();
    if(config.view!==previousView||change.view!==undefined)setView(config.view);
    lighting();applyMaterials();applyWater();
    invalidate();
  }
  function setView(key:string){
    const setup=setups[key]??setups.hero;
    lab.visible=key.startsWith('lab');
    architecture.visible=!key.startsWith('lab');
    env.group.visible=!key.startsWith('lab');
    camera.position.copy(xyz(setup.eye));
    controls.target.copy(xyz(setup.target));
    const portrait=innerWidth/innerHeight<0.85;
    if(portrait&&key==='kyari'){
      camera.position.copy(xyz([228.5,142,146]));controls.target.copy(xyz([228,-18,4]));
    }else if(portrait && key==='panorama'){camera.position.copy(xyz([424,148,160]));controls.target.copy(xyz([86,17,35]));}else if(portrait && key==='maota'){
      // Fit the long ridge down the portrait screen with the eastern gate in the foreground.
      camera.position.copy(xyz([124,376,268]));
      controls.target.copy(xyz([2,46,49]));
    }else if(portrait && ['hero','comparison','aerial','left','right','lake','rear','ridge'].includes(key)){
      const cameraOffset=camera.position.clone().sub(controls.target);
      const back=T.MathUtils.clamp(0.99*innerHeight/innerWidth,1,2.28);
      camera.position.copy(controls.target).addScaledVector(cameraOffset,back);
    }
    if(portrait && ['suraj-facade','chand','gatehouse'].includes(key)){
      const offset=camera.position.clone().sub(controls.target);
      camera.position.copy(controls.target).addScaledVector(offset,Math.min(2.15,1.03*innerHeight/innerWidth));
    }
    camera.fov=portrait&&key==='ganesh'?91:setup.fov+(portrait?(key==='maota'?12:7):0);
    camera.updateProjectionMatrix();
    controls.update();
    const cut=setup.section===undefined?[]:[new T.Plane(new T.Vector3(0,0,key==='cutaway'?1:-1),key==='cutaway'?setup.section:-setup.section)];
    for(const obj of env.group.children)if(obj!==hills&&obj!==env.water)obj.visible=key!=='cutaway';
    section.visible=key==='cutaway';
    hills.material.clippingPlanes=key==='cutaway'?cut:[];
    hills.material.needsUpdate=true;
    for(const mat of materialByName.values()){
      mat.side=key==='cutaway'?T.DoubleSide:T.FrontSide;
      mat.clippingPlanes=cut;
      mat.clipShadows=true;
      mat.needsUpdate=true;
    }
    renderer.shadowMap.needsUpdate=true;
    invalidate();
  }
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<760?1:1.35));
    renderer.setSize(innerWidth,innerHeight);
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
    invalidate();
  }
  function contextLost(event:Event){
    event.preventDefault();
    lost=true; requested=false; cancelAnimationFrame(frame);clearTimeout(timer);
    state.state='lost'; status.textContent='WebGL paused. Restoring renderer…';
  }
  function contextRestored(){
    lost=false;
    restored++;lake?.invalidate();
    vendor=gl.getExtension('WEBGL_debug_renderer_info');ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    atlas?.refresh();local?.refresh();
    state.state='ready';
    renderer.shadowMap.needsUpdate=true;
    invalidate();
  }
  const onSelect=()=>configure({view:selection.value});
  const onReset=()=>setView(selection.value);
  const exactBaseline=()=>configure({profile:'K',surface:'calibrated',fog:'profile',channel:'pbr',details:'full',water:'fresnel'});
  const onControls=()=>configure({profile:lightChoice.value,surface:surfaceChoice.value,fog:fogChoice.value,
    channel:channelChoice.value,details:detailChoice.value,water:waterChoice.value});
  selection.addEventListener('change',onSelect);
  const diagnostics=[lightChoice,surfaceChoice,fogChoice,channelChoice,detailChoice,waterChoice];
  for(const control of diagnostics)control.addEventListener('change',onControls);
  reset.addEventListener('click',onReset);
  baselineButton.addEventListener('click',exactBaseline);
  motion.addEventListener('change',invalidate);document.addEventListener('visibilitychange',invalidate);
  window.addEventListener('resize',resize);
  controls.addEventListener('change',invalidate);
  canvas.addEventListener('webglcontextlost',contextLost);
  canvas.addEventListener('webglcontextrestored',contextRestored);
  resize();
  configure({view:config.view});
  draw();
  state.state='ready';

  let ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  let vendor=gl.getExtension('WEBGL_debug_renderer_info');
  function buffers(){
    const arrays=new Set<ArrayBufferLike>();
    scene.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      for(const a of Object.values(o.geometry.attributes) as T.BufferAttribute[])arrays.add(a.array.buffer);
      if(o.geometry.index)arrays.add(o.geometry.index.array.buffer);
      if(o instanceof T.InstancedMesh){
        arrays.add(o.instanceMatrix.array.buffer);
        if(o.instanceColor)arrays.add(o.instanceColor.array.buffer);
      }
    });
    const maps=[...current?.textures??[],noise].filter((x):x is T.CanvasTexture|T.DataTexture=>!!x);
    const extra=maps.reduce((n,t)=>n+t.image.width*t.image.height*(t.format===T.RedFormat?1:4)*4/3,0);
    return {geometry:[...arrays].reduce((n,b)=>n+b.byteLength,0),extraTextureBytes:Math.ceil(extra),
      reliefPixels:local?local.texture.image.width*local.texture.image.height:0,
      layers:plants.group.children.filter(o=>o.visible).map(o=>[o.name,(o as T.InstancedMesh).count])};
  }
  const review={
    info:()=>({
      buffers:buffers(),shrubs:plants?.count,stage,raw,before:prior,closed,bank:basin?.audit,waterInfo:lake?.info(),lakeVisible:env.water.visible,shelterSize:atlas?.texture.image.width,shorelineEnabled:!!shore,
      bufferBytes:localFaces.reduce((bytes,m)=>bytes+Object.values(m.geometry.attributes).reduce((sum,a)=>sum+a.array.byteLength,0)+(m instanceof T.InstancedMesh?m.instanceMatrix.array.byteLength:0),0),
      markedBounds,markedCrossing,doorProbe,darkTerrain,view:selection.value,three:T.REVISION,webgl:gl.getParameter(gl.VERSION),
      renderer:vendor?gl.getParameter(vendor.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
      nodes:glb.nodes.length,meshDefinitions:glb.meshes.length,placementCount:objects.length,
      placedTriangles:objects.reduce((sum,o)=>sum+o.triangles,0),
      meshTriangles:glb.meshes.reduce((sum:number,m:{primitives:{indices:number}[]})=>sum+
        m.primitives.reduce((n,p)=>n+glb.accessors[p.indices].count/3,0),0),
      packed:localFaces.length,instancedBatches:repeated.size,nearDetailsVisible:near,drawCalls:renderer.info.render.calls,  triangles:renderer.info.render.triangles,
      residentTextures:renderer.info.memory.textures,terrainTriangles:env.terrainTriangles,first,portal,routeAudit,restored,
      camera:camera.position.toArray(),target:controls.target.toArray(),state:{...config,
        fov:camera.fov,aspect:camera.aspect,dpr:renderer.getPixelRatio(),fog:scene.fog instanceof T.FogExp2?{density:scene.fog.density,color:scene.fog.color.getHexString()}:null,
        exposure:renderer.toneMappingExposure,tone:renderer.toneMapping,
        sun:{position:sun.position.toArray(),target:sun.target.position.toArray(),color:sun.color.getHexString(),intensity:sun.intensity,shadow:{left:sun.shadow.camera.left,right:sun.shadow.camera.right,top:sun.shadow.camera.top,bottom:sun.shadow.camera.bottom,mapSize:sun.shadow.mapSize.toArray(),normalBias:sun.shadow.normalBias}},
        hemi:{intensity:hemi.intensity,sky:hemi.color.getHexString(),ground:hemi.groundColor.getHexString()},
      },
      materialAudit:Array.from(materialByName,([name,mat])=>({name,tint:mat.color.getHexString(),normal:mat.normalScale.toArray(),
        metalness:mat.metalness,period:calibration[name]?.scale??art[name]?.scale,roughness:mat.roughness,ao:mat.aoMapIntensity,sources:{map:mat.map?.source.data?.src??null,
          normal:mat.normalMap?.source.data?.src??null,arm:mat.roughnessMap?.source.data?.src??null,
          ao:mat.aoMap?.source.data?.src??null},placements:measuredTextureMappings[name]??null})),
      textures:Array.from(maps,([name,group])=>({name,channels:Object.entries(group).map(([kind,t])=>({
        kind,width:t.image.width,height:t.image.height,colorSpace:t.colorSpace,flipY:t.flipY,channel:t.channel,
        minFilter:t.minFilter,magFilter:t.magFilter,mipmaps:t.generateMipmaps,anisotropy:t.anisotropy,
      }))})),
      uvAudit:{geometries:uvSource.size,repeatScaleMin:Math.min(...repeatScales.flat()),repeatScaleMax:Math.max(...repeatScales.flat()),allFinite:Array.from(uvSource.keys()).every(g=>(g.getAttribute('uv').array as Float32Array).every(Number.isFinite))},

      estimatedSourceTextures:Array.from(maps,([name,value])=>{
        const dimensions=Object.values(value).map(t=>({width:t.image.width,height:t.image.height}));
        return {name,dimensions,bytes:Math.round(dimensions.reduce((sum,d)=>sum+d.width*d.height*4*4/3,0))};
      }),
      assets:performance.getEntriesByType('resource').filter(e=>/\.(glb|webp)$/.test(e.name))
        .map(e=>({name:new URL(e.name).pathname,bytes:(e as PerformanceResourceTiming).encodedBodySize})),
    }),
    // Reconstruct projected metres from imported world-space triangles after UV correction.
    paths:()=>({rails,routes:approaches(source.scene,hills)}),
    checkMapping:()=>{
      const audit:Record<string,{samples:number;maxError:number;reversed:number}>={};
      for(const mesh of localFaces){
        const name=(mesh.material as T.Material).name, spec=calibration[name]??art[name];
        if(!spec)continue;
        const stats=audit[name]??{samples:0,maxError:0,reversed:0};
        const g=mesh.geometry, uv=g.getAttribute('uv'), pos=g.getAttribute('position');
        const scale=new T.Vector3(1,1,1);
        if(mesh instanceof T.InstancedMesh){
          const m=new T.Matrix4();mesh.getMatrixAt(0,m);scale.setFromMatrixScale(m);
        }
        const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
        for(let i=0;i<pos.count;i+=3){
          a.fromBufferAttribute(pos,i).multiply(scale);
          b.fromBufferAttribute(pos,i+1).multiply(scale).sub(a);
          c.fromBufferAttribute(pos,i+2).multiply(scale).sub(a);
          n.crossVectors(b,c);
          const area=Math.max(Math.abs(n.x),Math.abs(n.y),Math.abs(n.z));
          if(area<.0002)continue;
          const jac=((uv.getX(i+1)-uv.getX(i))*(uv.getY(i+2)-uv.getY(i))-
                     (uv.getY(i+1)-uv.getY(i))*(uv.getX(i+2)-uv.getX(i)))*spec.scale*(spec.vertical??spec.scale);
          if(jac<=0)stats.reversed++;
          // Rail charts use developed surface length, other faces use dominant-axis projection.
          const error=Math.abs(jac/area-1);
          stats.maxError=Math.max(stats.maxError,Math.abs(n.y)<.00001?Math.min(error,Math.abs(jac/n.length()-1)):error);
          stats.samples++;
        }
        audit[name]=stats;
      }
      return audit;
    },
    orbit:(angle:number)=>{
      controls.target.copy(xyz([228,-29,4.8]));lake?.time(angle*3/Math.PI);
      camera.position.copy(xyz([228-144*Math.cos(angle),-29+144*Math.sin(angle),47+20*Math.sin(angle*2)]));
      camera.fov=42;camera.updateProjectionMatrix();controls.update();invalidate();return camera.position.toArray();
    },
    configure,
    waterFrame:(time:number,move=true)=>{
      if(move){
        camera.position.copy(xyz([307-time*3.4,75+time*1.65,4.4+time*.61]));
        controls.target.copy(xyz([95,24-time*2,23]));camera.fov=50;camera.updateProjectionMatrix();controls.update();
      }
      lake?.time(time);invalidate();return camera.position.toArray();
    },
    inspect:(u:number,water=false)=>{
      const t=u*u*(3-2*u);
      if(water){
        camera.position.copy(xyz([182+6*t,18-43*t,2.9-.95*t]));
        controls.target.copy(xyz([196,8-42*t,2.25]));
        lake?.time(u*6);
      }else{
        camera.position.copy(xyz([201+17*t,4-20*t,8.3+3.3*t]));
        controls.target.copy(xyz([211+14*t,-6-18*t,6.1+1.4*t]));
      }
      camera.fov=49;camera.updateProjectionMatrix();controls.update();invalidate();
      return camera.position.toArray();
    },
    measure:async(refresh=true,moving=false)=>{
      if(!ext)return { reason:'GPU timer query unavailable' };
      renderer.render(scene,camera);
      const values:number[]=[],cpu:number[]=[];
      const startEye=camera.position.clone(),offset=startEye.clone().sub(controls.target);
      const initial=lake?.info().passes??0;
      for(let sample=0;sample<45;sample++){
        const q=gl.createQuery();
        if(!q) continue;
        if(moving){
          camera.position.copy(offset).applyAxisAngle(new T.Vector3(0,1,0),sample*.009).add(controls.target);
          camera.lookAt(controls.target);
        }
        if(refresh)lake?.invalidate();
        gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
        const before=performance.now();
        renderer.render(scene,camera);
        if(sample>=5)cpu.push(performance.now()-before);
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        for(let attempt=0;attempt<9;attempt++){
          await new Promise(requestAnimationFrame);
          if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
            if(!gl.getParameter(ext.GPU_DISJOINT_EXT)&&sample>=5)values.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);
            break;
          }
        }
        gl.deleteQuery(q);
      }
      const passes=(lake?.info().passes??0)-initial;
      if(moving){camera.position.copy(startEye);controls.update();invalidate();}
      return values.length?{...sortedTiming(values),cpu:sortedTiming(cpu),passes}:{reason:'no valid GPU timer samples'};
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
    cancelAnimationFrame(frame);clearTimeout(timer);
    motion.removeEventListener('change',invalidate);document.removeEventListener('visibilitychange',invalidate);
    window.removeEventListener('resize',resize);
    controls.removeEventListener('change',invalidate);
    controls.dispose();
    selection.removeEventListener('change',onSelect);
    for(const control of diagnostics)control.removeEventListener('change',onControls);
    reset.removeEventListener('click',onReset);
    baselineButton.removeEventListener('click',exactBaseline);
    batchButton.removeEventListener('click',changeBatch);
    canvas.removeEventListener('webglcontextlost',contextLost);
    canvas.removeEventListener('webglcontextrestored',contextRestored);
    const assets=new Set<{dispose:()=>void}>();
    scene.traverse(obj=>{
      if(obj instanceof T.InstancedMesh) assets.add(obj);
      if(obj instanceof T.Mesh){assets.add(obj.geometry);assets.add(obj.material);}
    });
    for(const map of maps.values())for(const texture of Object.values(map))assets.add(texture);
    if(current)current.textures.forEach(tex=>assets.add(tex));
    if(noise)assets.add(noise);
    assets.add(sun.shadow);
    local?.dispose();atlas?.dispose();shore?.dispose();lake?.dispose();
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
