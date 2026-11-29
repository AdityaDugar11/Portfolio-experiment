import * as T from 'three';
import sandNormalUrl from '../../code-first-phase-04-1/sand/nor_gl.jpg?url';
import sandRoughnessUrl from '../../code-first-phase-04-1/sand/Rough.jpg?url';
import gravelAlbedoUrl from '../../code-first-phase-04-1/landscape/gravel-Diffuse.jpg?url';
import gravelNormalUrl from '../../code-first-phase-04-1/landscape/gravel-nor_gl.jpg?url';
import vegetationGroundUrl from './data/vegetation-ground.webp?url';
import waterRoadsMaskUrl from './data/water-roads-mask.webp?url';
import { loadTerrainTexture, swatch } from './terrain';
import { loadRockUniforms, rockDetail } from './rock-material';

export async function createTerrainMaterial(stoneNormal: T.Texture, signal: AbortSignal,
  resources: Set<{ dispose(): void }>, sampleVegetation: boolean) {
  const textures = [
    ['sandNormal', sandNormalUrl, 'Sand normal texture', false],
    ['sandRoughness', sandRoughnessUrl, 'Sand roughness texture', false],
    ['gravelAlbedo', gravelAlbedoUrl, 'Gravel albedo texture', true],
    ['gravelNormal', gravelNormalUrl, 'Gravel normal texture', false],
  ] as const;
  const uniforms: Record<string, T.IUniform> = {};
  for (const [name, url, label, srgb] of textures) {
    const texture = await loadTerrainTexture(url, label, signal, srgb);
    texture.anisotropy = 4;
    resources.add(texture);
    uniforms[name] = { value: texture };
  }
  for (const name of ['sandyPlain', 'duneCrest', 'duneLee', 'edgeCrown', 'rockFace', 'cutStratum'] as const) {
    uniforms[name] = { value: new T.Color(swatch(name)) };
  }

  Object.assign(uniforms, await loadRockUniforms(stoneNormal, signal, resources));
  const ground = await loadTerrainTexture(vegetationGroundUrl, 'Vegetation ground mask', signal);
  ground.wrapS = ground.wrapT = T.ClampToEdgeWrapping;
  resources.add(ground);
  uniforms.vegetationGround = { value: ground };
  const waterRoads = await loadTerrainTexture(waterRoadsMaskUrl, 'Water and roads mask', signal);
  waterRoads.wrapS = waterRoads.wrapT = T.ClampToEdgeWrapping;
  waterRoads.anisotropy = 4;
  resources.add(waterRoads);
  uniforms.waterRoadsMask = { value: waterRoads };
  uniforms.contactStrength = { value: sampleVegetation ? 0 : .37 };
  for (const name of ['leafShade', 'leafMidtone', 'leafHighlight', 'dryTransition'] as const) {
    uniforms[name] = { value: new T.Color(swatch(name)) };
  }
  uniforms.roadTint = { value: new T.Color(swatch('road')) };
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .97 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = /* glsl */ `
      attribute float duneAmount, rimAmount, rockAmount;
      varying float vRangeRock, vAltitude;
      varying float vDuneRelief, vRim;
      varying vec2 vEastSouth;
      varying vec2 vSlope;
    ` + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */ `
      #include <begin_vertex>
      vEastSouth = position.xz;
      vDuneRelief = duneAmount;
      vRangeRock = rockAmount;
      vAltitude = position.y;
      vRim = rimAmount;
      vSlope = normal.xz;
    `);

    shader.fragmentShader = /* glsl */ `
      ${rockDetail.declarations}
      uniform sampler2D sandNormal, sandRoughness, gravelAlbedo, gravelNormal;
      uniform sampler2D vegetationGround, waterRoadsMask;
      uniform float contactStrength;
      uniform vec3 leafShade, leafMidtone, leafHighlight, dryTransition, roadTint;
      uniform vec3 sandyPlain, duneCrest, duneLee, edgeCrown, rockFace, cutStratum;
      varying float vDuneRelief, vRim;
      varying vec2 vEastSouth;
      varying vec2 vSlope;

      float grainHash(vec2 cell) {
        vec3 p = fract(vec3(cell.xyx) * .1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float groundNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(grainHash(i), grainHash(i + vec2(1, 0)), f.x),
                   mix(grainHash(i + vec2(0, 1)), grainHash(i + vec2(1, 1)), f.x), f.y);
      }

      // Multi-scale procedural soil noise: coarse structure + medium variation + fine grain
      float soilNoise(vec2 p) {
        float coarse  = groundNoise(p * .039);
        float medium  = groundNoise(p * .17  + vec2(43.1, 17.9)) * .52;
        float fine    = groundNoise(p * .61  + vec2(11.3, 83.7)) * .24;
        float micro   = groundNoise(p * 2.21 + vec2(57.0, 29.3)) * .11;
        return clamp(coarse + (medium + fine + micro - .435), 0.0, 1.0);
      }

      float filteredGrain(vec2 p) {
        float span = max(length(dFdx(p)), length(dFdy(p)));
        return mix(groundNoise(p), .5, smoothstep(.38, 1.22, span));
      }

      float filteredRipple(float phase) {
        return cos(phase) * (1.0 - smoothstep(.64, 2.45, fwidth(phase)));
      }

      mat3 groundTangent(vec3 eye, vec3 n, vec2 uv) {
        vec3 r = cross(dFdy(eye), n);
        vec3 s = cross(n, dFdx(eye));
        vec2 dx = dFdx(uv), dy = dFdy(uv);
        vec3 t = r * dx.x + s * dy.x;
        vec3 b = r * dx.y + s * dy.y;
        float scale = inversesqrt(max(max(dot(t,t), dot(b,b)), 1e-9));
        return mat3(t * scale, b * scale, n);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', /* glsl */ `
      #include <color_fragment>
      vec2 p = vEastSouth;
      const vec2 wind = vec2(.8660254, -.5);
      vec2 windSpace = vec2(dot(p, wind), dot(p, vec2(.5, .8660254)));
      vec2 drift = vec2(groundNoise(p * .035), groundNoise(p * .042 + vec2(29.0, 17.0))) - .5;
      vec2 flow = windSpace + drift * vec2(17.0, 9.5);
      float broad = groundNoise((p + drift * 21.0) * .078);
      float windSheet = groundNoise(flow * vec2(.105, .35) + vec2(19.8, 22.1));
      float deposits = filteredGrain(flow * vec2(.42, .79) + vec2(6.3, 49.5));
      float compact = smoothstep(.29, .75, broad * .43 + windSheet * .38 + deposits * .19);
      float duneBody = smoothstep(.12, 2.4, vDuneRelief);
      float boundary = p.x + p.y * .22 + drift.x * 28.0;
      float inlandSlope = smoothstep(.14, .39, length(vSlope)) * smoothstep(-326.0, -145.0, boundary);
      float western = (1.0 - smoothstep(-311.0, -115.0, boundary))
        * (1.0 - inlandSlope) * (1.0 - smoothstep(142.0, 252.0, p.y));
      float cover = max(western, duneBody * .98) * (1.0 - vRim);
      float loose = mix(.72 - compact * .54, .97 - compact * .11, duneBody);
      float facing = dot(vSlope, wind);
      float lee = smoothstep(.065, .54, facing) * duneBody;
      float crown = smoothstep(2.2, 6.6, vDuneRelief) * (1.0 - lee);

      vec2 sandUv = flow * .143 + drift * .35;
      vec2 gravelUv = mat2(.89, -.46, .46, .89) * flow * .064 + vec2(.71, .23);
      const vec3 luminance = vec3(.2126, .7152, .0722);
      float groundScan = dot(texture2D(gravelAlbedo, gravelUv).rgb, luminance);
      float sandScan = dot(texture2D(gravelAlbedo, sandUv * 1.62 + vec2(.31, .67)).rgb, luminance);
      float textureVariation = clamp((mix(groundScan, sandScan, loose * .72) - .198) * 1.48, -.15, .17);
      float flecks = smoothstep(.62, .84, filteredGrain(p * 1.85 + drift * 3.0));
      vec3 drySand = mix(sandyPlain, edgeCrown, .38);
      vec3 packedSand = mix(duneLee, rockFace, .45);
      vec3 flats = mix(drySand, packedSand, compact * .82);
      flats *= .94 + .20 * (deposits - .5) - flecks * .14 + textureVariation;

      vec3 sunnySand = mix(sandyPlain, duneCrest, .33);
      sunnySand = mix(sunnySand, edgeCrown, .22 + crown * .37);
      vec3 slipSand = mix(duneLee, cutStratum, .20 + compact * .18);
      vec3 dunes = mix(sunnySand, slipSand, lee * .73);
      dunes *= .97 + .19 * (windSheet - .5) + .11 * (deposits - .5) - flecks * .052 + textureVariation * .71;
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(flats, dunes, duneBody), cover);
      ${rockDetail.color}

      vec2 groundUv = vec2((p.x + 500.0) / 1005.0, (410.0 - p.y) / 902.5);
      vec3 coverMask = texture2D(vegetationGround, groundUv).rgb;

      // --- Task 1: richer central/eastern terrain surface materials ---
      // Multi-scale procedural earth grain across non-dune, non-rock central ground
      float nonDune = 1.0 - cover;
      float nonRock = 1.0 - clamp(rockGrainCover, 0.0, 1.0);
      float centralSoil = nonDune * nonRock * (1.0 - vRim);

      // Coarse soil variation: ochre patches vs dry-earth pockets
      float macroSoil = soilNoise(p * .061 + vec2(8.3, 29.1));
      // Medium erosion channels running loosely NW-SE.
      // Two independent directional warps prevent concentric circular fingerprints:
      // the first warp follows a NW oblique, the second a N-S oblique, so their
      // combination produces streaks rather than rings.
      float erosionDirA = p.x * .62 + p.y * .41;
      float erosionDirB = p.x * .19 - p.y * .73;
      float warpA = groundNoise(p * vec2(.031, .027) + vec2(13.7, 41.3)) * 11.0;
      float warpB = groundNoise(p * vec2(.024, .033) + vec2(53.0,  7.0)) *  9.0;
      float erosion = groundNoise(vec2(erosionDirA * .052 + warpA,
                                       erosionDirB * .038 + warpB));
      // Small exposed-stone patches on slopes
      float slopeLen = length(vSlope);
      float stonePatches = smoothstep(.31, .68, erosion * .57 + macroSoil * .28 + slopeLen * .61)
        * (1.0 - smoothstep(.0, .28, vDuneRelief)) * (1.0 - vRim);
      // Fine dry-earth grain
      float earthFine = filteredGrain(p * 2.47 + drift * 1.9);
      float earthMedium = groundNoise(p * .34 + vec2(37.0, 54.0));

      // Sandstone/ochre base tint for central plains
      vec3 ochre = mix(dryTransition, rockFace, .32 + macroSoil * .28);
      ochre = mix(ochre, sandyPlain * .82, smoothstep(.3, .7, earthMedium) * .38);
      // Muted olive scrubland transition (eastern/south-east)
      float eastward = smoothstep(-80.0, 220.0, p.x);
      vec3 scrubTint = mix(ochre, mix(dryTransition, rockFace * .78, .44), eastward * .52);
      // Fine grain and erosion brightness modulation
      vec3 soilBase = scrubTint * (.88 + earthFine * .24 + (macroSoil - .5) * .19
                                   + (erosion - .5) * .11 - stonePatches * .07);
      // Exposed stone patches: subdued rockFace tone
      vec3 patchStone = mix(rockFace * .74, dryTransition * .81, macroSoil * .62);
      patchStone *= .79 + earthFine * .28 + (erosion - .5) * .14;
      soilBase = mix(soilBase, patchStone, stonePatches * .54);
      // Dry grass/scrubland ground variation — subtle olive over dry earth
      float scrubVar = smoothstep(.41, .79, groundNoise(p * .098 + vec2(17.0, 83.0)));
      vec3 dryScrub = mix(soilBase, mix(dryTransition * .72, leafShade * .58, .31), scrubVar * .34 * eastward);

      // Apply only outside dune/rock regions, with distance-aware fade
      float soilSpan = max(length(dFdx(p * .061)), length(dFdy(p * .061)));
      float soilFade = 1.0 - smoothstep(.31, 1.4, soilSpan);
      diffuseColor.rgb = mix(diffuseColor.rgb, dryScrub, centralSoil * soilFade * .72);
      // Subtle erosion darkening that doesn't depend on closeness (coarser, always visible)
      float erosionDark = smoothstep(.55, .82, erosion) * centralSoil * .13;
      diffuseColor.rgb *= 1.0 - erosionDark;

      float livingGround = smoothstep(.071, .57, coverMask.r)
        * (1.0 - smoothstep(.18, .65, length(vSlope)))
        * (1.0 - smoothstep(.06, .74, vDuneRelief)) * (1.0 - vRim);
      float groundVar = filteredGrain(p * 1.18 + drift * 4.0);
      float canopyBed = smoothstep(.19, .59, coverMask.r * .76 + coverMask.b * .24);
      vec3 dryFloor = mix(dryTransition, rockFace, .26);
      vec3 woodlandFloor = mix(leafShade, leafMidtone, .31 + groundVar * .59);
      woodlandFloor = mix(woodlandFloor, leafHighlight, .22 * coverMask.b * groundVar);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(dryFloor, woodlandFloor, canopyBed),
        livingGround * .84 * (1.0 - rockGrainCover * .91));
      diffuseColor.rgb *= 1.0 - contactStrength * coverMask.g
        * (1.0 - smoothstep(.15, .80, vDuneRelief)) * (1.0 - vRim);
      vec3 wrMask = texture2D(waterRoadsMask, groundUv).rgb;
      float wetBank = wrMask.r * (1.0 - vRim);
      diffuseColor.rgb *= mix(1.0, 0.58, wetBank);

      // --- Task 3: roads as pale-earth tracks, not bright painted lines ---
      float roadMask = wrMask.g * (1.0 - vRim)
        * (1.0 - smoothstep(.18, .44, length(vSlope)))
        * (1.0 - smoothstep(.40, 1.8, vDuneRelief));
      float roadShoulder = smoothstep(.10, .28, roadMask);
      float roadCore = smoothstep(.23, .57, roadMask + (groundVar - .5) * .12);
      // Subdued pale-earth track: mix road tint with the underlying dry soil tone
      vec3 paleEarthRoad = mix(dryTransition, rockFace, .51);         // warm dry earth
      paleEarthRoad = mix(paleEarthRoad, roadTint * .68, .35);        // slight cream bleed
      paleEarthRoad *= .84 + groundVar * .18 + (earthFine - .5) * .11; // grain break-up
      vec3 shoulderTone = mix(dryTransition, rockFace, .42);
      diffuseColor.rgb = mix(diffuseColor.rgb, shoulderTone, roadShoulder * (1.0 - roadCore) * .16);
      diffuseColor.rgb = mix(diffuseColor.rgb, paleEarthRoad, roadCore * (.31 + groundVar * .10));
    `).replace('#include <roughnessmap_fragment>', /* glsl */ `
      #include <roughnessmap_fragment>
      float sandRough = texture2D(sandRoughness, sandUv).r;
      float dryRoughness = clamp(mix(.94 + compact * .035, .89 + .12 * sandRough, loose), .92, 1.0);
      roughnessFactor = mix(roughnessFactor, dryRoughness, cover);
      roughnessFactor = mix(roughnessFactor, 0.54, wrMask.r * (1.0 - vRim) * 0.65);
      ${rockDetail.roughness}
    `).replace('#include <normal_fragment_maps>', /* glsl */ `
      #include <normal_fragment_maps>
      vec3 grains = texture2D(sandNormal, sandUv).xyz * 2.0 - 1.0;
      vec3 gravelN = texture2D(gravelNormal, gravelUv * 1.47).xyz * 2.0 - 1.0;
      vec2 micro = mix(mat2(.89, .46, -.46, .89) * gravelN.xy * .31, grains.xy * .34, loose);
      float microSpan = max(length(dFdx(sandUv)), length(dFdy(sandUv)));
      micro *= 1.0 - smoothstep(.07, .23, microSpan);

      // Warp two prevailing directions, then fade them before they become subpixel.
      const vec2 crosswind = vec2(.932, -.362);
      float bend = groundNoise(flow * vec2(.19, .105) + vec2(28.2, -11.8));
      float phase = flow.x * 9.1 + 3.7 * windSheet + 9.4 * bend;
      float phaseCross = dot(flow, crosswind) * 12.8 - 5.5 * broad + 5.0 * bend;
      float crossMix = smoothstep(.39, .65, broad);
      vec2 ripple = mix(vec2(filteredRipple(phase), 0.0), crosswind * filteredRipple(phaseCross), crossMix);
      float rippleBeds = smoothstep(.31, .74, windSheet * .56 + bend * .30 + deposits * .14);
      float windward = 1.0 - smoothstep(-.16, .19, facing);
      float rippleStrength = .146 * rippleBeds * loose * mix(.36, 1.0, windward) * (1.0 - lee * .92);
      normal = normalize(groundTangent(-vViewPosition, normal, sandUv)
        * vec3((micro + ripple * rippleStrength) * cover, 1.0));
      ${rockDetail.normal}
    `);
  };
  return material;
}
