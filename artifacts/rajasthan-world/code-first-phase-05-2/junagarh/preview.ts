import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildJunagarhBlockout } from './junagarh-blockout';
import { JUNAGARH_PALETTE } from './junagarh-data';
import { buildJunagarhRealism } from './junagarh-realism';
import { REALISM_PALETTE } from './junagarh-realism-data';
import { resolveJunagarhVariant } from './junagarh-variant';

const canvas = document.querySelector<HTMLCanvasElement>('#fort-canvas')!;
const message = document.querySelector<HTMLElement>('#message')!;
const status = document.querySelector<HTMLElement>('#status')!;
const recovery = document.querySelector<HTMLElement>('#recovery')!;

const BLOCKOUT_VIEWS = {
  east: { pos: [28.5, 1.85, -13.5], target: [9.5, 1.45, 2.0] },
  overview: { pos: [42.0, 28.0, 34.0], target: [0.0, 0.6, 0.0] },
  courtyards: { pos: [-30.0, 38.0, -28.0], target: [0.5, 0.5, 0.5] },
  gateway: { pos: [23.8, 1.45, -7.2], target: [14.8, 1.05, -2.5] },
} as const;

const REALISM_VIEWS = {
  eastMatch: { pos: [30.5, 0.88, -16.0], target: [10.0, 1.42, 2.5], fov: 26 },
  overview: { pos: [40.0, 26.0, 32.0], target: [0.0, 0.8, 0.0], fov: 34 },
  palace: { pos: [5.2, 3.3, 10.6], target: [-2.4, 2.2, 15.6], fov: 34 },
  bastion: { pos: [19.4, 1.35, -9.2], target: [15.0, 0.90, -6.6], fov: 34 },
  gateway: { pos: [17.35, 0.72, -5.28], target: [13.4, 0.82, -4.98], fov: 34 },
} as const;

const V4_VIEWS = {
  frontalEntrance: { pos: [26.8, 0.88, -5.00], target: [13.6, 1.22, -5.00], fov: 39 },
  widePanorama: { pos: [33.5, 1.35, -18.5], target: [9.5, 1.45, 2.2], fov: 32 },
  leftEntrance: { pos: [24.2, 1.85, 3.8], target: [14.8, 1.05, -2.0], fov: 36 },
  rightEntrance: { pos: [24.6, 1.95, -14.8], target: [14.6, 1.15, -8.2], fov: 36 },
  gatewayCloseup: { pos: [19.35, 0.88, -5.24], target: [14.4, 1.02, -4.98], fov: 34 },
  completeFort: { pos: [41.5, 26.5, 33.0], target: [0.0, 0.8, 0.0], fov: 34 },
} as const;

type BlockoutViewKey = keyof typeof BLOCKOUT_VIEWS;
type RealismViewKey = keyof typeof REALISM_VIEWS;
type V4ViewKey = keyof typeof V4_VIEWS;

const BLOCKOUT_KEYS: Record<string, BlockoutViewKey> = {
  '1': 'east',
  Home: 'east',
  '2': 'overview',
  '3': 'courtyards',
  '4': 'gateway',
};

const REALISM_KEYS: Record<string, RealismViewKey> = {
  '1': 'eastMatch',
  Home: 'eastMatch',
  '2': 'overview',
  '3': 'palace',
  '4': 'bastion',
  '5': 'gateway',
};

const V4_KEYS: Record<string, V4ViewKey> = {
  '1': 'frontalEntrance',
  Home: 'frontalEntrance',
  '2': 'widePanorama',
  '3': 'leftEntrance',
  '4': 'rightEntrance',
  '5': 'gatewayCloseup',
  '6': 'completeFort',
};

function showError(text: string) {
  document.body.dataset.state = 'error';
  status.textContent = text;
  recovery.hidden = false;
  message.hidden = false;
  canvas.hidden = true;
}

