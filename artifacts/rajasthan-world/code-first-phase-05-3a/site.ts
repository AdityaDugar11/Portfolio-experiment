import * as T from 'three';
import anchors from '../code-first-phase-05-1/foundation/data/anchors.json';
import { loadTerrain } from '../code-first-phase-05-1/foundation/terrain';
import { V4_COURTYARD_PAVING, V4_OUTER_CURTAIN_POINTS } from '../code-first-phase-05-2/junagarh/junagarh-v4-data';

const [anchorX, , anchorZ] = anchors.chapters[0].foundation_xyz_km;
const siteBounds = [-18.6, -23.1, 22.1, 22.5] as const;
const feather = 9;
const pavementClearance = .007;
type Terrain = Awaited<ReturnType<typeof loadTerrain>>;
type Point = readonly [number, number];

// Connections to the surveyed road mask in atlas coordinates. The precinct
// interrupts its original trace, so the local bypass rejoins on each side.
const roads: readonly (readonly Point[])[] = [
  [[-46.55, anchorZ - 5], [-44.3, -173.8], [-42, -174.0], [-39.5, -174.0]],
  [[-47.3, -191.4], [-45.3, -189.4], [-43.1, -185.9], [-42, -181.2], [-41.6, -177.2], [-42, -174.0]],
  [[-86.0, -167.4], [-88.5, -164.9], [-88.5, -153], [-87, -148], [-83, -144.5],
    [-76.8, -144.1], [-69.9, -144.7], [-67.1, -145.9]],
  [[-69.9, -144.7], [-62.3, -144.2], [-55.8, -143.5], [-49.7, -145.1],
    [-45.5, -149.9], [-43.5, -155.6], [-43.4, -164.0], [-44.3, -173.8]],
];

function rectangleDistance(x: number, z: number) {
  const [x0, z0, x1, z1] = siteBounds;
  return Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1));
}

function segmentDistance(x: number, z: number, a: Point, b: Point) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = T.MathUtils.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
}

const roadSegments = roads.flatMap((path) => path.slice(1).map((end, i) => [path[i], end] as const));

export function gradeSite(data: Terrain) {
  const source = data.tiles[0].getAttribute('position') as T.BufferAttribute;
  const down = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0));
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), hit = new T.Vector3();
  function surfaceAt(x: number, z: number) {
    down.origin.set(x, 100, z);
    for (const tile of data.tiles) {
      const box = tile.boundingBox!;
      if (x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z) continue;
      const index = tile.index!;
      for (let i = 0; i < index.count; i += 3) {
        a.fromBufferAttribute(source, index.getX(i));
        b.fromBufferAttribute(source, index.getX(i + 1));
        c.fromBufferAttribute(source, index.getX(i + 2));
        if (down.intersectTriangle(a, b, c, false, hit)) return hit.y;
      }
    }
    throw new Error(`The terrain roof is missing at ${x}, ${z}.`);
  }
  const height = surfaceAt(anchorX, anchorZ);
  const origin = new T.Vector3(anchorX, height, anchorZ);
  const grade = (x: number, y: number, z: number) =>
    T.MathUtils.lerp(height - pavementClearance, y,
      T.MathUtils.smoothstep(rectangleDistance(x - anchorX, z - anchorZ), 0, feather));

  const changed = new Set<number>();
  let maxCut = 0, maxFill = 0;
  for (let i = 0; i < source.count; i++) {
    const y = source.getY(i);
    const final = grade(source.getX(i), y, source.getZ(i));
    if (final === y) continue;
    source.setY(i, final);
    changed.add(i);
    maxCut = Math.max(maxCut, y - final);
    maxFill = Math.max(maxFill, final - y);
  }
  if (!changed.size) throw new Error('The fort grading zone contains no terrain vertices.');

  // Rebuild the shared normal attribute once to retain continuity between tiles.
  const joined = new Uint32Array(data.roofTriangles * 3);
  let offset = 0;
  for (const tile of data.tiles) {
    joined.set(tile.index!.array, offset);
    offset += tile.index!.count;
    tile.boundingBox!.makeEmpty();
    for (const index of tile.index!.array) tile.boundingBox!.expandByPoint(a.fromBufferAttribute(source, index));
    tile.boundingBox!.getBoundingSphere(tile.boundingSphere!);
  }
  const roof = new T.BufferGeometry();
  roof.setAttribute('position', source);
  roof.setIndex(new T.BufferAttribute(joined, 1));
  roof.computeVertexNormals();
  for (const tile of data.tiles) tile.setAttribute('normal', roof.getAttribute('normal'));
  roof.dispose();

  // Sample the graded triangles at curtain runs, paving corners and portal floor.
  const curtain = V4_OUTER_CURTAIN_POINTS.flatMap((point, index) => {
    const next = V4_OUTER_CURTAIN_POINTS[(index + 1) % V4_OUTER_CURTAIN_POINTS.length];
    return [point, [(point[0] + next[0]) / 2, (point[1] + next[1]) / 2] as const];
  });
  const paving = V4_COURTYARD_PAVING.flatMap(({ x0, x1, z0, z1 }) =>
    [[x0, z0], [x0, z1], [x1, z0], [x1, z1]] as const);
  const checks = [...curtain, ...paving, [15.42, -5], [18, -5], [20.6, -5]];
  const worstContactError = Math.max(...checks.map(([x, z]) =>
    Math.abs(surfaceAt(anchorX + x, anchorZ + z) - height + pavementClearance)));
  if (worstContactError > .003) throw new Error(`Ground contact is uneven by ${worstContactError.toFixed(4)} units.`);
  return { origin, grade, changedVertices: changed.size, maxCut, maxFill, worstContactError };
}

