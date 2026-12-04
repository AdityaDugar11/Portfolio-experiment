import * as T from 'three';
import { type JunagarhResolvedVariant, resolveJunagarhVariant } from './junagarh-variant';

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

interface V3StoneShaderOpts {
  readonly tag: string;
  readonly colorLift: readonly [number, number, number];
  readonly macroStrength: number;
  readonly baseDarkenHeight: number;
  readonly sedimentaryStrength?: number;
  readonly streakStrength?: number;
  readonly blockVariance?: number;
  readonly blotchEqualize?: number;
  readonly slopeDustBoost?: number;
  readonly detailDiff?: T.Texture;
  readonly detailNorm?: T.Texture;
  readonly detailScale?: number;
  readonly detailDiffAmp?: number;
  readonly detailNormAmp?: number;
  readonly isPaving?: boolean;
  readonly isWood?: boolean;
}

function applyV3StoneShader(mat: T.MeshStandardMaterial, opts: V3StoneShaderOpts): void {
  const sed = opts.sedimentaryStrength ?? 0;
  const streak = opts.streakStrength ?? 0;
  const blk = opts.blockVariance ?? 0;
  const blotch = opts.blotchEqualize ?? 0;
  const slopeBoost = opts.slopeDustBoost ?? 0.35;
  const dScale = opts.detailScale ?? 2.25;
  const dDiffAmp = opts.detailDiffAmp ?? 0;
  const dNormAmp = opts.detailNormAmp ?? 0;
  const hasDetail = Boolean(opts.detailDiff && opts.detailNorm && (dDiffAmp > 0 || dNormAmp > 0));

  mat.customProgramCacheKey = () => `junagarh-v3-${opts.tag}`;
  mat.onBeforeCompile = (shader) => {
    if (hasDetail) {
      shader.uniforms.uDetailDiff = { value: opts.detailDiff };
      shader.uniforms.uDetailNorm = { value: opts.detailNorm };
    }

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
          mat3 jInstMat = mat3(instanceMatrix);
          jWNorm /= vec3(
            max(0.0001, dot(jInstMat[0], jInstMat[0])),
            max(0.0001, dot(jInstMat[1], jInstMat[1])),
            max(0.0001, dot(jInstMat[2], jInstMat[2]))
          );
          jWNorm = jInstMat * jWNorm;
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
        ${hasDetail ? 'uniform sampler2D uDetailDiff;\n        uniform sampler2D uDetailNorm;' : ''}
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
        }
        ${opts.isPaving ? `float jBoxMargin(vec2 p, vec2 b0, vec2 b1) {
          vec2 d = min(p - b0, b1 - p);
          return min(d.x, d.y);
        }` : ''}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float nLarge = jNoise(vRealWorldPos * 0.36);
        float nMed = jNoise(vRealWorldPos * 1.32);
        float nFine = jNoise(vRealWorldPos * 4.40);
        float macroDrift = (nLarge * 0.56 + nMed * 0.30 + nFine * 0.14) - 0.5;
        ${blotch > 0 ? `diffuseColor.rgb = mix(diffuseColor.rgb, max(diffuseColor.rgb, vec3(0.32, 0.26, 0.20)), ${blotch.toFixed(3)});` : ''}
        ${opts.isPaving ? `diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.001)), vec3(0.56));` : ''}
        ${hasDetail && dDiffAmp > 0 ? `
        vec3 dCol = texture2D(uDetailDiff, vMapUv * ${dScale.toFixed(2)} + vec2(0.37, 0.19)).rgb;
        float dLum = dot(dCol, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb *= clamp(1.0 + (dLum - 0.19) * ${dDiffAmp.toFixed(3)}, 0.78, 1.26);` : ''}
        ${blk > 0 ? `
        float blockTint = jHash(vec3(floor(vMapUv.x * 3.0), floor(vMapUv.y * 5.0), floor((vRealWorldPos.x + vRealWorldPos.z) * 0.25))) - 0.5;
        diffuseColor.rgb *= (1.0 + blockTint * ${blk.toFixed(3)});
        diffuseColor.rgb += vec3(0.024, 0.008, -0.012) * blockTint * ${(blk * 0.75).toFixed(3)};` : ''}
        ${opts.isWood ? `
        float plankHash = jHash(vec3(floor(vMapUv.x * 4.0), 1.0, 2.0)) - 0.5;
        diffuseColor.rgb *= (1.0 + plankHash * 0.16);` : ''}
        diffuseColor.rgb *= vec3(${opts.colorLift[0].toFixed(3)}, ${opts.colorLift[1].toFixed(3)}, ${opts.colorLift[2].toFixed(3)});
        diffuseColor.rgb *= (1.0 + macroDrift * ${opts.macroStrength.toFixed(3)});
        ${sed > 0 ? `
        float strata = sin(vRealWorldPos.y * 14.5 + nMed * 3.1) * 0.5 + 0.5;
        diffuseColor.rgb *= mix(1.0 - ${(sed * 0.5).toFixed(3)}, 1.0 + ${(sed * 0.5).toFixed(3)}, strata);` : ''}
        ${streak > 0 ? `
        float rainStreak = jNoise(vec3(vRealWorldPos.xz * 4.2, vRealWorldPos.y * 0.24));
        diffuseColor.rgb *= (1.0 - smoothstep(0.56, 0.90, rainStreak) * ${streak.toFixed(3)});` : ''}
        // Curved bastion vs flat curtain wall subtle sun/patina variation
        float curveVar = abs(vRealWorldNormal.x) * abs(vRealWorldNormal.z) * 2.0;
        diffuseColor.rgb *= (1.0 + (curveVar - 0.35) * 0.045);
        diffuseColor.rgb += vec3(0.026, 0.011, -0.008) * (nMed - 0.5) * ${opts.macroStrength.toFixed(3)};
        // Ground-contact weathering & accumulated sand dust near plinth base
        float groundMask = smoothstep(0.0, ${opts.baseDarkenHeight.toFixed(3)}, max(0.0, vRealWorldPos.y));
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.84 + vec3(0.045, 0.032, 0.022), diffuseColor.rgb, groundMask);
        // Sun-bleached sand dust on upward-facing masonry cornices & tops
        float topMask = smoothstep(0.55, 0.98, vRealWorldNormal.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.05 + vec3(0.026, 0.020, 0.012), topMask * ${slopeBoost.toFixed(3)});
        ${opts.isPaving ? `
        // Feather courtyard slab outer edges into wind-blown sandy ground dust matching #c4ae94
        vec2 xz = vRealWorldPos.xz;
        float padMargin = max(
          max(jBoxMargin(xz, vec2(-0.40, -5.80), vec2(10.55, 6.50)), jBoxMargin(xz, vec2(-11.50, -17.20), vec2(10.50, -9.50))),
          max(jBoxMargin(xz, vec2(14.95, -10.50), vec2(18.60, 11.60)), max(jBoxMargin(xz, vec2(-11.08, 7.78), vec2(-4.22, 11.82)), jBoxMargin(xz, vec2(12.22, -5.95), vec2(15.20, -4.05))))
        );
        float sandDrift = 1.0 - smoothstep(0.02, 0.82, padMargin + (nLarge - 0.5) * 0.65 + (nMed - 0.5) * 0.25);
        if (xz.x > 12.1 && xz.x < 16.8 && abs(xz.y + 5.0) < 1.35) sandDrift *= 0.20;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.545, 0.418, 0.294), clamp(sandDrift * 0.92 + (1.0 - topMask) * 0.75, 0.0, 0.95));` : ''}`,
      );

    if (hasDetail && dNormAmp > 0) {
      shader.fragmentShader = shader.fragmentShader.replace(
        'normal = normalize( tbn * mapN );',
        `vec3 jDetailN = texture2D(uDetailNorm, vNormalMapUv * ${dScale.toFixed(2)} + vec2(0.37, 0.19)).xyz * 2.0 - 1.0;
        mapN.xy += jDetailN.xy * ${dNormAmp.toFixed(3)};
        mapN = normalize(mapN);
        normal = normalize( tbn * mapN );`,
      );
    }
  };
}

interface V4StoneShaderOpts {
  readonly tag: string;
  readonly colorLift: readonly [number, number, number];
  readonly gammaContrast: number;
  readonly grainStrength: number;
  readonly macroStrength: number;
  readonly baseDarkenHeight: number;
  readonly sedimentaryStrength?: number;
  readonly streakStrength?: number;
  readonly blockVariance?: number;
  readonly slopeDustBoost?: number;
  readonly isPaving?: boolean;
  readonly isWood?: boolean;
}

function applyV4StoneShader(mat: T.MeshStandardMaterial, opts: V4StoneShaderOpts): void {
  const sed = opts.sedimentaryStrength ?? 0;
  const streak = opts.streakStrength ?? 0;
  const blk = opts.blockVariance ?? 0;
  const slopeBoost = opts.slopeDustBoost ?? 0.30;

  mat.customProgramCacheKey = () => `junagarh-v4-${opts.tag}`;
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
          mat3 jInstMat = mat3(instanceMatrix);
          jWNorm /= vec3(
            max(0.0001, dot(jInstMat[0], jInstMat[0])),
            max(0.0001, dot(jInstMat[1], jInstMat[1])),
            max(0.0001, dot(jInstMat[2], jInstMat[2]))
          );
          jWNorm = jInstMat * jWNorm;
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
        }
        ${opts.isPaving ? `float jBoxMargin(vec2 p, vec2 b0, vec2 b1) {
          vec2 d = min(p - b0, b1 - p);
          return min(d.x, d.y);
        }` : ''}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Preserve full photographic micro-contrast & deepen stone pores/mortar joints
        diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.0005)), vec3(${opts.gammaContrast.toFixed(3)}));
        ${opts.isPaving ? `diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.001)), vec3(0.68));` : ''}
        // High-frequency crystalline sandstone grain (world-space, never blurs across UV seams)
        float gCoarse = jNoise(vRealWorldPos * 16.0) - 0.5;
        float gFine = jNoise(vRealWorldPos * 54.0) - 0.5;
        float microGrain = gCoarse * 0.52 + gFine * 0.48;
        diffuseColor.rgb *= (1.0 + microGrain * ${opts.grainStrength.toFixed(3)});
        ${blk > 0 ? `
        float blockTint = jHash(vec3(floor(vMapUv.x * 3.0), floor(vMapUv.y * 5.0), floor((vRealWorldPos.x + vRealWorldPos.z) * 0.3))) - 0.5;
        diffuseColor.rgb *= (1.0 + blockTint * ${blk.toFixed(3)});
        diffuseColor.rgb += vec3(0.022, 0.008, -0.010) * blockTint * ${(blk * 0.65).toFixed(3)};` : ''}
        ${opts.isWood ? `
        float plankHash = jHash(vec3(floor(vMapUv.x * 4.0), 1.0, 2.0)) - 0.5;
        diffuseColor.rgb *= (1.0 + plankHash * 0.16);` : ''}
        float nLarge = jNoise(vRealWorldPos * 0.34);
        float nMed = jNoise(vRealWorldPos * 1.18);
        float macroDrift = (nLarge * 0.62 + nMed * 0.38) - 0.5;
        diffuseColor.rgb *= vec3(${opts.colorLift[0].toFixed(3)}, ${opts.colorLift[1].toFixed(3)}, ${opts.colorLift[2].toFixed(3)});
        diffuseColor.rgb *= (1.0 + macroDrift * ${opts.macroStrength.toFixed(3)});
        ${sed > 0 ? `
        float strata = sin(vRealWorldPos.y * 18.0 + nMed * 2.4) * 0.5 + 0.5;
        diffuseColor.rgb *= mix(1.0 - ${(sed * 0.5).toFixed(3)}, 1.0 + ${(sed * 0.5).toFixed(3)}, strata);` : ''}
        ${streak > 0 ? `
        float rainStreak = jNoise(vec3(vRealWorldPos.xz * 5.6, vRealWorldPos.y * 0.22));
        diffuseColor.rgb *= (1.0 - smoothstep(0.58, 0.92, rainStreak) * ${streak.toFixed(3)});` : ''}
        // Restrained warm ochre vs terracotta mineral variation
        diffuseColor.rgb += vec3(0.020, 0.009, -0.006) * (nMed - 0.5) * ${opts.macroStrength.toFixed(3)};
        // Ground-contact weathering & wind-blown dust patina near plinth base
        float groundMask = smoothstep(0.0, ${opts.baseDarkenHeight.toFixed(3)}, max(0.0, vRealWorldPos.y));
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.80 + vec3(0.042, 0.028, 0.018), diffuseColor.rgb, groundMask);
        // Sun-bleached sand dust on upward-facing masonry cornices & tops
        float topMask = smoothstep(0.58, 0.98, vRealWorldNormal.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.04 + vec3(0.020, 0.016, 0.010), topMask * ${slopeBoost.toFixed(3)});
        ${opts.isPaving ? `
        // Feather outer courtyard & approach slab perimeter into sandy plain #c4ae94 while keeping central approach crisp
        vec2 xz = vRealWorldPos.xz;
        float padMargin = max(
          max(jBoxMargin(xz, vec2(-0.40, -5.80), vec2(11.55, 6.50)), jBoxMargin(xz, vec2(-11.50, -17.20), vec2(10.50, -9.50))),
          max(jBoxMargin(xz, vec2(14.80, -14.00), vec2(20.60, 13.10)), max(jBoxMargin(xz, vec2(-11.08, 7.78), vec2(-4.22, 11.82)), jBoxMargin(xz, vec2(11.55, -6.20), vec2(15.42, -3.80))))
        );
        float sandDrift = 1.0 - smoothstep(0.04, 0.95, padMargin + (nLarge - 0.5) * 0.55 + (nMed - 0.5) * 0.22);
        if (xz.x > 11.8 && xz.x < 20.6 && abs(xz.y + 5.0) < 1.25) sandDrift *= 0.05;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.545, 0.418, 0.294), clamp(sandDrift * 0.88 + (1.0 - topMask) * 0.65, 0.0, 0.92));` : ''}`,
      )
      .replace(
        'normal = normalize( tbn * mapN );',
        `float jMicroBump = (jNoise(vRealWorldPos * 34.0) - 0.5) * 0.65 + (jNoise(vRealWorldPos * 78.0) - 0.5) * 0.35;
        mapN.xy += vec2(dFdx(jMicroBump), dFdy(jMicroBump)) * ${(opts.grainStrength * 2.4).toFixed(3)};
        mapN = normalize(mapN);
        normal = normalize( tbn * mapN );`,
      );
  };
}

