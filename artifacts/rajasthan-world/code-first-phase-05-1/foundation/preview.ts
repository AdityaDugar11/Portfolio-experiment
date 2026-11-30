import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTerrainMaterial } from './desert-material';
import { baseHeight, loadCutawayNormal, loadTerrain, swatch } from './terrain';
import { createVegetation } from './vegetation';
import { createWaterMesh } from './water-roads';

const canvas = document.querySelector<HTMLCanvasElement>('#terrain')!;
const message = document.querySelector<HTMLElement>('#message')!;
const status = document.querySelector<HTMLElement>('#status')!;
const recovery = document.querySelector<HTMLElement>('#recovery')!;
const settings = {
  overview: { direction: [.30, .87, 1], width: .91, height: .91 },
  elevated: { direction: [.52, 1.83, .83], width: .88, height: .90 },
} as const;
const regionalViews = {
  desert: { target: [-335, 7, 12], offset: [78, 304, 240] },
  dunes: { target: [-402, 8, -46], offset: [65, 53, 61] },
  aravalli: { target: [25, 13, 45], offset: [74, 456, 310] },
  ridges: { target: [-57, 19, 165], offset: [-79, 52, 52] },
  rock: { target: [-53, 22, 165], offset: [-32, 12, 12] },
  grove: { target: [-62, 13, 162], offset: [-42, 26, 39] },
  lake: { target: [156, 8, 188], offset: [36, 26, 38] },
  roads: { target: [20, 9, -15], offset: [85, 115, 120] },
  foothills: { target: [141, 9, 64], offset: [-48, 34, 48] },
  cutaway: { target: [148, -2, 205], offset: [56, 28, 72] },
} as const;
const keys = {
  '1': 'overview', Home: 'overview', '2': 'elevated', '3': 'desert', '4': 'dunes',
  '5': 'aravalli', '6': 'ridges', '7': 'rock', '8': 'grove', '9': 'lake', '0': 'roads', '-': 'foothills',
  c: 'cutaway',
} as const;
type MapView = keyof typeof settings;
type View = MapView | keyof typeof regionalViews;
const isMapView = (view: View): view is MapView => view === 'overview' || view === 'elevated';

interface LightingPreset {
  readonly label: string;
  readonly toneMapping: T.ToneMapping;
  readonly exposure: number;
  readonly sunColor: string;
  readonly sunIntensity: number;
  readonly sunPosition: readonly [number, number, number];
  readonly hemiSky: string;
  readonly hemiGround: string;
  readonly hemiIntensity: number;
  readonly contactOpacity: number;
}

const LIGHTING_PRESETS = {
  daylight: {
    label: 'A: Natural warm daylight',
    toneMapping: T.NeutralToneMapping,
    exposure: 1.04,
    sunColor: '#fff3de',
    sunIntensity: 2.85,
    sunPosition: [-670, 560, -140],
    hemiSky: '#e7f0f8',
    hemiGround: '#6d5646',
    hemiIntensity: 0.85,
    contactOpacity: 0.68,
  },
  afternoon: {
    label: 'B: Restrained late-afternoon sunlight',
    toneMapping: T.NeutralToneMapping,
    exposure: 1.06,
    sunColor: '#ffebd1',
    sunIntensity: 3.05,
    sunPosition: [-720, 445, -110],
    hemiSky: '#dce7f3',
    hemiGround: '#6a5141',
    hemiIntensity: 0.78,
    contactOpacity: 0.72,
  },
  studio: {
    label: 'C: Balanced cinematic studio lighting',
    toneMapping: T.ACESFilmicToneMapping,
    exposure: 0.98,
    sunColor: '#fff1da',
    sunIntensity: 2.95,
    sunPosition: [-660, 510, -90],
    hemiSky: '#e4edf7',
    hemiGround: '#695243',
    hemiIntensity: 0.82,
    contactOpacity: 0.70,
  },
} as const satisfies Record<string, LightingPreset>;

type LightingPresetKey = keyof typeof LIGHTING_PRESETS;
const ACTIVE_LIGHTING_PRESET: LightingPresetKey = 'studio';

function showError(text: string) {
  document.body.dataset.state = 'error';
  status.textContent = text;
  recovery.hidden = false;
  message.hidden = false;
  canvas.hidden = true;
}

