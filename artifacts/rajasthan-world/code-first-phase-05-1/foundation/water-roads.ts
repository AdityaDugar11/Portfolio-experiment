import * as T from 'three';
import waterUrl from './data/water.bin?url';
import { swatch } from './terrain';

export async function createWaterMesh(signal: AbortSignal, resources: Set<{ dispose(): void }>) {
  const response = await fetch(waterUrl, { signal });
  if (!response.ok) throw new Error(`Water cache returned HTTP ${response.status}. Check the local checkout.`);
  const buffer = await response.arrayBuffer();
  const header = new DataView(buffer);
  if (buffer.byteLength < 12 || header.getUint32(0) !== 0x524a5731) throw new Error('Water cache is invalid.');
  const vertexCount = header.getUint32(4, true);
  const indexCount = header.getUint32(8, true);
  const expectedBytes = 12 + vertexCount * 16 + indexCount * 4;
  if (!vertexCount || !indexCount || indexCount % 3 || buffer.byteLength !== expectedBytes) {
    throw new Error('Water cache is invalid.');
  }

  const xyzOffset = 12;
  const depthOffset = xyzOffset + vertexCount * 12;
  const idxOffset = depthOffset + vertexCount * 4;
  const positions = new Float32Array(buffer, xyzOffset, vertexCount * 3);
  const depth = new Float32Array(buffer, depthOffset, vertexCount);
  const indices = new Uint32Array(buffer, idxOffset, indexCount);
  if (positions.some((v) => !Number.isFinite(v)) || depth.some((v) => !Number.isFinite(v))) {
    throw new Error('Water cache contains invalid coordinates.');
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('depth', new T.BufferAttribute(depth, 1));
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  resources.add(geometry);

  const shallow = new T.Color(swatch('shallowWater'));
  const deep = new T.Color(swatch('deepWater'));
  const material = new T.MeshStandardMaterial({
    roughness: 0.34,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.shallowWater = { value: shallow };
    shader.uniforms.deepWater = { value: deep };
    shader.vertexShader = /* glsl */ `
      attribute float depth;
      varying float vWaterDepth;
      varying vec2 vWaterXZ;
      varying vec3 vWaterUp;
      varying vec3 vWaterTanX;
      varying vec3 vWaterTanZ;
    ` + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */ `
      #include <begin_vertex>
      vWaterDepth = depth;
      vWaterXZ = position.xz;
      vWaterUp = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
      vWaterTanX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
      vWaterTanZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));
    `);

    shader.fragmentShader = /* glsl */ `
      uniform vec3 shallowWater, deepWater;
      varying float vWaterDepth;
      varying vec2 vWaterXZ;
      varying vec3 vWaterUp;
      varying vec3 vWaterTanX;
      varying vec3 vWaterTanZ;

      float waterWave(vec2 p) {
        return sin(p.x * 1.9 + sin(p.y * 1.4)) * cos(p.y * 2.3 + sin(p.x * 1.1));
      }
    ` + shader.fragmentShader
      .replace('#include <color_fragment>', /* glsl */ `
        #include <color_fragment>
        float d = clamp(vWaterDepth, 0.0, 1.0);
        float ripple = waterWave(vWaterXZ * 0.85);
        vec3 baseWater = mix(shallowWater, deepWater, smoothstep(0.05, 0.76, d));
        baseWater *= mix(1.04, 0.84, smoothstep(0.45, 1.0, d));
        float camDist = length(vViewPosition);
        float detailFade = 1.0 - smoothstep(140.0, 520.0, camDist);
        diffuseColor.rgb = baseWater * (1.0 + ripple * 0.045 * detailFade);
      `)
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        #include <normal_fragment_maps>
        float wDist = length(vViewPosition);
        float wFade = 1.0 - smoothstep(110.0, 380.0, wDist);
        vec2 grad = vec2(
          waterWave(vWaterXZ * 1.7 + vec2(0.06, 0.0)) - waterWave(vWaterXZ * 1.7 - vec2(0.06, 0.0)),
          waterWave(vWaterXZ * 1.7 + vec2(0.0, 0.06)) - waterWave(vWaterXZ * 1.7 - vec2(0.0, 0.06))
        );
        normal = normalize(vWaterUp + (vWaterTanX * grad.x + vWaterTanZ * grad.y) * (0.18 * wFade));
      `);
  };
  resources.add(material);

  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Rajasthan water';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}