interface V5StoneShaderOpts {
  readonly tag: string;
  readonly restoreMasonry?: boolean;
  readonly colorLift: readonly [number, number, number];
  readonly gammaContrast: number;
  readonly macroStrength: number;
  readonly baseDarkenHeight: number;
  readonly blotchEqualize?: number;
  readonly sedimentaryStrength?: number;
  readonly streakStrength?: number;
  readonly blockVariance?: number;
  readonly slopeDustBoost?: number;
  readonly mipBias?: number;
  readonly courseDiff?: T.Texture;
  readonly courseNorm?: T.Texture;
  readonly courseScale?: number;
  readonly courseWeight?: number;
  readonly detailDiff?: T.Texture;
  readonly detailNorm?: T.Texture;
  readonly detailScale?: number;
  readonly detailWeight?: number;
  readonly isPaving?: boolean;
  readonly isWood?: boolean;
}

function applyV5StoneShader(mat: T.MeshStandardMaterial, opts: V5StoneShaderOpts): void {
  const sed = opts.sedimentaryStrength ?? 0;
  const streak = opts.streakStrength ?? 0;
  const blk = opts.blockVariance ?? 0;
  const eq = opts.blotchEqualize ?? 0;
  const slopeBoost = opts.slopeDustBoost ?? 0.28;
  const mipBias = opts.mipBias ?? -0.30;
  const hasCourse = Boolean(opts.courseDiff && opts.courseNorm);
  const hasDetail = Boolean(opts.detailDiff && opts.detailNorm);
  const courseScale = (opts.courseScale ?? 1.15).toFixed(3);
  const courseWeight = (opts.courseWeight ?? 0.26).toFixed(3);
  const detailScale = (opts.detailScale ?? 1.95).toFixed(3);
  const detailWeight = (opts.detailWeight ?? 0.28).toFixed(3);
  const restore = opts.restoreMasonry;
  // Mean luminance of the original fine-cut and buff diffuse maps after sRGB decoding.
  const courseLuma = restore ? '0.303' : '0.44';
  const detailLuma = restore ? '0.164' : '0.48';
  // Three expands includes after onBeforeCompile.
  const baseMap = restore ? T.ShaderChunk.map_fragment.replace(
    'texture2D( map, vMapUv );', `texture2D( map, vMapUv, ${mipBias.toFixed(2)} );`,
  ) : '#include <map_fragment>';

  mat.customProgramCacheKey = () => `junagarh-v5-${opts.tag}-${mipBias.toFixed(2)}${restore ? '-masonry' : ''}`;
  mat.onBeforeCompile = (shader) => {
    if (hasCourse) {
      shader.uniforms.uCourseDiff = { value: opts.courseDiff! };
      shader.uniforms.uCourseNorm = { value: opts.courseNorm! };
    }
    if (hasDetail) {
      shader.uniforms.uDetailDiff = { value: opts.detailDiff! };
      shader.uniforms.uDetailNorm = { value: opts.detailNorm! };
    }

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
          mat3 jInstMat = mat3(instanceMatrix);
          jWNorm /= vec3(
            max(0.0001, dot(jInstMat[0], jInstMat[0])),
            max(0.0001, dot(jInstMat[1], jInstMat[1])),
            max(0.0001, dot(jInstMat[2], jInstMat[2]))
          );
          jWNorm = jInstMat * jWNorm;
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
        ${hasCourse ? 'uniform sampler2D uCourseDiff;\nuniform sampler2D uCourseNorm;' : ''}
        ${hasDetail ? 'uniform sampler2D uDetailDiff;\nuniform sampler2D uDetailNorm;' : ''}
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
        }
        ${opts.isPaving ? `float jBoxMargin(vec2 p, vec2 b0, vec2 b1) {
          vec2 d = min(p - b0, b1 - p);
          return min(d.x, d.y);
        }` : ''}`,
      )
      .replace(
        '#include <map_fragment>',
        `${baseMap}
        float jViewDist = length(cameraPosition - vRealWorldPos);
        // Smooth distance weights: crisp fine detail close up without distant aliasing/noise mud
        float jCloseFade = 1.0 - smoothstep(10.0, 28.0, jViewDist);
        float jCourseMask = 1.0 - 0.25 * smoothstep(34.0, 68.0, jViewDist);
        ${eq > 0 ? `
        // Seam-safe regional albedo equalization suppresses large repeating sandstone blotches at distance
        float diffuseLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        vec3 equalizedTone = diffuseColor.rgb * (0.45 / max(0.08, diffuseLuma));
        diffuseColor.rgb = mix(diffuseColor.rgb, equalizedTone, ${eq.toFixed(3)}${restore ? ' * smoothstep(34.0, 68.0, jViewDist)' : ''});` : ''}
        ${hasCourse ? `
        // Multi-scale photographic ashlar course definition (mipmapped, zero extra textures)
        vec3 jCourseRgb = texture2D(uCourseDiff, vMapUv * ${courseScale}, ${mipBias.toFixed(2)}).rgb;
        float jCourseLuma = dot(jCourseRgb, vec3(0.299, 0.587, 0.114));
        float jCourseFactor = clamp(jCourseLuma / ${courseLuma}, 0.68, 1.24);
        diffuseColor.rgb *= mix(1.0, jCourseFactor, ${courseWeight} * jCourseMask);` : ''}
        ${hasDetail ? `
        // Close-range photographic sandstone mineral grain that fades smoothly by 28 units
        vec3 jDetRgb = texture2D(uDetailDiff, vMapUv * ${detailScale}, ${(mipBias * 0.5).toFixed(2)}).rgb;
        float jDetLuma = dot(jDetRgb, vec3(0.299, 0.587, 0.114));
        float jDetFactor = clamp(jDetLuma / ${detailLuma}, 0.74, 1.22);
        diffuseColor.rgb *= mix(1.0, jDetFactor, ${detailWeight} * jCloseFade);` : ''}
        diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.0005)), vec3(${opts.gammaContrast.toFixed(3)}));
        ${opts.isPaving ? `diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.001)), vec3(0.54));` : ''}
        // Distance-faded fine mineral grain (keeps close-ups tactile, avoids subpixel mush at 59 units)
        float jFineGrain = (jNoise(vRealWorldPos * 22.0) - 0.5) * 0.65 + (jNoise(vRealWorldPos * 46.0) - 0.5) * 0.35;
        diffuseColor.rgb *= (1.0 + jFineGrain * 0.08 * jCloseFade);
        ${blk > 0 ? `
        float blockTint = jHash(vec3(floor(vMapUv.x * 2.5), floor(vMapUv.y * 4.5), floor((vRealWorldPos.x + vRealWorldPos.z) * 0.25))) - 0.5;
        diffuseColor.rgb *= (1.0 + blockTint * ${blk.toFixed(3)});
        diffuseColor.rgb += vec3(0.020, 0.008, -0.008) * blockTint * ${(blk * 0.60).toFixed(3)};` : ''}
        ${opts.isWood ? `
        float plankHash = jHash(vec3(floor(vMapUv.x * 4.0), 1.0, 2.0)) - 0.5;
        diffuseColor.rgb *= (1.0 + plankHash * 0.16);` : ''}
        float nLarge = jNoise(vRealWorldPos * 0.34);
        float nMed = jNoise(vRealWorldPos * 1.15);
        float macroDrift = (nLarge * 0.62 + nMed * 0.38) - 0.5;
        diffuseColor.rgb *= vec3(${opts.colorLift[0].toFixed(3)}, ${opts.colorLift[1].toFixed(3)}, ${opts.colorLift[2].toFixed(3)});
        diffuseColor.rgb *= (1.0 + macroDrift * ${opts.macroStrength.toFixed(3)});
        ${sed > 0 ? `
        float strata = sin(vRealWorldPos.y * 14.0 + nMed * 2.2) * 0.5 + 0.5;
        diffuseColor.rgb *= mix(1.0 - ${(sed * 0.5).toFixed(3)}, 1.0 + ${(sed * 0.5).toFixed(3)}, strata);` : ''}
        ${streak > 0 ? `
        float rainStreak = jNoise(vec3(vRealWorldPos.xz * 4.8, vRealWorldPos.y * 0.20));
        diffuseColor.rgb *= (1.0 - smoothstep(0.56, 0.90, rainStreak) * ${streak.toFixed(3)});` : ''}
        diffuseColor.rgb += vec3(0.018, 0.008, -0.005) * (nMed - 0.5) * ${opts.macroStrength.toFixed(3)};
        // Ground-contact weathering & dust patina near plinth base
        float groundMask = smoothstep(0.0, ${opts.baseDarkenHeight.toFixed(3)}, max(0.0, vRealWorldPos.y));
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.80 + vec3(0.040, 0.026, 0.017), diffuseColor.rgb, groundMask);
        // Crisp upward-facing cornice & rampart catch-light / sand dust separation (aids distant silhouette)
        float topMask = smoothstep(0.58, 0.98, vRealWorldNormal.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.06 + vec3(0.032, 0.025, 0.017), topMask * ${slopeBoost.toFixed(2)});
        ${opts.isPaving ? `
        vec2 xz = vRealWorldPos.xz;
        float m1 = jBoxMargin(xz, vec2(-11.08, 7.78), vec2(-4.22, 11.82));
        float m2 = jBoxMargin(xz, vec2(-0.40, -5.80), vec2(11.55, 6.50));
        float m3 = jBoxMargin(xz, vec2(-11.50, -17.20), vec2(10.50, -9.50));
        float m4 = jBoxMargin(xz, vec2(11.55, -6.20), vec2(15.42, -3.80));
        float m5 = jBoxMargin(xz, vec2(14.80, -14.00), vec2(20.60, 13.10));
        float padEdge = max(max(m1, m2), max(m3, max(m4, m5)));
        float edgeNoise = (nMed - 0.5) * 0.40 + (nLarge - 0.5) * 0.32;
        float sandDrift = 1.0 - smoothstep(0.04, 0.58, padEdge + edgeNoise);
        if (xz.x > 11.8 && xz.x < 20.6 && abs(xz.y + 5.0) < 1.35) sandDrift *= 0.04;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.550, 0.422, 0.296), clamp(sandDrift * 0.82 + (1.0 - topMask) * 0.55, 0.0, 0.88));` : ''}`,
      );
    if (restore) {
      const normals = T.ShaderChunk.normal_fragment_maps.replace(
        'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
        `vec3 mapN = texture2D( normalMap, vNormalMapUv, ${mipBias.toFixed(2)} ).xyz * 2.0 - 1.0;
        ${hasCourse ? `
        float jNormDist = length(cameraPosition - vRealWorldPos);
        float jNormCourseMask = 1.0 - 0.30 * smoothstep(34.0, 68.0, jNormDist);
        vec3 jCourseN = texture2D(uCourseNorm, vNormalMapUv * ${courseScale}, ${mipBias.toFixed(2)}).xyz * 2.0 - 1.0;
        mapN.xy += jCourseN.xy * ${(Number(courseWeight) * 1.45).toFixed(3)} * jNormCourseMask;` : ''}
        ${hasDetail ? `
        float jNormClose = 1.0 - smoothstep(10.0, 28.0, length(cameraPosition - vRealWorldPos));
        vec3 jDetN = texture2D(uDetailNorm, vNormalMapUv * ${detailScale}, ${(mipBias * 0.5).toFixed(2)}).xyz * 2.0 - 1.0;
        mapN.xy += jDetN.xy * ${(Number(detailWeight) * 1.15).toFixed(3)} * jNormClose;` : ''}
        mapN = normalize(mapN);`,
      );
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', normals);
    }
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

export async function loadRealismMaterials(
  renderer: T.WebGLRenderer,
  variant: JunagarhResolvedVariant = resolveJunagarhVariant(),
  restoreMasonry = false,
): Promise<RealismMaterialSet> {
  const loader = new T.TextureLoader();
  const isV4 = variant.isV4;
  const isV5 = variant.isV5;
  const maxAniso = Math.min(isV4 ? 16 : 8, renderer.capabilities.getMaxAnisotropy());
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

  if (variant.isRich) {
    const isV3 = variant.isV3;
    const isV5 = variant.isV5;
    const rRed: readonly [number, number] = isV5 ? [0.76, 0.80] : isV4 ? [1.0, 1.0] : isV3 ? [0.92, 0.96] : [0.82, 0.88];
    const rPalace: readonly [number, number] = isV5 ? [0.84, 0.86] : isV4 ? [1.0, 1.0] : isV3 ? [1.18, 1.18] : [1.05, 1.05];
    const rBuff: readonly [number, number] = isV5 ? [0.90, 0.92] : isV4 ? [1.0, 1.0] : isV3 ? [1.02, 1.02] : [0.95, 0.95];
    const rIvory: readonly [number, number] = isV5 ? [1.22, 1.22] : isV4 ? [1.4, 1.4] : isV3 ? [1.45, 1.45] : [1.25, 1.25];
    const rPaving: readonly [number, number] = isV5 ? [0.84, 0.84] : [1.0, 1.0];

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
      loadTex(RICH_MATERIAL_URLS.redDiff, true, rRed),
      loadTex(RICH_MATERIAL_URLS.redNorm, false, rRed),
      loadTex(RICH_MATERIAL_URLS.redArm, false, rRed),
      loadTex(RICH_MATERIAL_URLS.palaceDiff, true, rPalace),
      loadTex(RICH_MATERIAL_URLS.palaceNorm, false, rPalace),
      loadTex(RICH_MATERIAL_URLS.palaceArm, false, rPalace),
      loadTex(RICH_MATERIAL_URLS.buffDiff, true, rBuff),
      loadTex(RICH_MATERIAL_URLS.buffNorm, false, rBuff),
      loadTex(RICH_MATERIAL_URLS.buffArm, false, rBuff),
      loadTex(RICH_MATERIAL_URLS.ivoryDiff, true, rIvory),
      loadTex(RICH_MATERIAL_URLS.ivoryNorm, false, rIvory),
      loadTex(RICH_MATERIAL_URLS.ivoryArm, false, rIvory),
      loadTex(RICH_MATERIAL_URLS.pavingDiff, true, rPaving),
      loadTex(RICH_MATERIAL_URLS.pavingNorm, false, rPaving),
      loadTex(RICH_MATERIAL_URLS.pavingArm, false, rPaving),
      loadTex(RICH_MATERIAL_URLS.woodDiff, true, [1.15, 1.15]),
      loadTex(RICH_MATERIAL_URLS.woodNorm, false, [1.15, 1.15]),
      loadTex(RICH_MATERIAL_URLS.woodRough, false, [1.15, 1.15]),
      loadTex(RICH_MATERIAL_URLS.ironDiff, true, [1.5, 1.5]),
      loadTex(RICH_MATERIAL_URLS.ironNorm, false, [1.5, 1.5]),
      loadTex(RICH_MATERIAL_URLS.ironArm, false, [1.5, 1.5]),
    ]);

    if (isV5) {
      const mipParameter = new URLSearchParams(location.search).get('mipBias');
      const rawBias = Number(mipParameter);
      const v5Bias = Number.isFinite(rawBias) && rawBias >= -0.75 && rawBias <= 0.5 ? rawBias : -0.30;
      const masonryBias = restoreMasonry && mipParameter === null ? -0.30 : v5Bias;

      const red = new T.MeshStandardMaterial({
        name: 'M1_DulmeraRedSandstone',
        map: redDiff,
        normalMap: redNorm,
        normalScale: new T.Vector2(1.18, 1.18),
        aoMap: redArm,
        aoMapIntensity: 0.86,
        roughnessMap: redArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV5StoneShader(red, {
        tag: 'red',
        restoreMasonry,
        // Reuse the original V3 calibration for this same Dulmera sandstone map.
        colorLift: restoreMasonry ? [1.08, 0.68, 0.54] : [1.15, 0.62, 0.43],
        gammaContrast: 1.20,
        macroStrength: 0.20,
        baseDarkenHeight: 0.48,
        blotchEqualize: 0.64,
        sedimentaryStrength: 0.05,
        streakStrength: 0.08,
        slopeDustBoost: 0.34,
        mipBias: masonryBias,
        courseDiff: palaceDiff,
        courseNorm: palaceNorm,
        courseScale: 1.08,
        courseWeight: 0.34,
        detailDiff: buffDiff,
        detailNorm: buffNorm,
        detailScale: 2.05,
        detailWeight: 0.26,
      });
      resources.push(red);

      const palace = new T.MeshStandardMaterial({
        name: 'M2_FineCutPalaceSandstone',
        map: palaceDiff,
        normalMap: palaceNorm,
        normalScale: new T.Vector2(1.06, 1.06),
        aoMap: palaceArm,
        aoMapIntensity: 0.80,
        roughnessMap: palaceArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV5StoneShader(palace, {
        tag: 'palace',
        restoreMasonry,
        colorLift: [1.16, 0.78, 0.60],
        gammaContrast: 1.22,
        macroStrength: 0.15,
        baseDarkenHeight: 0.26,
        sedimentaryStrength: 0.04,
        streakStrength: 0.05,
        blockVariance: 0.14,
        slopeDustBoost: 0.28,
        mipBias: masonryBias,
        detailDiff: buffDiff,
        detailNorm: buffNorm,
        detailScale: 1.95,
        detailWeight: 0.22,
      });
      resources.push(palace);

      const buff = new T.MeshStandardMaterial({
        name: 'M3_GoldenBuffSandstone',
        map: buffDiff,
        normalMap: buffNorm,
        normalScale: new T.Vector2(1.14, 1.14),
        aoMap: buffArm,
        aoMapIntensity: 0.80,
        roughnessMap: buffArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV5StoneShader(buff, {
        tag: 'buff',
        colorLift: [1.22, 0.98, 0.74],
        gammaContrast: 1.14,
        macroStrength: 0.14,
        baseDarkenHeight: 0.26,
        sedimentaryStrength: 0.04,
        streakStrength: 0.05,
        blockVariance: 0.11,
        slopeDustBoost: 0.28,
        mipBias: v5Bias,
      });
      resources.push(buff);

      const recess = new T.MeshStandardMaterial({
        name: 'M3B_RecessedStoneShadow',
        map: redDiff,
        normalMap: redNorm,
        normalScale: new T.Vector2(0.75, 0.75),
        aoMap: redArm,
        aoMapIntensity: 0.78,
        roughnessMap: redArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV5StoneShader(recess, {
        tag: 'recess',
        colorLift: [0.92, 0.62, 0.48],
        gammaContrast: 1.12,
        macroStrength: 0.12,
        baseDarkenHeight: 0.30,
        mipBias: 0.0,
      });
      resources.push(recess);

      const ivory = new T.MeshStandardMaterial({
        name: 'M4_AgedLimePlaster',
        map: ivoryDiff,
        normalMap: ivoryNorm,
        normalScale: new T.Vector2(0.84, 0.84),
        aoMap: ivoryArm,
        aoMapIntensity: 0.64,
        roughnessMap: ivoryArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV5StoneShader(ivory, {
        tag: 'ivory',
        colorLift: [1.12, 1.03, 0.90],
        gammaContrast: 1.09,
        macroStrength: 0.16,
        baseDarkenHeight: 0.22,
        streakStrength: 0.06,
        slopeDustBoost: 0.25,
        mipBias: v5Bias * 0.5,
      });
      resources.push(ivory);

      const paving = new T.MeshStandardMaterial({
        name: 'M5_HistoricCourtyardPaving',
        map: pavingDiff,
        normalMap: pavingNorm,
        normalScale: new T.Vector2(0.96, 0.96),
        aoMap: pavingArm,
        aoMapIntensity: 0.44,
        roughnessMap: pavingArm,
        roughness: 0.98,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV5StoneShader(paving, {
        tag: 'paving',
        colorLift: [1.44, 1.30, 1.08],
        gammaContrast: 1.06,
        macroStrength: 0.16,
        baseDarkenHeight: 0.12,
        slopeDustBoost: 0.22,
        mipBias: v5Bias,
        isPaving: true,
      });
      resources.push(paving);

      const wood = new T.MeshStandardMaterial({
        name: 'M6_AgedTimberDoor',
        map: woodDiff,
        normalMap: woodNorm,
        normalScale: new T.Vector2(0.98, 0.98),
        roughnessMap: woodRough,
        roughness: 0.84,
        metalness: 0.03,
        vertexColors: true,
      });
      applyV5StoneShader(wood, {
        tag: 'wood',
        colorLift: [1.56, 1.38, 1.16],
        gammaContrast: 1.06,
        macroStrength: 0.12,
        baseDarkenHeight: 0.10,
        mipBias: v5Bias * 0.5,
        isWood: true,
      });
      resources.push(wood);

      const iron = new T.MeshStandardMaterial({
        name: 'M7_WeatheredWroughtIron',
        map: ironDiff,
        normalMap: ironNorm,
        normalScale: new T.Vector2(0.88, 0.88),
        aoMap: ironArm,
        aoMapIntensity: 0.72,
        roughnessMap: ironArm,
        roughness: 0.82,
        metalnessMap: ironArm,
        metalness: 0.52,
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

    if (isV4) {
      const red = new T.MeshStandardMaterial({
        name: 'M1_DulmeraRedSandstone',
        map: redDiff,
        normalMap: redNorm,
        normalScale: new T.Vector2(1.24, 1.24),
        aoMap: redArm,
        aoMapIntensity: 0.84,
        roughnessMap: redArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV4StoneShader(red, {
        tag: 'red',
        colorLift: [1.15, 0.61, 0.42],
        gammaContrast: 1.16,
        grainStrength: 0.19,
        macroStrength: 0.22,
        baseDarkenHeight: 0.48,
        sedimentaryStrength: 0.06,
        streakStrength: 0.08,
        slopeDustBoost: 0.34,
      });
      resources.push(red);

      const palace = new T.MeshStandardMaterial({
        name: 'M2_FineCutPalaceSandstone',
        map: palaceDiff,
        normalMap: palaceNorm,
        normalScale: new T.Vector2(0.96, 0.96),
        aoMap: palaceArm,
        aoMapIntensity: 0.76,
        roughnessMap: palaceArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV4StoneShader(palace, {
        tag: 'palace',
        colorLift: [1.16, 0.78, 0.60],
        gammaContrast: 1.18,
        grainStrength: 0.13,
        macroStrength: 0.16,
        baseDarkenHeight: 0.26,
        sedimentaryStrength: 0.05,
        streakStrength: 0.05,
        blockVariance: 0.12,
        slopeDustBoost: 0.28,
      });
      resources.push(palace);

      const buff = new T.MeshStandardMaterial({
        name: 'M3_GoldenBuffSandstone',
        map: buffDiff,
        normalMap: buffNorm,
        normalScale: new T.Vector2(1.08, 1.08),
        aoMap: buffArm,
        aoMapIntensity: 0.76,
        roughnessMap: buffArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV4StoneShader(buff, {
        tag: 'buff',
        colorLift: [1.22, 0.98, 0.74],
        gammaContrast: 1.10,
        grainStrength: 0.12,
        macroStrength: 0.15,
        baseDarkenHeight: 0.26,
        sedimentaryStrength: 0.04,
        streakStrength: 0.05,
        blockVariance: 0.10,
        slopeDustBoost: 0.28,
      });
      resources.push(buff);

      const recess = new T.MeshStandardMaterial({
        name: 'M3B_RecessedStoneShadow',
        map: redDiff,
        normalMap: redNorm,
        normalScale: new T.Vector2(0.70, 0.70),
        aoMap: redArm,
        aoMapIntensity: 0.76,
        roughnessMap: redArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV4StoneShader(recess, {
        tag: 'recess',
        colorLift: [0.92, 0.62, 0.48],
        gammaContrast: 1.10,
        grainStrength: 0.10,
        macroStrength: 0.12,
        baseDarkenHeight: 0.30,
      });
      resources.push(recess);

      const ivory = new T.MeshStandardMaterial({
        name: 'M4_AgedLimePlaster',
        map: ivoryDiff,
        normalMap: ivoryNorm,
        normalScale: new T.Vector2(0.82, 0.82),
        aoMap: ivoryArm,
        aoMapIntensity: 0.62,
        roughnessMap: ivoryArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV4StoneShader(ivory, {
        tag: 'ivory',
        colorLift: [1.12, 1.03, 0.90],
        gammaContrast: 1.08,
        grainStrength: 0.08,
        macroStrength: 0.18,
        baseDarkenHeight: 0.22,
        streakStrength: 0.06,
        slopeDustBoost: 0.25,
      });
      resources.push(ivory);

      const paving = new T.MeshStandardMaterial({
        name: 'M5_HistoricCourtyardPaving',
        map: pavingDiff,
        normalMap: pavingNorm,
        normalScale: new T.Vector2(0.85, 0.85),
        aoMap: pavingArm,
        aoMapIntensity: 0.56,
        roughnessMap: pavingArm,
        roughness: 0.98,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV4StoneShader(paving, {
        tag: 'paving',
        colorLift: [1.45, 1.26, 1.04],
        gammaContrast: 1.08,
        grainStrength: 0.12,
        macroStrength: 0.18,
        baseDarkenHeight: 0.12,
        slopeDustBoost: 0.22,
        isPaving: true,
      });
      resources.push(paving);

      const wood = new T.MeshStandardMaterial({
        name: 'M6_AgedTimberDoor',
        map: woodDiff,
        normalMap: woodNorm,
        normalScale: new T.Vector2(0.95, 0.95),
        roughnessMap: woodRough,
        roughness: 0.84,
        metalness: 0.03,
        vertexColors: true,
      });
      applyV4StoneShader(wood, {
        tag: 'wood',
        colorLift: [1.55, 1.36, 1.15],
        gammaContrast: 1.05,
        grainStrength: 0.06,
        macroStrength: 0.12,
        baseDarkenHeight: 0.10,
        isWood: true,
      });
      resources.push(wood);

      const iron = new T.MeshStandardMaterial({
        name: 'M7_WeatheredWroughtIron',
        map: ironDiff,
        normalMap: ironNorm,
        normalScale: new T.Vector2(0.86, 0.86),
        aoMap: ironArm,
        aoMapIntensity: 0.72,
        roughnessMap: ironArm,
        roughness: 0.82,
        metalnessMap: ironArm,
        metalness: 0.52,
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

    if (isV3) {
      const red = new T.MeshStandardMaterial({
        name: 'M1_DulmeraRedSandstone',
        map: redDiff,
        normalMap: redNorm,
        normalScale: new T.Vector2(0.94, 0.94),
        aoMap: redArm,
        aoMapIntensity: 0.78,
        roughnessMap: redArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV3StoneShader(red, {
        tag: 'red',
        colorLift: [1.08, 0.68, 0.54],
        macroStrength: 0.28,
        baseDarkenHeight: 0.50,
        sedimentaryStrength: 0.09,
        streakStrength: 0.09,
        blotchEqualize: 0.58,
        slopeDustBoost: 0.45,
        detailDiff: buffDiff,
        detailNorm: buffNorm,
        detailScale: 2.25,
        detailDiffAmp: 1.05,
        detailNormAmp: 0.34,
      });
      resources.push(red);

      const palace = new T.MeshStandardMaterial({
        name: 'M2_FineCutPalaceSandstone',
        map: palaceDiff,
        normalMap: palaceNorm,
        normalScale: new T.Vector2(0.76, 0.76),
        aoMap: palaceArm,
        aoMapIntensity: 0.68,
        roughnessMap: palaceArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV3StoneShader(palace, {
        tag: 'palace',
        colorLift: [1.16, 0.85, 0.72],
        macroStrength: 0.20,
        baseDarkenHeight: 0.26,
        sedimentaryStrength: 0.06,
        streakStrength: 0.05,
        blockVariance: 0.14,
        slopeDustBoost: 0.35,
        detailDiff: buffDiff,
        detailNorm: buffNorm,
        detailScale: 2.45,
        detailDiffAmp: 0.82,
        detailNormAmp: 0.24,
      });
      resources.push(palace);

      const buff = new T.MeshStandardMaterial({
        name: 'M3_GoldenBuffSandstone',
        map: buffDiff,
        normalMap: buffNorm,
        normalScale: new T.Vector2(0.76, 0.76),
        aoMap: buffArm,
        aoMapIntensity: 0.66,
        roughnessMap: buffArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV3StoneShader(buff, {
        tag: 'buff',
        colorLift: [1.26, 1.15, 1.02],
        macroStrength: 0.18,
        baseDarkenHeight: 0.26,
        sedimentaryStrength: 0.05,
        streakStrength: 0.05,
        slopeDustBoost: 0.35,
      });
      resources.push(buff);

      const recess = new T.MeshStandardMaterial({
        name: 'M3B_RecessedStoneShadow',
        map: redDiff,
        normalMap: redNorm,
        normalScale: new T.Vector2(0.55, 0.55),
        aoMap: redArm,
        aoMapIntensity: 0.70,
        roughnessMap: redArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV3StoneShader(recess, {
        tag: 'recess',
        colorLift: [1.04, 0.76, 0.65],
        macroStrength: 0.14,
        baseDarkenHeight: 0.32,
        blotchEqualize: 0.35,
      });
      resources.push(recess);

      const ivory = new T.MeshStandardMaterial({
        name: 'M4_AgedLimePlaster',
        map: ivoryDiff,
        normalMap: ivoryNorm,
        normalScale: new T.Vector2(0.74, 0.74),
        aoMap: ivoryArm,
        aoMapIntensity: 0.56,
        roughnessMap: ivoryArm,
        roughness: 1.0,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV3StoneShader(ivory, {
        tag: 'ivory',
        colorLift: [1.14, 1.02, 0.87],
        macroStrength: 0.22,
        baseDarkenHeight: 0.24,
        streakStrength: 0.08,
        slopeDustBoost: 0.30,
      });
      resources.push(ivory);

      const paving = new T.MeshStandardMaterial({
        name: 'M5_HistoricCourtyardPaving',
        map: pavingDiff,
        normalMap: pavingNorm,
        normalScale: new T.Vector2(0.62, 0.62),
        aoMap: pavingArm,
        aoMapIntensity: 0.42,
        roughnessMap: pavingArm,
        roughness: 0.98,
        metalness: 0.0,
        vertexColors: true,
      });
      applyV3StoneShader(paving, {
        tag: 'paving',
        colorLift: [1.86, 1.66, 1.40],
        macroStrength: 0.22,
        baseDarkenHeight: 0.12,
        slopeDustBoost: 0.25,
        isPaving: true,
      });
      resources.push(paving);

      const wood = new T.MeshStandardMaterial({
        name: 'M6_AgedTimberDoor',
        map: woodDiff,
        normalMap: woodNorm,
        normalScale: new T.Vector2(0.88, 0.88),
        roughnessMap: woodRough,
        roughness: 0.84,
        metalness: 0.03,
        vertexColors: true,
      });
      applyV3StoneShader(wood, {
        tag: 'wood',
        colorLift: [1.58, 1.40, 1.20],
        macroStrength: 0.14,
        baseDarkenHeight: 0.10,
        isWood: true,
      });
      resources.push(wood);

      const iron = new T.MeshStandardMaterial({
        name: 'M7_WeatheredWroughtIron',
        map: ironDiff,
        normalMap: ironNorm,
        normalScale: new T.Vector2(0.82, 0.82),
        aoMap: ironArm,
        aoMapIntensity: 0.68,
        roughnessMap: ironArm,
        roughness: 0.84,
        metalnessMap: ironArm,
        metalness: 0.48,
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

    // Historical Phase 05.2B.2 (?variant=realism&materials=05-2b-2) preserved verbatim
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
