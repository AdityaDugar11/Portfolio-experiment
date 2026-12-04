import * as T from 'three';
import { loadTerrain } from '../code-first-phase-05-1/foundation/terrain';
import { anchor, bridge, crest, field, garden, lowerApproach, nearest, type Level } from '../code-first-phase-05-4d/site';

type Terrain = Awaited<ReturnType<typeof loadTerrain>>;
type Face = readonly [number, number, number];
const [x0, , z0] = anchor.foundation_xyz_km;
function surface(tiles: T.BufferGeometry[], positions: T.BufferAttribute, step: number,
  bounds: readonly [minX: number, maxX: number, minZ: number, maxZ: number]) {
  const [minX, maxX, minZ, maxZ] = bounds;
  const bins = new Map<string, Face[]>();
  for (const tile of tiles) {
    const indices = tile.index!.array;
    for (let i = 0; i < indices.length; i += 3) {
      const face = [indices[i], indices[i + 1], indices[i + 2]] as const;
      const xs = face.map((n) => positions.getX(n));
      const zs = face.map((n) => positions.getZ(n));
      if (Math.min(...xs) > maxX || Math.max(...xs) < minX ||
          Math.min(...zs) > maxZ || Math.max(...zs) < minZ) continue;
      for (let x = Math.floor(Math.min(...xs) / step); x <= Math.floor(Math.max(...xs) / step); x++) {
        for (let z = Math.floor(Math.min(...zs) / step); z <= Math.floor(Math.max(...zs) / step); z++) {
          const key = `${x},${z}`;
          const bin = bins.get(key);
          if (bin) bin.push(face);
          else bins.set(key, [face]);
        }
      }
    }
  }
  const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0));
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), hit = new T.Vector3();
  return (x: number, z: number) => {
    ray.origin.set(x, 150, z);
    for (const [i, j, k] of bins.get(`${Math.floor(x / step)},${Math.floor(z / step)}`) ?? []) {
      if (ray.intersectTriangle(a.fromBufferAttribute(positions, i), b.fromBufferAttribute(positions, j),
        c.fromBufferAttribute(positions, k), false, hit)) return hit.y;
    }
    throw new Error(`Jodhpur terrain sample unavailable at ${x}, ${z}.`);
  };
}

