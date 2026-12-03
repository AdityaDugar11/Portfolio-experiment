import * as T from 'three';
import {
  V4_BASTIONS_37, V4_COURTYARD_PAVING, V4_OUTER_CURTAIN_POINTS, V4_PALACE_WINGS,
} from '../code-first-phase-05-2/junagarh/junagarh-v4-data';
import diffuseUrl from '../research/junagarh/materials/dry_ground_01/Diffuse.jpg?url';
import normalUrl from '../research/junagarh/materials/dry_ground_01/nor_gl.jpg?url';
import roughnessUrl from '../research/junagarh/materials/dry_ground_01/Rough.jpg?url';

type Register = (resource: { dispose(): void }) => void;
export const datum = -.002;
const extent = 64;
const size = 1024;
const apron = V4_COURTYARD_PAVING.at(-1)!;
const coarse = [49, 54, 61, 70, 83, 100, 121, 148, 180, 225, 280, 358, 465, 600, 795, 1050, 1380, 1790];
const axis = [...coarse.map((p) => -p).reverse(), ...Array.from({ length: 117 }, (_, i) => (i - 58) * .8), ...coarse];

function road(points: [number, number][], halfWidth: number) {
  const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
  const stations = curve.getSpacedPoints(Math.ceil(curve.getLength() / .85));
  return stations.slice(1).map((b, i) => ({ a: stations[i], b, halfWidth }));
}

const roads = [
  ...road([[19.95, -5], [22.2, -5], [25.1, -5.48], [27.95, -6.05]], .30),
  ...road([[25.05, -5.47], [26.98, -5.76], [27.91, -5.15], [28.03, -4.00]], .21),
  ...road([[25.05, -5.47], [26.75, -5.82], [27.82, -6.60], [28.03, -8.25]], .22),
  ...road([[31, -70], [27, -44], [27.6, -24], [28.1, -5.85], [27.1, 11], [25, 24], [24.2, 47], [31, 70]], .36),
];
const smooth = T.MathUtils.smoothstep;
const margin = (x: number, z: number, r: { x0: number; x1: number; z0: number; z1: number }) =>
  Math.hypot(Math.max(0, r.x0 - x, x - r.x1), Math.max(0, r.z0 - z, z - r.z1));

function segment(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az;
  const t = T.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}

export const roadClearance = (x: number, z: number) => Math.min(...roads.map(({ a, b, halfWidth }) =>
  segment(x, z, a.x, a.z, b.x, b.z) - halfWidth));

export function protectedSite(x: number, z: number, clearance: number) {
  // This envelope includes the entire fort and the separate frontage walls.
  return margin(x, z, { x0: -18.3, x1: 21.4, z0: -23, z1: 22.5 }) < clearance
    || roadClearance(x, z) < .28 + clearance;
}

function terrainVertexHeight(x: number, z: number) {
  const precinct = margin(x, z, { x0: -18.5, x1: 21.5, z0: -23.1, z1: 22.6 });
  const outer = smooth(Math.hypot(x, z), 55, 160);
  const undulation = .085 * Math.sin(x * .22 + z * .16) + .052 * Math.sin(x * .53 - z * .29)
    + .13 * Math.sin(x * .074 - z * .081);
  const plain = .64 * Math.sin(x * .019 + z * .024) + .54 * Math.sin(x * .010 - z * .021);
  return datum + smooth(precinct, .5, 9) * T.MathUtils.lerp(undulation, plain, outer);
}

export function heightAt(x: number, z: number) {
  const cell = (coordinate: number) => {
    const upper = axis.findIndex((p) => p > coordinate);
    return upper < 0 ? axis.length - 2 : Math.max(0, upper - 1);
  };
  const i = cell(x), j = cell(z);
  const [x0, x1] = [axis[i], axis[i + 1]], [z0, z1] = [axis[j], axis[j + 1]];
  const u = T.MathUtils.clamp((x - x0) / (x1 - x0), 0, 1), v = T.MathUtils.clamp((z - z0) / (z1 - z0), 0, 1);
  const centre = u * terrainVertexHeight(x1, z0) + v * terrainVertexHeight(x0, z1);
  return u + v <= 1 ? centre + (1 - u - v) * terrainVertexHeight(x0, z0)
    : (1 - u) * terrainVertexHeight(x0, z1) + (1 - v) * terrainVertexHeight(x1, z0) +
      (u + v - 1) * terrainVertexHeight(x1, z1);
}

