import * as T from 'three';

export interface RealismMaterialSet {
  readonly red: T.MeshStandardMaterial;
  readonly palace: T.MeshStandardMaterial;
  readonly buff: T.MeshStandardMaterial;
  readonly recess: T.MeshStandardMaterial;
  readonly ivory: T.MeshStandardMaterial;
  readonly wood: T.MeshStandardMaterial;
  readonly paving: T.MeshStandardMaterial;
  readonly iron: T.MeshStandardMaterial;
  readonly textureCount: number;
  readonly decodedTextureMiB?: number;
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

const RICH_MATERIAL_URLS = {
  // A. Weathered Dulmera red sandstone (2K Poly Haven CC0)
  redDiff: new URL('../../research/junagarh/materials/sandstone_blocks_04/Diffuse.jpg', import.meta.url).href,
  redNorm: new URL('../../research/junagarh/materials/sandstone_blocks_04/nor_gl.jpg', import.meta.url).href,
  redArm: new URL('../../research/junagarh/materials/sandstone_blocks_04/arm.jpg', import.meta.url).href,
  // B. Fine-cut palace sandstone (2K Poly Haven CC0)
  palaceDiff: new URL('../../research/junagarh/materials/sandstone_blocks_08/Diffuse.jpg', import.meta.url).href,
  palaceNorm: new URL('../../research/junagarh/materials/sandstone_blocks_08/nor_gl.jpg', import.meta.url).href,
  palaceArm: new URL('../../research/junagarh/materials/sandstone_blocks_08/arm.jpg', import.meta.url).href,
  // C. Golden and buff sandstone (2K Poly Haven CC0)
  buffDiff: new URL('../../research/junagarh/materials/old_sandstone_02_2k/Diffuse.jpg', import.meta.url).href,
  buffNorm: new URL('../../research/junagarh/materials/old_sandstone_02_2k/nor_gl.jpg', import.meta.url).href,
  buffArm: new URL('../../research/junagarh/materials/old_sandstone_02_2k/arm.jpg', import.meta.url).href,
  // D. Aged lime plaster (1K Poly Haven CC0)
  ivoryDiff: new URL('../../research/junagarh/materials/white_stucco_02/Diffuse.jpg', import.meta.url).href,
  ivoryNorm: new URL('../../research/junagarh/materials/white_stucco_02/nor_gl.jpg', import.meta.url).href,
  ivoryArm: new URL('../../research/junagarh/materials/white_stucco_02/arm.jpg', import.meta.url).href,
  // E. Historic courtyard and ramp paving (1K Poly Haven CC0)
  pavingDiff: new URL('../../research/junagarh/materials/stone_pavers/Diffuse.jpg', import.meta.url).href,
  pavingNorm: new URL('../../research/junagarh/materials/stone_pavers/nor_gl.jpg', import.meta.url).href,
  pavingArm: new URL('../../research/junagarh/materials/stone_pavers/arm.jpg', import.meta.url).href,
  // F. Aged timber (1K Poly Haven CC0)
  woodDiff: MATERIAL_URLS.woodDiff,
  woodNorm: MATERIAL_URLS.woodNorm,
  woodRough: MATERIAL_URLS.woodRough,
  // G. Weathered iron (1K Poly Haven CC0)
  ironDiff: new URL('../../research/junagarh/materials/rust_coarse_01/Diffuse.jpg', import.meta.url).href,
  ironNorm: new URL('../../research/junagarh/materials/rust_coarse_01/nor_gl.jpg', import.meta.url).href,
  ironArm: new URL('../../research/junagarh/materials/rust_coarse_01/arm.jpg', import.meta.url).href,
} as const;

function configureTexture(
  tex: T.Texture,
  srgb: boolean,
  anisotropy: number,
  repeat: readonly [number, number] = [1, 1],
): T.Texture {
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.channel = 0;
  tex.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function applySandstoneWeatheringShader(
  mat: T.MeshStandardMaterial,
  macroStrength: number,
  baseDarkenHeight: number,
  colorLift: readonly [number, number, number] = [1, 1, 1],
  contrastSoften = 0.0,
): void {
  mat.customProgramCacheKey = () =>
    `junagarh-stone-${macroStrength}-${baseDarkenHeight}-${contrastSoften}-${colorLift.join(',')}`;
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

function estimateDecodedMiB(textures: readonly T.Texture[]): number {
  let bytes = 0;
  for (const tex of textures) {
    const img = tex.image as { width?: number; height?: number } | undefined;
    const w = img?.width ?? 1024;
    const h = img?.height ?? 1024;
    // RGBA8 + ~33% mip chain
    bytes += w * h * 4 * 1.3333;
  }
  return Math.round((bytes / (1024 * 1024)) * 10) / 10;
}

export async function loadRealismMaterials(renderer: T.WebGLRenderer): Promise<RealismMaterialSet> {
  const loader = new T.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const resources: { dispose(): void }[] = [];
  const loadedTextures: T.Texture[] = [];

  const loadTex = async (
    url: string,
    srgb: boolean,
    repeat: readonly [number, number] = [1, 1],
  ): Promise<T.Texture> => {
    const tex = await loader.loadAsync(url);
    configureTexture(tex, srgb, maxAniso, repeat);
    resources.push(tex);
    loadedTextures.push(tex);
    return tex;
  };

  // Preserve the exact Phase 05.2B.1 checkpoint (?variant=realism) unless ?materials=rich is set.
  const rich = new URLSearchParams(location.search).get('materials') === 'rich';

  if (rich) {
    // Load 21 genuine Poly Haven CC0 photographic PBR maps (22 resident textures total incl. 1 shadow map).
    const [
      redDiff, redNorm, redArm,
      palaceDiff, palaceNorm, palaceArm,
      buffDiff, buffNorm, buffArm,
      ivoryDiff, ivoryNorm, ivoryArm,
      pavingDiff, pavingNorm, pavingArm,
      woodDiff, woodNorm, woodRough,
      ironDiff, ironNorm, ironArm,
    ] = await Promise.all([
      loadTex(RICH_MATERIAL_URLS.redDiff, true, [0.82, 0.88]),
      loadTex(RICH_MATERIAL_URLS.redNorm, false, [0.82, 0.88]),
      loadTex(RICH_MATERIAL_URLS.redArm, false, [0.82, 0.88]),
      loadTex(RICH_MATERIAL_URLS.palaceDiff, true, [1.05, 1.05]),
      loadTex(RICH_MATERIAL_URLS.palaceNorm, false, [1.05, 1.05]),
      loadTex(RICH_MATERIAL_URLS.palaceArm, false, [1.05, 1.05]),
      loadTex(RICH_MATERIAL_URLS.buffDiff, true, [0.95, 0.95]),
      loadTex(RICH_MATERIAL_URLS.buffNorm, false, [0.95, 0.95]),
      loadTex(RICH_MATERIAL_URLS.buffArm, false, [0.95, 0.95]),
      loadTex(RICH_MATERIAL_URLS.ivoryDiff, true, [1.25, 1.25]),
      loadTex(RICH_MATERIAL_URLS.ivoryNorm, false, [1.25, 1.25]),
      loadTex(RICH_MATERIAL_URLS.ivoryArm, false, [1.25, 1.25]),
      loadTex(RICH_MATERIAL_URLS.pavingDiff, true, [1.0, 1.0]),
      loadTex(RICH_MATERIAL_URLS.pavingNorm, false, [1.0, 1.0]),
      loadTex(RICH_MATERIAL_URLS.pavingArm, false, [1.0, 1.0]),
      loadTex(RICH_MATERIAL_URLS.woodDiff, true, [1.15, 1.15]),
      loadTex(RICH_MATERIAL_URLS.woodNorm, false, [1.15, 1.15]),
      loadTex(RICH_MATERIAL_URLS.woodRough, false, [1.15, 1.15]),
      loadTex(RICH_MATERIAL_URLS.ironDiff, true, [1.5, 1.5]),
      loadTex(RICH_MATERIAL_URLS.ironNorm, false, [1.5, 1.5]),
      loadTex(RICH_MATERIAL_URLS.ironArm, false, [1.5, 1.5]),
    ]);

    // A. Weathered Dulmera Red Sandstone (defensive curtain walls & bastions)
    const red = new T.MeshStandardMaterial({
      name: 'M1_DulmeraRedSandstone',
      map: redDiff,
      normalMap: redNorm,
      normalScale: new T.Vector2(0.68, 0.68),
      aoMap: redArm,
      aoMapIntensity: 0.66,
      roughnessMap: redArm,
      roughness: 1.0,
      metalness: 0.0,
      vertexColors: true,
    });
    applySandstoneWeatheringShader(red, 0.28, 0.44, [1.12, 0.75, 0.63], 0.16);
    resources.push(red);

    // B. Fine-Cut Palace Sandstone (distinct dressed masonry for palaces, jharokhas & palace chhatris)
    const palace = new T.MeshStandardMaterial({
      name: 'M2_FineCutPalaceSandstone',
      map: palaceDiff,
      normalMap: palaceNorm,
      normalScale: new T.Vector2(0.54, 0.54),
      aoMap: palaceArm,
      aoMapIntensity: 0.58,
      roughnessMap: palaceArm,
      roughness: 1.0,
      metalness: 0.0,
      vertexColors: true,
    });
    applySandstoneWeatheringShader(palace, 0.18, 0.25, [1.18, 0.90, 0.78], 0.08);
    resources.push(palace);

    // C. Golden and Buff Sandstone (East Portal surround, carved accents & pale palace bands)
    const buff = new T.MeshStandardMaterial({
      name: 'M3_GoldenBuffSandstone',
      map: buffDiff,
      normalMap: buffNorm,
      normalScale: new T.Vector2(0.62, 0.62),
      aoMap: buffArm,
      aoMapIntensity: 0.62,
      roughnessMap: buffArm,
      roughness: 1.0,
      metalness: 0.0,
      vertexColors: true,
    });
    applySandstoneWeatheringShader(buff, 0.18, 0.24, [1.04, 1.00, 0.94], 0.06);
    resources.push(buff);

    // Recessed architectural shadow stone (shares Dulmera sandstone maps — 0 extra textures)
    const recess = new T.MeshStandardMaterial({
      name: 'M3B_RecessedStoneShadow',
      map: redDiff,
      normalMap: redNorm,
      normalScale: new T.Vector2(0.45, 0.45),
      aoMap: redArm,
      aoMapIntensity: 0.76,
      roughnessMap: redArm,
      roughness: 1.0,
      metalness: 0.0,
      vertexColors: true,
    });
    applySandstoneWeatheringShader(recess, 0.18, 0.35, [0.94, 0.70, 0.60], 0.18);
    resources.push(recess);

    // D. Aged Lime Plaster (warm weathered ivory rooftop pavilions & trim)
    const ivory = new T.MeshStandardMaterial({
      name: 'M4_AgedLimePlaster',
      map: ivoryDiff,
      normalMap: ivoryNorm,
      normalScale: new T.Vector2(0.38, 0.38),
      aoMap: ivoryArm,
      aoMapIntensity: 0.44,
      roughnessMap: ivoryArm,
      roughness: 1.0,
      metalness: 0.0,
      vertexColors: true,
    });
    applySandstoneWeatheringShader(ivory, 0.16, 0.22, [1.06, 0.99, 0.89], 0.04);
    resources.push(ivory);

    // E. Historic Courtyard and Ramp Paving (irregular stone flagstones)
    const paving = new T.MeshStandardMaterial({
      name: 'M5_HistoricCourtyardPaving',
      map: pavingDiff,
      normalMap: pavingNorm,
      normalScale: new T.Vector2(0.66, 0.66),
      aoMap: pavingArm,
      aoMapIntensity: 0.62,
      roughnessMap: pavingArm,
      roughness: 1.0,
      metalness: 0.0,
      vertexColors: true,
    });
    applySandstoneWeatheringShader(paving, 0.24, 0.15, [1.22, 1.14, 1.02], 0.08);
    resources.push(paving);

    // F. Aged Timber (gateway door leaves with visible vertical plank grain in tunnel shadow)
    const wood = new T.MeshStandardMaterial({
      name: 'M6_AgedTimberDoor',
      map: woodDiff,
      normalMap: woodNorm,
      normalScale: new T.Vector2(0.80, 0.80),
      roughnessMap: woodRough,
      roughness: 0.90,
      metalness: 0.02,
      vertexColors: true,
    });
    applySandstoneWeatheringShader(wood, 0.14, 0.10, [1.48, 1.34, 1.20], 0.0);
    resources.push(wood);

    // G. Weathered Iron (dark oxidized wrought-iron door straps & stud bars)
    const iron = new T.MeshStandardMaterial({
      name: 'M7_WeatheredWroughtIron',
      map: ironDiff,
      normalMap: ironNorm,
      normalScale: new T.Vector2(0.72, 0.72),
      aoMap: ironArm,
      aoMapIntensity: 0.70,
      roughnessMap: ironArm,
      roughness: 0.92,
      metalnessMap: ironArm,
      metalness: 0.42,
      vertexColors: true,
    });
    resources.push(iron);

    return {
      red,
      palace,
      buff,
      recess,
      ivory,
      wood,
      paving,
      iron,
      textureCount: loadedTextures.length,
      decodedTextureMiB: estimateDecodedMiB(loadedTextures),
      resources,
    };
  }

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
    palace: red,
    buff,
    recess,
    ivory,
    wood,
    paving,
    iron,
    textureCount: loadedTextures.length,
    decodedTextureMiB: estimateDecodedMiB(loadedTextures),
    resources,
  };
}