export function integrateGround(data: Terrain, nativeHill: T.BufferGeometry, scale: number) {
  const original = data.tiles[0].getAttribute('position') as T.BufferAttribute;
  const atlasBounds = [x0 - 135, x0 + 135, z0 - 115, z0 + 115] as const;
  const sampleBase = surface(data.tiles, original, 12, atlasBounds);
  const nativePositions = nativeHill.getAttribute('position') as T.BufferAttribute;
  const sampleHill = surface([nativeHill], nativePositions, 12, [-452, 261, -347, 367]);
  nativeHill.computeBoundingBox();
  const localBounds = nativeHill.boundingBox!;
  const heightOnHill = (x: number, z: number) => {
    // The native mesh has a rectangular outer margin. The blend uses its outer
    // apron level beyond that margin and never exposes the rectangle itself.
    if (x <= localBounds.min.x + 4 || x >= localBounds.max.x - 4 ||
        z <= localBounds.min.z + 4 || z >= localBounds.max.z - 4) return .35;
    return sampleHill(x, z);
  };
  const origin = new T.Vector3(x0, sampleBase(x0, z0) - .35 * scale, z0);
  const rockWeight = (x: number, z: number) => {
    const contour = Math.hypot((x + 27) / 385, (z + 13) / 340);
    const boundary = contour + (field(x, z, 43) - .5) * .12;
    return 1 - T.MathUtils.smoothstep(boundary, .69, 1.05);
  };
  const roadPoint = (x: number, z: number): Level =>
    [(x - x0) / scale, (z - z0) / scale, (sampleBase(x, z) - origin.y) / scale];
  const eastRoad = roadPoint(-38.4, 32.3);
  const northRoad = roadPoint(-61.9, -44.0);
  // Both ends sample the existing raster roads. Intermediate knots are scenic grades.
  const roads: Level[][] = [
    [bridge[0], [244, -48, 27], [T.MathUtils.lerp(244, eastRoad[0], .58), eastRoad[1] - 12, 9], eastRoad],
    [lowerApproach[0], [150, -195, 70], [183, -218, 45],
      [T.MathUtils.lerp(183, northRoad[0], .72), northRoad[1] * .91, 14], northRoad],
  ].map((knots) => {
    const curve = new T.CatmullRomCurve3(knots.map(([x, z, y]) => new T.Vector3(x, y, z)));
    return curve.getPoints(22).map(({ x, y, z }) => [x, z, y] as const);
  });
  const getRoad = (x: number, z: number) => {
    let grade = 0, pavement = 0, level = 0;
    for (const path of roads) {
      const [start, end] = [path[0], path.at(-1)!];
      if (x < Math.min(start[0], end[0]) - 42 || x > Math.max(start[0], end[0]) + 55 ||
          z < Math.min(start[1], end[1]) - 42 || z > Math.max(start[1], end[1]) + 42) continue;
      const hit = nearest(path, x, z);
      if (hit.distance > 28) continue;
      const dx = path[1][0] - start[0], dz = path[1][1] - start[1];
      const length = Math.hypot(dx, dz);
      const pastStart = ((x - start[0]) * dx + (z - start[1]) * dz) / length;
      const intoRoad = T.MathUtils.smoothstep(pastStart, -12, -.8);
      const tail = Math.hypot(x - end[0], z - end[1]);
      const strength = intoRoad * T.MathUtils.smoothstep(tail, 1, 23);
      const blend = strength * (1 - T.MathUtils.smoothstep(hit.distance, 3.7, 28));
      if (blend <= grade) continue;
      grade = blend;
      level = hit.y - .07 - Math.max(0, hit.distance - 3.7) * .38;
      pavement = strength * (1 - T.MathUtils.smoothstep(hit.distance, 2.1, 4.8));
    }
    return { grade, pavement, level };
  };
  const shape = (wx: number, y: number, wz: number) => {
    const x = (wx - x0) / scale, z = (wz - z0) / scale;
    const weight = rockWeight(x, z);
    const road = getRoad(x, z);
    if (!weight && !road.grade) return [y, 0, 0] as const;
    let height = y;
    if (weight) height = T.MathUtils.lerp(y, origin.y + heightOnHill(x, z) * scale, weight);
    return [T.MathUtils.lerp(height, origin.y + road.level * scale, road.grade), weight, road.pavement] as const;
  };

  // Preserve the coarse roof away from the mountain. Shared edge midpoints and
  // split masks refine the contributing triangles without cracks or a second roof.
  const attrs = ['position', 'color', 'duneAmount', 'rimAmount', 'rockAmount']
    .map((name) => [name, data.tiles[0].getAttribute(name) as T.BufferAttribute] as const);
  const values = attrs.map(([, attr]) => Array.from(attr.array));
  const positions = values[0];
  const allIndices = data.tiles.map((tile) => Array.from(tile.index!.array));
  const candidate = (x: number, z: number, margin: number) =>
    Math.abs(x - x0 + 27 * scale) < Math.max(68, 426 * scale) + margin &&
    Math.abs(z - z0 + 13 * scale) < Math.max(75, 378 * scale) + margin;
  const changed = new Set<number>();
  for (const spacing of [2.8, 1.5, .82, .39]) {
    const edges = new Map<number, Map<number, number>>();
    function midpoint(a: number, b: number, add: boolean) {
      if (a > b) [a, b] = [b, a];
      let row = edges.get(a);
      const previous = row?.get(b);
      if (!add || previous !== undefined) return previous;
      const x = (positions[a * 3] + positions[b * 3]) / 2;
      const z = (positions[a * 3 + 2] + positions[b * 3 + 2]) / 2;
      if (!candidate(x, z, 3)) return;
      const reach = Math.hypot(positions[a * 3] - positions[b * 3], positions[a * 3 + 2] - positions[b * 3 + 2]);
      if (reach <= spacing * scale / .17) return;
      if (spacing <= .82) {
        const nx = (x - x0) / scale, nz = (z - z0) / scale;
        const road = getRoad(nx, nz);
        const envelope = rockWeight(nx, nz);
        if (spacing < .5) {
          const cliff = nearest(crest, nx, nz, true);
          if (cliff.distance > 29 && road.grade < .37) return;
        } else if (envelope < .64 && road.grade < .08) return;
      }
      const vertex = positions.length / 3;
      for (const [i, [, attr]] of attrs.entries()) {
        const list = values[i], size = attr.itemSize;
        for (let j = 0; j < size; j++) list.push((list[a * size + j] + list[b * size + j]) / 2);
      }
      row ??= new Map<number, number>();
      row.set(b, vertex);
      edges.set(a, row);
      return vertex;
    }
    for (const indices of allIndices) {
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i], b = indices[i + 1], c = indices[i + 2];
        if (!candidate(positions[a * 3], positions[a * 3 + 2], 9)) continue;
        midpoint(a, b, true);
        midpoint(b, c, true);
        midpoint(c, a, true);
      }
    }
    for (const [tile, indices] of allIndices.entries()) {
      const refined: number[] = [];
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i], b = indices[i + 1], c = indices[i + 2];
        const ab = midpoint(a, b, false), bc = midpoint(b, c, false), ca = midpoint(c, a, false);
        if (ab !== undefined && bc !== undefined && ca !== undefined) {
          refined.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
        } else if (ab !== undefined) {
          if (bc !== undefined) refined.push(a, ab, c, ab, b, bc, ab, bc, c);
          else if (ca !== undefined) refined.push(a, ab, ca, ab, b, c, ab, c, ca);
          else refined.push(a, ab, c, ab, b, c);
        } else if (bc !== undefined) {
          if (ca !== undefined) refined.push(a, b, ca, b, bc, ca, bc, c, ca);
          else refined.push(a, b, bc, a, bc, c);
        } else if (ca !== undefined) refined.push(a, b, ca, b, c, ca);
        else refined.push(a, b, c);
      }
      if (refined.length !== indices.length) {
        allIndices[tile] = refined;
        changed.add(tile);
      }
    }
  }

  const combined = new Float32Array(positions.length / 3 * 2);
  let modified = 0, maxLift = 0;
  for (let i = 0; i < positions.length / 3; i++) {
    const [x, y, z] = [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]];
    if (!candidate(x, z, 0)) continue;
    const [height, rock, road] = shape(x, y, z);
    positions[i * 3 + 1] = height;
    combined.set([rock, road], i * 2);
    modified += Number(height !== y);
    maxLift = Math.max(maxLift, height - y);
  }
  const roof = new T.BufferGeometry();
  const indices = new Uint32Array(allIndices.reduce((sum, face) => sum + face.length, 0));
  let offset = 0;
  for (const face of allIndices) { indices.set(face, offset); offset += face.length; }
  const shared = attrs.map(([name, attr], i) =>
    [name, new T.Float32BufferAttribute(values[i], attr.itemSize)] as const);
  roof.setAttribute('position', shared[0][1]);
  roof.setIndex(new T.BufferAttribute(indices, 1));
  roof.computeVertexNormals();
  const influence = new T.BufferAttribute(combined, 2);
  const point = new T.Vector3();
  for (const [i, tile] of data.tiles.entries()) {
    for (const [name, attr] of shared) tile.setAttribute(name, attr);
    tile.setAttribute('normal', roof.getAttribute('normal'));
    tile.setAttribute('mehrGround', influence);
    if (!changed.has(i)) continue;
    tile.setIndex(new T.BufferAttribute(new Uint32Array(allIndices[i]), 1));
    const bounds = tile.boundingBox!.makeEmpty();
    for (const index of allIndices[i]) bounds.expandByPoint(point.fromBufferAttribute(shared[0][1], index));
    bounds.getBoundingSphere(tile.boundingSphere!);
  }
  roof.dispose();

  const sample = surface(data.tiles, shared[0][1], 12, atlasBounds);
  const contact = [...crest, ...garden].map(([x, z]) => [
    x, z, Math.abs(sample(x0 + x * scale, z0 + z * scale) - origin.y - heightOnHill(x, z) * scale) / scale,
  ] as const);
  const errors = contact.map(([, , error]) => error);
  const bridgeLandingGap = (origin.y + bridge[0][2] * scale -
    sample(x0 + bridge[0][0] * scale, z0 + bridge[0][1] * scale)) / scale;

  return {
    origin,
    shape,
    sample,
    stats: {
      roofTriangles: indices.length / 3, modifiedVertices: modified, refinedTiles: changed.size, maxLift,
      crestSampleMeanErrorM: errors.reduce((n, v) => n + v, 0) / errors.length,
      crestSampleMaxErrorM: Math.max(...errors), worstContactPoints: [...contact].sort((a, b) => b[2] - a[2]).slice(0, 3), bridgeLandingGapM: bridgeLandingGap,
      roadTies: [eastRoad, northRoad].map(([x, z]) => [x0 + x * scale, z0 + z * scale]),
    },
  };
}

