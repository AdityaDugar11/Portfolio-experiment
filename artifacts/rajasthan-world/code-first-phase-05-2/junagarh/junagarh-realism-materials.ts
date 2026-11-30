import * as T from 'three';

export interface RealismMaterialSet {
  readonly red: T.MeshStandardMaterial;
  readonly buff: T.MeshStandardMaterial;
  readonly recess: T.MeshStandardMaterial;
  readonly ivory: T.MeshStandardMaterial;
  readonly wood: T.MeshStandardMaterial;
  readonly paving: T.MeshStandardMaterial;
  readonly iron: T.MeshStandardMaterial;
  readonly textureCount: number;
  readonly resources: { dispose(): void }[];
}

const MATERIAL_URLS = {
  redDiff: new URL('../../research/junagarh/materials/red_sandstone_wall/Diffuse.jpg', import.meta.url).href,
  redNorm: new URL('../../research/junagarh/materials/red_sandstone_wall/nor_gl.jpg', import.meta.url).href,
  redRough: new URL('../../research/junagarh/materials/red_sandstone_wall/Rough.jpg', import.meta.url).href,
  buffDiff: new URL('../../research/junagarh/materials/old_sandstone_02/Diffuse.jpg', import.meta.url).href,
  buffNorm: new URL('../../research/junagarh/materials/old_sandstone_02/nor_gl.jpg', import.meta.url).href,
  buffRough: new URL('../../research/junagarh/materials/old_sandstone_02/Rough.jpg', import.meta.url).href,
  woodDiff: new URL('../../research/junagarh/materials/fine_grained_wood/Diffuse.jpg', import.meta.url).href,
  woodNorm: new URL('../../research/junagarh/materials/fine_grained_wood/nor_gl.jpg', import.meta.url).href,
  woodRough: new URL('../../research/junagarh/materials/fine_grained_wood/Rough.jpg', import.meta.url).href,
} as const;

