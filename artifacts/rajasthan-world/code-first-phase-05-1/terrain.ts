import * as T from 'three';
import { color, swatch } from './materials';
import terrainUrl from './data/terrain.bin?url';

export const baseHeight = -18;

export async function loadTerrain(signal: AbortSignal) {
  const response = await fetch(terrainUrl, { signal });
  if (!response.ok) throw new Error(`Terrain data returned HTTP ${response.status}`);
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength < 20) throw new Error('Terrain data is incomplete. Use a complete checkout.');
  const [vertexCount, indexCount, borderCount, waterCount, foliageCount] = new Uint32Array(buffer, 0, 5);
  if (!vertexCount || !indexCount || !borderCount || !waterCount || indexCount % 3 || waterCount % 3 ||
      buffer.byteLength !== 4 * (5 + vertexCount * 8 + indexCount + borderCount + waterCount * 3 + foliageCount * 4)) {
    throw new Error('Terrain data is incomplete. Use a complete checkout.');
  }
  let cursor = 20;
  const floats = (count: number) => {
    const array = new Float32Array(buffer, cursor, count);
    cursor += count * 4;
    return array;
  };
  const integers = (count: number) => {
    const array = new Uint32Array(buffer, cursor, count);
    cursor += count * 4;
    return array;
  };
  const field = floats(vertexCount * 8);
  const indexes = integers(indexCount);
  const border = integers(borderCount);
  const waterVertices = floats(waterCount * 3);
  const plants = floats(foliageCount * 4);
  const vertex = new T.InterleavedBuffer(field, 8);
  const rim = new Float32Array(vertexCount);
  for (const index of border) rim[index] = 1;

  const roof = new T.BufferGeometry();
  roof.setAttribute('position', new T.InterleavedBufferAttribute(vertex, 3, 0));
  roof.setAttribute('terrainWeights', new T.InterleavedBufferAttribute(vertex, 4, 3));
  roof.setAttribute('dune', new T.InterleavedBufferAttribute(vertex, 1, 7));
  roof.setAttribute('edge', new T.BufferAttribute(rim, 1));
  roof.setIndex(new T.BufferAttribute(indexes, 1));
  roof.computeVertexNormals();
  roof.computeBoundingSphere();

  const shore = new T.BufferGeometry();
  shore.setAttribute('position', new T.BufferAttribute(waterVertices, 3));
  shore.computeVertexNormals();
  return { roof, wall: createWall(field, border), shore, plants, border };
}

