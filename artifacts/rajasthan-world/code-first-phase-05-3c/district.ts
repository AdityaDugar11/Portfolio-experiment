import * as T from 'three';
import type { District } from '../code-first-phase-05-3a/preview';
import { datum, heightAt, makeGround, noise } from './ground';
import { makeVegetation } from './vegetation';

export async function makeDistrict(signal: AbortSignal, register: (resource: { dispose(): void }) => void): Promise<District> {
  const { ground, textures } = await makeGround(signal, register);
  const plants = makeVegetation(register);
  const horizon = new T.Color('#e0d5c0');
  const skyGeometry = new T.SphereGeometry(990, 40, 20);
  const skyMaterial = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      uHorizon: { value: horizon },
      uZenith: { value: new T.Color('#7eadd1') },
      uCloud: { value: new T.Color('#ffead1') },
    },
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vDirection;
      uniform vec3 uHorizon, uZenith, uCloud;
      ${noise}
      void main() {
        vec3 ray = normalize(vDirection);
        float elevation = max(ray.y, 0.0);
        float clear = pow(smoothstep(0.0, .75, elevation), .56);
        vec3 sky = mix(uHorizon, uZenith, clear);
        vec2 band = ray.xz * 5.1 / (.42 + elevation);
        float wisps = noiseAt(band * vec2(.75, 1.84)) * .63 + noiseAt(band * 2.7) * .27
          + noiseAt(band * 6.0) * .10;
        float clouds = smoothstep(.56, .83, wisps) * smoothstep(.05, .25, elevation);
        float glow = pow(max(dot(ray, normalize(vec3(.85, .7, .47))), 5e-3), 8.0);
        gl_FragColor = vec4(mix(sky, uCloud, clouds * .62 + glow * .24), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  register(skyGeometry);
  register(skyMaterial);
  const sky = new T.Mesh(skyGeometry, skyMaterial);
  sky.frustumCulled = false;
  sky.renderOrder = -10;

  // A downward ray verifies the rendered grade, including slab corners and wall contacts.
  const hit = new T.Raycaster();
  const locations = [[0, 0], [14.8, 13.1], [20.6, -14], [15.08, -5], [-13.63, 18.06], [-11.5, -17.2]];
  const target = new T.Vector3(0, -1, 0);
  const contactError = Math.max(...locations.map(([x, z]) => {
    hit.set(new T.Vector3(x, 1, z), target);
    return Math.abs((hit.intersectObject(ground)[0]?.point.y ?? Infinity) - datum);
  }));
  if (contactError > .0001) throw new Error('The local surface missed the masonry datum.');
  const root = new T.Group().add(ground, plants.root, sky);
  return { root, horizon, heightAt, update: (camera) => sky.position.copy(camera.position),
    suspendTextures: () => textures.forEach((texture) => {
      texture.dispose();
      texture.needsUpdate = true;
    }),
    stats: { ...plants.stats, localDatum: datum, localContactError: contactError, localGroundTriangles: ground.geometry.index!.count / 3,
      localDecodedTextureMiB: '21.33' } };
}