export function connectApproach(material: T.MeshStandardMaterial) {
  const original = material.onBeforeCompile;
  const glslPoint = (p: Point) => `vec2(${p[0].toFixed(3)}, ${p[1].toFixed(3)})`;
  const segments = roadSegments.map(([a, b]) =>
    `roadDistance = min(roadDistance, siteSegment(p, ${glslPoint(a)}, ${glslPoint(b)}));`).join('\n');
  material.customProgramCacheKey = () => 'rajasthan-foundation-053a';
  material.onBeforeCompile = (shader, renderer) => {
    original(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        float siteSegment(vec2 p, vec2 a, vec2 b) {
          vec2 edge = b - a;
          return length(p - a - edge * clamp(dot(p - a, edge) / dot(edge, edge), 0., 1.));
        }`)
      .replace('vec3 coverMask = texture2D(vegetationGround, groundUv).rgb;', `
        vec3 coverMask = texture2D(vegetationGround, groundUv).rgb;
        vec2 centre = p - vec2(${anchorX}, ${anchorZ});
        vec2 outside = max(vec2(0.), max(vec2(${siteBounds[0]}, ${siteBounds[1]}) - centre,
          centre - vec2(${siteBounds[2]}, ${siteBounds[3]})));
        float precinct = 1.0 - smoothstep(0.0, 2.0, length(outside));
        float roadDistance = 5.0;
        if (abs(centre.x) < 33.0 && abs(centre.y) < 30.0) {
          ${segments}
        }
        float roadGrain = groundNoise(p * 1.8) - .5;
        float approachRoad = 1.0 - smoothstep(.36, 1.04, roadDistance + roadGrain * .29);
        coverMask *= 1.0 - max(precinct * .94, approachRoad);
      `)
      .replace('float roadMask = wrMask.g', 'float roadMask = (wrMask.g * (1.0 - precinct))')
      .replace('float roadShoulder =', 'roadMask = max(roadMask, approachRoad);\n      float roadShoulder =')
      .replace('roadCore * (.31 + groundVar * .10)', 'roadCore * (.31 + groundVar * .10 + approachRoad * .07)');
  };
}

function insideCurtain(x: number, z: number, clearance: number) {
  let inside = false;
  for (let i = 0, j = V4_OUTER_CURTAIN_POINTS.length - 1; i < V4_OUTER_CURTAIN_POINTS.length; j = i++) {
    const a = V4_OUTER_CURTAIN_POINTS[j], b = V4_OUTER_CURTAIN_POINTS[i];
    if (segmentDistance(x, z, a, b) <= clearance) return true;
    if ((a[1] > z) !== (b[1] > z) && x < a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])) inside = !inside;
  }
  return inside;
}

export function prepareVegetationDraw(root: T.Group, site: ReturnType<typeof gradeSite>) {
  const meshes = root.children.filter((child): child is T.InstancedMesh => child instanceof T.InstancedMesh);
  const restore: (() => void)[] = [];
  let cleared = 0;
  const local = new T.Vector3();
  for (const mesh of meshes) {
    if (!mesh.visible || !mesh.count) continue;
    const matrices = mesh.instanceMatrix.array;
    const colors = mesh.instanceColor!.array;
    const count = mesh.count;
    let keep = count;
    let saved: { matrices: Float32Array; colors: Float32Array } | undefined;
    for (let index = 0, out = 0; index < count; index++) {
      const at = index * 16;
      local.fromArray(matrices, at + 12).sub(site.origin);
      let y = matrices[at + 13];
      let remove = false;
      if (Math.abs(local.x) < 34 && Math.abs(local.z) < 34) {
        const x = matrices[at + 12], z = matrices[at + 14];
        const canopy = Math.max(Math.hypot(matrices[at], matrices[at + 1], matrices[at + 2]),
          Math.hypot(matrices[at + 8], matrices[at + 9], matrices[at + 10]));
        const height = Math.hypot(matrices[at + 4], matrices[at + 5], matrices[at + 6]);
        const clearance = 1.55 + canopy;
        const forecourt = local.x >= 14.4 - clearance && local.x <= 20.8 + clearance
          && local.z >= -14 - clearance && local.z <= 13.1 + clearance;
        remove = forecourt || insideCurtain(local.x, local.z, clearance)
          || roadSegments.some(([a, b]) => segmentDistance(x, z, a, b) < 1.14 + canopy * .72);
        const sink = Math.min(.10, height * .05);
        y = site.grade(x, y + sink, z) - sink;
      }
      if (remove || y !== matrices[at + 13]) {
        saved ??= { matrices: new Float32Array(matrices), colors: new Float32Array(colors) };
      }
      if (remove) {
        cleared++;
        keep--;
        continue;
      }
      if (out !== index) {
        matrices.copyWithin(out * 16, at, at + 16);
        colors.copyWithin(out * 3, index * 3, index * 3 + 3);
      }
      matrices[out * 16 + 13] = y;
      out++;
    }
    if (!saved) continue;
    const original = saved;
    mesh.count = keep;
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
    restore.push(() => {
      mesh.count = count;
      matrices.set(original.matrices);
      colors.set(original.colors);
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
    });
  }
  return { cleared, restore: () => restore.forEach((undo) => undo()) };
}

export function keepFortMaterialCoordinates(group: T.Group, origin: T.Vector3, resources: Set<{ dispose(): void }>) {
  const seen = new Set<T.Material>();
  group.traverse((child) => {
    if (child instanceof T.InstancedMesh) resources.add(child);
    if (!(child instanceof T.Mesh)) return;
    const material = child.material as T.Material;
    if (seen.has(material)) return;
    seen.add(material);
    const original = material.onBeforeCompile;
    const cacheKey = material.customProgramCacheKey();
    material.customProgramCacheKey = () => `${cacheKey}-053a`;
    material.onBeforeCompile = (shader, renderer) => {
      original(shader, renderer);
      if (!shader.vertexShader.includes('vRealWorldPos = jWPos.xyz;')) return;
      shader.uniforms.uFortOrigin = { value: origin };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uFortOrigin;')
        .replace('vRealWorldPos = jWPos.xyz;', 'vRealWorldPos = jWPos.xyz - uFortOrigin;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFortOrigin;')
        .replaceAll('cameraPosition - vRealWorldPos', 'cameraPosition - uFortOrigin - vRealWorldPos');
    };
  });
}