function createWall(field: Float32Array, border: Uint32Array) {
  const rings = [0, .039, .105, .178, .27, .37, .47, .61, .76, .91, 1];
  const bands = [
    color('edgeCrown'), color('cutFace'), color('rockFace'), color('cutStratum'), color('rockFace'),
    color('cutStratum'), color('rockShade'), color('cutStratum'), color('rockFace'), color('cutStratum'), color('rockShade'),
  ];
  const positions: number[] = [], colors: number[] = [], uvs: number[] = [], indices: number[] = [];
  const layers = rings.length;
  const count = border.length;
  const point = (i: number) => border[(i + count) % count] * 8;
  let distance = 0;
  for (let i = 0; i <= count; i++) {
    const at = point(i), previous = point(i - 1), next = point(i + 1);
    const [x, y, z] = field.subarray(at, at + 3);
    if (i) distance += Math.hypot(x - field[previous], z - field[previous + 2]);
    const dx = field[next] - field[previous], dz = field[next + 2] - field[previous + 2];
    const length = Math.hypot(dx, dz) || 1;
    const nx = -dz / length, nz = dx / length;
    const fissure = Math.sin(x * .69 + z * .553) * .49 + Math.sin(z * 1.67 - x * 1.49) * .27;
    for (let j = 0; j < layers; j++) {
      const t = rings[j];
      const weathering = Math.sin(t * Math.PI);
      const recess = t * .85 + weathering * (fissure * 1.48 + Math.sin(j * 2.7 + x * .11 + z * .039) * .44);
      const sway = Math.sin(x * .073 + z * .041 + j * .67) * .59 + Math.sin(z * .16 - x * .07) * .27;
      const height = T.MathUtils.lerp(y, baseHeight, t) + weathering * (sway * 2.4 + fissure * .92);
      positions.push(x - nx * recess, height, z - nz * recess);
      const brightness = (1 - t * .29) * (.72 + .30 * Math.sin(x * 1.3 + z * .451 + fissure * .21) ** 2);
      const stripe = bands[j].clone().lerp(color('rockShade'), Math.abs(sway) * .33).multiplyScalar(brightness);
      colors.push(stripe.r, stripe.g, stripe.b);
      uvs.push(distance * .32, height * .104 + sway * .12);
      if (i === count || j === layers - 1) continue;
      const a = i * layers + j, b = a + layers;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function crownTexture(textures: Set<T.Texture>) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('The browser could not prepare the foliage texture.');
  const random = randomSequence(204);
  const tones = [swatch('leafShade'), '#384314', '#455411', swatch('leafMidtone'), swatch('leafHighlight')];
  for (let variant = 0; variant < 3; variant++) {
    const offset = variant * 128;
    const count = 6 + variant * 3;
    const lobes: [number, number, number, number][] = [];
    ctx.lineCap = 'round';
    for (let j = 0; j < count; j++) {
      const crownAngle = Math.PI / (count - 1) * j + (random() - .5) * .37;
      const radius = 31 + random() * 15;
      const x = 64 + Math.cos(crownAngle) * radius;
      const y = 82 - Math.sin(crownAngle) * (30 + random() * (34 - variant * 6));
      lobes.push([x, y, 10 + random() * 10, 6 + random() * 8]);
      ctx.beginPath();
      ctx.strokeStyle = j % 2 ? '#4a3922' : '#59452b';
      ctx.lineWidth = 2 + random() * 2.4;
      ctx.moveTo(offset + 64, 119);
      ctx.quadraticCurveTo(offset + 60 + (x - 60) * .15, 82, offset + x, y);
      ctx.stroke();
    }
    for (const [x, y, rx, ry] of lobes) {
      for (let leaf = 0; leaf < 200; leaf++) {
        const phi = random() * Math.PI * 2;
        const distance = Math.sqrt(random());
        const px = x + Math.cos(phi) * rx * distance;
        const py = y + Math.sin(phi) * ry * distance;
        const shade = T.MathUtils.clamp(
          Math.floor(1.2 + random() * 3.7 + (y - py) / ry * 1.05), 0, tones.length - 1,
        );
        ctx.fillStyle = tones[shade];
        ctx.beginPath();
        ctx.ellipse(offset + px, py, .55 + random() * 2.3, .48 + random() * 1.10, phi, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  textures.add(texture);
  return texture;
}

export function createFoliage(plants: Float32Array, textures: Set<T.Texture>) {
  const texture = crownTexture(textures);
  const group = new T.Group();
  const leaf = new T.MeshStandardMaterial({
    map: texture, alphaTest: .40, side: T.DoubleSide, roughness: .96, envMapIntensity: .72,
  });
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking, map: texture, alphaTest: .40, side: T.DoubleSide,
  });
  const random = randomSequence(761);
  const matrix = new T.Object3D();
  const tint = new T.Color();
  for (let variant = 0; variant < 3; variant++) {
    const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
    for (let blade = 0; blade < 3; blade++) {
      const a = blade * Math.PI / 3;
      const v = blade * 4;
      const x = Math.cos(a) * .5, z = Math.sin(a) * .5;
      const lean = blade === 2 ? .38 : .19;
      const lx = -Math.sin(a) * lean, lz = Math.cos(a) * lean;
      positions.push(-x, 0, -z, x, 0, z, x + lx, 1, z + lz, -x + lx, 1, -z + lz);
      uvs.push((variant + .015) / 3, 0, (variant + .985) / 3, 0,
        (variant + .985) / 3, 1, (variant + .015) / 3, 1);
      indices.push(v, v + 1, v + 2, v, v + 2, v + 3);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new T.InstancedMesh(geometry, leaf, Math.ceil((plants.length / 4 - variant) / 3));
    mesh.customDepthMaterial = depth;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    for (let i = variant * 4, j = 0; i < plants.length; i += 12, j++) {
      const [x, y, z, habitat] = plants.subarray(i, i + 4);
      const size = (1.03 + habitat * 2.12) * (.60 + random() * .97);
      matrix.position.set(x, y - size * .08, z);
      matrix.rotation.y = random() * Math.PI * 2;
      matrix.scale.set(size * (1.22 + random() * .40), size * (.76 + random() * .47), size);
      matrix.updateMatrix();
      mesh.setMatrixAt(j, matrix.matrix);
      const tone = .56 + random() * .61;
      tint.setRGB(tone * 1.07, tone, tone * .75);
      mesh.setColorAt(j, tint);
    }
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}
