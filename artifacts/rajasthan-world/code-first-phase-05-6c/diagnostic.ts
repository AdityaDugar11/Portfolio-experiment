import { ACESFilmicToneMapping, DirectionalLight, HemisphereLight, Scene, Color, WebGLRenderer, PerspectiveCamera,
  Mesh, DodecahedronGeometry, Float32BufferAttribute } from 'three';
import { makeMaterials, materialTextures, type Variant } from './materials';
import { mapArchReveals } from './mapping';
import { Batch, portal } from '../code-first-phase-05-6b/geometry';

const canvas=document.querySelector<HTMLCanvasElement>('#material')!;
const renderer=new WebGLRenderer({canvas,antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=ACESFilmicToneMapping;
renderer.toneMappingExposure=1.13;
const scene=new Scene();
scene.background=new Color(0x889496);
const camera=new PerspectiveCamera(40,innerWidth/innerHeight,.1,300);
const query=new URLSearchParams(location.search).get('variant');
const variant:Variant=query==='baseline'||query==='candidate'?query:'refined';
const {materials,loadMs,generationMs}=await makeMaterials(variant,renderer.capabilities.getMaxAnisotropy());
const built=new Batch();
built.box('rubble',-20,2.4,-5,6.9,4.8,1.1);
built.cylinder('rubble',-10.9,-5,0,5.05,3.35,2.68,48);
const gate=new Batch();
portal(gate,'dressed',1.85,2.21,3.24,5.2,4.8,1.15);
built.place(gate,-2.6,0,-5);
built.box('plaster',4.7,2.4,-5,5.8,4.8,1.1);
built.box('trim',4.7,4.58,-4.82,6.0,.34,1.63);
built.box('trim',4.7,1.08,-4.82,6.0,.19,1.66);
built.box('paving',12.3,.30,-4,6.8,.60,6.25);
for(let i=-3;i<=3;i++)built.box('timber',21+i*.60,2.29,-5,.586,4.58,.27);
for(const y of [.8,2.6,3.7])built.box('iron',21,y,-4.84,4.0,.14,.14);
const stone=new DodecahedronGeometry(2.76,1);
const positions=stone.attributes.position,colors:number[]=[];
for(let i=0;i<positions.count;i++){
  const t=.73+.21*Math.sin((positions.getX(i)+positions.getY(i)*.4)*3);
  colors.push(t,t*.98,t*.92);
}
stone.setAttribute('color',new Float32BufferAttribute(colors,3));
const mesh=new Mesh(stone,materials.rock);
mesh.scale.set(1.1,.94,.75);
mesh.position.set(1.5,1.95,7.0);
const axis=built.finish(materials,'Matched material specimens',false);
if(variant==='refined')mapArchReveals([axis]);
scene.add(axis,mesh);
scene.add(new HemisphereLight(0xd9e8ff,0x9a815d,1.38));
const sun=new DirectionalLight(0xffe2b0,3.38);
sun.position.set(126,306,470);
scene.add(sun);
const presets={close:31,medium:60,hero:106};
function draw(key:keyof typeof presets){
  const z=presets[key];
  camera.position.set(0,4.6+z*.24,z);
  camera.lookAt(0,1.25,-1);
  renderer.render(scene,camera);
  const gl=renderer.getContext();
  const driver=gl.getExtension('WEBGL_debug_renderer_info');
  return {eye:camera.position.toArray(),target:[0,1.25,-1],fov:40,exposure:renderer.toneMappingExposure,
    buffer:[canvas.width,canvas.height],renderer:driver?gl.getParameter(driver.UNMASKED_RENDERER_WEBGL):null};
}
window.addEventListener('pagehide',()=>{
  axis.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose();});
  stone.dispose();
  for(const m of new Set(Object.values(materials)))m.dispose();
  for(const t of materialTextures(materials))t.dispose();
  renderer.dispose();
},{once:true});
Object.assign(window,{materialView:draw,diagnosticStats:()=>({loadMs,generationMs,render:{...renderer.info.render},
  textures:renderer.info.memory.textures})});
draw('close');
document.body.dataset.ready='true';