export function blendRock(material: T.MeshStandardMaterial, origin: T.Vector3, scale: number) {
  const regional = material.onBeforeCompile;
  material.customProgramCacheKey = () => '055a-jodhpur-roof';
  material.onBeforeCompile = (shader, renderer) => {
    regional(shader, renderer);
    shader.uniforms.mehrDatum = { value: origin };
    shader.uniforms.mehrScale = { value: scale };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `
      #include <common>
      attribute vec2 mehrGround;
      varying vec2 vMehrGround;
      varying vec3 vMehrNormal;
    `).replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vMehrGround = mehrGround;
      vMehrNormal = normal;
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
      #include <common>
      uniform vec3 mehrDatum;
      uniform float mehrScale;
      varying vec2 vMehrGround;
      varying vec3 vMehrNormal;
    `).replace('#include <roughnessmap_fragment>', `
      vec3 mehrPoint = (vec3(vEastSouth.x, vAltitude, vEastSouth.y) - mehrDatum) / mehrScale;
      vec3 mehrUV = mehrPoint / 4.7;
      vec3 mehrWeights = pow(abs(normalize(vMehrNormal)), vec3(4.0));
      mehrWeights /= dot(mehrWeights, vec3(1.0));
      vec3 mx = dFdx(mehrUV), my = dFdy(mehrUV);
      float cliff = 1.0 - mehrWeights.y;
      float exposure = max(smoothstep(11.0, 43.0, mehrPoint.y),
                           smoothstep(.18,.76,cliff)*smoothstep(5.0,24.0,mehrPoint.y)*.94);
      float blend = vMehrGround.x * exposure * (1.0 - vMehrGround.y * .88);
      float foothill = vMehrGround.x * (1.0 - exposure) * (1.0 - vMehrGround.y * .7);
      vec3 weatheredPlain = mix(diffuseColor.rgb, vec3(.34,.219,.118), .37);
      diffuseColor.rgb = mix(diffuseColor.rgb, weatheredPlain, foothill);
      if (blend > .002) {
        vec3 scan = textureGrad(stoneScan, mehrUV.zy, mx.zy, my.zy).rgb * mehrWeights.x
                  + textureGrad(stoneScan, mehrUV.xz, mx.xz, my.xz).rgb * mehrWeights.y
                  + textureGrad(stoneScan, mehrUV.xy, mx.xy, my.xy).rgb * mehrWeights.z;
        float weather = groundNoise(mehrPoint.xz*.083 + mehrPoint.y*.026);
        float bed = mehrPoint.y*.39 + mehrPoint.x*.102 - mehrPoint.z*.066 + weather;
        float ledges = 1.0 - smoothstep(.025,.18,abs(fract(bed+.5)-.5));
        vec3 rockTint = mix(vec3(.243,.174,.125),vec3(.146,.105,.082),cliff*.40 + weather*.45);
        rockTint *= clamp(scan / vec3(.3968,.2761,.1449),vec3(.39),vec3(1.95));
        rockTint *= .85 + .29*weather - cliff*ledges*.22;
        diffuseColor.rgb = mix(diffuseColor.rgb,rockTint,blend);
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, paleEarthRoad * (.78 + .16 * groundVar), vMehrGround.y*.52);
      #include <roughnessmap_fragment>
      if (blend > .002) {
        float roughRock = textureGrad(stoneRough, mehrUV.xz, mx.xz, my.xz).r;
        roughnessFactor = mix(roughnessFactor, .71 + roughRock*.25, blend);
      }
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      if (blend > .002) {
        vec2 xRelief = textureGrad(stoneNormal, mehrUV.zy, mx.zy, my.zy).xy*2.0-1.0;
        vec2 yRelief = textureGrad(stoneNormal, mehrUV.xz, mx.xz, my.xz).xy*2.0-1.0;
        vec2 zRelief = textureGrad(stoneNormal, mehrUV.xy, mx.xy, my.xy).xy*2.0-1.0;
        vec3 relief = vec3(0.0,xRelief.y,xRelief.x)*mehrWeights.x
                    + vec3(yRelief.x,0.0,yRelief.y)*mehrWeights.y
                    + vec3(zRelief.x,zRelief.y,0.0)*mehrWeights.z;
        normal = normalize(normal + mat3(viewMatrix)*relief*blend*.93);
      }
    `);
  };
}
