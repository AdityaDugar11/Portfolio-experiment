import * as T from 'three';
import { baseHeight, loadTerrain, swatch } from '../code-first-phase-05-1/foundation/terrain';

const overview = { direction: [.30, .87, 1] as const, width: .91, height: .91 };
type Terrain = Awaited<ReturnType<typeof loadTerrain>>;

// The frozen preview owns these presentation details inline. This viewer carries
// over its overview fit, cutaway shading and studio floor without editing that entry point.
export function fitMap(camera: T.PerspectiveCamera, target: T.Vector3,
  data: Awaited<ReturnType<typeof loadTerrain>>) {
  const { direction, width, height } = overview;
  const axis = new T.Vector3(...direction).normalize();
  const right = new T.Vector3(0, 1, 0).cross(axis).normalize();
  const up = new T.Vector3().crossVectors(axis, right);
  const n = data.rim.length;
  const count = n * 2 + Math.ceil(data.positions.count / 24);
  const samples = new Float32Array(count * 3);
  const point = new T.Vector3();
  for (let i = 0; i < count; i++) {
    const index = i < n * 2 ? data.rim[i % n] : (i - n * 2) * 24;
    point.fromBufferAttribute(data.positions, index);
    if (i >= n && i < n * 2) point.y = baseHeight;
    samples[i * 3] = point.dot(right);
    samples[i * 3 + 1] = point.dot(up);
    samples[i * 3 + 2] = point.dot(axis);
  }
  const spread = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
  const sx = spread * camera.aspect * width;
  const sy = spread * height;
  const boundsAt = (distance: number) => {
    let minX = -Infinity, maxX = Infinity, minY = -Infinity, maxY = Infinity;
    for (let i = 0; i < samples.length; i += 3) {
      const depth = distance - samples[i + 2];
      minX = Math.max(minX, samples[i] - depth * sx);
      maxX = Math.min(maxX, samples[i] + depth * sx);
      minY = Math.max(minY, samples[i + 1] - depth * sy);
      maxY = Math.min(maxY, samples[i + 1] + depth * sy);
    }
    return { minX, maxX, minY, maxY };
  };
  let close = 440, far = 4800;
  for (let i = 0; i < 21; i++) {
    const middle = (close + far) / 2;
    const { minX, maxX, minY, maxY } = boundsAt(middle);
    if (minX <= maxX && minY <= maxY) far = middle;
    else close = middle;
  }
  const { minX, maxX, minY, maxY } = boundsAt(far);
  target.copy(right).multiplyScalar((minX + maxX) / 2).addScaledVector(up, (minY + maxY) / 2);
  camera.position.copy(target).addScaledVector(axis, far);
}

export function addFoundationStage(data: Terrain, normal: T.Texture,
  add: (geometry: T.BufferGeometry, material: T.Material, castShadow: boolean) => T.Mesh) {
  const wall = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .92, normalMap: normal, normalScale: new T.Vector2(.52, .52),
  });
  wall.onBeforeCompile = (shader) => {
    shader.vertexShader = /* glsl */ `
      varying vec3 vWallPos;
      varying vec2 vWallUV;
    ` + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */ `
      #include <begin_vertex>
      vWallPos = position;
      vWallUV = uv;
    `);
    shader.fragmentShader = /* glsl */ `
      varying vec3 vWallPos;
      varying vec2 vWallUV;
      // Simple value-noise for geological erosion detail on the wall face
      float wHash(vec2 p) {
        float h = sin(dot(p, vec2(127.1, 311.7))) * 43758.5453;
        return fract(h);
      }
      float wNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(wHash(i), wHash(i + vec2(1,0)), f.x),
                   mix(wHash(i + vec2(0,1)), wHash(i + vec2(1,1)), f.x), f.y);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', /* glsl */ `
      #include <color_fragment>
      // Geological erosion detail on the cutaway face
      float along = vWallPos.x * .44 + vWallPos.z * .61;
      // Fine horizontal bedding lines — irregular spacing via noise warp
      float bedWarp = wNoise(vec2(along * .038, vWallPos.y * .021)) * 6.0;
      float bedding = wNoise(vec2(along * .11 + bedWarp, vWallPos.y * .19 + bedWarp * .4));
      // Erosion channels run obliquely downward
      float erosionU = along * .19 + wNoise(vec2(along * .027, vWallPos.y * .015)) * 7.0;
      float erosion = wNoise(vec2(erosionU, vWallPos.y * .28));
      // Fine surface grit
      float grit = wNoise(vec2(along * 1.9 + vWallPos.y * .73, vWallPos.y * 2.4 + along * .51));
      // Restrained vertical weathering streak (subtle, not bold)
      float streak = wNoise(vec2(along * .54, vWallPos.y * .038)) * .18 - .09;
      // Combine: subtle bedding brightness + erosion darkening + grit variation + streak
      float detail = (.92 + bedding * .26 + (grit - .5) * .15 - erosion * .09 + streak)
        * (1.0 - smoothstep(.0, .05, vWallUV.y) * .14);  // soften topsoil/terrain join
      diffuseColor.rgb *= clamp(detail, 0.72, 1.26);
    `).replace('#include <roughnessmap_fragment>', /* glsl */ `
      #include <roughnessmap_fragment>
      // Rougher at erosion-heavy bands, slightly smoother at bedding faces
      float along2 = vWallPos.x * .44 + vWallPos.z * .61;
      float roughWarp = wNoise(vec2(along2 * .038, vWallPos.y * .021)) * 6.0;
      float roughBed = wNoise(vec2(along2 * .11 + roughWarp, vWallPos.y * .19 + roughWarp * .4));
      roughnessFactor = clamp(roughnessFactor * (.88 + roughBed * .19), .78, 1.0);
    `).replace('#include <lights_fragment_end>', /* glsl */ `
      #include <lights_fragment_end>
      // Localized warm studio bounce on shaded cutaway walls so strata remain readable
      reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.14, 0.105, 0.08);
    `);
  };
  add(data.wall, wall, true);
  const ground = new T.PlaneGeometry(20000, 20000);
  const floorMat = new T.MeshBasicMaterial({ color: swatch('backdrop') });
  floorMat.onBeforeCompile = (shader) => {
    shader.uniforms.uBackdropLight = { value: new T.Color(swatch('backdropLight')) };
    shader.uniforms.uBackdrop = { value: new T.Color(swatch('backdrop')) };
    shader.uniforms.uBackdropShade = { value: new T.Color(swatch('backdropShade')) };
    shader.vertexShader = /* glsl */ `
      varying vec2 vFloorXZ;
    ` + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */ `
      #include <begin_vertex>
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vFloorXZ = wp.xz;
    `);
    shader.fragmentShader = /* glsl */ `
      uniform vec3 uBackdropLight, uBackdrop, uBackdropShade;
      varying vec2 vFloorXZ;
    ` + shader.fragmentShader.replace('#include <color_fragment>', /* glsl */ `
      #include <color_fragment>
      float r = length(vFloorXZ);
      float centerLift = 1.0 - smoothstep(220.0, 950.0, r);
      float outerShade = smoothstep(850.0, 2200.0, r);
      vec3 studioTone = mix(uBackdrop, uBackdropLight, centerLift * 0.85);
      diffuseColor.rgb = mix(studioTone, uBackdropShade, outerShade);
    `);
  };
  const floor = add(ground, floorMat, false);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = baseHeight - .08;
  const contact = add(ground, new T.ShadowMaterial({ color: swatch('contactShade'), opacity: .70 }), false);
  contact.rotation.x = floor.rotation.x;
  contact.position.y = floor.position.y + .03;

}
