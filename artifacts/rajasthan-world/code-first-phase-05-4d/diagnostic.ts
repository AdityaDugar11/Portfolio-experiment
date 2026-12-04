import {
  Color, DirectionalLight, Float32BufferAttribute, HemisphereLight, Mesh, MeshStandardMaterial,
  NeutralToneMapping, PerspectiveCamera, PlaneGeometry, Scene, WebGLRenderer,
} from 'three';
import { makeMaterials as baseline } from '../code-first-phase-05-4c/materials';
import { makeMaterials, type Resource } from './materials';
import { Masonry } from './geometry';
import { field } from './site';

const canvas = document.querySelector('canvas')!;
const status = document.querySelector('output')!;
const distance = new URLSearchParams(location.search).get('distance') ?? 'medium';
const cameraWidth: Record<string,number> = {close:5.5,medium:23,hero:96};

async function render() {
  const resources = new Set<Resource>();
  const own = <T extends Resource>(item:T) => { resources.add(item); return item; };
  const renderer=own(new WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}));
  window.addEventListener('pagehide',()=>{ for (const item of resources) item.dispose(); }, {once:true});
  renderer.setSize(1440,900,false);
  renderer.toneMapping=NeutralToneMapping;
  renderer.toneMappingExposure=1.07;
  const old=await baseline(renderer,own);
  const next=await makeMaterials(renderer,own);
  const rawStone=own(new MeshStandardMaterial({map:old.defense.map,normalMap:old.defense.normalMap,
    roughnessMap:old.defense.roughnessMap,roughness:.97}));
  const rawRock=own(new MeshStandardMaterial({map:old.terrain.map,normalMap:old.terrain.normalMap,
    roughnessMap:old.terrain.roughnessMap,roughness:1,vertexColors:true}));
  const slab = new Masonry();
  slab.box('defense',0,0,0,110,60,4);
  const flat=slab.finish(next,own)[0].geometry;
  const curved=new Masonry();
  curved.drum('defense',0,0,-30,30,16,1.19,64);
  const round=curved.finish(next,own)[0].geometry;
  const rock=own(new PlaneGeometry(100,60,140,110));
  const points=rock.attributes.position;
  const colors:number[]=[];
  for (let i=0;i<points.count;i++) {
    const x=points.getX(i), y=points.getY(i);
    const z=(field(x+y*.30,y,5)-.5)*2.5 + (field(x,y,2)-.5)*1.15+(field(x,y,14)-.5)*7.2;
    points.setZ(i,z);
    rock.attributes.uv.setXY(i,x/4.7,y/4.7);
    new Color(0x8a786f).toArray(colors,colors.length);
  }
  rock.setAttribute('color',new Float32BufferAttribute(colors,3));
  rock.computeVertexNormals();
  const w=480,h=300;
  const extent=cameraWidth[distance] ?? 23;
  renderer.setScissorTest(true);
  for (const [row,geometry] of [flat,round,rock].entries()) {
    const modes=row===2?[rawRock,old.terrain,next.terrain]:[rawStone,old.defense,next.defense];
    for (const [col,material] of modes.entries()) {
      const scene=new Scene();
      scene.background=new Color(0x363330);
      const sun=new DirectionalLight(0xffead0,3.34);
      sun.position.set(-24,32,30);
      scene.add(sun,new HemisphereLight(0xd2e1f3,0xa7896b,1.12),new Mesh(geometry,material));
      const camera=new PerspectiveCamera(38,w/h,.15,550);
      const run=extent/(2*Math.tan(19*Math.PI/180)*(w/h));
      camera.position.set(row===1?2.8:0,1.8+(extent*.025),run+(row===1?17.5:3.2));
      camera.lookAt(0,0,row===1?17:1.8);
      renderer.setViewport(col*w,(2-row)*h,w-2,h-2);
      renderer.setScissor(col*w,(2-row)*h,w-2,h-2);
      renderer.render(scene,camera);
    }
  }
  const gl=renderer.getContext();
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  canvas.dataset.renderer=String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  const map=next.defense.map!;
  canvas.dataset.material=JSON.stringify({size:[map.image.width,map.image.height],repeat:map.repeat.toArray(),
    mipmaps:map.generateMipmaps,anisotropy:map.anisotropy,color:map.colorSpace,
    normal:next.defense.normalMap!.colorSpace,roughness:next.defense.roughnessMap!.colorSpace});
  status.value=`${distance} sampling · top: wall · centre: bastion · bottom: fractured rock`;
  document.body.dataset.state='ready';
}
render().catch((error)=>{ document.body.dataset.state='error'; status.value='Diagnostic could not render.'; console.error(error); });
