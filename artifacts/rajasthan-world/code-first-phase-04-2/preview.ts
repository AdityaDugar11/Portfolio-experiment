import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { buildExterior } from './exterior';
import { buildSuraj } from './suraj';
import { cameraDirection, setLens, views } from './cameras';
import type { View } from './cameras';
import { loadPalette } from './materials';

const canvas = document.querySelector<HTMLCanvasElement>('canvas')!;
const params = new URLSearchParams(location.search);
const key = params.get('view') ?? '';
const view: View = Object.hasOwn(views, key) ? key as View : 'exterior';
const setup = views[view];

function showFallback() {
  if (document.body.dataset.state === 'fallback') return;
  const images = {
    exterior: new URL('./review/01-exterior-render.png', import.meta.url),
    approach: new URL('./review/02-karan-render.png', import.meta.url),
    gateway: new URL('./review/03-suraj-render.png', import.meta.url),
    detail: new URL('./review/04-sandstone-detail.png', import.meta.url),
  };
  const fallback = new Image();
  fallback.className = 'fallback';
  fallback.alt = 'Rendered architectural study of Junagarh Fort';
  fallback.src = images[view].href;
  canvas.after(fallback);
  canvas.hidden = true;
  document.body.dataset.state = 'fallback';
}

async function start() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, 1, .05, 520);
  const dispose: (() => void)[] = [() => renderer.dispose()];
  try {
    const { palette, textures } = await loadPalette(renderer);
    dispose.push(() => {
      Object.values(palette).forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    });
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    const sky = new Sky();
    sky.scale.setScalar(300);
    const sun = new T.DirectionalLight('#fff0da', setup.interior ? 2.3 : 2.72);
    sun.position.set(setup.interior ? -20 : -48, 39, setup.interior ? -13 : 53);
    sky.material.uniforms.sunPosition.value.copy(sun.position).normalize();
    sky.material.uniforms.turbidity.value = 2.5;
    sky.material.uniforms.rayleigh.value = 2.3;
    sky.material.uniforms.mieCoefficient.value = .005;
    sky.material.uniforms.mieDirectionalG.value = .77;
    scene.add(sky);
    const pmrem = new T.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(scene, .06, .1, 400, { size: 128 });
    pmrem.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = setup.interior ? .43 : .31;
    // Use the atmospheric sky for image-based light and a calibrated clear-day sky for the street crop.
    const daylight = setup.interior ? null : new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false,
      uniforms: { haze: { value: new T.Color('#d3e0e6') }, zenith: { value: new T.Color('#438ac0') } },
      vertexShader: 'varying vec3 skyRay; void main(){ skyRay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 haze, zenith;
        varying vec3 skyRay;
        void main() {
          float h = max(0., normalize(skyRay).y);
          gl_FragColor = vec4(mix(haze, zenith, smoothstep(0.,.45,h)), 1.);
          #include <colorspace_fragment>
        }`,
    });
    const distantSky = daylight ? new T.Mesh(new T.SphereGeometry(252, 42, 24), daylight) : null;
    if (distantSky) {
      scene.remove(sky);
      scene.add(distantSky);
    }
    sun.castShadow = true;
    const extent = setup.interior ? 17 : view === 'approach' ? 24 : 88;
    Object.assign(sun.shadow.camera, { near: .8, far: 205, left: -extent, right: extent, bottom: -extent, top: extent });
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = setup.interior ? .018 : .052;
    sun.shadow.bias = -.00012;
    sun.shadow.radius = 2;
    scene.add(sun, sun.target, new T.HemisphereLight('#e2eaf1', '#a78e7e', setup.interior ? 1.08 : .59));
    dispose.push(() => {
      scene.traverse((object) => {
        if (object instanceof T.Mesh) object.geometry.dispose();
      });
      sky.geometry.dispose();
      sky.material.dispose();
      daylight?.dispose();
      environment.dispose();
      sun.shadow.dispose();
    });
    if (view === 'detail') {
      const rakingLight = new T.DirectionalLight('#fff5df', .83);
      rakingLight.position.set(-13, 7, 8);
      scene.add(rakingLight);
    }
    scene.add(setup.interior ? buildSuraj(palette) : buildExterior(palette));

    camera.position.fromArray(setup.eye);
    camera.lookAt(new T.Vector3().fromArray(setup.target));
    const controls = new OrbitControls(camera, canvas);
    controls.target.copy(camera.position).addScaledVector(cameraDirection(view), camera.position.distanceTo(new T.Vector3().fromArray(setup.focus)));
    controls.enablePan = false;
    controls.minDistance = view === 'detail' ? 4 : setup.interior ? 9 : 13;
    controls.maxDistance = controls.target.distanceTo(camera.position) * 1.6;
    const azimuth = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
    controls.minAzimuthAngle = azimuth - .20;
    controls.maxAzimuthAngle = azimuth + .20;
    const polar = Math.acos(T.MathUtils.clamp((camera.position.y - controls.target.y) / controls.target.distanceTo(camera.position), -1, 1));
    controls.minPolarAngle = polar - .13;
    controls.maxPolarAngle = polar + .11;
    controls.update();
    const render = () => renderer.render(scene, camera);
    const teardown = () => dispose.reverse().forEach((fn) => fn());
    const onPageHide = (event: PageTransitionEvent) => { if (!event.persisted) teardown(); };
    const resize = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.5 : 2));
      renderer.setSize(w, h, false);
      setLens(camera, view, w, h);
      render();
    };
    resize();
    document.body.dataset.state = 'ready';
    controls.addEventListener('change', render);
    window.addEventListener('resize', resize);
    const lost = (event: Event) => { event.preventDefault(); showFallback(); };
    canvas.addEventListener('webglcontextlost', lost);
    const restored = () => { teardown(); location.reload(); };
    canvas.addEventListener('webglcontextrestored', restored);
    dispose.push(() => {
      controls.removeEventListener('change', render);
      controls.dispose();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pagehide', onPageHide);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
    });
    window.addEventListener('pagehide', onPageHide);
  } catch (error) {
    dispose.reverse().forEach((fn) => fn());
    throw error;
  }
}

start().catch((error: unknown) => {
  console.warn(error);
  showFallback();
});
