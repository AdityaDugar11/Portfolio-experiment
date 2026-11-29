import * as T from 'three';
import palette from '../palette.json';
import terrainUrl from './data/terrain.bin?url';
import aravalliUrl from './data/aravalli.bin?url';
import normalUrl from '../../code-first-phase-04-1/stone/nor_gl.jpg?url';

export const baseHeight = -18;
export const swatch = (key: keyof typeof palette) => palette[key].hex;
const color = (key: keyof typeof palette) => new T.Color(swatch(key));

async function fetchAsset(url: string, label: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${label} returned HTTP ${response.status}. Check the local checkout and restart the preview.`);
  return response;
}

export async function loadTerrain(signal: AbortSignal) {
  const buffer = await (await fetchAsset(terrainUrl, 'Terrain data', signal)).arrayBuffer();
  const header = new DataView(buffer);
  const invalid = () => new Error('The terrain cache is invalid. Restore foundation/data or run the guarded prepare command.');
  if (buffer.byteLength < 20 || header.getUint32(0) !== 0x524a3531) throw invalid();
  const [vertices, indices, rimCount, tileCount] = new Uint32Array(buffer, 4, 4);
  if (!vertices || !indices || indices % 3 || rimCount < 3 || tileCount !== 16 ||
      buffer.byteLength !== 4 * (5 + tileCount + 3 * vertices + indices + rimCount)) throw invalid();
  const counts = new Uint32Array(buffer, 20, tileCount);
  const offset = 20 + counts.byteLength;
  const basePositions = new T.BufferAttribute(new Float32Array(buffer, offset, 3 * vertices), 3);
  const faces = new Uint32Array(buffer, offset + basePositions.array.byteLength, indices);
  const rim = new Uint32Array(buffer, offset + basePositions.array.byteLength + faces.byteLength, rimCount);
  if (counts.some((count) => count % 3 !== 0) || counts.reduce((sum, count) => sum + count, 0) !== indices ||
      faces.some((index) => index >= vertices) || rim.some((index) => index >= vertices) ||
      basePositions.array.some((value) => !Number.isFinite(value))) throw invalid();

  const meshBuffer = await (await fetchAsset(aravalliUrl, 'Aravalli terrain cache', signal)).arrayBuffer();
  const meshHeader = new DataView(meshBuffer);
  const invalidAravalli = () => new Error('The Aravalli cache is invalid. Run the guarded prepare --aravalli command.');
  if (meshBuffer.byteLength < 20 || meshHeader.getUint32(0) !== 0x524a4131) throw invalidAravalli();
  const [baseCount, refinedCount, refinedIndices, refinedTiles] = new Uint32Array(meshBuffer, 4, 4);
  if (baseCount !== vertices || refinedCount < baseCount || refinedCount > 180000 ||
      refinedIndices < indices || refinedIndices % 3 || refinedIndices > 302200 * 3 || refinedTiles !== tileCount ||
      meshBuffer.byteLength !== 4 * (5 + tileCount + 5 * refinedCount + refinedIndices)) throw invalidAravalli();
  const tileCounts = new Uint32Array(meshBuffer, 20, tileCount);
  const xyz = new Float32Array(meshBuffer, offset, 3 * refinedCount);
  const dune = new Float32Array(meshBuffer, offset + xyz.byteLength, refinedCount);
  const rock = new Float32Array(meshBuffer, offset + xyz.byteLength + dune.byteLength, refinedCount);
  const refinedFaces = new Uint32Array(meshBuffer, offset + xyz.byteLength + dune.byteLength + rock.byteLength,
    refinedIndices);
  if (tileCounts.some((count) => count % 3 !== 0) || tileCounts.reduce((sum, count) => sum + count, 0) !== refinedIndices ||
      refinedFaces.some((index) => index >= refinedCount) || xyz.some((value) => !Number.isFinite(value)) ||
      dune.some((value) => !Number.isFinite(value) || value < 0) ||
      rock.some((value) => !Number.isFinite(value) || value < 0 || value > 1)) throw invalidAravalli();
  const positions = new T.BufferAttribute(xyz, 3);
  const edge = new Uint8Array(refinedCount);
  for (const index of rim) {
    if (dune[index] || rock[index] || positions.getX(index) !== basePositions.getX(index) ||
        positions.getY(index) !== basePositions.getY(index) || positions.getZ(index) !== basePositions.getZ(index)) {
      throw invalidAravalli();
    }
    edge[index] = 1;
  }

  const roof = new T.BufferGeometry();
  roof.setAttribute('position', positions);
  roof.setIndex(new T.BufferAttribute(refinedFaces, 1));
  roof.computeVertexNormals();
  const normals = roof.getAttribute('normal');
  const colors = roofColors(positions, normals, edge);
  const duneAmount = new T.BufferAttribute(dune, 1);
  const rimAmount = new T.BufferAttribute(edge, 1);
  const rockAmount = new T.BufferAttribute(rock, 1);

  // Base tiles share positions and normals across their seams. A future detail tile
  // can own a denser interior while matching the existing base perimeter samples.
  const point = new T.Vector3();
  let first = 0;
  const tiles = Array.from(tileCounts, (count, id) => {
    if (!count) return null;
    const tile = new T.BufferGeometry();
    tile.name = `Rajasthan base tile ${id % 4},${Math.floor(id / 4)}`;
    tile.setAttribute('position', positions);
    tile.setAttribute('normal', normals);
    tile.setAttribute('color', colors);
    tile.setAttribute('duneAmount', duneAmount);
    tile.setAttribute('rimAmount', rimAmount);
    tile.setAttribute('rockAmount', rockAmount);
    const tileIndices = refinedFaces.subarray(first, first + count);
    tile.setIndex(new T.BufferAttribute(tileIndices, 1));
    first += count;
    const bounds = new T.Box3();
    for (const index of tileIndices) bounds.expandByPoint(point.fromBufferAttribute(positions, index));
    tile.boundingBox = bounds;
    tile.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
    return tile;
  }).filter((tile) => tile !== null);
  roof.dispose();
  return { tiles, positions: basePositions, rim, wall: cutaway(basePositions, rim), roofTriangles: refinedIndices / 3 };
}

function roofColors(points: T.BufferAttribute, normals: T.BufferAttribute | T.InterleavedBufferAttribute,
  edge: Uint8Array) {
  const colors = new Float32Array(points.count * 3);
  const sand = color('sandyPlain');
  const gold = color('duneLee');
  const clay = color('dryTransition').lerp(color('sandyPlain'), .25);
  const olive = color('leafMidtone').lerp(clay, .21);
  const stone = color('rockFace').lerp(color('rockShade'), .26);
  const crown = color('edgeCrown');
  const tint = new T.Color();
  const eastColor = new T.Color();
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i), n = -points.getZ(i);
    const variation = Math.sin(x * .049 + n * .016) * .11
      + Math.sin(x * .079 - n * .102) * .045 + Math.cos(x * .21 + n * .27) * .034;
    const east = T.MathUtils.smoothstep(x - n * .39 + variation * 140, -258, 164);
    const upland = T.MathUtils.smoothstep(y + variation * 7, 4, 15);
    const rock = T.MathUtils.smoothstep(1 - normals.getY(i), .025, .24) * upland;
    eastColor.copy(clay).lerp(olive, T.MathUtils.clamp(.25 + upland * .45 + variation, 0, 1));
    tint.copy(sand).lerp(gold, .44 + variation)
      .lerp(eastColor, east).lerp(stone, rock * .8).multiplyScalar(.95 + variation);
    if (edge[i]) tint.lerp(crown, .55);
    tint.toArray(colors, i * 3);
  }
  return new T.BufferAttribute(colors, 3);
}

function cutaway(roof: T.BufferAttribute, rim: Uint32Array) {
  // Keep the same 6-strata geometry count as the approved baseline (no triangle budget increase).
  // Geological character comes from improved irregular spacing, color variation, and wall shader.
  // Irregular proportions: narrow topsoil, wide mid-layer, narrowing toward base.
  const strata = [0, .09, .27, .51, .74, 1];
  const bands = ['edgeCrown', 'cutFace', 'rockFace', 'cutStratum', 'cutFace', 'cutStratum'] as const;
  const colors = bands.map(color);
  const size = strata.length;
  const vertices = (rim.length + 1) * size;
  const positions = new Float32Array(vertices * 3);
  const tints = new Float32Array(vertices * 3);
  const uv = new Float32Array(vertices * 2);
  const indices = new Uint32Array(rim.length * (size - 1) * 6);
  let at = 0;
  let distance = 0;
  const previous = new T.Vector3().fromBufferAttribute(roof, rim[0]);
  const point = new T.Vector3();
  const tint = new T.Color();

  // Simple value-noise for geological irregularity (pure JS, no texture dependency)
  const fh = (a: number, b: number) => {
    const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const vn = (x: number, z: number) => {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    return fh(ix, iz) * (1 - ux) * (1 - uz) + fh(ix + 1, iz) * ux * (1 - uz)
      + fh(ix, iz + 1) * (1 - ux) * uz + fh(ix + 1, iz + 1) * ux * uz;
  };

  for (let i = 0; i <= rim.length; i++) {
    point.fromBufferAttribute(roof, rim[i % rim.length]);
    distance += Math.hypot(point.x - previous.x, point.z - previous.z);
    previous.copy(point);

    const along = point.x * .48 + point.z * .64;
    // Three-frequency undulation per column — each stratum boundary gets its own phase
    const coarse = vn(along * .039, point.z * .027) * 2.6 - 1.3;
    const fold   = vn(along * .11  + 7.3, point.z * .091 + 3.1) * 1.4 - 0.7;
    // Vertical grain for brightness variation (restrained weathering, not bold cracks)
    const grain  = Math.sin(along * .54 + point.z * .37) * .19
      + Math.sin(along * .23 + point.z * .71) * .11;

    for (let j = 0; j < size; j++) {
      const v = i * size + j;
      const t = strata[j];
      // Each boundary undulates with its own phase for natural irregular look
      const layerPhase = j * 1.37;
      const waviness = Math.sin(along * .12 + point.z * .085 + layerPhase) * 1.3
        + coarse * (.17 + t * .13) + fold * (.11 + t * .08);
      // Fade displacement to zero at the terrain rim (t=0) and the base (t=1) so
      // the wall sits flush against both surfaces.  Intermediate strata retain
      // full geological irregularity.  The fade ramp covers the outermost 8 % of
      // the wall height, leaving visible undulation in the main strata bands.
      const rimFade   = t < .08 ? t / .08 : t > .92 ? (1 - t) / .08 : 1;
      const amplitude = rimFade * (t < .10 ? waviness * 0.35 : waviness);
      const y = T.MathUtils.lerp(point.y, baseHeight, t) + amplitude;
      positions[v * 3] = point.x;
      positions[v * 3 + 1] = y;
      positions[v * 3 + 2] = point.z;
      uv[v * 2] = distance * .18;
      uv[v * 2 + 1] = (y - baseHeight) * .10;

      // Vertex color: layer base + noise-driven brightness variation (avoids uniform banding)
      const depthDarken = t * .19;
      const grainLight  = grain * .21;
      const weathering  = Math.abs(grain) * .10;
      tint.copy(colors[j])
        .multiplyScalar(Math.max(0.62, .89 - depthDarken + grainLight - weathering));
      tint.toArray(tints, v * 3);

      if (i < rim.length && j < size - 1) {
        const next = v + size;
        indices[at++] = v; indices[at++] = v + 1; indices[at++] = next;
        indices[at++] = v + 1; indices[at++] = next + 1; indices[at++] = next;
      }
    }
  }
  const wall = new T.BufferGeometry();
  wall.setAttribute('position', new T.BufferAttribute(positions, 3));
  wall.setAttribute('uv', new T.BufferAttribute(uv, 2));
  wall.setAttribute('color', new T.BufferAttribute(tints, 3));
  wall.setIndex(new T.BufferAttribute(indices, 1));
  wall.computeVertexNormals();
  return wall;
}

export async function loadTerrainTexture(url: string, label: string, signal: AbortSignal, srgb = false) {
  const blob = await (await fetchAsset(url, label, signal)).blob();
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: 'flipY', colorSpaceConversion: 'none' });
  } catch {
    throw new Error(`The ${label.toLowerCase()} could not be decoded. Restore the original 1K texture and reload.`);
  }
  if (signal.aborted) {
    bitmap.close();
    signal.throwIfAborted();
  }
  const texture = new T.Texture(bitmap);
  if (srgb) texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.needsUpdate = true;
  texture.onUpdate = () => bitmap.close();
  texture.addEventListener('dispose', () => bitmap.close());
  return texture;
}

export const loadCutawayNormal = (signal: AbortSignal) => loadTerrainTexture(normalUrl, 'Cutaway normal texture', signal);
