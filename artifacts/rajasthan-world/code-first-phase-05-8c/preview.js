import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const options = new URLSearchParams(location.search);
const views = {
  comparison: { eye: [22, 23, 39], target: [0, 12.8, 0], width: 49 },
  elevated: { eye: [24, 15, 29], target: [0, 7.3, 0], width: 33 },
  front: { eye: [0, 7.8, 35], target: [0, 7.8, 0], width: 32 },
  side: { eye: [36, 7.8, 0], target: [0, 7.8, 0], width: 15 },
  opening: { eye: [0.65, 4.4, 14], target: [0, 3.85, 0], width: 14.5 },
  junction: { eye: [18, 10.8, 15], target: [9.3, 4.6, -0.7], width: 14 },
  ornament: { eye: [12, 14.8, 16], target: [3.4, 11.6, 1.1], width: 13 },
};
const view = views[options.get('view')] ?? views.elevated;
const variant = options.get('material') ?? 'clay';
const historical = options.get('model') === '05-8b';
const status = document.querySelector('#status');
const texturePath = '../code-first-phase-05-6c/textures/';
const textureSpecs = {
  'dressed sandstone': { prefix: 'ashlar', metres: 1.65, tint: 0xffefd9, normal: 0.26 },
  'ochre lime plaster': { prefix: 'plaster', metres: 2.75, tint: 0xe6ba81, normal: 0.19 },
  'red sandstone trim': { prefix: 'ashlar', metres: 1.25, tint: 0xab654c, normal: 0.25 },
  'worn paving': { prefix: 'paving', metres: 2.15, tint: 0xc3ad96, normal: 0.34 },
};

async function loadMaps(prefix) {
  const loader = new THREE.TextureLoader();
  return Promise.all(['color', 'normal', 'arm'].map(async (kind) => {
    const texture = await loader.loadAsync(texturePath + prefix + '-' + kind + '.webp');
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = kind === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.anisotropy = 4;
    return texture;
  }));
}

// Pick a planar projection per triangle in metre space. Preserve position and
// normals and discard atlas tangents, which describe a different UV chart.
function projectStone(mesh, metres) {
  const projected = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  const points = projected.getAttribute('position');
  const uvs = new Float32Array(points.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const edge = new THREE.Vector3(), normal = new THREE.Vector3();
  for (let i = 0; i < points.count; i += 3) {
    a.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld);
    b.fromBufferAttribute(points, i + 1).applyMatrix4(mesh.matrixWorld);
    c.fromBufferAttribute(points, i + 2).applyMatrix4(mesh.matrixWorld);
    normal.subVectors(b, a).cross(edge.subVectors(c, a));
    const x = Math.abs(normal.x), y = Math.abs(normal.y), z = Math.abs(normal.z);
    const axes = y >= x && y >= z ? ['x', 'z'] : x >= z ? ['z', 'y'] : ['x', 'y'];
    const sign = (y >= x && y >= z ? -normal.y : x >= z ? -normal.x : normal.z) < 0 ? -1 : 1;
    [a, b, c].forEach((vertex, corner) => {
      uvs[2 * (i + corner)] = sign * vertex[axes[0]] / metres;
      uvs[2 * (i + corner) + 1] = vertex[axes[1]] / metres;
    });
  }
  projected.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  projected.deleteAttribute('tangent');
  mesh.geometry = projected;
}

