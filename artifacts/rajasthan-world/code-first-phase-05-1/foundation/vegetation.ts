import * as T from 'three';
import plantsUrl from './data/vegetation.bin?url';
import { swatch } from './terrain';

// Three geographically appropriate Rajasthan dryland plant characters:
//   kind 0 — Khejri/desert scrub (Prosopis cineraria): spreading low fork, wide feathery crown, grey-olive
//   kind 1 — Babul/acacia-thorn: flat umbrella top, sparse spreading lobes, grey-green
//   kind 2 — Dry deciduous woodland (Neem/Dhok/mixed): irregular rounded crown, overlapping lobes

// Lobe format: [centerX, centerY, centerZ, radiusX, radiusY, radiusZ]
// All positions are in trunk-local space; y is height above base.
type Lobe = [x: number, y: number, z: number, rx: number, ry: number, rz: number];
const crowns: Lobe[][] = [
  // kind 0 — Khejri: low-forking, wide spreading, irregular horizontal spread
  [
    [-.42, .54, .12, .46, .14, .40],   // main left spreading lobe
    [ .32, .50,-.22, .42, .13, .38],   // main right spreading lobe
    [ .06, .68, .20, .34, .17, .30],   // center crown
    [-.20, .62,-.28, .28, .12, .24],   // back-left secondary
    [ .54, .46, .08, .20, .10, .18],   // far right accent
    [-.54, .44, .11, .18, .09, .16],   // far left accent
  ],
  // kind 1 — Babul/acacia: flat-topped umbrella, wide horizontal spread, low crown
  [
    [-.34, .38, .10, .40, .13, .36],   // left umbrella arm
    [ .28, .36,-.18, .38, .12, .34],   // right umbrella arm
    [ .10, .32, .24, .34, .11, .28],   // front spread
    [-.10, .50,-.16, .24, .16, .22],   // central modest height
    [ .44, .30,-.10, .18, .09, .17],   // far right thin arm
  ],
  // kind 2 — Woodland: fuller, irregular overlapping lobes at varied heights
  [
    [-.24, .66, .16, .42, .28, .38],   // left mid
    [ .32, .77, .06, .40, .27, .36],   // right high
    [-.18, .88,-.24, .36, .24, .34],   // back-left high
    [ .08, 1.02, .14, .32, .21, .30],  // top crown
    [ .40, .62,-.28, .26, .20, .23],   // right low
    [-.44, .54,-.14, .24, .19, .22],   // left low
    [ .16, .60, .30, .22, .17, .20],   // front low
  ],
];

// Trunk fork and top positions by kind — matching the crown character above
const forkPos: T.Vector3Tuple[] = [
  [ .00, .14, .00],  // khejri: forks very low
  [-.06, .22, .04],  // acacia: low fork  
  [-.06, .32, .02],  // woodland: higher fork
];
const trunkTopPos: T.Vector3Tuple[] = [
  [ .06, .36,-.06],  // khejri: short above fork
  [ .08, .44,-.08],  // acacia: medium
  [ .10, .72,-.06],  // woodland: tall trunk
];
// Trunk base radius and fork taper per kind
const baseRadius = [.058, .072, .078];
const forkRadius  = [.048, .052, .060];
const stemTip     = [.019, .016, .021];

const wood = () => new T.Color(swatch('rockShade')).multiplyScalar(.60);
const leafShade  = () => new T.Color(swatch('leafShade'));