function configureTexture(tex: T.Texture, srgb: boolean, anisotropy: number): T.Texture {
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function applySandstoneWeatheringShader(
  mat: T.MeshStandardMaterial,
  macroStrength: number,
  baseDarkenHeight: number,
  colorLift: [number, number, number] = [1, 1, 1],
  contrastSoften = 0.0,
): void {
  mat.customProgramCacheKey = () => `junagarh-stone-${macroStrength}-${baseDarkenHeight}-${contrastSoften}-${colorLift.join(',')}`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vRealWorldPos;
        varying vec3 vRealWorldNormal;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 jWPos = vec4(transformed, 1.0);
        vec3 jWNorm = objectNormal;
        #ifdef USE_INSTANCING
          jWPos = instanceMatrix * jWPos;
          jWNorm = mat3(instanceMatrix) * jWNorm;
        #endif
        jWPos = modelMatrix * jWPos;
        vRealWorldPos = jWPos.xyz;
        vRealWorldNormal = normalize(mat3(modelMatrix) * jWNorm);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vRealWorldPos;
        varying vec3 vRealWorldNormal;
        float jHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float jNoise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(jHash(i + vec3(0,0,0)), jHash(i + vec3(1,0,0)), f.x),
                mix(jHash(i + vec3(0,1,0)), jHash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(jHash(i + vec3(0,0,1)), jHash(i + vec3(1,0,1)), f.x),
                mix(jHash(i + vec3(0,1,1)), jHash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float nLarge = jNoise(vRealWorldPos * 0.38);
        float nMed = jNoise(vRealWorldPos * 1.25);
        float nFine = jNoise(vRealWorldPos * 4.20);
        float macroDrift = (nLarge * 0.58 + nMed * 0.28 + nFine * 0.14) - 0.5;
        // Soften high-contrast masonry grid lines into natural weathered sandstone
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.41, 0.38), ${contrastSoften.toFixed(3)});
        diffuseColor.rgb *= vec3(${colorLift[0].toFixed(3)}, ${colorLift[1].toFixed(3)}, ${colorLift[2].toFixed(3)});
        diffuseColor.rgb *= (1.0 + macroDrift * ${macroStrength.toFixed(3)});
        // Subtle warm mineral ochre vs weathered rose variation
        diffuseColor.rgb += vec3(0.028, 0.012, -0.008) * (nMed - 0.5) * ${macroStrength.toFixed(3)};
        // Subtle ground-contact weathering & dust patina near plinth base
        float groundMask = smoothstep(0.0, ${baseDarkenHeight.toFixed(3)}, max(0.0, vRealWorldPos.y));
        diffuseColor.rgb *= mix(0.86, 1.0, groundMask);
        // Gentle sun-bleached dust on upward-facing masonry tops
        float topMask = smoothstep(0.55, 0.98, vRealWorldNormal.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.05 + vec3(0.02, 0.016, 0.01), topMask * 0.45);`,
      );
  };
}

export async function loadRealismMaterials(renderer: T.WebGLRenderer): Promise<RealismMaterialSet> {
  const loader = new T.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const resources: { dispose(): void }[] = [];

  const loadTex = async (url: string, srgb: boolean): Promise<T.Texture> => {
    const tex = await loader.loadAsync(url);
    configureTexture(tex, srgb, maxAniso);
    resources.push(tex);
    return tex;
  };

  // Load 9 existing 1K Poly Haven CC0 maps (<= 12 resident textures including shadow map)
  const [
    redDiff, redNorm, redRough,
    buffDiff, buffNorm, buffRough,
    woodDiff, woodNorm, woodRough,
  ] = await Promise.all([
    loadTex(MATERIAL_URLS.redDiff, true),
    loadTex(MATERIAL_URLS.redNorm, false),
    loadTex(MATERIAL_URLS.redRough, false),
    loadTex(MATERIAL_URLS.buffDiff, true),
    loadTex(MATERIAL_URLS.buffNorm, false),
    loadTex(MATERIAL_URLS.buffRough, false),
    loadTex(MATERIAL_URLS.woodDiff, true),
    loadTex(MATERIAL_URLS.woodNorm, false),
    loadTex(MATERIAL_URLS.woodRough, false),
  ]);

  // M1: Weathered Dulmera Red Sandstone
  const red = new T.MeshStandardMaterial({
    name: 'M1_DulmeraRedSandstone',
    map: redDiff,
    normalMap: redNorm,
    normalScale: new T.Vector2(0.28, 0.28),
    roughnessMap: redRough,
    roughness: 1.0,
    metalness: 0.02,
    vertexColors: true,
  });
  applySandstoneWeatheringShader(red, 0.20, 0.30, [1.28, 1.08, 0.98], 0.38);
  resources.push(red);

  // M2: Warm Buff / Golden Mottled Sandstone (Portal surround & upper accents)
  const buff = new T.MeshStandardMaterial({
    name: 'M2_WarmBuffSandstone',
    map: buffDiff,
    normalMap: buffNorm,
    normalScale: new T.Vector2(0.32, 0.32),
    roughnessMap: buffRough,
    roughness: 1.0,
    metalness: 0.02,
    vertexColors: true,
  });
  applySandstoneWeatheringShader(buff, 0.16, 0.26, [1.34, 1.30, 1.24], 0.10);
  resources.push(buff);

  // M3: Darkened Sandstone in Architectural Recesses (reuses red_sandstone_wall maps — 0 extra textures)
  const recess = new T.MeshStandardMaterial({
    name: 'M3_RecessedStoneShadow',
    map: redDiff,
    normalMap: redNorm,
    normalScale: new T.Vector2(0.22, 0.22),
    roughnessMap: redRough,
    roughness: 1.0,
    metalness: 0.01,
    vertexColors: true,
  });
  applySandstoneWeatheringShader(recess, 0.10, 0.20, [0.95, 0.88, 0.84], 0.35);
  resources.push(recess);

  // M4: Restrained Ivory Lime-Plaster Accent (reuses buff normal/rough — 0 extra textures)
  const ivory = new T.MeshStandardMaterial({
    name: 'M4_IvoryLimePlaster',
    normalMap: buffNorm,
    normalScale: new T.Vector2(0.14, 0.14),
    roughnessMap: buffRough,
    roughness: 0.96,
    metalness: 0.01,
    vertexColors: true,
  });
  applySandstoneWeatheringShader(ivory, 0.08, 0.22, [1.0, 1.0, 1.0], 0.0);
  resources.push(ivory);

  // M5: Aged Timber Door Leaves (fine_grained_wood)
  const wood = new T.MeshStandardMaterial({
    name: 'M5_TimberDoor',
    map: woodDiff,
    normalMap: woodNorm,
    normalScale: new T.Vector2(0.42, 0.42),
    roughnessMap: woodRough,
    roughness: 0.94,
    metalness: 0.04,
    vertexColors: true,
  });
  resources.push(wood);

  // M6: Courtyard & Forecourt Stone Paving (reuses old_sandstone_02 maps — 0 extra textures)
  const paving = new T.MeshStandardMaterial({
    name: 'M6_SandstonePaving',
    map: buffDiff,
    normalMap: buffNorm,
    normalScale: new T.Vector2(0.26, 0.26),
    roughnessMap: buffRough,
    roughness: 1.0,
    metalness: 0.02,
    vertexColors: true,
  });
  applySandstoneWeatheringShader(paving, 0.20, 0.10, [1.34, 1.28, 1.18], 0.18);
  resources.push(paving);

  // M7: Oxidized Iron Studs/Bands on Gateway Door (0 textures)
  const iron = new T.MeshStandardMaterial({
    name: 'M7_OxidizedIron',
    color: '#342c28',
    roughness: 0.72,
    metalness: 0.68,
  });
  resources.push(iron);

  return {
    red,
    buff,
    recess,
    ivory,
    wood,
    paving,
    iron,
    textureCount: 9,
    resources,
  };
}
