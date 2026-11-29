import * as T from 'three';
import plantsUrl from './data/vegetation.bin?url';
import { swatch } from './terrain';

type Lobe = [x: number, y: number, z: number, rx: number, ry: number, rz: number];
const crowns: Lobe[][] = [
  [[-.40,.68,.10,.39,.18,.33], [.13,.82,-.16,.49,.19,.36], [.43,.74,.14,.39,.16,.32],
    [-.11,.83,.19,.28,.17,.28], [-.55,.60,-.13,.23,.12,.23]],
  [[-.25,.39,.04,.35,.27,.29], [.20,.44,-.18,.35,.26,.33], [.10,.29,.24,.37,.21,.26],
    [-.15,.51,-.14,.24,.21,.23]],
  [[-.25,.70,.14,.36,.31,.33], [.27,.81,.05,.36,.31,.34], [-.18,.91,-.24,.34,.28,.34],
    [.02,1.03,.12,.31,.25,.31], [.37,.67,-.28,.25,.22,.26], [-.40,.59,-.13,.25,.23,.24]],
];
const wood = () => new T.Color(swatch('rockShade')).multiplyScalar(.60);
const leafShade = () => new T.Color(swatch('leafShade'));

function plantGeometry(kind: number, detailed: boolean) {
  const xyz: number[] = [], color: number[] = [], leaves: number[] = [], faces: number[] = [];
  const bark = wood();
  const shade = leafShade();
  const olive = new T.Color(swatch('leafMidtone')).lerp(new T.Color(swatch('rockFace')), kind === 1 ? .23 : .08);
  const light = new T.Color(swatch('leafHighlight'));
  let seed = 67219 + kind * 219;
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
    const u = new T.Vector3(0, 0, 1).cross(axis).normalize();
    const v = new T.Vector3().crossVectors(axis, u);
    const sides = detailed ? 5 : 3;
    const base = xyz.length / 3;
    for (let endIndex = 0; endIndex < 2; endIndex++) {
      const root = endIndex ? end : start;
      const scale = endIndex ? tip : radius;
      for (let i = 0; i < sides; i++) {
        const angle = i * Math.PI * 2 / sides;
        const p = root.clone().addScaledVector(u, Math.cos(angle) * scale).addScaledVector(v, Math.sin(angle) * scale);
        tint.copy(bark).multiplyScalar(.79 + random() * .39);
        vertex(p.x, p.y, p.z, tint, 0);
      }
    }
    for (let i = 0; i < sides; i++) {
      const a = base + i, b = base + (i + 1) % sides;
      faces.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }

  const fork: T.Vector3Tuple = kind === 1 ? [-.05,.18,.03] : [-.08,.35,.04];
  const trunkTop: T.Vector3Tuple = kind === 1 ? [.05,.46,-.10] : [.08,.70,-.05];
  stem([.012,-.095,.0], fork, kind === 1 ? .061 : .074, .055);
  stem(fork, trunkTop, .056, .019);
  const count = detailed ? crowns[kind].length : kind === 1 ? 3 : 4;
  for (let i = 0; i < count; i++) {
    const [x,y,z,rx,ry,rz] = crowns[kind][i];
    if (detailed || i === 0) {
      const crotch: T.Vector3Tuple = i % 2 === 0 ? fork : trunkTop;
      const shoulder: T.Vector3Tuple = [x * .62, (y + crotch[1]) * .53, z * .64];
      if (detailed) {
        stem(crotch, shoulder, .023, .015);
        stem(shoulder, [x,y - ry * .44,z], .014, .005);
      } else {
        stem(crotch, [x,y - ry * .44,z], .026, .008);
      }
    }

    const sides = detailed ? 9 : 4;
    const levels = detailed ? 3 : 1;
    const base = xyz.length / 3;
    const azimuth = random() * Math.PI;
    for (let ring = 0; ring < levels; ring++) {
      for (let j = 0; j < sides; j++) {
        const angle = azimuth + j * Math.PI * 2 / sides + (random() - .5) * .30 + .17 * ring;
        const bulge = detailed ? (ring === 1 ? 1 : ring === 2 ? .72 : .78) : .99;
        const spread = (.80 + random() * .42) * bulge;
        const rise = detailed ? (ring - 1) * .55 : -.12;
        tint.copy(shade).lerp(olive, .39 + ring * .12 + random() * .32);
        if (ring) tint.lerp(light, random() * .15);
        vertex(x + Math.cos(angle) * rx * spread + (ring - 1) * rx * .11,
          y + ry * (rise + (random() - .5) * .38), z + Math.sin(angle) * rz * spread, tint, 1);
      }
    }
    const bottom = vertex(x + rx * .12, y - ry * .75, z - rz * .14, shade, 1);
    const top = vertex(x + rx * (random() - .55) * .57, y + ry * (.70 + random() * .13), z + rz * .16, olive, 1);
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
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  geometry.setAttribute('foliage', new T.Float32BufferAttribute(leaves, 1));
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
        vec3 footprint = fwidth(leafPoint);
        float visibility = 1.0 - smoothstep(.022, .15, length(footprint));
        float canopyGrain = leafDabs(leafPoint * 32.0) * .62 + leafDabs(leafPoint * 69.0 + 14.9) * .38;
        diffuseColor.rgb *= 1.0 + (canopyGrain - .46) * visibility * leafSurface * .43;
      `);
  };
  resources.add(material);

  const low = crowns.map((_, kind) => plantGeometry(kind, false));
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

  const root = new T.Group();
  const transform = new T.Object3D();
  const tint = new T.Color();
  const batches: {
    mesh: T.InstancedMesh; kind: number; bounds: T.Box3; quantity: number;
    matrices: Float32Array; colors: Float32Array; split: boolean;
  }[] = [];
  groups.forEach((indices, batch) => {
    if (!indices.length) return;
    const kind = batch % 3;
    const mesh = new T.InstancedMesh(high[kind], material, indices.length);
    mesh.name = `Vegetation group ${batch}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    indices.forEach((i, at) => {
      const [x, y, z, spread, height, azimuth, , variety] = packed.subarray(i, i + 8);
      transform.position.set(x, y - Math.min(.08, height * .04), z);
      transform.rotation.set((variety - .5) * .13, azimuth, (.5 - variety) * .10);
      transform.scale.set(spread, height, spread * (.81 + variety * .38));
      transform.updateMatrix();
      mesh.setMatrixAt(at, transform.matrix);
      const exposure = .74 + variety * .38;
      tint.setRGB(exposure * (1.03 + (1 - variety) * .10), exposure, exposure * (.82 + variety * .16));
      mesh.setColorAt(at, tint);
    });
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    mesh.geometry = low[kind];
    batches.push({
      mesh, kind, bounds: mesh.boundingBox!, quantity: indices.length,
      matrices: new Float32Array(mesh.instanceMatrix.array),
      colors: new Float32Array(mesh.instanceColor!.array), split: false,
    });
    root.add(mesh);
    resources.add(mesh);
  });

  const triangles = (geometry: T.BufferGeometry) => geometry.index!.count / 3;
  const lowTotal = batches.reduce((sum, batch) => sum + batch.quantity * triangles(low[batch.kind]), 0);
  const instanceCount = batches.reduce((sum, batch) => sum + batch.quantity, 0);
  if (lowTotal > 165000) throw new Error('Vegetation exceeded the overview triangle budget.');
  const frustum = new T.Frustum();
  const projection = new T.Matrix4();
  const nearLimit = 238;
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
    for (let i = 0; i < 3; i++) mesh.instanceColor!.array[destination * 3 + i] = batch.colors[source * 3 + i];
  }
  function mark(mesh: T.InstancedMesh) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }
  return {
    root,
    instances: instanceCount,
    setDetail(camera: T.Camera) {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      // One detailed instance batch per plant type keeps closeups within the same draw budget.
      let budget = 250000 - lowTotal;
      for (const mesh of near) mesh.count = 0;
      for (const batch of batches) {
        const { mesh, kind, bounds, quantity, matrices } = batch;
        const detailed = near[kind];
        const extra = triangles(high[kind]) - triangles(low[kind]);
        let farCount = 0;
        if (bounds.distanceToPoint(camera.position) < 101 && frustum.intersectsBox(bounds)) {
          for (let i = 0; i < quantity; i++) {
            const m = i * 16;
            location.center.set(matrices[m + 12], matrices[m + 13] + 1, matrices[m + 14]);
            if (budget >= extra && detailed.count < nearLimit
              && location.center.distanceToSquared(camera.position) < 100 * 100 && frustum.intersectsSphere(location)) {
              copy(batch, i, detailed, detailed.count++);
              budget -= extra;
            } else if (i !== farCount || batch.split) {
              copy(batch, i, mesh, farCount++);
            } else {
              farCount++;
            }
          }
        } else if (batch.split) {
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
