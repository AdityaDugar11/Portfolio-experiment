import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildJunagarhBlockout } from './junagarh-blockout';
import { JUNAGARH_PALETTE } from './junagarh-data';

const canvas = document.querySelector<HTMLCanvasElement>('#fort-canvas')!;
const message = document.querySelector<HTMLElement>('#message')!;
const status = document.querySelector<HTMLElement>('#status')!;
const recovery = document.querySelector<HTMLElement>('#recovery')!;

const VIEW_PRESETS = {
  east: { pos: [28.5, 1.85, -13.5], target: [9.5, 1.45, 2.0] },
  overview: { pos: [42.0, 28.0, 34.0], target: [0.0, 0.6, 0.0] },
  courtyards: { pos: [-30.0, 38.0, -28.0], target: [0.5, 0.5, 0.5] },
  gateway: { pos: [23.8, 1.45, -7.2], target: [14.8, 1.05, -2.5] },
} as const;

type ViewKey = keyof typeof VIEW_PRESETS;
const KEY_MAP: Record<string, ViewKey> = {
  '1': 'east',
  Home: 'east',
  '2': 'overview',
  '3': 'courtyards',
  '4': 'gateway',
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

    // Match frozen Phase 05.1F.4 studio tone-mapping & lighting palette
    gpu.setPixelRatio(1);
    gpu.outputColorSpace = T.SRGBColorSpace;
    gpu.toneMapping = T.ACESFilmicToneMapping;
    gpu.toneMappingExposure = 0.98;
    gpu.shadowMap.enabled = true;
    gpu.shadowMap.type = T.PCFSoftShadowMap;
    gpu.shadowMap.autoUpdate = false;
    gpu.shadowMap.needsUpdate = true;

    scene.background = new T.Color('#583428');
    scene.fog = new T.Fog('#583428', 95, 210);

    // Neutral warm-earth standalone inspection ground (helper only, not part of fort asset)
    const groundGeom = new T.PlaneGeometry(320, 320);
    groundGeom.rotateX(-Math.PI / 2);
    const groundMat = new T.MeshStandardMaterial({
      name: 'StandaloneInspectionGround',
      color: JUNAGARH_PALETTE.inspectionGround,
      roughness: 0.96,
      metalness: 0.0,
    });
    const groundMesh = new T.Mesh(groundGeom, groundMat);
    groundMesh.name = 'inspection-ground-helper';
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);
    resources.add(groundGeom);
    resources.add(groundMat);

    // Authentic Junagarh Fort Blockout
    const fort = buildJunagarhBlockout();
    scene.add(fort.group);
    for (const r of fort.resources) resources.add(r);

    // Studio sunlight oriented from ESE/SE so East entrance and southern palaces match R01 relief
    const sun = new T.DirectionalLight('#fff1da', 2.95);
    sun.position.set(44, 36, 26);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = sun.shadow.camera.bottom = -28;
    sun.shadow.camera.right = sun.shadow.camera.top = 28;
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 130;
    sun.shadow.normalBias = 0.14;
    sun.shadow.bias = -0.0006;
    scene.add(sun, new T.HemisphereLight('#e4edf7', '#695243', 0.82));
    resources.add(sun.shadow);

    const camera = new T.PerspectiveCamera(34, 1, 0.3, 450);
    const controls = new OrbitControls(camera, canvas);
    orbit = controls;
    controls.minDistance = 4.5;
    controls.maxDistance = 120;
    controls.maxPolarAngle = Math.PI * 0.488;
    controls.listenToKeyEvents(canvas);

    const params = new URL(location.href).searchParams;
    const requested = params.get('view');
    let activeView: ViewKey = requested && Object.hasOwn(VIEW_PRESETS, requested)
      ? (requested as ViewKey)
      : 'east';
    let atPreset = true;
    let frames = 0;

    const draw = () => {
      gpu.render(scene, camera);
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
      const preset = VIEW_PRESETS[activeView];
      camera.position.fromArray(preset.pos);
      controls.target.fromArray(preset.target);
      controls.update();
      atPreset = true;
      canvas.dataset.view = activeView;
    };

    const resize = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const scale = Math.min(1, 1280 / w, 720 / h);
      gpu.setSize(Math.floor(w * scale), Math.floor(h * scale), false);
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
      if (!Object.hasOwn(KEY_MAP, event.key)) return;
      event.preventDefault();
      activeView = KEY_MAP[event.key];
      resetView();
      schedule();
    }, { signal });

    window.addEventListener('resize', resize, { signal });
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
