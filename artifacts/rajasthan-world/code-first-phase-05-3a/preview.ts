import * as T from 'three';
import { landmarkScale, LANDMARK_SCALES } from '../code-first-phase-05-3b/presentation';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTerrainMaterial } from '../code-first-phase-05-1/foundation/desert-material';
import { loadCutawayNormal, loadTerrain, swatch } from '../code-first-phase-05-1/foundation/terrain';
import { createVegetation } from '../code-first-phase-05-1/foundation/vegetation';
import { createWaterMesh } from '../code-first-phase-05-1/foundation/water-roads';
import { buildJunagarhRealism, type JunagarhRealismResult, type RealismBuildStats } from '../code-first-phase-05-2/junagarh/junagarh-realism';
import { resolveJunagarhVariant } from '../code-first-phase-05-2/junagarh/junagarh-variant';
import { addFoundationStage, fitMap } from './foundation-stage';
import { connectApproach, gradeSite, keepFortMaterialCoordinates, prepareVegetationDraw } from './site';

const canvas = document.querySelector<HTMLCanvasElement>('#terrain')!;
const status = document.querySelector<HTMLElement>('#status')!;
const message = document.querySelector<HTMLElement>('#message')!;
const panel = document.querySelector<HTMLElement>('#panel')!;
const select = document.querySelector<HTMLSelectElement>('#views')!;
const reset = document.querySelector<HTMLButtonElement>('#reset')!;
const recovery = document.querySelector<HTMLElement>('#recovery')!;
const localViews = {
  placement: { position: [61, 104, 58], target: [1, 0, 0], fov: 34 },
  panorama: { position: [41.5, 26.5, 33], target: [0, .8, 0], fov: 34 },
  approach: { position: [34.2, 1.65, -4.8], target: [14.7, 1.04, -4.95], fov: 36 },
  entrance: { position: [26.8, .88, -5], target: [13.6, 1.22, -5], fov: 39 },
  foundation: { position: [-18.8, 1.12, 20.6], target: [-13.55, .29, 18.46], fov: 42 },
  rear: { position: [-42, 8.9, -41], target: [-4, 1, -7], fov: 36 },
} as const;
const detailViews = {
  joint: { position: [-15.5, 1.65, 22.3], target: [-13.2, .63, 19.15], fov: 38 },
  courtyard: { position: [5, 8, 6.5], target: [4, 0, -2], fov: 48 },
  side: { position: [3, 5, -52], target: [0, .75, -16], fov: 40 },
} as const;
const presets = { ...localViews, ...detailViews };
const viewIds = ['wide', ...Object.keys(presets)] as readonly ('wide' | keyof typeof presets)[];
type View = typeof viewIds[number];

type CameraPreset = { position: readonly [number, number, number]; target: readonly [number, number, number]; fov: number };
export interface District {
  root: T.Group;
  horizon: T.Color;
  heightAt(x: number, z: number): number;
  update(camera: T.PerspectiveCamera): void;
  suspendTextures(): void;
  stats: Record<string, string | number>;
}

interface Inspection {
  revision?: '05.3d';
  restoreMasonry?(query: URLSearchParams): boolean;
  refineFort?(fort: JunagarhRealismResult, query: URLSearchParams,
    register: (resource: { dispose(): void }) => void): {
    stats: RealismBuildStats;
    evidence: Record<string, string | number>;
  };
  cameras: Record<string, CameraPreset>;
  makeDistrict(signal: AbortSignal, register: (resource: { dispose(): void }) => void): Promise<District>;
}

interface TimerQuery {
  readonly TIME_ELAPSED_EXT: number;
  readonly GPU_DISJOINT_EXT: number;
}