function surfaceMask() {
  const data = new Uint8Array(size * size * 4);
  const centreLine = new Float32Array(size * size).fill(1.6);
  const pixel = 2 * extent / size;
  const index = (coordinate: number) => Math.floor((coordinate + extent) / pixel);
  function stamp(channel: number, left: number, right: number, near: number, far: number,
    value: (x: number, z: number, pixelIndex: number) => number) {
    for (let row = Math.max(0, index(near)); row <= Math.min(size - 1, index(far)); row++) {
      const z = (row + .5) * pixel - extent;
      for (let col = Math.max(0, index(left)); col <= Math.min(size - 1, index(right)); col++) {
        const x = (col + .5) * pixel - extent;
        const pixelIndex = row * size + col;
        const i = pixelIndex * 4 + channel;
        data[i] = Math.max(data[i], Math.round(255 * value(x, z, pixelIndex)));
      }
    }
  }
  for (const { a, b, halfWidth } of roads) {
    const radius = halfWidth + .33;
    stamp(0, Math.min(a.x, b.x) - radius, Math.max(a.x, b.x) + radius,
      Math.min(a.z, b.z) - radius, Math.max(a.z, b.z) + radius,
      (x, z, pixelIndex) => {
        const d = segment(x, z, a.x, a.z, b.x, b.z);
        centreLine[pixelIndex] = Math.min(centreLine[pixelIndex], d / halfWidth);
        return (1 - smooth(d, halfWidth - .06, radius)) * (1 - smooth(Math.max(Math.abs(x), Math.abs(z)), 55, extent));
      });
  }
  for (let pixel = 0; pixel < centreLine.length; pixel++) {
    data[pixel * 4 + 3] = Math.round(data[pixel * 4] * (1 - smooth(Math.abs(centreLine[pixel] - .49), .04, .30)));
  }
  for (const p of V4_COURTYARD_PAVING) {
    stamp(1, p.x0 - 1.2, p.x1 + 1.2, p.z0 - 1.2, p.z1 + 1.2,
      (x, z) => 1 - smooth(margin(x, z, p), .02, p === apron ? 1.2 : .79));
  }
  const curtain = V4_OUTER_CURTAIN_POINTS;
  for (const [i, [ax, az]] of curtain.entries()) {
    if (i === 6) continue;
    const [bx, bz] = curtain[(i + 1) % curtain.length];
    stamp(2, Math.min(ax, bx) - .7, Math.max(ax, bx) + .7, Math.min(az, bz) - .7, Math.max(az, bz) + .7,
      (x, z) => 1 - smooth(segment(x, z, ax, az, bx, bz), .23, .65));
  }
  for (const b of V4_BASTIONS_37) {
    const radius = b.radius * 1.045;
    const edge = radius + .43;
    stamp(2, b.x - edge, b.x + edge, b.z - edge, b.z + edge,
      (x, z) => 1 - smooth(Math.abs(Math.hypot(x - b.x, z - b.z) - radius), .03, .43));
  }
  for (const p of V4_PALACE_WINGS) {
    if (p.baseY > 0) continue;
    stamp(2, p.x0 - .45, p.x1 + .45, p.z0 - .45, p.z1 + .45,
      (x, z) => 1 - smooth(margin(x, z, p), .04, .45));
  }
  const texture = new T.DataTexture(data, size, size);
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function makeTerrain() {
  const n = axis.length;
  const xyz: number[] = [], uv: number[] = [], faces: number[] = [];
  for (const z of axis) {
    for (const x of axis) {
      xyz.push(x, terrainVertexHeight(x, z), z);
      uv.push(x * 1.37, -z * 1.37);
    }
  }
  for (let row = 0; row < n - 1; row++) {
    for (let col = 0; col < n - 1; col++) {
      const a = row * n + col;
      faces.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

const noise = `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noiseAt(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+1.0), f.x), f.y);
  }
`;
export { noise };

export async function makeGround(signal: AbortSignal, register: Register) {
  const loader = new T.TextureLoader();
  const [map, normalMap, roughnessMap] = await Promise.all([diffuseUrl, normalUrl, roughnessUrl].map(async (url) => {
    const texture = await loader.loadAsync(url);
    register(texture);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  }));
  signal.throwIfAborted();
  map.colorSpace = T.SRGBColorSpace;
  const mask = surfaceMask();
  mask.anisotropy = 8;
  const material = new T.MeshStandardMaterial({
    map, normalMap, roughnessMap, roughness: 1, normalScale: new T.Vector2(.52, .52),
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSurface = { value: mask };
    shader.vertexShader = 'varying vec2 vDistrict;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvDistrict = position.xz;');
    shader.fragmentShader = `varying vec2 vDistrict;
      uniform sampler2D uSurface;
      ${noise}` + shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 p = vDistrict;
      vec4 surface = texture2D(uSurface, (p + ${extent}.0) / ${2 * extent}.0);
      float broad = noiseAt(p * .14);
      float drift = noiseAt(p * .54 + broad * 1.75);
      float grain = noiseAt(p * 3.7);
      float road = smoothstep(.03, .92, surface.r + (grain - .5) * .23 * surface.r);
      float shoulderDust = surface.g * (.54 + .46 * noiseAt(p * 1.9));
      vec3 fine = texture2D(map, vMapUv).rgb;
      vec3 loose = texture2D(map, mat2(.78, .63, -.63, .78) * vMapUv * .29 + .31).rgb;
      float scatter = smoothstep(.27, .76, noiseAt(p * 2.3 + drift * 1.2));
      vec3 soil = mix(vec3(.32, .238, .158), vec3(.55, .421, .280), broad * .56 + drift * .44);
      soil *= .86 + .19 * drift + .08 * scatter;
      soil *= mix(vec3(.68), vec3(1.24), mix(fine, loose, .32));
      vec3 compact = vec3(.355, .299, .222) * (.74 + fine.r * .60 + drift * .18);
      compact *= 1.0 - surface.a * (.10 + .10 * grain);
      float roadDust = smoothstep(.03, .30, surface.r) * (1.0 - smoothstep(.38, .72, surface.r));
      soil = mix(soil, vec3(.49, .384, .258) * (.72 + .34 * grain), roadDust * .44);
      soil = mix(soil, compact, road * .88);
      soil = mix(soil, vec3(.46, .357, .248) * (.88 + .18 * grain), shoulderDust * .50);
      diffuseColor.rgb *= soil * (1.0 - surface.b * (.10 + .09 * grain));
    `).replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      roughnessFactor = clamp(.39 + roughnessFactor * .64 - road * .10, .64, 1.0);
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      normal = normalize(mix(normal, nonPerturbedNormal, road * .48));
    `);
  };
  const geometry = makeTerrain();
  for (const asset of [material, geometry, mask]) register(asset);
  const ground = new T.Mesh(geometry, material);
  ground.receiveShadow = true;
  return { ground, textures: [map, normalMap, roughnessMap, mask] };
}