function plantGeometry(kind: number, detailed: boolean) {
  const xyz: number[] = [], color: number[] = [], leaves: number[] = [], faces: number[] = [];
  const bark = wood();
  const shade = leafShade();
  // Olive/midtone base — drier, more muted for Rajasthan dryland character
  // kind 0 (khejri): most silvery-grey, kind 1 (acacia): medium, kind 2 (woodland): deeper olive
  const dryFactor = kind === 0 ? .38 : kind === 1 ? .28 : .10;
  const olive = new T.Color(swatch('leafMidtone')).lerp(new T.Color(swatch('rockFace')), dryFactor);
  const light = new T.Color(swatch('leafHighlight'));

  let seed = 67219 + kind * 311;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const tint = new T.Color();
  const vertex = (x: number, y: number, z: number, c: T.Color, isLeaf: number) => {
    const i = xyz.length / 3;
    xyz.push(x, y, z);
    color.push(c.r, c.g, c.b);
    leaves.push(isLeaf);
    return i;
  };

  function stem(a: T.Vector3Tuple, b: T.Vector3Tuple, radius: number, tip: number) {
    const start = new T.Vector3().fromArray(a), end = new T.Vector3().fromArray(b);
    const axis = end.clone().sub(start).normalize();
    const up2 = Math.abs(axis.y) > .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
    const u = new T.Vector3().crossVectors(up2, axis).normalize();
    const v = new T.Vector3().crossVectors(axis, u);
    const sides = detailed ? 5 : 3;
    const base = xyz.length / 3;
    for (let endIndex = 0; endIndex < 2; endIndex++) {
      const root = endIndex ? end : start;
      const scale = endIndex ? tip : radius;
      for (let i = 0; i < sides; i++) {
        const angle = i * Math.PI * 2 / sides;
        const p = root.clone().addScaledVector(u, Math.cos(angle) * scale).addScaledVector(v, Math.sin(angle) * scale);
        tint.copy(bark).multiplyScalar(.77 + random() * .43);
        vertex(p.x, p.y, p.z, tint, 0);
      }
    }
    for (let i = 0; i < sides; i++) {
      const a = base + i, b = base + (i + 1) % sides;
      faces.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }

  const fork     = forkPos[kind];
  const trunkTop = trunkTopPos[kind];
  stem([.012, -.090, .0], fork, baseRadius[kind], forkRadius[kind]);
  stem(fork, trunkTop, forkRadius[kind], stemTip[kind]);

  // Show a reduced lobe set at low detail — 3 lobes per type gives a readable crown
  // silhouette within the 165,000 vegetation triangle overview budget (5-sided crowns).
  // High-detail expands to the full lobe count for close-up organic character.
  const lobeCount = detailed ? crowns[kind].length : 3;

  for (let li = 0; li < lobeCount; li++) {
    const [lx, ly, lz, rx, ry, rz] = crowns[kind][li];

    // Branch stems: only lobe 0 at low detail; full set at high detail
    if (detailed || li === 0) {
      const crotch: T.Vector3Tuple = li % 2 === 0 ? fork : trunkTop;
      const shoulder: T.Vector3Tuple = [lx * .60, (ly + crotch[1]) * .51, lz * .62];
      if (detailed) {
        stem(crotch, shoulder, .022, .013);
        stem(shoulder, [lx, ly - ry * .44, lz], .013, .004);
      } else {
        stem(crotch, [lx, ly - ry * .44, lz], .025, .008);
      }
    }

    // Crown lobe polygon: 5 sides at low-detail (pentagonal, eliminates diamond corners while
    // staying within the overview triangle budget), 9 sides × 3 levels at high detail.
    const sides  = detailed ? 9 : 5;
    const levels = detailed ? 3 : 1;
    const base   = xyz.length / 3;
    // Per-lobe azimuth variation for natural asymmetry
    const azimuth = random() * Math.PI * 2;
    // Per-lobe shape distortion (kind-specific flatness)
    const flatness = kind === 1 ? .62 : kind === 0 ? .74 : .88; // acacia flattest

    for (let ring = 0; ring < levels; ring++) {
      for (let j = 0; j < sides; j++) {
        const angle = azimuth + j * Math.PI * 2 / sides + (random() - .5) * .28 + .15 * ring;
        // Middle ring bulges out most, giving an organic belly shape at high detail
        const bulge = detailed ? (ring === 1 ? 1.0 : ring === 2 ? .70 : .76) : 1.0;
        const spread = (.78 + random() * .44) * bulge;
        const rise   = detailed ? (ring - 1) * .52 : -.08;
        // Color: shade at bottom ring, olive + slight light catch toward top
        tint.copy(shade).lerp(olive, .36 + ring * .14 + random() * .30);
        if (ring > 0) tint.lerp(light, random() * .13);
        vertex(
          lx + Math.cos(angle) * rx * spread + (ring - 1) * rx * .10,
          ly + ry * (rise + (random() - .5) * .36),
          lz + Math.sin(angle) * rz * flatness * spread,
          tint, 1,
        );
      }
    }
    // Bottom tip: shallower for acacia/khejri (flatter crown), deeper for woodland
    const bottomDepth = kind === 2 ? .68 : .50;
    const bottom = vertex(
      lx + rx * .10, ly - ry * bottomDepth, lz - rz * .12, shade, 1,
    );
    // Top tip: slightly asymmetric
    const top = vertex(
      lx + rx * (random() - .55) * .50,
      ly + ry * (.65 + random() * .15),
      lz + rz * .14,
      olive, 1,
    );
    const last = base + sides * (levels - 1);
    for (let j = 0; j < sides; j++) {
      const next = (j + 1) % sides;
      faces.push(bottom, base + j, base + next, top, last + next, last + j);
      for (let ring = 0; ring < levels - 1; ring++) {
        const a = base + ring * sides;
        faces.push(a + j, a + j + sides, a + next, a + next, a + j + sides, a + next + sides);
      }
    }
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('color',    new T.Float32BufferAttribute(color, 3));
  geometry.setAttribute('foliage',  new T.Float32BufferAttribute(leaves, 1));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  return geometry;
}

export async function createVegetation(signal: AbortSignal, resources: Set<{ dispose(): void }>, sample: boolean) {
  const response = await fetch(plantsUrl, { signal });
  if (!response.ok) throw new Error(`Vegetation cache returned HTTP ${response.status}. Check the local checkout.`);
  const buffer = await response.arrayBuffer();
  const header = new DataView(buffer);
  if (buffer.byteLength < 8 || header.getUint32(0) !== 0x524a5631) throw new Error('Vegetation cache is invalid.');
  const count = header.getUint32(4, true);
  if (!count || count > 4000 || buffer.byteLength !== 8 + count * 32) throw new Error('Vegetation cache is invalid.');
  const packed = new Float32Array(buffer, 8);
  if (packed.some((value) => !Number.isFinite(value))) throw new Error('Vegetation cache contains invalid positions.');

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .995 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `attribute float foliage; varying vec3 leafPoint; varying float leafSurface;\n`
      + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        leafPoint = position;
        leafSurface = foliage;
      `);
    shader.fragmentShader = `
      varying vec3 leafPoint; varying float leafSurface;
      // Canopy grain: two scales of cellular dab pattern for organic leaf texture
      float leafDabs(vec3 p) {
        vec3 spot = floor(p), blend = fract(p);
        vec4 cell = dot(spot, vec3(1., 41., 113.)) + vec4(0., 1., 41., 42.);
        vec4 a = fract(sin(cell * .691) * 1031.74);
        vec4 b = fract(sin((cell + 113.) * .691) * 1031.74);
        vec4 h = mix(a, b, blend.z);
        return mix(mix(h.x, h.y, blend.x), mix(h.z, h.w, blend.x), blend.y);
      }
    `
      + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        // Suppress grain at large screen footprints (distant/overview trees)
        vec3 footprint = fwidth(leafPoint);
        float visibility = 1.0 - smoothstep(.018, .12, length(footprint));
        // Coarse canopy grain for organic foliage texture
        float coarseGrain = leafDabs(leafPoint * 28.0) * .64 + leafDabs(leafPoint * 61.0 + 14.9) * .36;
        // Fine bright dabs — simulates sun-caught leaf surfaces
        float fineDabs   = leafDabs(leafPoint * 94.0 + vec3(7.3, 2.1, 5.8));
        float canopyMod  = (coarseGrain - .46) * .40 + fineDabs * .10;
        diffuseColor.rgb *= 1.0 + canopyMod * visibility * leafSurface;
        // Slight canopy depth cue: shadow under overlapping lobes
        float depthCue = smoothstep(.04, .18, length(footprint));
        diffuseColor.rgb *= mix(1.0, 0.91, depthCue * leafSurface * .55);
      `);
  };
  resources.add(material);

  const low  = crowns.map((_, kind) => plantGeometry(kind, false));
  const high = crowns.map((_, kind) => plantGeometry(kind, true));
  for (const geometry of [...low, ...high]) resources.add(geometry);

  const groups = Array.from({ length: 15 }, () => [] as number[]);
  for (let index = 0; index < count; index++) {
    if (sample && index % 6 !== 0) continue;
    const i = index * 8;
    const x = packed[i], z = packed[i + 2], kind = packed[i + 6];
    if (![0, 1, 2].includes(kind) || packed[i + 3] <= 0 || packed[i + 4] <= 0) {
      throw new Error('Vegetation cache contains an invalid instance.');
    }
    const region = x < -220 ? 0 : z > 75 && x < 30 ? 1 : z < -20 ? 2 : x >= 30 ? 3 : 4;
    groups[region * 3 + kind].push(i);
  }

  const root      = new T.Group();
  const transform = new T.Object3D();
  const tint      = new T.Color();
  const batches: {
    mesh: T.InstancedMesh; kind: number; bounds: T.Box3; quantity: number;
    matrices: Float32Array; colors: Float32Array; split: boolean;
  }[] = [];

  groups.forEach((indices, batch) => {
    if (!indices.length) return;
    const kind = batch % 3;
    const mesh = new T.InstancedMesh(high[kind], material, indices.length);
    mesh.name = `Vegetation group ${batch}`;
    mesh.castShadow  = true;
    mesh.receiveShadow = true;
    indices.forEach((i, at) => {
      const [x, y, z, spread, height, azimuth, , variety] = packed.subarray(i, i + 8);
      // Sink trunk base slightly into terrain for grounded appearance
      transform.position.set(x, y - Math.min(.10, height * .05), z);
      transform.rotation.set((variety - .5) * .11, azimuth, (.5 - variety) * .09);
      transform.scale.set(spread, height, spread * (.79 + variety * .40));
      transform.updateMatrix();
      mesh.setMatrixAt(at, transform.matrix);
      // Natural foliage color variation: olive-biased with individual exposure/dryness
      // Avoid bright tropical greens; keep muted dry olive range
      const dryness  = variety * .34 + (1 - variety) * .18;  // 0.18–0.52
      const exposure = .72 + variety * .36;                   // 0.72–1.08
      // R channel: warm-olive bias (more yellow-olive for khejri/acacia)
      const rBias = kind === 2 ? .98 : 1.02 + (1 - variety) * .07;
      // B channel: suppressed (dry-land, not tropical blue-green)
      const bBias = kind === 2 ? .76 + variety * .14 : .68 + variety * .18;
      tint.setRGB(exposure * rBias, exposure * (1.0 - dryness * .08), exposure * bBias);
      mesh.setColorAt(at, tint);
    });
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    mesh.geometry = low[kind];
    batches.push({
      mesh, kind, bounds: mesh.boundingBox!, quantity: indices.length,
      matrices: new Float32Array(mesh.instanceMatrix.array),
      colors:   new Float32Array(mesh.instanceColor!.array), split: false,
    });
    root.add(mesh);
    resources.add(mesh);
  });

  const triangles   = (geometry: T.BufferGeometry) => geometry.index!.count / 3;
  const lowTotal    = batches.reduce((sum, b) => sum + b.quantity * triangles(low[b.kind]), 0);
  const instanceCount = batches.reduce((sum, b) => sum + b.quantity, 0);
  if (lowTotal > 165000) throw new Error('Vegetation exceeded the overview triangle budget.');

  const frustum    = new T.Frustum();
  const projection = new T.Matrix4();
  const nearLimit  = 238;

  const near = high.map((geometry) => {
    const mesh = new T.InstancedMesh(geometry, material, nearLimit);
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(nearLimit * 3), 3);
    mesh.visible = false;
    mesh.receiveShadow = true;
    root.add(mesh);
    resources.add(mesh);
    return mesh;
  });

  const location = new T.Sphere(new T.Vector3(), 3.5);

  function copy(batch: typeof batches[number], source: number, mesh: T.InstancedMesh, destination: number) {
    for (let i = 0; i < 16; i++) mesh.instanceMatrix.array[destination * 16 + i] = batch.matrices[source * 16 + i];
    for (let i = 0; i <  3; i++) mesh.instanceColor!.array[destination * 3  + i] = batch.colors[source  * 3  + i];
  }
  function mark(mesh: T.InstancedMesh) {
    mesh.instanceMatrix.needsUpdate  = true;
    mesh.instanceColor!.needsUpdate  = true;
  }

  return {
    root,
    instances: instanceCount,
    setDetail(camera: T.Camera) {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      let budget = 250000 - lowTotal;
      for (const mesh of near) mesh.count = 0;

      const camPos = camera.position;

      // ── Phase 1: priority-sorted near-detail allocation ─────────────────────
      // Collect all visible instances within the detail radius from every in-range
      // batch, sort by distance, then allocate detail budget nearest-first.
      // This prevents farther trees from consuming the budget before closer ones
      // when batches happen to be iterated in an unfavourable order.
      // The candidate array is bounded to only the trees that pass frustum + 100-unit
      // radius tests, keeping the sort cheap (typically <100 entries).
      type Cand = [bi: number, i: number, dSq: number];
      const cands: Cand[] = [];
      for (let bi = 0; bi < batches.length; bi++) {
        const { bounds, quantity, matrices } = batches[bi];
        if (bounds.distanceToPoint(camPos) >= 101 || !frustum.intersectsBox(bounds)) continue;
        for (let i = 0; i < quantity; i++) {
          const m = i * 16;
          location.center.set(matrices[m + 12], matrices[m + 13] + 1, matrices[m + 14]);
          if (!frustum.intersectsSphere(location)) continue;
          const dSq = location.center.distanceToSquared(camPos);
          if (dSq < 100 * 100) cands.push([bi, i, dSq]);
        }
      }
      // Sort nearest first so the detail budget is used on the most visible trees
      cands.sort((a, b) => a[2] - b[2]);
      // Per-batch upgrade flag arrays (lazy-allocated only when needed)
      const flags: (Uint8Array | null)[] = batches.map(() => null);
      for (const [bi, i] of cands) {
        const batch  = batches[bi];
        const extra  = triangles(high[batch.kind]) - triangles(low[batch.kind]);
        const detail = near[batch.kind];
        if (budget < extra || detail.count >= nearLimit) break;
        copy(batch, i, detail, detail.count++);
        budget -= extra;
        if (!flags[bi]) flags[bi] = new Uint8Array(batch.quantity);
        flags[bi]![i] = 1;
      }

      // ── Phase 2: low-detail pass — compact arrays, skipping upgraded instances
      for (let bi = 0; bi < batches.length; bi++) {
        const batch = batches[bi];
        const { mesh, bounds, quantity, matrices } = batch;
        const upgraded = flags[bi];
        let farCount = 0;

        if (bounds.distanceToPoint(camPos) < 101 && frustum.intersectsBox(bounds)) {
          for (let i = 0; i < quantity; i++) {
            if (upgraded && upgraded[i]) continue;          // already in high-detail pass
            if (i !== farCount || batch.split) copy(batch, i, mesh, farCount);
            farCount++;
          }
        } else if (batch.split) {
          // Camera moved away — restore the full original order
          mesh.instanceMatrix.array.set(matrices);
          mesh.instanceColor!.array.set(batch.colors);
          farCount = quantity;
        } else {
          farCount = quantity;
        }
        if (farCount !== quantity || batch.split) mark(mesh);
        mesh.count = farCount;
        batch.split = farCount !== quantity;
      }

      let detailedCount = 0;
      for (const mesh of near) {
        mesh.visible = mesh.count > 0;
        if (!mesh.visible) continue;
        mark(mesh);
        mesh.computeBoundingSphere();
        detailedCount += mesh.count;
      }
      return detailedCount;
    },
  };
}