export async function start(inspection?: Inspection) {
  if (document.body.dataset.state !== 'loading') return;
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  const resources = new Set<{ dispose(): void }>();
  const scene = new T.Scene();
  let renderer: T.WebGLRenderer | undefined;
  let controls: OrbitControls | undefined;
  let renderFrame = 0;
  let timerFrame = 0;
  let gpuQuery: WebGLQuery | null = null;

  function release() {
    if (signal.aborted) return;
    lifecycle.abort();
    cancelAnimationFrame(renderFrame);
    cancelAnimationFrame(timerFrame);
    controls?.dispose();
    if (renderer && gpuQuery) (renderer.getContext() as WebGL2RenderingContext).deleteQuery(gpuQuery);
    resources.forEach((resource) => resource.dispose());
    resources.clear();
    scene.clear();
    renderer?.dispose();
    if (renderer && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
    if (inspection) canvas.dataset.released = 'true';
  }

  function fail(error: unknown) {
    document.body.dataset.state = 'error';
    status.textContent = error instanceof Error ? error.message : String(error);
    message.hidden = recovery.hidden = false;
    canvas.hidden = panel.hidden = true;
    release();
  }

  window.addEventListener('integration-timeout', release, { signal });
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) release();
  }, { signal });

  try {
    const params = new URLSearchParams(location.search);
    const revised = Boolean(inspection) || params.get('revision') !== '05.3a';
    const scale = inspection
      ? LANDMARK_SCALES.find((option) => option === Number(params.get('scale'))) ?? 2.5
      : landmarkScale(params);
    const matched = inspection && params.get('matched') === '1';
    const scalePicker = document.querySelector<HTMLSelectElement>('#scale')!;
    if (revised) {
      scalePicker.hidden = false;
      scalePicker.value = String(scale);
      scalePicker.addEventListener('change', () => {
        const url = new URL(location.href);
        url.searchParams.set('scale', scalePicker.value);
        url.searchParams.set('view', select.value);
        location.assign(url);
      }, { signal });
    }
    const requestQuality = resolveJunagarhVariant(`?materials=05-2b-5&quality=${encodeURIComponent(params.get('quality') ?? '')}`).quality;
    const fortVariant = resolveJunagarhVariant('?materials=05-2b-5');
    const forcedDpr = Number(params.get('dpr'));
    const context = canvas.getContext('webgl2', { antialias: true });
    if (!context) throw new Error('WebGL 2 is required to inspect the 3D world.');
    const gpu = new T.WebGLRenderer({ canvas, context });
    renderer = gpu;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      fail('The graphics context was lost. Close GPU-heavy tabs and reload the preview.');
    }, { signal });
    gpu.debug.onShaderError = (gl, program, vertex, fragment) => {
      throw new Error(`A world shader failed to compile. ${gl.getProgramInfoLog(program)}
        ${gl.getShaderInfoLog(vertex)} ${gl.getShaderInfoLog(fragment)}`);
    };
    gpu.setPixelRatio(1);
    gpu.outputColorSpace = T.SRGBColorSpace;
    gpu.toneMapping = T.ACESFilmicToneMapping;
    gpu.toneMappingExposure = .98;
    gpu.shadowMap.enabled = true;
    gpu.shadowMap.type = T.PCFSoftShadowMap;
    gpu.shadowMap.autoUpdate = false;

    const register = (resource: { dispose(): void }) => {
      if (signal.aborted) {
        resource.dispose();
        throw signal.reason;
      }
      resources.add(resource);
    };
    const normal = await loadCutawayNormal(signal);
    register(normal);
    const terrain = await loadTerrain(signal);
    if (signal.aborted) {
      for (const geometry of [...terrain.tiles, terrain.wall]) geometry.dispose();
      return;
    }
    terrain.tiles.forEach(register);
    register(terrain.wall);
    const site = gradeSite(terrain, scale, revised);
    const top = await createTerrainMaterial(normal, signal, resources, false);
    register(top);
    if (!inspection) connectApproach(top, site);
    const regional = inspection ? new T.Group() : scene;
    if (inspection) scene.add(regional);

    const add = (geometry: T.BufferGeometry, material: T.Material, castShadow: boolean) => {
      const mesh = new T.Mesh(geometry, material);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      regional.add(mesh);
      resources.add(geometry);
      resources.add(material);
      return mesh;
    };
    terrain.tiles.forEach((tile) => add(tile, top, true));
    addFoundationStage(terrain, normal, add);
    const backdrop = new T.Color(swatch('backdropShade'));
    const horizon = new T.Color('#c0c7c9');
    scene.background = backdrop.clone();
    const fog = new T.Fog(horizon, 125, 690);
    scene.fog = fog;

    regional.add(await createWaterMesh(signal, resources));
    const vegetation = await createVegetation(signal, resources, false);
    regional.add(vegetation.root);
    const restoreMasonry = inspection?.restoreMasonry?.(params) ?? false;
    const fort = await buildJunagarhRealism(gpu, fortVariant, revised, restoreMasonry);
    if (signal.aborted) {
      for (const asset of fort.resources) asset.dispose();
      fort.group.traverse((child) => { if (child instanceof T.InstancedMesh) child.dispose(); });
      return;
    }
    fort.resources.forEach(register);
    const refinement = inspection?.refineFort?.(fort, params, register);
    const fortStats = refinement?.stats ?? fort.stats;
    const fortBounds = new T.Box3().setFromObject(fort.group);
    fort.group.position.copy(site.origin);
    fort.group.scale.setScalar(scale);
    const portalLights: { light: T.PointLight; distance: number; intensity: number }[] = [];
    fort.group.traverse((asset) => {
      if (asset instanceof T.PointLight) {
        portalLights.push({ light: asset, distance: asset.distance, intensity: asset.intensity });
        asset.distance *= scale;
        asset.intensity *= scale * scale;
      }
    });
    const materialOrigin = site.origin.clone();
    const materialScale = { value: scale };
    keepFortMaterialCoordinates(fort.group, materialOrigin, resources, scale, inspection ? materialScale : undefined);
    scene.add(fort.group);

    const sunOffset = new T.Vector3(-660, 510, -90);
    const sun = new T.DirectionalLight('#fff1da', 2.7);
    sun.castShadow = true;
    const skyFill = new T.DirectionalLight('#e2edfa', .95);
    skyFill.position.set(1, .31, .12);
    const hemisphere = new T.HemisphereLight('#e4edf7', '#887461', .82);
    scene.add(sun, sun.target, skyFill, hemisphere);
    resources.add(sun.shadow);
    let localShadow: boolean | undefined;
    let district: District | undefined;
    let usingDistrict = false;
    let districtRequest: Promise<District> | undefined;

    const camera = new T.PerspectiveCamera(34, 1, 1, 10000);
    const orbit = new OrbitControls(camera, canvas);
    controls = orbit;
    orbit.maxDistance = 4800;
    orbit.listenToKeyEvents(canvas);
    const availableViews = inspection ? ['wide', ...Object.keys(inspection.cameras)] : viewIds;
    const requestedView = params.get('view');
    let view = requestedView && availableViews.includes(requestedView as View) ? requestedView : 'wide';
    if (!inspection && revised) {
      for (const [value, title] of [['joint', '8 · Bastion joint'], ['courtyard', '9 · Courtyard contact'], ['side', '0 · North perimeter']]) {
        select.add(new Option(title, value));
      }
    } else if (!inspection && view in detailViews) {
      select.add(new Option('Historical inspection', view));
    }
    let atPreset = true;
    let frames = 0;
    let gpuSamples = 0;

    Object.assign(canvas.dataset, {
      revision: inspection ? inspection.revision ?? '05.3c' : revised ? '05.3b' : '05.3a',
      scale,
      ...refinement?.evidence,
      ...(restoreMasonry ? { masonry: 'r2' } : {}),
      materialTier: fortVariant.materialTier,
      fortTriangles: fortStats.triangles,
      fortDrawCalls: fortStats.drawCalls,
      fortBounds: [...fortBounds.min.toArray(), ...fortBounds.max.toArray()].map((n) => n.toFixed(3)).join(','),
      bastions: fortStats.bastions,
      chhatris: fortStats.chhatris,
      jharokhas: fortStats.jharokhas,
      fortTextures: fortStats.textures,
      fortDecodedTextureMiB: fortStats.decodedTextureMiB,
      anisotropy: gpu.capabilities.getMaxAnisotropy(),
      vegetation: vegetation.instances,
      roofTriangles: terrain.roofTriangles,
      siteOrigin: site.origin.toArray().join(','),
      gradedVertices: site.changedVertices,
      maxCut: site.maxCut.toFixed(4),
      maxFill: site.maxFill.toFixed(4),
      contactError: site.worstContactError,
    });
    const debug = context.getExtension('WEBGL_debug_renderer_info');
    canvas.dataset.renderer = String(context.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER));
    const timer = context.getExtension('EXT_disjoint_timer_query_webgl2') as TimerQuery | null;
    canvas.dataset.gpuTimer = timer ? 'available' : 'unavailable';

    const pollGpu = () => {
      timerFrame = 0;
      if (!timer || !gpuQuery || signal.aborted || document.hidden) return;
      if (!context.getQueryParameter(gpuQuery, context.QUERY_RESULT_AVAILABLE)) {
        timerFrame = requestAnimationFrame(pollGpu);
        return;
      }
      if (!context.getParameter(timer.GPU_DISJOINT_EXT)) {
        canvas.dataset.gpuFrameMs = (context.getQueryParameter(gpuQuery, context.QUERY_RESULT) / 1e6).toFixed(3);
        canvas.dataset.gpuSamples = String(++gpuSamples);
      }
      context.deleteQuery(gpuQuery);
      gpuQuery = null;
    };

    const draw = () => {
      const distance = camera.position.distanceTo(site.origin);
      const nearSite = usingDistrict || distance < (localShadow ? 178 : 153) * scale;
      const cameraNear = usingDistrict ? .055 : distance < 190 ? .35 : 1;
      if (camera.near !== cameraNear) {
        camera.near = cameraNear;
        camera.updateProjectionMatrix();
      }
      if (localShadow !== nearSite) {
        localShadow = nearSite;
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
        const historicalShadow = usingDistrict && params.get('shadow') === 'historical';
        const span = usingDistrict ? (historicalShadow ? 58 : 42) : nearSite ? 58 * scale : 565;
        sun.shadow.mapSize.setScalar(nearSite ? 2048 : 1024);
        sun.target.position.copy(nearSite && !usingDistrict ? site.origin : new T.Vector3());
        sun.position.copy(usingDistrict && !matched ? new T.Vector3(68, 76, 82) : sunOffset)
          .setLength(usingDistrict ? 130 : nearSite ? 130 * scale : sunOffset.length()).add(sun.target.position);
        Object.assign(sun.shadow.camera, {
          left: -span, right: span, bottom: -span, top: span,
          near: usingDistrict ? 55 : nearSite ? 5 * scale : 100,
          far: usingDistrict ? 205 : nearSite ? 275 * scale : 1700,
        });
        sun.shadow.normalBias = usingDistrict ? (historicalShadow ? .035 : .026) : nearSite ? .035 * scale : .31;
        sun.shadow.bias = usingDistrict && !historicalShadow ? -.00011 : nearSite ? -.00013 : -.00018;
        sun.shadow.intensity = usingDistrict && !historicalShadow ? .79 : 1;
        gpu.shadowMap.needsUpdate = true;
      }

      const groundAir = 1 - T.MathUtils.smoothstep(distance, 135 * scale, Math.min(800, 290 * scale));
      (scene.background as T.Color).copy(usingDistrict ? district!.horizon : backdrop);
      fog.color.copy(usingDistrict ? district!.horizon : horizon);
      if (!usingDistrict) (scene.background as T.Color).lerp(horizon, groundAir);
      fog.near = usingDistrict ? 115 : T.MathUtils.lerp(10000, 115 * scale, groundAir);
      fog.far = usingDistrict ? 680 : T.MathUtils.lerp(16000, 610 * scale, groundAir);

      const terrainBefore = performance.now();
      if (usingDistrict) {
        camera.position.y = Math.max(camera.position.y, district!.heightAt(camera.position.x, camera.position.z) + .12);
        district!.update(camera);
      }
      const detail = usingDistrict ? 'district' : vegetation.setDetail(camera);
      const plants = usingDistrict ? undefined : prepareVegetationDraw(vegetation.root, site);
      const preparationMs = performance.now() - terrainBefore;
      const query = timer && !gpuQuery ? context.createQuery() : null;
      if (query && timer) context.beginQuery(timer.TIME_ELAPSED_EXT, query);
      let submitMs: number;
      try {
        const before = performance.now();
        gpu.render(scene, camera);
        submitMs = performance.now() - before;
      } finally {
        if (query && timer) {
          context.endQuery(timer.TIME_ELAPSED_EXT);
          gpuQuery = query;
          timerFrame = requestAnimationFrame(pollGpu);
        }
        plants?.restore();
      }
      const { render, memory } = gpu.info;
      Object.assign(canvas.dataset, {
        calls: render.calls, triangles: render.triangles, textures: memory.textures, geometries: memory.geometries,
        frames: ++frames, camera: [...camera.position.toArray(), ...orbit.target.toArray()].join(','),
        vegetationDetail: detail, vegetationCleared: plants?.cleared ?? 0, preparationMs: preparationMs.toFixed(3),
        submitMs: submitMs.toFixed(3), shadowSize: sun.shadow.mapSize.x,
        ...(inspection ? { representation: usingDistrict ? 'local' : 'regional', activeScale: materialScale.value,
          fortOrigin: materialOrigin.toArray().join(','), heading: '+X', fov: camera.fov } : {}),
      });
    };

    function schedule() {
      if (renderFrame || document.hidden || signal.aborted) return;
      renderFrame = requestAnimationFrame(() => {
        renderFrame = 0;
        try {
          draw();
        } catch (error) {
          fail(error);
        }
      });
    }

    function applyPreset() {
      const preset = view === 'wide' ? undefined : matched && view in presets
        ? presets[view as keyof typeof presets] : inspection?.cameras[view] ?? presets[view as keyof typeof presets];
      camera.fov = preset?.fov ?? 34;
      camera.updateProjectionMatrix();
      if (view === 'wide') {
        fitMap(camera, orbit.target, terrain);
      } else if (preset) {
        orbit.target.fromArray(preset.target).multiplyScalar(materialScale.value).add(materialOrigin);
        // Keep the ground-level camera inside the clear approach on narrow screens.
        const fit = view === 'approach' || view === 'entrance' ? 1 : Math.max(1, 1.12 / camera.aspect);
        camera.position.fromArray(preset.position).multiplyScalar(materialScale.value).add(materialOrigin).sub(orbit.target)
          .multiplyScalar(fit).add(orbit.target);
      }
      orbit.minDistance = usingDistrict ? .45 : .9;
      orbit.maxDistance = usingDistrict ? 240 : 4800;
      if (inspection) orbit.maxTargetRadius = usingDistrict ? 120 : Infinity;
      orbit.maxPolarAngle = Math.PI * (view === 'wide' ? .479 : usingDistrict ? (matched ? view === 'entrance' ? .515 : .50 : .525)
        : view === 'entrance' ? .515 : .50);
      orbit.update();
      atPreset = true;
      canvas.dataset.view = view;
      select.value = view;
      schedule();
    }

    function resize() {
      const width = Math.max(1, window.innerWidth), height = Math.max(1, window.innerHeight);
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      const preferred = forcedDpr >= 1 && forcedDpr <= 2 ? forcedDpr
        : requestQuality === 'high' ? 2 : requestQuality === 'standard' ? dpr : Math.max(dpr, 1.5);
      const effective = Math.min(preferred, 2, 2560 / width, 1440 / height);
      gpu.setSize(Math.max(1, Math.round(width * effective)), Math.max(1, Math.round(height * effective)), false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      Object.assign(canvas.dataset, { nativeDpr: dpr.toFixed(3), effectiveDpr: effective.toFixed(3), quality: requestQuality });
      if (atPreset) applyPreset();
      else schedule();
    }

    async function changeView(next: string) {
      if (!availableViews.includes(next as View)) return;
      if (inspection && next !== 'wide' && !district) {
        select.disabled = true;
        try {
          districtRequest ??= inspection.makeDistrict(signal, register);
          district = await districtRequest;
          signal.throwIfAborted();
          scene.add(district.root);
          Object.assign(canvas.dataset, district.stats);
        } finally {
          select.disabled = false;
        }
      }
      if (inspection) {
        if (usingDistrict && next === 'wide') district?.suspendTextures();
        if (usingDistrict !== (next !== 'wide')) localShadow = undefined;
        usingDistrict = next !== 'wide';
        regional.visible = !usingDistrict;
        if (district) district.root.visible = usingDistrict;
        materialOrigin.copy(usingDistrict ? new T.Vector3() : site.origin);
        materialScale.value = usingDistrict ? 1 : scale;
        fort.group.position.copy(materialOrigin);
        fort.group.scale.setScalar(materialScale.value);
        for (const { light, distance: reach, intensity } of portalLights) {
          light.distance = reach * materialScale.value;
          light.intensity = intensity * materialScale.value ** 2;
        }
        sun.castShadow = !usingDistrict || params.get('shadow') !== 'off';
        sun.intensity = usingDistrict && !matched ? 2.48 : 2.7;
        skyFill.intensity = usingDistrict && !matched ? .46 : .95;
        hemisphere.intensity = usingDistrict && !matched ? 1.23 : .82;
        camera.far = usingDistrict ? 1800 : 10000;
        scalePicker.hidden = usingDistrict;
      }
      view = next;
      applyPreset();
    }

    canvas.hidden = false;
    resize();
    if (inspection) {
      cancelAnimationFrame(renderFrame);
      renderFrame = 0;
      await changeView(view);
    }
    signal.throwIfAborted();
    cancelAnimationFrame(renderFrame);
    renderFrame = 0;
    const firstRender = performance.now();
    draw();
    if (inspection) canvas.dataset.firstRenderMs = (performance.now() - firstRender).toFixed(2);
    if (context.isContextLost() || context.getError() !== context.NO_ERROR || gpu.info.render.triangles < fortStats.triangles) {
      throw new Error('WebGL did not produce the first combined-world frame.');
    }
    orbit.addEventListener('change', () => {
      atPreset = false;
      schedule();
    });
    select.addEventListener('change', () => { void changeView(select.value).catch(fail); }, { signal });
    reset.addEventListener('click', applyPreset, { signal });
    reset.addEventListener('touchend', (event) => {
      const touch = event.changedTouches[0];
      if (event.changedTouches.length !== 1 || event.touches.length ||
          document.elementFromPoint(touch.clientX, touch.clientY) !== reset) return;
      event.preventDefault();
      applyPreset();
    }, { passive: false, signal });
    window.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.target === select) return;
      const next = event.key === 'Home' ? view : /^\d$/.test(event.key) ? availableViews[(Number(event.key) || 10) - 1] : undefined;
      if (!next) return;
      event.preventDefault();
      if (event.key === 'Home') applyPreset();
      else if (!select.disabled) void changeView(next).catch(fail);
    }, { signal });
    window.addEventListener('resize', resize, { signal });
    window.visualViewport?.addEventListener('resize', resize, { signal });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        if (gpuQuery && !timerFrame) timerFrame = requestAnimationFrame(pollGpu);
        schedule();
      } else {
        cancelAnimationFrame(renderFrame);
        renderFrame = 0;
        cancelAnimationFrame(timerFrame);
        timerFrame = 0;
      }
    }, { signal });
    message.hidden = true;
    panel.hidden = false;
    document.body.dataset.state = 'ready';
  } catch (error) {
    if (!signal.aborted) fail(error);
  } finally {
    if (signal.aborted) resources.forEach((resource) => resource.dispose());
    clearTimeout((window as Window & { phase053StartTimeout?: number }).phase053StartTimeout);
  }
}