async function main() {
  const start = performance.now();
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.10;
  document.body.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe4dbcf);
  const camera = new THREE.OrthographicCamera();
  camera.near = 0.1;
  camera.far = 300;
  camera.position.set(...view.eye);
  camera.lookAt(...view.target);

  scene.add(new THREE.HemisphereLight(0xf0f1ff, 0x8b6351, 1.64));
  const sun = new THREE.DirectionalLight(0xffe2ba, 3.0);
  sun.position.set(-10, 23, 14);
  sun.target.position.set(0, 5, 0);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 64 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.025;
  scene.add(sun, sun.target);

  const gltf = await new GLTFLoader().loadAsync(historical ? './evidence/phase-05-8b-gate.glb' : './gateway.glb');
  const loadedAt = performance.now();
  const model = gltf.scene;
  model.updateMatrixWorld(true);
  scene.add(model);
  const bounds = new THREE.Box3().setFromObject(model, true);
  const file = gltf.parser.json;
  const imported = [];
  const assets = new Set();
  const textures = new Map();
  const replacement = new Map();
  const clay = new THREE.MeshStandardMaterial({ color: 0xbab0a3, roughness: .88 });
  if (variant === 'photo') {
    await Promise.all([...new Set(Object.values(textureSpecs).map(({prefix}) => prefix))]
      .map(async (prefix) => textures.set(prefix, await loadMaps(prefix))));
  }
  const original = new Set();
  const cast = (x, y, from, zDirection) => new THREE.Raycaster(
    new THREE.Vector3(x, y, from), new THREE.Vector3(0, 0, zDirection), 0, 12,
  ).intersectObject(model, true).map(({object}) => object.name);
  const openingTest = historical ? null : {
    clearanceForward: cast(0, 2.25, 6, -1),
    clearanceReverse: cast(0, 2.25, -6, 1),
    soffitControl: cast(0, 7.6, 6, -1),
    jambControl: cast(2.8, 3.0, 6, -1),
  };

  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const g = mesh.geometry;
    const material = mesh.material;
    original.add(g);
    original.add(material);
    imported.push({
      name: mesh.name, material: material.name, triangles: (g.index?.count ?? g.attributes.position.count) / 3,
      indexed: Boolean(g.index), uv: Boolean(g.attributes.uv), normals: Boolean(g.attributes.normal),
      tangents: Boolean(g.attributes.tangent),
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (variant === 'clay') mesh.material = clay;
    if (variant !== 'photo') return;
    const spec = textureSpecs[material.name];
    if (!spec) throw new Error('Unknown material ' + material.name);
    if (!replacement.has(material.name)) {
      const [map, normalMap, roughnessMap] = textures.get(spec.prefix);
      replacement.set(material.name, new THREE.MeshStandardMaterial({
        name: material.name, color: spec.tint, map, normalMap, roughnessMap, roughness: 0.90,
        normalScale: new THREE.Vector2(spec.normal, spec.normal),
      }));
    }
    mesh.material = replacement.get(material.name);
    projectStone(mesh, spec.metres);
    assets.add(mesh.geometry);
  });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(450, 450),
    new THREE.MeshStandardMaterial({ color: 0xbeb1a0, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.014;
  ground.receiveShadow = true;
  scene.add(ground);

  function draw() {
    const aspect = innerWidth / innerHeight;
    const height = Math.max(view.width / 1.6, view.width / aspect);
    camera.left = -aspect * height / 2;
    camera.right = aspect * height / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    renderer.render(scene, camera);
  }

  const gl = renderer.getContext();
  const extension = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const device = gl.getExtension('WEBGL_debug_renderer_info');
  draw();
  const first = performance.now() - start;
  await new Promise(requestAnimationFrame);
  const metric = {
    revision: THREE.REVISION, webgl: gl.getParameter(gl.VERSION),
    renderer: device ? gl.getParameter(device.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    variant, historical, openingTest, view: options.get('view') ?? 'elevated',
    boundsMin: bounds.min.toArray(), boundsMax: bounds.max.toArray(),
    nodeCount: file.nodes.length, meshCount: file.meshes.length, materialCount: file.materials.length,
    meshes: imported, sourceMaterials: file.materials.map(({name, pbrMetallicRoughness}) => ({name,pbrMetallicRoughness})),
    uploadedTexturesIncludingShadow: renderer.info.memory.textures,
    drawCalls: renderer.info.render.calls, submittedTriangles: renderer.info.render.triangles,
    gltfLoadMs: loadedAt - start, firstDrawSubmittedMs: first, firstPostDrawAnimationFrameMs: performance.now() - start,
    resources: performance.getEntriesByType('resource')
      .filter(({name}) => /\.(glb|webp)$/.test(name)).map(({name, encodedBodySize}) => ({name, encodedBodySize})),
    gpuTime: extension ? 'pending' : 'timer extension unavailable',
  };
  globalThis.gatewayMetrics = metric;
  document.body.dataset.state = 'ready';
  window.addEventListener('resize', draw);
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    window.removeEventListener('resize', draw);
    for (const item of [...original, ...assets, ...replacement.values(), ...[...textures.values()].flat(),
      clay, ground.geometry, ground.material, sun.shadow]) item.dispose();
    renderer.dispose();
  }, { once: true });

  if (extension) {
    const query = gl.createQuery();
    gl.beginQuery(extension.TIME_ELAPSED_EXT, query);
    renderer.render(scene, camera);
    gl.endQuery(extension.TIME_ELAPSED_EXT);
    for (let i = 0; i < 60; i++) {
      await new Promise(requestAnimationFrame);
      if (gl.getParameter(extension.GPU_DISJOINT_EXT)) {
        metric.gpuTime = 'disjoint';
        break;
      }
      if (gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
        metric.gpuTime = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        break;
      }
    }
    if (metric.gpuTime === 'pending') metric.gpuTime = 'query timed out';
    gl.deleteQuery(query);
  }
}
main().catch((error) => {
  document.body.dataset.state = 'error';
  status.textContent = error.message;
  console.error(error);
});
