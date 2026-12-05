import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTerrainMaterial } from '../code-first-phase-05-1/foundation/desert-material';
import { loadCutawayNormal, loadTerrain, swatch } from '../code-first-phase-05-1/foundation/terrain';
import { createVegetation } from '../code-first-phase-05-1/foundation/vegetation';
import { createWaterMesh } from '../code-first-phase-05-1/foundation/water-roads';
import { buildJunagarhRealism } from '../code-first-phase-05-2/junagarh/junagarh-realism';
import { resolveJunagarhVariant } from '../code-first-phase-05-2/junagarh/junagarh-variant';
import { addFoundationStage, fitMap } from '../code-first-phase-05-3a/foundation-stage';
import { gradeSite, keepFortMaterialCoordinates, prepareVegetationDraw } from '../code-first-phase-05-3a/site';
import { refineFort } from '../code-first-phase-05-3d/architecture';
import native from '../code-first-phase-05-4d/poses.json';
import { terrain as nativeTerrain } from '../code-first-phase-05-4d/geometry';
import { makeMaterials } from '../code-first-phase-05-4d/materials';
import { anchor } from '../code-first-phase-05-4d/site';
import { blendRock, integrateGround } from '../code-first-phase-05-5a/ground';
import { buildMehrangarh, prepareJodhpurVegetation } from '../code-first-phase-05-5a/mehrangarh';

import { blendAravalli, seatKumbhalgarh } from '../code-first-phase-05-7a/ground';
import { buildKumbhalgarh, prepareAravalliVegetation } from '../code-first-phase-05-7a/kumbhalgarh';
import { forward } from '../code-first-phase-05-6b/site';
import { repairJunctions } from './junctions';
import { applyArchitectureMaterials, loadRegionalChannels } from '../code-first-phase-05-7c/architecture-materials';
import { blendPresentationGround, candidates, provisional, seatPresentation } from '../code-first-phase-05-7b/ground';
import { buildPresentation, buildWoodland, presentationMaterials } from '../code-first-phase-05-7b/presentation';

const prepareLocalScrub=prepareAravalliVegetation as (
  root:T.Group,ground:Pick<ReturnType<typeof seatPresentation>,'sample'|'weightAt'> & {stats:{transitionBounds:number[][]}}
)=>ReturnType<typeof prepareAravalliVegetation>;

const views = {
  wide: 'Rajasthan overview', three: 'All three forts', 'scale-study': 'Matched scale view',
  'k-medium': 'Kumbhalgarh regional approach',
  'k-regional-contact': 'Regional bastion and slope', 'k-ridge': 'Regional woodland transition', 'k-approach': 'Kumbhalgarh approach', 'k-elevated': 'Kumbhalgarh elevated',
  'k-contact': 'Kumbhalgarh terrain contact', 'k-woodland': 'Aravalli woodland',
  'k-walls': 'Kumbhalgarh outer walls', 'k-entrance': 'Interpreted entrance', 'k-ram-pol': 'Documented Ram Pol',
  'k-match': '05.6C hero camera', junagarh: 'Junagarh exterior', both: 'Junagarh and Mehrangarh', close: 'Mehrangarh and surroundings',
  frontal: 'Elevated frontage', mountain: 'Mountain and plains', approach: 'Ground-level bridge approach',
  jai: 'Jai Pol approach', north: 'North-up placement', masonry: 'Sandstone close-up',
} as const;
type View = keyof typeof views;
const scales=candidates;
const defaultScale=provisional;
const mehrMultiplier=170;
const junagarhScale = 2.5;
const canvas = document.querySelector<HTMLCanvasElement>('#terrain')!;
const selector = document.querySelector<HTMLSelectElement>('#views')!;
const scalePicker = document.querySelector<HTMLSelectElement>('#scale')!;
const panel = document.querySelector<HTMLElement>('#panel')!;
const message = document.querySelector<HTMLElement>('#message')!;
const status = document.querySelector<HTMLElement>('#status')!;
const recovery = document.querySelector<HTMLAnchorElement>('#recovery')!;
const reset = document.querySelector<HTMLButtonElement>('#reset')!;
const params = new URLSearchParams(location.search);
for (const [id, name] of Object.entries(views)) selector.add(new Option(name, id));
for (const value of scales) scalePicker.add(new Option(`${value}×${value === defaultScale ? ' provisional' : ''}`, String(value)));
const multiplier = scales.find((value) => value === Number(params.get('scale'))) ?? defaultScale;
const scale=mehrMultiplier/1000;
const kScale=.042;
const presentationScale=multiplier/1000;
selector.value = Object.hasOwn(views, params.get('view') ?? '') ? params.get('view')! : 'wide';
scalePicker.value = String(multiplier);
const closeView=(view:string)=>view.startsWith('k-')&&!['k-medium','k-walls','k-ridge','k-regional-contact'].includes(view);
const closeProfile=closeView(selector.value);

