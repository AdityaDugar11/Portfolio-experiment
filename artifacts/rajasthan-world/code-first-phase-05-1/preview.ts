import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadMaterials, swatch } from './materials';
import { baseHeight, createFoliage, loadTerrain } from './terrain';

const canvas = document.querySelector<HTMLCanvasElement>('#terrain')!;
const note = document.querySelector<HTMLElement>('#message')!;
const status = document.querySelector<HTMLElement>('#status')!;
const recovery = document.querySelector<HTMLElement>('#recovery')!;
const nav = document.querySelector<HTMLElement>('nav')!;
const buttons = [...nav.querySelectorAll<HTMLButtonElement>('button')];
const presets = {
  overview: { target: [8, 3, -11], offset: [295, 755, 780], fit: 1.36 },
  desert: { target: [-347, 6, 11], offset: [-122, 165, 146], fit: 1.17 },
  aravalli: { target: [-41, 18, 155], offset: [-147, 136, 156], fit: 1.12 },
  water: { target: [166, 5, 177], offset: [76, 128, 145], fit: 1.15 },
} satisfies Record<string, { target: T.Vector3Tuple; offset: T.Vector3Tuple; fit: number }>;
type View = keyof typeof presets;
const readView = (): View => {
  const value = new URL(location.href).searchParams.get('view');
  return value && Object.hasOwn(presets, value) ? value as View : 'overview';
};

function showError(message: string) {
  document.body.dataset.state = 'error';
  status.textContent = message;
  recovery.hidden = false;
  note.hidden = false;
  canvas.hidden = true;
  nav.hidden = true;
}

function fitOverview(camera: T.PerspectiveCamera, target: T.Vector3, roof: T.BufferGeometry, border: Uint32Array) {
  const outward = camera.position.clone().sub(target).normalize();
  const right = new T.Vector3(0, 1, 0).cross(outward).normalize();
  const up = new T.Vector3().crossVectors(outward, right);
  const field = roof.getAttribute('position');
  const vertices = new Set(border);
  for (let i = 0; i < field.count; i += 30) vertices.add(i);
  const point = new T.Vector3();
  const positions = [...vertices].map((index) => {
    point.fromBufferAttribute(field, index).sub(target);
    return [point.dot(right), point.dot(up), point.dot(outward)];
  });
  const spread = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
  const sx = spread * camera.aspect * .91;
  const sy = spread * .874;
  const framing = (distance: number) => {
    let left = -Infinity, right = Infinity, bottom = -Infinity, top = Infinity;
    for (const [x, y, forward] of positions) {
      const depth = distance - forward;
      left = Math.max(left, x - depth * sx);
      right = Math.min(right, x + depth * sx);
      bottom = Math.max(bottom, y - depth * sy);
      top = Math.min(top, y + depth * sy);
    }
    return { left, right, bottom, top };
  };
  let lo = 540, hi = 4600;
  for (let i = 0; i < 21; i++) {
    const middle = (lo + hi) / 2;
    const f = framing(middle);
    if (f.left <= f.right && f.bottom <= f.top) hi = middle;
    else lo = middle;
  }
  const f = framing(hi);
  target.addScaledVector(right, (f.left + f.right) / 2).addScaledVector(up, (f.bottom + f.top) / 2 - 15);
  camera.position.copy(target).addScaledVector(outward, hi);
}

