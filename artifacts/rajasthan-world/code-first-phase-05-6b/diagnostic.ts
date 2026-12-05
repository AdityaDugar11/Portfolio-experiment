import { ACESFilmicToneMapping, DirectionalLight, HemisphereLight, Scene, Color, WebGLRenderer, PerspectiveCamera,
  Mesh, DodecahedronGeometry, Float32BufferAttribute } from 'three';
import { makeMaterials as original, materialTextures as originalTextures } from '../code-first-phase-05-6a/materials';
import { makeMaterials, materialTextures, type Variant } from './materials';
import { Batch, portal } from './geometry';

const canvas=document.querySelector<HTMLCanvasElement>('#material')!;
const renderer=new WebGLRenderer({canvas,antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
const scene=new Scene();
scene.background=new Color(0x959d9d);
const camera=new PerspectiveCamera(40,innerWidth/innerHeight,.1,300);
const variant=new URLSearchParams(location.search).get('variant');
const old=variant==='original'?original():null;
const materials=old ? {...old,rock:old.terrain,garden:old.terrain}:makeMaterials(variant as Variant);
const built=new Batch();
built.box('rubble',-15.7,2.4,0,7.0,4.8,1.1);
built.cylinder('rubble',-7.1,0,0,5.05,3.35,2.68,48);
const gate=new Batch();
portal(gate,'dressed',1.85,2.21,3.24,5.2,4.8,1.15);
built.place(gate,.4,0,0);
built.box('plaster',7.05,2.4,0,5.0,4.8,1.1);
built.box('trim',7.05,4.59,.17,5.45,.34,1.68);
built.box('trim',7.05,1.07,.17,5.45,.19,1.66);
const stone=new DodecahedronGeometry(2.76,1);
const positions=stone.attributes.position, colors:number[]=[];
for(let i=0;i<positions.count;i++){
  const t=.74+.21*Math.sin((positions.getX(i)+positions.getY(i)*.4)*3);
  colors.push(t,t*.98,t*.92);
}
stone.setAttribute('color',new Float32BufferAttribute(colors,3));
const mesh=new Mesh(stone,materials.rock);
mesh.scale.set(1.1,.94,.75);
mesh.position.set(14,1.87,0);
const axis=built.finish(materials,'Matched material specimens',false);
scene.add(axis,mesh);
scene.add(new HemisphereLight(0xdce9ff,0x8c755a,1.38));
const sun=new DirectionalLight(0xffe4ba,3.15);
sun.position.set(-18,23,19);
scene.add(sun);
const presets={close:33,medium:57,hero:100};
function draw(key:keyof typeof presets){
  const z=presets[key];
  camera.position.set(0,3.6+z*.055,z);
  camera.lookAt(0,2.35,0);
  renderer.render(scene,camera);
  const gl=renderer.getContext();
  const driver=gl.getExtension('WEBGL_debug_renderer_info');
  return {eye:camera.position.toArray(),target:[0,2.35,0],fov:40,exposure:renderer.toneMappingExposure,
    buffer:[canvas.width,canvas.height],renderer:driver?gl.getParameter(driver.UNMASKED_RENDERER_WEBGL):null};
}
window.addEventListener('pagehide',()=>{
  axis.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose();});
  stone.dispose();
  for(const m of new Set(Object.values(materials)))m.dispose();
  for(const t of old?originalTextures(old):materialTextures(materials))t.dispose();
  renderer.dispose();
},{once:true});
Object.assign(window,{materialView:draw});
draw('close');
document.body.dataset.ready='true';