interface Timer { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }

async function start() {
  const started = performance.now();
  const stages:Record<string,number>={};
  const mark=(stage:string)=>{
    stages[stage]=performance.now()-started;
    if(params.has('trace'))console.info('[057d]',stage,stages[stage].toFixed(0));
  };
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const resources = new Set<{ dispose(): void }>();
  const scene = new T.Scene();
  let renderer: T.WebGLRenderer | undefined;
  let frame = 0;
  let pendingQuery: WebGLQuery | null = null;
  const own = <Item extends { dispose(): void }>(resource: Item) => {
    if (signal.aborted) {
      resource.dispose();
      signal.throwIfAborted();
    }
    resources.add(resource);
    return resource;
  };
  const timeout = window.setTimeout(() => fail(new Error('The regional preview did not finish loading.')), 40000);
  function release() {
    if (signal.aborted) return;
    lifetime.abort();
    window.clearTimeout(timeout);
    cancelAnimationFrame(frame);
    if (pendingQuery) (renderer?.getContext() as WebGL2RenderingContext | undefined)?.deleteQuery(pendingQuery);
    pendingQuery = null;
    for (const resource of resources) resource.dispose();
    resources.clear();
    scene.clear();
    renderer?.dispose();
    if (renderer && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
    canvas.dataset.released = 'true';
  }
  function fail(error: unknown) {
    document.body.dataset.state = 'error';
    status.textContent = error instanceof Error ? error.message : String(error);
    message.hidden = recovery.hidden = false;
    panel.hidden = true;
    release();
  }
  window.addEventListener('pagehide', (event) => { if (!event.persisted) release(); }, { signal });

  try {
    const context = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
    if (!context) throw new Error('WebGL 2 is required to inspect this preview.');
    const gl = context;
    const gpu = new T.WebGLRenderer({ canvas, context: gl });
    renderer = gpu;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      fail('The graphics context was lost.');
    }, { signal });
    gpu.debug.onShaderError = (gl, program, vert, frag) => {
      throw new Error(`Shader error: ${gl.getProgramInfoLog(program)} ${gl.getShaderInfoLog(vert)} ${gl.getShaderInfoLog(frag)}`);
    };
    gpu.outputColorSpace = T.SRGBColorSpace;
    gpu.toneMapping = T.ACESFilmicToneMapping;
    gpu.toneMappingExposure = .98;
    gpu.shadowMap.enabled = true;
    gpu.shadowMap.type = T.PCFSoftShadowMap;
    gpu.shadowMap.autoUpdate = false;

    const overviewPhotos=closeProfile ? undefined
      : presentationMaterials(gpu.capabilities.getMaxAnisotropy(),signal,own);
    // Start the overview albedos while the frozen terrain and Jodhpur adapter load.
    overviewPhotos?.catch(()=>{});
    const detailChannels=closeProfile?undefined:loadRegionalChannels(gpu.capabilities.getMaxAnisotropy(),signal,own);
    detailChannels?.catch(()=>{});
    const terrain = await loadTerrain(signal);
    mark('frozen terrain');
    terrain.tiles.forEach(own);
    own(terrain.wall);
    const junSite = gradeSite(terrain, junagarhScale, true);
    status.textContent = 'Preparing the Jodhpur ridge…';
    const mehrMaterials = await makeMaterials(gpu, own);
    const [localHorizon, nativeHill] = nativeTerrain(mehrMaterials, (item) => item);
    let ground: ReturnType<typeof integrateGround>;
    try {
      ground = integrateGround(terrain, nativeHill.geometry, scale);
    } finally {
      localHorizon.geometry.dispose();
      nativeHill.geometry.dispose();
    }
    mark('Jodhpur terrain');
    status.textContent='Preparing the Kumbhalgarh ridge…';
    const closeMaterials=closeProfile ? await import('../code-first-phase-05-6c/materials') : undefined;
    const photos=closeMaterials ? await closeMaterials.makeMaterials('refined',gpu.capabilities.getMaxAnisotropy()) : (await overviewPhotos)!;
    if(closeMaterials){
      const textures=closeMaterials.materialTextures(photos.materials);
      if(signal.aborted){
        Object.values(photos.materials).forEach(material=>material.dispose());
        textures.forEach(texture=>texture.dispose());
        return;
      }
      Object.values(photos.materials).forEach(own);
      textures.forEach(own);
    }
    mark('photographic materials');
    let closeLandscape;
    if(closeProfile){
      const {terrain:makeHighland}=await import('../code-first-phase-05-6b/environment');
      const highland=makeHighland(photos.materials);
      mark('native terrain sample');
      try{closeLandscape={ground:own(seatKumbhalgarh(terrain,highland.surface,kScale,ground)),surface:highland.surface};}
      finally{highland.mesh.geometry.dispose();}
    }
    const regionalLandscape=closeProfile?undefined:seatPresentation(terrain,presentationScale,ground);
    const kGround=(closeLandscape?.ground??regionalLandscape)!;
    mark('Aravalli roof');
    const normal = own(await loadCutawayNormal(signal));
    const top = own(await createTerrainMaterial(normal, signal, resources, false));
    blendRock(top, ground.origin, scale);
    if(closeProfile)blendAravalli(top,photos.materials,kGround.origin,kScale);
    else blendPresentationGround(top,photos.materials);
    const add = (geometry: T.BufferGeometry, material: T.Material, cast: boolean) => {
      const mesh = new T.Mesh(own(geometry), own(material));
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };
    for (const tile of terrain.tiles) add(tile, top, true);
    addFoundationStage(terrain, normal, add);
    scene.add(await createWaterMesh(signal, resources));
    status.textContent = 'Loading Junagarh exterior…';

    const vegetation = await createVegetation(signal, resources, false);
    scene.add(vegetation.root);
    const junagarh = await buildJunagarhRealism(gpu, resolveJunagarhVariant('?materials=05-2b-5'), true, true);
    // Register every resource even if the browser exited while Junagarh was building.
    if (signal.aborted) {
      junagarh.resources.forEach((resource) => resource.dispose());
      junagarh.group.traverse((item) => { if (item instanceof T.InstancedMesh) item.dispose(); });
      return;
    }
    junagarh.resources.forEach(own);
    const refinement = refineFort(junagarh, new URLSearchParams(), own);
    junagarh.group.position.copy(junSite.origin);
    junagarh.group.scale.setScalar(junagarhScale);
    junagarh.group.traverse((item) => {
      if (!(item instanceof T.PointLight)) return;
      item.distance *= junagarhScale;
      item.intensity *= junagarhScale ** 2;
    });
    keepFortMaterialCoordinates(junagarh.group, junSite.origin, resources, junagarhScale, { value: junagarhScale });
    scene.add(junagarh.group);
    status.textContent = 'Loading Mehrangarh exterior…';
    const mehr = buildMehrangarh(mehrMaterials, own, ground.origin, scale);
    scene.add(mehr.root);
    status.textContent='Loading the Kumbhalgarh exterior…';
    mark('Junagarh and Mehrangarh geometry');
    const kumbh=closeLandscape
      ?buildKumbhalgarh(photos.materials,closeLandscape.surface,closeLandscape.ground,kScale,own)
      :buildPresentation(photos.materials,regionalLandscape!,presentationScale,own);
    const {repairs,metrics:junctions}=repairJunctions(kumbh.root,photos.materials,kGround,
      closeProfile?kScale:presentationScale,!closeProfile,own);
    mark('Kumbhalgarh geometry');
    const architectureMaterials=applyArchitectureMaterials(kumbh.root,photos.materials,
      await detailChannels,kGround.origin,closeProfile?kScale:presentationScale,own);
    mark('Kumbhalgarh material response');
    if(regionalLandscape)kumbh.root.add(buildWoodland(regionalLandscape,vegetation.root,own));
    mark('landmarks and vegetation');
    scene.add(kumbh.root);
    signal.throwIfAborted();

    const camera = new T.PerspectiveCamera(34, 1, .1, 10000);
    const target = new T.Vector3();
    const controls=own(new OrbitControls(camera,canvas));
    controls.enablePan=false;
    controls.enableDamping=false;
    controls.minDistance=.45;
    controls.maxDistance=3400;
    controls.maxPolarAngle=Math.PI*.52;
    controls.zoomSpeed=.79;
    controls.addEventListener('change',invalidate);
    const sun = new T.DirectionalLight('#fff1da', 2.7);
    sun.castShadow = true;
    own(sun.shadow);
    const fill = new T.DirectionalLight('#e2edfa', .95);
    fill.position.set(1, .31, .12);
    const sky = new T.HemisphereLight('#e4edf7', '#887461', .82);
    scene.add(sun, sun.target, fill, sky);
    const backdrop = new T.Color(swatch('backdropShade'));
    const horizon = new T.Color('#aeb2b8');
    scene.background = backdrop.clone();
    const fog = new T.Fog(horizon, 10000, 16000);
    scene.fog = fog;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer | null;
    let view: View;
    let renderCount = 0;
    let profiling = false;

    function draw() {
      const begin = performance.now();
      const broad=['wide','north','both','three','scale-study'].includes(view);
      const screenDetail = !broad && !view.startsWith('k-');
      const kDetail=view.startsWith('k-')&&view!=='k-walls';
      const regionalDetail = vegetation.setDetail(camera);
      const junPlants = prepareVegetationDraw(vegetation.root, junSite);
      const mehrPlants = prepareJodhpurVegetation(vegetation.root, ground, scale);
      const kPlants = prepareLocalScrub(vegetation.root,kGround);
      const preparationMs = performance.now() - begin;
      mehr.groundCover.visible = screenDetail;
      kumbh.detail(kDetail);
      try {
        if(!renderCount)mark('submitting first frame');
        gpu.render(scene, camera);
      } finally {
        kPlants.restore();
        mehrPlants.restore();
        junPlants.restore();
      }
      const { render, memory } = gpu.info;
      Object.assign(canvas.dataset, {
        calls: render.calls, triangles: render.triangles, textures: memory.textures, geometries: memory.geometries,
        view, profile:closeProfile?'native':'presentation', camera: JSON.stringify([camera.position.toArray(), controls.target.toArray(), camera.fov]),
        frames: ++renderCount, localScrub: screenDetail, regionalDetail,
        clearedPlants: mehrPlants.cleared, aravalliCleared:kPlants.cleared,
        preparationMs: preparationMs.toFixed(3),exposure:gpu.toneMappingExposure,
        kEntrance:view==='k-ram-pol'?'documented':'cinematic',
      });
      return performance.now() - begin;
    }
    function invalidate() {
      if (frame || profiling || signal.aborted || document.hidden) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        try { draw(); } catch (error) { fail(error); }
      });
    }
    function regionalCamera(position: T.Vector3, center: T.Vector3, fov: number) {
      camera.fov = fov;
      target.copy(center);
      const mobileFit = Math.max(1, 1.01 / camera.aspect);
      camera.position.copy(position).sub(target).multiplyScalar(mobileFit).add(target);
    }
    function nativeCamera(pose: { eye: number[]; target: number[]; fov: number }) {
      const local = (position: number[]) => new T.Vector3().fromArray(position).multiplyScalar(scale).add(ground.origin);
      regionalCamera(local(pose.eye), local(pose.target), pose.fov);
    }
    function kumbhCamera(eye:number[],center:number[],fov:number){
      const map=(p:number[])=>new T.Vector3().fromArray(p).multiplyScalar(kScale).add(kGround.origin);
      regionalCamera(map(eye),map(center),fov);
    }
    function choose() {
      view = selector.value as View;
      camera.up.set(0, 1, 0);
      camera.fov = 34;
      if (view === 'wide') {
        fitMap(camera, target, terrain);
      } else if (view === 'both' || view === 'north') {
        const middle = junSite.origin.clone().lerp(ground.origin, .53);
        middle.y = junSite.origin.y;
        const span = view === 'north' ? new T.Vector3(0, 475, 0) : new T.Vector3(182, 188, 82);
        if (view === 'north') camera.up.set(0, 0, -1);
        regionalCamera(middle.clone().add(span), middle, view === 'north' ? 40 : 44);
      } else if(view==='three'||view==='scale-study'){
        const center=junSite.origin.clone().lerp(kGround.origin,.50);
        center.y=13;
        center.z+=26;
        regionalCamera(center.clone().add(new T.Vector3(244,301,164)),center,44);
      } else if(view==='junagarh'){
        regionalCamera(junSite.origin.clone().add(new T.Vector3(52,45,62)),junSite.origin.clone().add(new T.Vector3(0,12,0)),44);
      } else if(view==='k-medium'){
        regionalCamera(kGround.origin.clone().add(new T.Vector3(71,61,107)),
          kGround.origin.clone().add(new T.Vector3(19,8,29)),45);
      } else if(view==='k-regional-contact'){
        regionalCamera(kGround.origin.clone().add(new T.Vector3(66,16,69)),
          kGround.origin.clone().add(new T.Vector3(33,-1,37)),48);
      } else if(view==='k-ridge'){
        regionalCamera(kGround.origin.clone().add(new T.Vector3(86,56,55)),
          kGround.origin.clone().add(new T.Vector3(18,5,26)),49);
      } else if(view==='k-elevated'){
        if(camera.aspect<.7)kumbhCamera([316,215,379],[123,106,128],43);
        else kumbhCamera([-130,254,437],[112,111,103],39);
      }
      else if(view==='k-match')kumbhCamera([260,139.4,320],[118,88.4,131],36.4);
      else if(view==='k-contact')kumbhCamera([188,86,260],[147,76,223],47);
      else if(view==='k-woodland')kumbhCamera([722,427,946],[179,73,40],46);
      else if(view==='k-walls')regionalCamera(kGround.origin.clone().add(new T.Vector3(95,186,132)),
        kGround.origin.clone().add(new T.Vector3(20,0,-10)),46);
      else if(view==='k-entrance')kumbhCamera([196,100,233],[159,94,189],53);
      else if(view==='k-ram-pol')kumbhCamera([154,93,225],[158,89,187],49);
      else if(view==='k-approach'){
        const [x,z]=forward(2,59);
        kumbhCamera([x,73,z],[158,96,188],57);
      } else if (view === 'close') {
        nativeCamera({ eye: [360, 268, 160], target: [-32, 43, -21], fov: 46 });
      } else if (view === 'mountain') {
        nativeCamera({ eye: [60, 126, 435], target: [-53, 48, 4], fov: 47 });
      } else if (view === 'approach') {
        nativeCamera({ eye: [246, 29.7, -48], target: [135, 69, -48], fov: 40 });
        camera.position.y = ground.sample(camera.position.x, camera.position.z) + 2.4 * scale;
      } else if (view === 'frontal') nativeCamera(native.hero);
      else if (view === 'jai') nativeCamera(native.jai);
      else nativeCamera(native.masonry);
      const kLocal=closeView(view);
      const regional=['wide','both','north','three','scale-study','junagarh'].includes(view)||(view.startsWith('k-')&&!kLocal);
      camera.near=regional?1:kLocal?.48*kScale:.35*scale;
      kumbh.showDocumented(view==='k-ram-pol');
      repairs.visible=view!=='k-ram-pol';
      kumbh.broadTone(regional);
      controls.target.copy(target);
      controls.minDistance=kLocal?.22:regional?9:1.1;
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      if(view!=='north')controls.update();

      // Broad regional light follows the R2 map. Close inspections use 05.4D's
      // directional light and response so sandstone detail can be compared.
      const mehrLocal=!regional&&!kLocal;
      const local=kLocal||mehrLocal;
      const orientation=mehrLocal?new T.Vector3(391,237,171):new T.Vector3(-660,510,-90);
      sun.color.set(mehrLocal?0xffe5c9:0xfff1da);
      sun.intensity=mehrLocal?3.23:2.7;
      fill.intensity=mehrLocal?0:.95;
      sky.color.set(mehrLocal?0xd2e1f3:0xe4edf7);
      sky.groundColor.set(mehrLocal?0xa38b76:0x887461);
      sky.intensity=mehrLocal?1.16:.82;
      gpu.toneMapping=mehrLocal?T.NeutralToneMapping:T.ACESFilmicToneMapping;
      gpu.toneMappingExposure=mehrLocal?1.07:.98;
      sun.target.position.copy(mehrLocal?ground.origin:kLocal?kGround.origin:new T.Vector3());
      if(kLocal)sun.target.position.addScaledVector(new T.Vector3(121,93,89),kScale);
      const localScale=kLocal?kScale:scale;
      sun.position.copy(sun.target.position).add(orientation.setLength(mehrLocal?500*scale:kLocal?550*kScale:orientation.length()));
      const span=mehrLocal?330*scale:kLocal?540*kScale:565;
      const shadowSize=local?2048:1024;
      if(sun.shadow.mapSize.x!==shadowSize){
        sun.shadow.map?.dispose();
        sun.shadow.map=null;
        sun.shadow.mapSize.setScalar(shadowSize);
      }
      Object.assign(sun.shadow.camera,{left:-span,right:span,bottom:-span,top:span,
        near:local?8*localScale:100,far:mehrLocal?930*scale:kLocal?1600*kScale:1700});
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias=mehrLocal?.26*scale:kLocal?.27*kScale:.31;
      sun.shadow.bias=mehrLocal?-.00028:kLocal?-.00020:-.00018;
      gpu.shadowMap.needsUpdate=true;
      (scene.background as T.Color).copy(local?horizon:backdrop);
      fog.near=mehrLocal?110*scale:kLocal?500*kScale:10000;
      fog.far=mehrLocal?1600*scale:kLocal?4100*kScale:16000;
      invalidate();
    }
    function resize() {
      const w = innerWidth, h = innerHeight;
      const dpr = Math.min(devicePixelRatio || 1, w < 600 ? 1.5 : 1.75, 1920 / w, 1440 / h);
      gpu.setPixelRatio(dpr);
      gpu.setSize(w, h, false);
      camera.aspect = w / h;
      canvas.dataset.effectiveDpr = String(dpr);
      choose();
    }
    const metrics = {
      anchor: [anchor.latitude, anchor.longitude], mehrOrigin: ground.origin.toArray(),
      junOrigin: junSite.origin.toArray(), heading: '+X east, -Z north', multiplier:mehrMultiplier,
      kumbhMultiplier:closeProfile?42:multiplier,kumbhalgarh:kumbh.stats,aravalli:kGround.stats,junctions,
      bounds: [mehr.bounds.min.toArray(), mehr.bounds.max.toArray()], ...ground.stats,
      junR2: { ...refinement.evidence, masonry: 'r2' }, junModelTriangles: refinement.stats.triangles, nativeUV: mehr.nativeUV,
    };
    Object.assign(canvas.dataset, {
      renderer: String(gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)),
      placement: JSON.stringify(metrics), webgl2: 'true',
      photoLoadMs:photos.loadMs.toFixed(2),assets:JSON.stringify([...resources].filter((r):r is T.Texture=>r instanceof T.Texture)
        .map(t=>({name:t.name,width:t.image?.width,height:t.image?.height,mips:t.generateMipmaps,format:t.format,type:t.type}))),

    });
    resize();
    cancelAnimationFrame(frame);
    frame = 0;
    mark('shader warmup start');
    await gpu.compileAsync(scene,camera);
    signal.throwIfAborted();
    mark('shader warmup end');
    draw();
    mark('first frame');
    Object.assign(canvas.dataset,{startupStages:JSON.stringify(stages),
      imageStages:JSON.stringify({downloadMs:'downloadMs' in photos?photos.downloadMs:null,
        decodeMs:'decodeMs' in photos?photos.decodeMs:null})});
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw new Error('The combined scene did not produce a valid WebGL frame.');
    selector.addEventListener('change',()=>{
      params.set('view',selector.value);
      if(closeView(selector.value)!==closeProfile){
        location.replace('?'+params.toString());
        return;
      }
      history.replaceState(null,'','?'+params.toString());
      choose();
    }, { signal });
    reset.addEventListener('click',event=>{
      if(!(event instanceof PointerEvent)||event.pointerType!=='touch')choose();
    },{signal});
    reset.addEventListener('pointerup',event=>{
      const box=reset.getBoundingClientRect();
      if(event.pointerType==='touch'&&event.isPrimary&&event.clientX>=box.left&&event.clientX<=box.right&&
         event.clientY>=box.top&&event.clientY<=box.bottom)choose();
    },{signal});
    scalePicker.addEventListener('change', () => {
      params.set('scale', scalePicker.value);
      params.set('view', selector.value);
      location.search = params.toString();
    }, { signal });
    window.addEventListener('resize', resize, { signal });
    document.addEventListener('visibilitychange', invalidate, { signal });
    canvas.dataset.startupMs = (performance.now() - started).toFixed(2);
    message.hidden = true;
    panel.hidden = false;
    document.body.dataset.state = 'ready';
    window.clearTimeout(timeout);

    if (params.has('verify')) Object.assign(window, { regionalTest: {
      async measure() {
        const cpu: number[] = [], elapsed: number[] = [];
        profiling = true;
        try {
          for (let i = 0; i < 20; i++) {
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
            signal.throwIfAborted();
            pendingQuery = timer ? gl.createQuery() : null;
            if (timer && pendingQuery) gl.beginQuery(timer.TIME_ELAPSED_EXT, pendingQuery);
            const ms = draw();
            if (timer && pendingQuery) gl.endQuery(timer.TIME_ELAPSED_EXT);
            if (i > 1) cpu.push(ms);
            if (!timer || !pendingQuery) continue;
            const query = pendingQuery;
            for (let attempt = 0; attempt < 12 && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE); attempt++) {
              await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
              signal.throwIfAborted();
            }
            if (i > 1 && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) && !gl.getParameter(timer.GPU_DISJOINT_EXT)) {
              elapsed.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
            }
            gl.deleteQuery(query);
            pendingQuery = null;
          }
        } finally {
          profiling = false;
        }
        return { cpu, elapsed };
      },
      setBroadTone(enabled:boolean){kumbh.broadTone(enabled);draw();},
      setKumbhalgarhVisible(visible:boolean){kumbh.root.visible=visible;draw();},
      nativeEvidence:kumbh.nativeEvidence,
      architectureMaterials:()=>[...architectureMaterials.values()].map(material=>({
        slot:material.name,base:material.color.getHex(),normalStrength:material.normalScale.toArray(),
        aoIntensity:material.aoMapIntensity,roughness:material.roughness,metalness:material.metalness,
        usesPackedAO:material.aoMap!==null&&material.aoMap===material.roughnessMap,
        channels:[material.map,material.normalMap,material.roughnessMap].map(texture=>({
          name:texture!.name,space:texture!.colorSpace,repeat:texture!.repeat.toArray(),flipY:texture!.flipY,
          size:[texture!.image.width,texture!.image.height],mips:texture!.generateMipmaps,
          anisotropy:texture!.anisotropy,wrap:[texture!.wrapS,texture!.wrapT],
        })),
      })),
      lose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
    } });
  } catch (error) {
    if (!signal.aborted) fail(error);
  } finally {
    if (signal.aborted) resources.forEach((resource) => resource.dispose());
  }
}
void start();