async function start() {
  const abort = new AbortController();
  const { signal } = abort;
  const textures = new Set<T.Texture>();
  const scene = new T.Scene();
  let renderer: T.WebGLRenderer | undefined;
  let controls: OrbitControls | undefined;
  let frame = 0;
  let disposed = false;
  const release = () => {
    if (disposed) return;
    disposed = true;
    abort.abort();
    cancelAnimationFrame(frame);
    controls?.dispose();
    scene.traverse((object) => {
      if (object instanceof T.Mesh) {
        object.geometry.dispose();
        object.material.dispose();
        object.customDepthMaterial?.dispose();
        if (object instanceof T.InstancedMesh) object.dispose();
      }
      if (object instanceof T.DirectionalLight) object.shadow.dispose();
    });
    textures.forEach((texture) => texture.dispose());
    renderer?.dispose();
  };
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) release();
  }, { signal });

  let timer: number | undefined;
  try {
    const gpu = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer = gpu;
    gpu.debug.onShaderError = (gl, program, vertex, fragment) => {
      const diagnostic = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)]
        .filter(Boolean).join(' ');
      throw new Error(`Terrain shader failed. ${diagnostic}`);
    };
    gpu.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    gpu.toneMapping = T.NeutralToneMapping;
    gpu.toneMappingExposure = 1;
    gpu.shadowMap.enabled = true;
    gpu.shadowMap.type = T.PCFSoftShadowMap;
    gpu.shadowMap.autoUpdate = false;
    gpu.shadowMap.needsUpdate = true;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      showError('The graphics context was lost. Close GPU-heavy tabs and reload the preview.');
      release();
    }, { signal });

    timer = window.setTimeout(() => {
      showError('Terrain initialization took too long. Verify the local server and reload.');
      release();
    }, 26000);
    const [data, materials] = await Promise.all([loadTerrain(signal), loadMaterials(gpu, textures, signal)]);
    if (disposed) return;
    scene.background = new T.Color(swatch('backdropShade'));
    scene.environment = materials.environment;
    scene.environmentIntensity = .49;
    scene.environmentRotation.set(0, .42, 0);
    const place = (geometry: T.BufferGeometry, material: T.Material, shadows = true) => {
      const mesh = new T.Mesh(geometry, material);
      mesh.castShadow = shadows;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };
    place(data.roof, materials.surface);
    place(data.wall, materials.cutaway);
    place(data.shore, materials.water, false);
    scene.add(createFoliage(data.plants, textures));
    const floor = place(new T.PlaneGeometry(7300, 7300), materials.ground, false);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = baseHeight - .15;

    const sun = new T.DirectionalLight('#fff1d6', 3.05);
    sun.position.set(-680, 570, -240);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = sun.shadow.camera.bottom = -570;
    sun.shadow.camera.right = sun.shadow.camera.top = 570;
    sun.shadow.camera.near = 100;
    sun.shadow.camera.far = 1900;
    sun.shadow.bias = -.00023;
    sun.shadow.normalBias = .68;
    scene.add(sun, new T.HemisphereLight('#e5eaff', '#785745', .85));

    const camera = new T.PerspectiveCamera(34, 1, .6, 8000);
    const orbit = new OrbitControls(camera, canvas);
    controls = orbit;
    orbit.minDistance = 35;
    orbit.maxDistance = 4600;
    orbit.maxPolarAngle = Math.PI * .486;
    orbit.zoomToCursor = false;
    orbit.listenToKeyEvents(canvas);
    let view = readView();
    let atPreset = true;
    let settingCamera = false;
    const draw = () => {
      if (frame || disposed) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        try {
          gpu.render(scene, camera);
        } catch (error) {
          showError(`Rendering stopped. Reload the preview. ${String(error)}`);
          release();
        }
      });
    };
    const moveCamera = () => {
      settingCamera = true;
      const preset = presets[view];
      orbit.target.fromArray(preset.target);
      const fit = Math.max(1, preset.fit / camera.aspect);
      camera.position.fromArray(preset.offset).multiplyScalar(fit).add(orbit.target);
      if (view === 'overview') fitOverview(camera, orbit.target, data.roof, data.border);
      orbit.update();
      buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
      atPreset = true;
      settingCamera = false;
      draw();
    };
    const resize = () => {
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      gpu.setSize(innerWidth, innerHeight, false);
      if (atPreset) moveCamera();
      draw();
    };
    orbit.addEventListener('change', () => {
      if (!settingCamera) atPreset = false;
      draw();
    });
    buttons.forEach((button) => button.addEventListener('click', () => {
      view = button.dataset.view as View;
      const url = new URL(location.href);
      url.searchParams.set('view', view);
      history.replaceState(null, '', url);
      moveCamera();
    }, { signal }));
    window.addEventListener('resize', resize, { signal });

    resize();
    cancelAnimationFrame(frame);
    frame = 0;
    gpu.render(scene, camera);
    const gl = gpu.getContext();
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR || gpu.info.render.triangles < data.roof.index!.count / 3) {
      throw new Error('WebGL did not complete the first terrain frame.');
    }
    clearTimeout(timer);
    canvas.hidden = false;
    nav.hidden = false;
    note.hidden = true;
    document.body.dataset.state = 'ready';
    canvas.dataset.triangles = String(gpu.info.render.triangles);
    canvas.dataset.textures = String(gpu.info.memory.textures);
    canvas.dataset.webgl = String(gl.getParameter(gl.VERSION));
  } catch (error) {
    if (!disposed) {
      const message = error instanceof Error ? error.message : String(error);
      showError(`Could not render the terrain. Check that WebGL 2 is enabled and reload. ${message}`);
      release();
    }
  } finally {
    clearTimeout(timer);
  }
}

void start();