async function start() {
  if (document.body.dataset.state !== 'loading') return;
  const abort = new AbortController();
  const { signal } = abort;
  const scene = new T.Scene();
  const resources = new Set<{ dispose(): void }>();
  let renderer: T.WebGLRenderer | undefined;
  let orbit: OrbitControls | undefined;
  let raf = 0;

  const release = () => {
    if (signal.aborted) return;
    abort.abort();
    cancelAnimationFrame(raf);
    orbit?.dispose();
    resources.forEach((asset) => asset.dispose());
    resources.clear();
    renderer?.dispose();
    if (renderer && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
  };

  const fail = (text: string) => {
    showError(text);
    window.dispatchEvent(new Event('junagarh-settled'));
    release();
  };

  window.addEventListener('junagarh-timeout', release, { signal });
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) release();
  }, { signal });

  try {
    const context = canvas.getContext('webgl2', { antialias: true });
    if (!context) {
      throw new Error('WebGL 2 is unavailable. Enable hardware acceleration in your browser and reload.');
    }
    const gpu = new T.WebGLRenderer({ canvas, context });
    renderer = gpu;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      fail('The WebGL graphics context was lost. Close GPU-heavy tabs and reload the preview.');
    }, { signal });
    gpu.debug.onShaderError = (gl, program) => {
      throw new Error('Shader failed: ' + (gl.getProgramInfoLog(program) || 'unknown error'));
    };

    const params = new URL(location.href).searchParams;
    const resolved = resolveJunagarhVariant(location.search);
    const isRealism = resolved.isRealism;
    const isV4 = resolved.isV4;
    const isV5 = resolved.isV5;
    canvas.dataset.variant = resolved.variant;
    canvas.dataset.materials = resolved.materialTier;
    canvas.dataset.quality = resolved.quality;

    // Match frozen Phase 05.1F.4 studio tone-mapping for blockout; neutral architectural daylight for realism
    gpu.setPixelRatio(1);
    gpu.outputColorSpace = T.SRGBColorSpace;
    gpu.toneMapping = T.ACESFilmicToneMapping;
    gpu.toneMappingExposure = isV4 ? 1.00 : isRealism ? 1.02 : 0.98;
    gpu.shadowMap.enabled = true;
    gpu.shadowMap.type = T.PCFSoftShadowMap;
    gpu.shadowMap.autoUpdate = false;
    gpu.shadowMap.needsUpdate = true;

    scene.background = new T.Color(isRealism ? '#b9cce0' : '#583428');
    scene.fog = new T.Fog(isRealism ? '#c4d4e3' : '#583428', isRealism ? 115 : 95, isRealism ? 250 : 210);

    // Neutral warm-earth standalone inspection ground (helper only, not part of fort asset)
    const groundGeom = new T.PlaneGeometry(320, 320);
    groundGeom.rotateX(-Math.PI / 2);
    const groundMat = new T.MeshStandardMaterial({
      name: 'StandaloneInspectionGround',
      color: isRealism ? REALISM_PALETTE.daylightGround : JUNAGARH_PALETTE.inspectionGround,
      roughness: 0.96,
      metalness: 0.0,
    });
    const groundMesh = new T.Mesh(groundGeom, groundMat);
    groundMesh.name = 'inspection-ground-helper';
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);
    resources.add(groundGeom);
    resources.add(groundMat);

    // Build selected variant (root `/` defaults to latest Phase 05.2B.5; `?variant=blockout` selects historical blockout)
    const fort = isRealism ? await buildJunagarhRealism(gpu, resolved) : buildJunagarhBlockout();
    scene.add(fort.group);
    for (const r of fort.resources) resources.add(r);

    // Directional architectural daylight + calibrated sky hemisphere fill (preserve exact historical sun positions)
    const sun = new T.DirectionalLight(isRealism ? '#fff3e0' : '#fff1da', isV4 ? 3.05 : isRealism ? 2.85 : 2.95);
    if (isV4) {
      sun.position.set(46, 36, 20);
    } else if (isRealism) {
      sun.position.set(46, 38, 22);
    } else {
      sun.position.set(44, 36, 26);
    }
    sun.castShadow = true;
    sun.shadow.mapSize.set(isRealism ? 2048 : 1024, isRealism ? 2048 : 1024);
    sun.shadow.camera.left = sun.shadow.camera.bottom = -28;
    sun.shadow.camera.right = sun.shadow.camera.top = 28;
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 130;
    sun.shadow.normalBias = isV5 ? 0.028 : isRealism ? 0.04 : 0.14;
    sun.shadow.bias = isV5 ? -0.00022 : isRealism ? -0.0003 : -0.0006;
    scene.add(
      sun,
      new T.HemisphereLight(
        isRealism ? '#dceaf7' : '#e4edf7',
        isRealism ? '#a1866e' : '#695243',
        isV4 ? 0.86 : isRealism ? 1.18 : 0.82,
      ),
    );
    resources.add(sun.shadow);

    const camera = new T.PerspectiveCamera(34, 1, 0.3, 450);
    const controls = new OrbitControls(camera, canvas);
    orbit = controls;
    controls.minDistance = isRealism ? 2.5 : 4.5;
    controls.maxDistance = 120;
    controls.maxPolarAngle = Math.PI * 0.488;
    controls.listenToKeyEvents(canvas);

    const viewPresets: Record<
      string,
      { readonly pos: readonly [number, number, number]; readonly target: readonly [number, number, number]; readonly fov?: number }
    > = isV4 ? V4_VIEWS : isRealism ? REALISM_VIEWS : BLOCKOUT_VIEWS;
    const keyMap: Record<string, string> = isV4 ? V4_KEYS : isRealism ? REALISM_KEYS : BLOCKOUT_KEYS;
    const defaultView = isV4 ? 'frontalEntrance' : isRealism ? 'eastMatch' : 'east';
    const requested = params.get('view');
    let activeView = requested && Object.hasOwn(viewPresets, requested) ? requested : defaultView;
    let atPreset = true;
    let frames = 0;

    const parsedDpr = Number(params.get('dpr'));
    const dprOverride = isV5 && Number.isFinite(parsedDpr) && parsedDpr >= 1 && parsedDpr <= 2 ? parsedDpr : null;

    const draw = () => {
      const t0 = performance.now();
      gpu.render(scene, camera);
      const renderMs = performance.now() - t0;
      const { render, memory } = gpu.info;
      Object.assign(canvas.dataset, {
        calls: render.calls,
        triangles: render.triangles,
        fortTriangles: fort.stats.triangles,
        fortCalls: fort.stats.drawCalls,
        fortTextures: fort.stats.textures,
        bastions: fort.stats.bastions,
        chhatris: fort.stats.chhatris,
        jharokhas: fort.stats.jharokhas,
        textures: memory.textures,
        geometries: memory.geometries,
        frames: ++frames,
        renderMs: renderMs.toFixed(2),
        bufW: canvas.width,
        bufH: canvas.height,
        camera: [...camera.position.toArray(), ...controls.target.toArray()].join(','),
      });
    };

    const schedule = () => {
      if (raf || document.hidden || signal.aborted) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        try {
          draw();
        } catch (error) {
          fail('Rendering stopped: ' + String(error));
        }
      });
    };

    const resetView = () => {
      const preset = viewPresets[activeView];
      const targetFov = preset.fov ?? 34;
      if (camera.fov !== targetFov) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
      camera.position.fromArray(preset.pos);
      controls.target.fromArray(preset.target);
      controls.update();
      atPreset = true;
      canvas.dataset.view = activeView;
    };

    const resize = () => {
      const hostRect = canvas.parentElement?.getBoundingClientRect();
      const w = Math.max(1, hostRect && hostRect.width > 0 ? Math.round(hostRect.width) : window.innerWidth);
      const h = Math.max(1, hostRect && hostRect.height > 0 ? Math.round(hostRect.height) : window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const maxW = isV5 || isV4 ? 2560 : 1280;
      const maxH = isV5 || isV4 ? 1440 : 720;
      const nativeDpr = Math.max(1, window.devicePixelRatio || 1);
      if (isV5) {
        const desiredDpr = dprOverride ?? (
          resolved.quality === 'high'
            ? Math.max(nativeDpr, 2.0)
            : resolved.quality === 'standard'
              ? nativeDpr
              : Math.min(2.0, Math.max(nativeDpr, 1.5))
        );
        const maxDprForCeiling = Math.min(maxW / w, maxH / h);
        const effectiveDpr = Math.max(0.5, Math.min(desiredDpr, maxDprForCeiling));
        const bufW = Math.min(maxW, Math.max(1, Math.round(w * effectiveDpr)));
        const bufH = Math.min(maxH, Math.max(1, Math.round(h * effectiveDpr)));
        gpu.setPixelRatio(1);
        gpu.setSize(bufW, bufH, false);
        canvas.dataset.nativeDpr = nativeDpr.toFixed(3);
        canvas.dataset.effectiveDpr = effectiveDpr.toFixed(3);
      } else {
        const scale = Math.min(1, maxW / w, maxH / h);
        gpu.setPixelRatio(1);
        gpu.setSize(Math.floor(w * scale), Math.floor(h * scale), false);
        canvas.dataset.nativeDpr = nativeDpr.toFixed(3);
        canvas.dataset.effectiveDpr = scale.toFixed(3);
      }
      canvas.dataset.cssWidth = w.toFixed(2);
      canvas.dataset.cssHeight = h.toFixed(2);
      if (atPreset) resetView();
      schedule();
    };

    resize();
    cancelAnimationFrame(raf);
    raf = 0;
    draw();

    if (context.isContextLost() || context.getError() !== context.NO_ERROR || gpu.info.render.triangles < 1000) {
      throw new Error('WebGL did not render the Junagarh Fort blockout.');
    }

    canvas.dataset.webgl = String(context.getParameter(context.VERSION));
    const debugRenderer = context.getExtension('WEBGL_debug_renderer_info');
    canvas.dataset.renderer = debugRenderer
      ? String(context.getParameter(debugRenderer.UNMASKED_RENDERER_WEBGL))
      : String(context.getParameter(context.RENDERER));

    controls.addEventListener('change', () => {
      atPreset = false;
      schedule();
    });

    canvas.addEventListener('keydown', (event) => {
      if (!Object.hasOwn(keyMap, event.key)) return;
      event.preventDefault();
      activeView = keyMap[event.key];
      resetView();
      schedule();
    }, { signal });

    window.addEventListener('resize', resize, { signal });
    window.visualViewport?.addEventListener('resize', resize, { signal });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) schedule();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }, { signal });

    canvas.hidden = false;
    message.hidden = true;
    document.body.dataset.state = 'ready';
    window.dispatchEvent(new Event('junagarh-settled'));
  } catch (error) {
    if (!signal.aborted) fail(error instanceof Error ? error.message : String(error));
  }
}

void start();
