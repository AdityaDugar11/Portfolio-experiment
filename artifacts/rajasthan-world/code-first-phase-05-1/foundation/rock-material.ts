import * as T from 'three';
import stoneAlbedo from '../../code-first-phase-04-1/stone/Diffuse.jpg?url';
import stoneDisplacement from '../../code-first-phase-04-1/stone/Displacement.jpg?url';
import stoneRoughness from '../../code-first-phase-04-1/stone/Rough.jpg?url';
import { loadTerrainTexture, swatch } from './terrain';

export async function loadRockUniforms(normal: T.Texture, signal: AbortSignal,
  resources: Set<{ dispose(): void }>) {
  const scan = await loadTerrainTexture(stoneAlbedo, 'Stone albedo texture', signal, true);
  resources.add(scan);
  scan.anisotropy = 4;
  const rough = await loadTerrainTexture(stoneRoughness, 'Stone roughness texture', signal);
  resources.add(rough);
  rough.anisotropy = 4;
  const height = await loadTerrainTexture(stoneDisplacement, 'Stone height texture', signal);
  resources.add(height);
  height.anisotropy = 4;
  return {
    stoneScan: { value: scan }, stoneRough: { value: rough }, stoneNormal: { value: normal },
    stoneHeight: { value: height }, rockShade: { value: new T.Color(swatch('rockShade')) },
  } satisfies Record<string, T.IUniform>;
}

export const rockDetail = {
  declarations: /* glsl */ `
    uniform sampler2D stoneScan, stoneRough, stoneNormal, stoneHeight;
    uniform vec3 rockShade;
    varying float vRangeRock, vAltitude;

  `,
  color: /* glsl */ `
    const vec2 strike = vec2(.50, -.866);
    const vec2 dip = vec2(.866, .50);
    float slope = length(vSlope);
    float outrun = smoothstep(.065, .57, slope);
    float ravine = groundNoise(p * .15 + vec2(32.7, 11.6));
    float highland = smoothstep(8.0, 27.0, vAltitude);
    float hillCover = vRangeRock * (1.0 - vRim) * (1.0 - cover * .84);
    float rockGrainCover = clamp(hillCover * (.42 + outrun * .81 + highland * .19), 0.0, 1.0)
      * smoothstep(.17, .64, ravine * .46 + outrun * .54);

    vec2 faultWarp = vec2(groundNoise(p * .071 + vec2(71.6, -15.7)),
      groundNoise(p * .119 + vec2(-32.1, 8.3))) - .5;
    vec2 bedding = vec2(dot(p, strike), vAltitude + dot(p, dip) * (.46 + faultWarp.x * .26));
    bedding += faultWarp * vec2(9.0, 4.0);
    vec2 stoneUv = bedding * vec2(.076, .103) + faultWarp * .24;
    vec2 crossSlopeUv = vec2(dot(p, strike), dot(p, dip) + vAltitude * .19);
    vec2 wornUv = mat2(.88, -.47, .47, .88) * crossSlopeUv * .21 + faultWarp * .30 + vec2(.32, .73);
    vec2 stoneDx = dFdx(stoneUv), stoneDy = dFdy(stoneUv);
    vec2 wornDx = dFdx(wornUv), wornDy = dFdy(wornUv);
    float beds = filteredGrain(bedding * vec2(.24, .78) + vec2(19.0, ravine * 2.0));
    float clefts = filteredGrain(vec2(bedding.x + bedding.y * .22, bedding.y) * vec2(.87, .37)
      + faultWarp * 1.14);
    float fractureMask = smoothstep(.43, .74, ravine * .52 + beds * .48);
    float joints = (1.0 - smoothstep(.035, .12, abs(clefts - .39))) * fractureMask;

    float reliefSample = 0.0;
    if (hillCover > 0.0) {
      float s1 = dot(textureGrad(stoneScan, stoneUv, stoneDx, stoneDy).rgb, luminance);
      float s2 = dot(textureGrad(stoneScan, wornUv, wornDx, wornDy).rgb, luminance);
      reliefSample = textureGrad(stoneHeight, stoneUv, stoneDx, stoneDy).r;
      float stoneTone = clamp(mix(s1, s2, .30 + .23 * outrun) * 1.79, 0.0, 1.0);
      vec3 weatheredFace = mix(rockShade, rockFace, .24 + beds * .56);
      vec3 neutralFace = mix(weatheredFace, vec3(dot(weatheredFace, luminance) * .88), .71);
      vec3 strata = mix(neutralFace, weatheredFace * 1.13, smoothstep(.24, .76, stoneTone + (beds - .5) * .31));
      strata *= (.61 + stoneTone * .74 + beds * .18 - joints * .15)
        * mix(.68, 1.16, smoothstep(.34, .83, reliefSample));

      vec3 weatheredSoil = mix(rockShade, mix(rockFace, sandyPlain, .35), .56 + ravine * .30);
      weatheredSoil *= .86 + s2 * .31 + beds * .11;
      diffuseColor.rgb = mix(diffuseColor.rgb, weatheredSoil, hillCover * (.40 + outrun * .29));
      diffuseColor.rgb = mix(diffuseColor.rgb, strata, rockGrainCover);
    }
  `,
  roughness: /* glsl */ `
    if (rockGrainCover > 0.0) {
      float wornRoughness = textureGrad(stoneRough, wornUv, wornDx, wornDy).r;
      roughnessFactor = mix(roughnessFactor, .78 + wornRoughness * .19, rockGrainCover);
    }
  `,
  normal: /* glsl */ `
    mat3 stoneFrame = groundTangent(-vViewPosition, normal, wornUv);
    vec3 faceDx = dFdx(-vViewPosition), faceDy = dFdy(-vViewPosition);
    if (rockGrainCover > 0.0) {
      vec2 stoneN = textureGrad(stoneNormal, stoneUv, stoneDx, stoneDy).xy * 2.0 - 1.0;
      vec2 wornN = textureGrad(stoneNormal, wornUv, wornDx, wornDy).xy * 2.0 - 1.0;
      vec2 chipped = mat2(.88, -.47, .47, .88) * stoneN * .29 + wornN * .39;
      vec3 reliefNormal = normalize(stoneFrame * vec3(chipped * rockGrainCover, 1.0));
      // Use the scan's height gradients for chipped relief broader than the fine normal map.
      float hx = textureGrad(stoneHeight, stoneUv + stoneDx, stoneDx, stoneDy).r - reliefSample;
      float hy = textureGrad(stoneHeight, stoneUv + stoneDy, stoneDx, stoneDy).r - reliefSample;
      vec3 u = cross(faceDy, reliefNormal), v = cross(reliefNormal, faceDx);
      float projected = dot(faceDx, u);
      vec3 bump = (u * hx + v * hy) * (.31 * rockGrainCover);
      normal = normalize(max(1e-8, abs(projected)) * reliefNormal - sign(projected) * bump);
    }
  `,
};
