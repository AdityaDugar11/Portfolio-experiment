import {
  NeutralToneMapping, BackSide, Color, DirectionalLight, FogExp2, HemisphereLight, Mesh,
  PCFSoftShadowMap, PerspectiveCamera, Scene, ShaderMaterial, SphereGeometry, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildFort } from './architecture';
import { buildContext, buildReconstruction } from './reconstruction';
import { scrub, terrain } from './geometry';
import { makeMaterials, type Resource } from './materials';
import { anchor } from './site';
import poses from './poses.json';

type Pose = { label: string; eye: number[]; target: number[]; fov: number };
const views: Record<string, Pose> = poses;

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const status = document.querySelector<HTMLDivElement>('#status')!;
const picker = document.querySelector<HTMLSelectElement>('#views')!;
const reset = document.querySelector<HTMLButtonElement>('#reset')!;
for (const [key,pose] of Object.entries(views)) picker.add(new Option(pose.label,key));
const params = new URLSearchParams(location.search);
const requested = params.get('view') ?? '';

async function start() {
  const started = performance.now();
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const mobile = matchMedia('(max-width: 600px)');
  const resources = new Set<Resource>();
  let disposed=false, frame=0, draws=0, ready=false, profiling=false;
  const own = <T extends Resource>(item: T) => {
    if (disposed) item.dispose();
    else resources.add(item);
    return item;
  };
  const scene = new Scene();
  const settlement=buildContext(own);
  scene.fog = new FogExp2(0xaeb2b8,.00044);
  renderer.outputColorSpace = 'srgb';
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.07;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const camera = new PerspectiveCamera(42,1,.35,1850);
  const controls = new OrbitControls(camera,canvas);
  controls.enableDamping = false;
  controls.maxPolarAngle = Math.PI*.499;
  controls.minDistance = 3.4;
  controls.maxDistance = 1100;

  const sun = new DirectionalLight(0xffead0,3.34);
  sun.position.set(342,296,116);
  sun.target.position.set(-42,40,-13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-307,right:307,top:287,bottom:-285,near:10,far:880});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00028;
  sun.shadow.normalBias=.26;
  scene.add(sun,sun.target,new HemisphereLight(0xd2e1f3,0xa7896b,1.12));
  const dome = new Mesh(own(new SphereGeometry(1260,32,20)),own(new ShaderMaterial({
    side:BackSide, depthWrite:false,
    uniforms:{horizon:{value:new Color(0xb1b6bd)},zenith:{value:new Color(0x7695b0)}},
    vertexShader:`varying vec3 vSky; void main(){vSky=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vSky; uniform vec3 horizon,zenith;
      void main(){float h=max(0.,normalize(vSky).y);gl_FragColor=vec4(mix(horizon,zenith,pow(h,.42)),1.);
      #include <colorspace_fragment>
      }`,
  })));
  dome.renderOrder=-100;
  scene.add(dome);

  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  canvas.dataset.renderer = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  canvas.dataset.anchor = JSON.stringify([anchor.latitude,anchor.longitude]);
  canvas.dataset.exposure=renderer.toneMappingExposure.toString();
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2') as
    { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;

  function render() {
    const start = performance.now();
    dome.position.copy(camera.position);
    renderer.render(scene,camera);
    const cpuMs=performance.now()-start;
    Object.assign(canvas.dataset,{
      frames:++draws, triangles:renderer.info.render.triangles, calls:renderer.info.render.calls,
      geometries:renderer.info.memory.geometries, textures:renderer.info.memory.textures, cpuMs:cpuMs.toFixed(3),
    });
    return cpuMs;
  }
  function invalidate() {
    if (frame || !ready || profiling) return;
    frame=requestAnimationFrame(() => {
      frame=0;
      render();
    });
  }
  function resize() {
    const width=innerWidth, height=innerHeight;
    const pixelRatio=Math.min(devicePixelRatio,mobile.matches?1.5:1.75,1920/width,1440/height);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    invalidate();
  }
  function choose() {
    const name=picker.value, pose=views[name];
    camera.position.fromArray(pose.eye);
    controls.target.fromArray(pose.target);
    camera.fov = camera.aspect < .75 && ['hero','matched','rear','plan'].includes(name) ? 64 : pose.fov;
    if (camera.aspect < .75 && ['hero','matched'].includes(name)) {
      camera.position.sub(controls.target).multiplyScalar(1.16).add(controls.target);
    }
    camera.updateProjectionMatrix();
    controls.update();
    (scene.fog as FogExp2).density=name==='plan' ? .00018 : name==='matched' ? .00044 : .00061;
    settlement.visible=name!=='plan';
    canvas.dataset.view=name;
    canvas.dataset.camera=JSON.stringify([camera.position.toArray(),controls.target.toArray(),camera.fov]);
    invalidate();
  }
  function onResize() {
    const previous = camera.aspect < .75;
    resize();
    if (previous !== (camera.aspect < .75)) choose();
  }

  function dispose() {
    if (disposed) return;
    disposed=true;
    ready=false;
    cancelAnimationFrame(frame);
    controls.dispose();
    picker.removeEventListener('change',choose);
    reset.removeEventListener('click',choose);
    window.removeEventListener('resize',onResize);
    window.removeEventListener('pagehide',onPageHide);
    canvas.removeEventListener('webglcontextlost',lost);
    sun.shadow.dispose();
    for (const item of resources) item.dispose();
    resources.clear();
    renderer.dispose();
    canvas.dataset.disposed='true';
  }
  function lost(event: Event) {
    event.preventDefault();
    document.body.dataset.state='fallback';
    status.textContent='WebGL was interrupted. Reload this preview to reopen the model.';
    dispose();
  }
  function onPageHide(event: PageTransitionEvent) {
    if (!event.persisted) dispose();
  }
  canvas.addEventListener('webglcontextlost',lost);
  window.addEventListener('pagehide',onPageHide);
  try {
    const materials=await makeMaterials(renderer,own);
    if (disposed) return;
    scene.add(...terrain(materials,own),scrub(materials,own),buildFort(materials,own),buildReconstruction(materials,own),settlement);
    scene.updateMatrixWorld(true);
    resize();
    picker.value=Object.hasOwn(views,requested)?requested:'hero';
    choose();
    controls.addEventListener('change',invalidate);
    picker.addEventListener('change',choose);
    reset.addEventListener('click',choose);
    window.addEventListener('resize',onResize);
    renderer.shadowMap.needsUpdate=true;
    render();
    ready=true;
    canvas.dataset.startupMs=(performance.now()-started).toFixed(2);
    document.body.dataset.state='ready';

    if (params.has('verify')) {
      const measure = async () => {
        profiling=true;
        const queries: WebGLQuery[]=[];
        const cpu:number[]=[];
        const wait=()=>new Promise<void>((resolve)=>requestAnimationFrame(()=>resolve()));
        try {
          for (let i=0;i<12;i++) {
            await wait();
            if (disposed) break;
            const query=timer && gl.createQuery();
            if (query && timer) {
              queries.push(query);
              gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
            }
            cpu.push(render());
            if (query && timer) gl.endQuery(timer.TIME_ELAPSED_EXT);
          }
          for (let i=0;i<45 && queries.some((q)=>!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE));i++) await wait();
          const gpu = timer && !gl.getParameter(timer.GPU_DISJOINT_EXT) &&
            queries.every((q)=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))
            ? queries.map((q)=>Number(gl.getQueryParameter(q,gl.QUERY_RESULT))/1e6) : [];
          return {cpu,gpu,extensions:{timer:Boolean(timer)}};
        } finally {
          for (const query of queries) gl.deleteQuery(query);
          profiling=false;
        }
      };
      Object.assign(window,{mehrangarhTest:{measure,dispose,lose:()=>gl.getExtension('WEBGL_lose_context')?.loseContext()}});
    }
  } catch (error) {
    dispose();
    throw error;
  }
}

start().catch((error: unknown)=>{
  document.body.dataset.state='fallback';
  status.textContent='The exterior preview needs WebGL2 and its local textures.';
  if (!canvas.getContext('webgl2')) return;
  console.error(error);
});
