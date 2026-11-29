import * as T from 'three';
import palette from '../palette.json';
import terrainUrl from './data/terrain.bin?url';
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
  const positions = new T.BufferAttribute(new Float32Array(buffer, offset, 3 * vertices), 3);
  const faces = new Uint32Array(buffer, offset + positions.array.byteLength, indices);
  const rim = new Uint32Array(buffer, offset + positions.array.byteLength + faces.byteLength, rimCount);
  if (counts.some((count) => count % 3 !== 0) || counts.reduce((sum, count) => sum + count, 0) !== indices ||
      faces.some((index) => index >= vertices) || rim.some((index) => index >= vertices) ||
      positions.array.some((value) => !Number.isFinite(value))) throw invalid();

  const roof = new T.BufferGeometry();
  roof.setAttribute('position', positions);
  roof.setIndex(new T.BufferAttribute(faces, 1));
  roof.computeVertexNormals();
  const normals = roof.getAttribute('normal');
  const colors = roofColors(positions, normals, rim);

  // Base tiles share positions and normals across their seams. A future detail tile
  // can own a denser interior while matching the existing base perimeter samples.
  const point = new T.Vector3();
  let first = 0;
  const tiles = Array.from(counts, (count, id) => {
    if (!count) return null;
    const tile = new T.BufferGeometry();
    tile.name = `Rajasthan base tile ${id % 4},${Math.floor(id / 4)}`;
    tile.setAttribute('position', positions);
    tile.setAttribute('normal', normals);
    tile.setAttribute('color', colors);
    const tileIndices = faces.subarray(first, first + count);
    tile.setIndex(new T.BufferAttribute(tileIndices, 1));
    first += count;
    const bounds = new T.Box3();
    for (const index of tileIndices) bounds.expandByPoint(point.fromBufferAttribute(positions, index));
    tile.boundingBox = bounds;
    tile.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
    return tile;
  }).filter((tile) => tile !== null);
  roof.dispose();
  return { tiles, positions, rim, wall: cutaway(positions, rim), roofTriangles: indices / 3 };
}

function roofColors(points: T.BufferAttribute, normals: T.BufferAttribute | T.InterleavedBufferAttribute,
  rim: Uint32Array) {
  const colors = new Float32Array(points.count * 3);
  const sand = color('sandyPlain');
  const gold = color('duneLee');
  const clay = color('dryTransition').lerp(color('sandyPlain'), .25);
  const olive = color('leafMidtone').lerp(clay, .21);
  const stone = color('rockFace').lerp(color('rockShade'), .26);
  const crown = color('edgeCrown');
  const edge = new Uint8Array(points.count);
  for (const index of rim) edge[index] = 1;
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
  const strata = [0, .11, .32, .57, .79, 1];
  const bands = ['edgeCrown', 'cutFace', 'rockFace', 'cutStratum', 'rockFace', 'cutStratum'] as const;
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
  const shadow = color('cutStratum');

  for (let i = 0; i <= rim.length; i++) {
    point.fromBufferAttribute(roof, rim[i % rim.length]);
    distance += Math.hypot(point.x - previous.x, point.z - previous.z);
    previous.copy(point);
    const grain = Math.sin(point.x * .51 + point.z * .69) * .22 + Math.sin(point.z * .29) * .13;
    for (let j = 0; j < size; j++) {
      const v = i * size + j;
      const t = strata[j];
      const waviness = Math.sin(point.x * .12 + point.z * .085 + j * .9) * 1.45 + grain * 4;
      const y = T.MathUtils.lerp(point.y, baseHeight, t) + Math.sin(t * Math.PI) * waviness;
      positions[v * 3] = point.x;
      positions[v * 3 + 1] = y;
      positions[v * 3 + 2] = point.z;
      uv[v * 2] = distance * .19;
      uv[v * 2 + 1] = (y - baseHeight) * .11;
      tint.copy(colors[j]).lerp(shadow, Math.abs(grain) * .72).multiplyScalar(.90 + grain * .34);
      tint.toArray(tints, v * 3);
      if (i < rim.length && j < size - 1) {
        const next = v + size;
        indices[at++] = v;
        indices[at++] = v + 1;
        indices[at++] = next;
        indices[at++] = v + 1;
        indices[at++] = next + 1;
        indices[at++] = next;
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

export async function loadCutawayNormal(signal: AbortSignal) {
  const blob = await (await fetchAsset(normalUrl, 'Cutaway normal texture', signal)).blob();
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: 'flipY', colorSpaceConversion: 'none' });
  } catch {
    throw new Error('The cutaway normal texture could not be decoded. Restore the original 1K normal map and reload.');
  }
  if (signal.aborted) {
    bitmap.close();
    signal.throwIfAborted();
  }
  const texture = new T.Texture(bitmap);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.needsUpdate = true;
  texture.onUpdate = () => bitmap.close();
  texture.addEventListener('dispose', () => bitmap.close());
  return texture;
}