function fitMap(camera: T.PerspectiveCamera, target: T.Vector3,
  data: Awaited<ReturnType<typeof loadTerrain>>, view: MapView) {
  const { direction, width, height } = settings[view];
  const axis = new T.Vector3(...direction).normalize();
  const right = new T.Vector3(0, 1, 0).cross(axis).normalize();
  const up = new T.Vector3().crossVectors(axis, right);
  const n = data.rim.length;
  const count = n * 2 + Math.ceil(data.positions.count / 24);
  const samples = new Float32Array(count * 3);
  const point = new T.Vector3();
  for (let i = 0; i < count; i++) {
    const index = i < n * 2 ? data.rim[i % n] : (i - n * 2) * 24;
    point.fromBufferAttribute(data.positions, index);
    if (i >= n && i < n * 2) point.y = baseHeight;
    samples[i * 3] = point.dot(right);
    samples[i * 3 + 1] = point.dot(up);
    samples[i * 3 + 2] = point.dot(axis);
  }
  const spread = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
  const sx = spread * camera.aspect * width;
  const sy = spread * height;
  const boundsAt = (distance: number) => {
    let minX = -Infinity, maxX = Infinity, minY = -Infinity, maxY = Infinity;
    for (let i = 0; i < samples.length; i += 3) {
      const depth = distance - samples[i + 2];
      minX = Math.max(minX, samples[i] - depth * sx);
      maxX = Math.min(maxX, samples[i] + depth * sx);
      minY = Math.max(minY, samples[i + 1] - depth * sy);
      maxY = Math.min(maxY, samples[i + 1] + depth * sy);
    }
    return { minX, maxX, minY, maxY };
  };
  let close = 440, far = 4800;
  for (let i = 0; i < 21; i++) {
    const middle = (close + far) / 2;
    const { minX, maxX, minY, maxY } = boundsAt(middle);
    if (minX <= maxX && minY <= maxY) far = middle;
    else close = middle;
  }
  const { minX, maxX, minY, maxY } = boundsAt(far);
  target.copy(right).multiplyScalar((minX + maxX) / 2).addScaledVector(up, (minY + maxY) / 2);
  camera.position.copy(target).addScaledVector(axis, far);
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
    window.dispatchEvent(new Event('foundation-settled'));
    release();
  };
  window.addEventListener('foundation-timeout', release, { signal });
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) release();
  }, { signal });
  try {
    const context = canvas.getContext('webgl2', { antialias: true });
    if (!context) throw new Error('WebGL 2 is unavailable. Enable hardware acceleration in your browser and reload.');
    const gpu = new T.WebGLRenderer({ canvas, context });
    renderer = gpu;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      fail('The WebGL graphics context was lost. Close GPU-heavy tabs and reload the preview.');
    }, { signal });
    gpu.debug.onShaderError = (gl, program) => {
      throw new Error('Terrain shader failed. Reload the preview. ' + (gl.getProgramInfoLog(program) || ''));
    };
    const params = new URL(location.href).searchParams;
    const requestedLight = params.get('light');
    const lightKey: LightingPresetKey = requestedLight && Object.hasOwn(LIGHTING_PRESETS, requestedLight)
      ? requestedLight as LightingPresetKey : ACTIVE_LIGHTING_PRESET;
    const lighting = LIGHTING_PRESETS[lightKey];

    gpu.setPixelRatio(1);
    gpu.outputColorSpace = T.SRGBColorSpace;
    gpu.toneMapping = lighting.toneMapping;
    gpu.toneMappingExposure = lighting.exposure;
    gpu.shadowMap.enabled = true;
    gpu.shadowMap.type = T.PCFSoftShadowMap;
    gpu.shadowMap.autoUpdate = false;
    gpu.shadowMap.needsUpdate = true;

    const normal = await loadCutawayNormal(signal);
    resources.add(normal);
    const data = await loadTerrain(signal);
    data.tiles.forEach((tile) => resources.add(tile));
    resources.add(data.wall);
    if (signal.aborted) {
      resources.forEach((asset) => asset.dispose());
      resources.clear();
      return;
    }

    scene.background = new T.Color(swatch('backdropShade'));
    const add = (geometry: T.BufferGeometry, material: T.Material, castShadow: boolean) => {
      const mesh = new T.Mesh(geometry, material);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      scene.add(mesh);
      resources.add(geometry);
      resources.add(material);
      return mesh;
    };
    const sampleVegetation = params.get('vegetation') === 'sample';
    const top = await createTerrainMaterial(normal, signal, resources, sampleVegetation);
    const wall = new T.MeshStandardMaterial({
      vertexColors: true, roughness: .92, normalMap: normal, normalScale: new T.Vector2(.52, .52),
    });
    wall.onBeforeCompile = (shader) => {
      shader.vertexShader = /* glsl */ `
        varying vec3 vWallPos;
        varying vec2 vWallUV;
      ` + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */ `
        #include <begin_vertex>
        vWallPos = position;
        vWallUV = uv;
      `);
      shader.fragmentShader = /* glsl */ `
        varying vec3 vWallPos;
        varying vec2 vWallUV;
        // Simple value-noise for geological erosion detail on the wall face
        float wHash(vec2 p) {
          float h = sin(dot(p, vec2(127.1, 311.7))) * 43758.5453;
          return fract(h);
        }
        float wNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(wHash(i), wHash(i + vec2(1,0)), f.x),
                     mix(wHash(i + vec2(0,1)), wHash(i + vec2(1,1)), f.x), f.y);
        }
      ` + shader.fragmentShader.replace('#include <color_fragment>', /* glsl */ `
        #include <color_fragment>
        // Geological erosion detail on the cutaway face
        float along = vWallPos.x * .44 + vWallPos.z * .61;
        // Fine horizontal bedding lines — irregular spacing via noise warp
        float bedWarp = wNoise(vec2(along * .038, vWallPos.y * .021)) * 6.0;
        float bedding = wNoise(vec2(along * .11 + bedWarp, vWallPos.y * .19 + bedWarp * .4));
        // Erosion channels run obliquely downward
        float erosionU = along * .19 + wNoise(vec2(along * .027, vWallPos.y * .015)) * 7.0;
        float erosion = wNoise(vec2(erosionU, vWallPos.y * .28));
        // Fine surface grit
        float grit = wNoise(vec2(along * 1.9 + vWallPos.y * .73, vWallPos.y * 2.4 + along * .51));
        // Restrained vertical weathering streak (subtle, not bold)
        float streak = wNoise(vec2(along * .54, vWallPos.y * .038)) * .18 - .09;
        // Combine: subtle bedding brightness + erosion darkening + grit variation + streak
        float detail = (.92 + bedding * .26 + (grit - .5) * .15 - erosion * .09 + streak)
          * (1.0 - smoothstep(.0, .05, vWallUV.y) * .14);  // soften topsoil/terrain join
        diffuseColor.rgb *= clamp(detail, 0.72, 1.26);
      `).replace('#include <roughnessmap_fragment>', /* glsl */ `
        #include <roughnessmap_fragment>
        // Rougher at erosion-heavy bands, slightly smoother at bedding faces
        float along2 = vWallPos.x * .44 + vWallPos.z * .61;
        float roughWarp = wNoise(vec2(along2 * .038, vWallPos.y * .021)) * 6.0;
        float roughBed = wNoise(vec2(along2 * .11 + roughWarp, vWallPos.y * .19 + roughWarp * .4));
        roughnessFactor = clamp(roughnessFactor * (.88 + roughBed * .19), .78, 1.0);
      `).replace('#include <lights_fragment_end>', /* glsl */ `
        #include <lights_fragment_end>
        // Localized warm studio bounce on shaded cutaway walls so strata remain readable
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.14, 0.105, 0.08);
      `);
    };
    data.tiles.forEach((tile) => add(tile, top, true));
    add(data.wall, wall, true);
    const water = await createWaterMesh(signal, resources);
    scene.add(water);
    const vegetation = await createVegetation(signal, resources, sampleVegetation);
    scene.add(vegetation.root);
    const ground = new T.PlaneGeometry(20000, 20000);
    const floorMat = new T.MeshBasicMaterial({ color: swatch('backdrop') });
    floorMat.onBeforeCompile = (shader) => {
      shader.uniforms.uBackdropLight = { value: new T.Color(swatch('backdropLight')) };
      shader.uniforms.uBackdrop = { value: new T.Color(swatch('backdrop')) };
      shader.uniforms.uBackdropShade = { value: new T.Color(swatch('backdropShade')) };
      shader.vertexShader = /* glsl */ `
        varying vec2 vFloorXZ;
      ` + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */ `
        #include <begin_vertex>
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vFloorXZ = wp.xz;
      `);
      shader.fragmentShader = /* glsl */ `
        uniform vec3 uBackdropLight, uBackdrop, uBackdropShade;
        varying vec2 vFloorXZ;
      ` + shader.fragmentShader.replace('#include <color_fragment>', /* glsl */ `
        #include <color_fragment>
        float r = length(vFloorXZ);
        float centerLift = 1.0 - smoothstep(220.0, 950.0, r);
        float outerShade = smoothstep(850.0, 2200.0, r);
        vec3 studioTone = mix(uBackdrop, uBackdropLight, centerLift * 0.85);
        diffuseColor.rgb = mix(studioTone, uBackdropShade, outerShade);
      `);
    };
    const floor = add(ground, floorMat, false);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = baseHeight - .08;
    const contact = add(ground, new T.ShadowMaterial({ color: swatch('contactShade'), opacity: lighting.contactOpacity }), false);
    contact.rotation.x = floor.rotation.x;
    contact.position.y = floor.position.y + .03;

    const sun = new T.DirectionalLight(lighting.sunColor, lighting.sunIntensity);
    sun.position.set(lighting.sunPosition[0], lighting.sunPosition[1], lighting.sunPosition[2]);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = sun.shadow.camera.bottom = -565;
    sun.shadow.camera.right = sun.shadow.camera.top = 565;
    sun.shadow.camera.near = 100;
    sun.shadow.camera.far = 1700;
    sun.shadow.normalBias = .31;
    sun.shadow.bias = -.00018;
    scene.add(sun, new T.HemisphereLight(lighting.hemiSky, lighting.hemiGround, lighting.hemiIntensity));
    resources.add(sun.shadow);

    const camera = new T.PerspectiveCamera(34, 1, 1, 10000);
    const controls = new OrbitControls(camera, canvas);
    orbit = controls;
    controls.maxDistance = 4800;
    controls.maxPolarAngle = Math.PI * .479;
    controls.listenToKeyEvents(canvas);
    const requested = params.get('view');
    let view: View = requested && (Object.hasOwn(settings, requested) || Object.hasOwn(regionalViews, requested))
      ? requested as View : 'overview';
    let atPreset = true;
    let frames = 0;

    const draw = () => {
      const vegetationDetail = vegetation.setDetail(camera);
      gpu.render(scene, camera);
      const { render, memory } = gpu.info;
      Object.assign(canvas.dataset, {
        calls: render.calls, triangles: render.triangles, textures: memory.textures, geometries: memory.geometries,
        frames: ++frames, camera: [...camera.position.toArray(), ...controls.target.toArray()].join(','),
        roofTriangles: data.roofTriangles,
        vegetation: vegetation.instances, vegetationDetail,
      });
    };
    const schedule = () => {
      if (raf || document.hidden || signal.aborted) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        try {
          draw();
        } catch (error) {
          fail('Rendering stopped. Reload the preview. ' + String(error));
        }
      });
    };
    const resetView = () => {
      controls.minDistance = view === 'rock' || view === 'grove' || view === 'lake' || view === 'foothills' ? 23 : 95;
      if (isMapView(view)) {
        fitMap(camera, controls.target, data, view);
      } else {
        const preset = regionalViews[view];
        controls.target.fromArray(preset.target);
        camera.position.fromArray(preset.offset)
          .multiplyScalar(Math.max(1, 1.35 / camera.aspect)).add(controls.target);
      }
      controls.update();
      atPreset = true;
      canvas.dataset.view = view;
    };
    const resize = () => {
      const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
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
    const expectedTriangles = isMapView(view) ? data.roofTriangles : 1000;
    if (context.isContextLost() || context.getError() !== context.NO_ERROR
        || gpu.info.render.triangles <= expectedTriangles) {
      throw new Error('WebGL did not produce the first terrain frame. Reload the preview.');
    }
    canvas.dataset.webgl = String(context.getParameter(context.VERSION));
    const debugRenderer = context.getExtension('WEBGL_debug_renderer_info');
    canvas.dataset.renderer = debugRenderer ? String(context.getParameter(debugRenderer.UNMASKED_RENDERER_WEBGL))
      : String(context.getParameter(context.RENDERER));
    controls.addEventListener('change', () => {
      atPreset = false;
      schedule();
    });
    canvas.addEventListener('keydown', (event) => {
      if (!Object.hasOwn(keys, event.key)) return;
      event.preventDefault();
      view = keys[event.key as keyof typeof keys];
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
    window.dispatchEvent(new Event('foundation-settled'));
  } catch (error) {
    if (!signal.aborted) fail(error instanceof Error ? error.message : String(error));
  }
}

void start();
