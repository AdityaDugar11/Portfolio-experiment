import * as T from 'three';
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
import { blendRock, integrateGround } from './ground';
import { buildMehrangarh, prepareJodhpurVegetation } from './mehrangarh';

const views = {
  wide: 'Rajasthan overview', both: 'Junagarh and Mehrangarh', close: 'Mehrangarh and surroundings',
  frontal: 'Elevated frontage', mountain: 'Mountain and plains', approach: 'Ground-level bridge approach',
  jai: 'Jai Pol approach', north: 'North-up placement', masonry: 'Sandstone close-up',
} as const;
type View = keyof typeof views;
const scales = [135, 170, 205];
const defaultScale = 170;
const junagarhScale = 2.5;
const canvas = document.querySelector<HTMLCanvasElement>('#terrain')!;
const selector = document.querySelector<HTMLSelectElement>('#views')!;
const scalePicker = document.querySelector<HTMLSelectElement>('#scale')!;
const panel = document.querySelector<HTMLElement>('#panel')!;
const message = document.querySelector<HTMLElement>('#message')!;
const status = document.querySelector<HTMLElement>('#status')!;
const recovery = document.querySelector<HTMLAnchorElement>('#recovery')!;
const params = new URLSearchParams(location.search);
for (const [id, name] of Object.entries(views)) selector.add(new Option(name, id));
for (const value of scales) scalePicker.add(new Option(`${value}×${value === defaultScale ? ' provisional' : ''}`, String(value)));
const multiplier = scales.find((value) => value === Number(params.get('scale'))) ?? defaultScale;
const scale = multiplier / 1000;
selector.value = Object.hasOwn(views, params.get('view') ?? '') ? params.get('view')! : 'wide';
scalePicker.value = String(multiplier);

interface Timer { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }

async function start() {
  const started = performance.now();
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

    const terrain = await loadTerrain(signal);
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
    const normal = own(await loadCutawayNormal(signal));
    const top = own(await createTerrainMaterial(normal, signal, resources, false));
    blendRock(top, ground.origin, scale);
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
    signal.throwIfAborted();

    const camera = new T.PerspectiveCamera(34, 1, .1, 10000);
    const target = new T.Vector3();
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
      const screenDetail = view !== 'wide' && view !== 'north' && view !== 'both';
      const regionalDetail = vegetation.setDetail(camera);
      const junPlants = prepareVegetationDraw(vegetation.root, junSite);
      const mehrPlants = prepareJodhpurVegetation(vegetation.root, ground, scale);
      const preparationMs = performance.now() - begin;
      mehr.groundCover.visible = screenDetail;
      try {
        gpu.render(scene, camera);
      } finally {
        mehrPlants.restore();
        junPlants.restore();
      }
      const { render, memory } = gpu.info;
      Object.assign(canvas.dataset, {
        calls: render.calls, triangles: render.triangles, textures: memory.textures, geometries: memory.geometries,
        view, camera: JSON.stringify([camera.position.toArray(), target.toArray(), camera.fov]),
        frames: ++renderCount, localScrub: screenDetail, regionalDetail,
        clearedPlants: mehrPlants.cleared, preparationMs: preparationMs.toFixed(3),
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
      camera.near = view === 'wide' || view === 'north' || view === 'both' ? 1 : .35 * scale;
      camera.lookAt(target);
      camera.updateProjectionMatrix();

      // Broad regional light follows the R2 map. Close inspections use 05.4D's
      // directional light and response so sandstone detail can be compared.
      const local = view !== 'wide' && view !== 'both' && view !== 'north';
      const orientation = local ? new T.Vector3(391, 237, 171) : new T.Vector3(-660, 510, -90);
      sun.color.set(local ? 0xffe5c9 : 0xfff1da);
      sun.intensity = local ? 3.23 : 2.7;
      fill.intensity = local ? 0 : .95;
      sky.color.set(local ? 0xd2e1f3 : 0xe4edf7);
      sky.groundColor.set(local ? 0xa38b76 : 0x887461);
      sky.intensity = local ? 1.16 : .82;
      gpu.toneMapping = local ? T.NeutralToneMapping : T.ACESFilmicToneMapping;
      gpu.toneMappingExposure = local ? 1.07 : .98;
      sun.target.position.copy(local ? ground.origin : new T.Vector3());
      sun.position.copy(sun.target.position).add(orientation.setLength(local ? 500 * scale : orientation.length()));
      const span = local ? 330 * scale : 565;
      const shadowSize = local ? 2048 : 1024;
      if (sun.shadow.mapSize.x !== shadowSize) {
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
        sun.shadow.mapSize.setScalar(shadowSize);
      }
      Object.assign(sun.shadow.camera, {
        left: -span, right: span, bottom: -span, top: span,
        near: local ? 8 * scale : 100, far: local ? 930 * scale : 1700,
      });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias = local ? .26 * scale : .31;
      sun.shadow.bias = local ? -.00028 : -.00018;
      gpu.shadowMap.needsUpdate = true;
      (scene.background as T.Color).copy(local ? horizon : backdrop);
      fog.near = local ? 110 * scale : 10000;
      fog.far = local ? 1600 * scale : 16000;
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
      junOrigin: junSite.origin.toArray(), heading: '+X east, -Z north', multiplier,
      bounds: [mehr.bounds.min.toArray(), mehr.bounds.max.toArray()], ...ground.stats,
      junR2: { ...refinement.evidence, masonry: 'r2' }, junModelTriangles: refinement.stats.triangles, nativeUV: mehr.nativeUV,
    };
    Object.assign(canvas.dataset, {
      renderer: String(gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)),
      placement: JSON.stringify(metrics), webgl2: 'true',
    });
    resize();
    cancelAnimationFrame(frame);
    frame = 0;
    draw();
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw new Error('The combined scene did not produce a valid WebGL frame.');
    selector.addEventListener('change', choose, { signal });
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
      lose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
    } });
  } catch (error) {
    if (!signal.aborted) fail(error);
  } finally {
    if (signal.aborted) resources.forEach((resource) => resource.dispose());
  }
}
void start();
