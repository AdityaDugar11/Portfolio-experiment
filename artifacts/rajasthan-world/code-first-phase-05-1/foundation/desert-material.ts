import * as T from 'three';
import sandNormalUrl from '../../code-first-phase-04-1/sand/nor_gl.jpg?url';
import sandRoughnessUrl from '../../code-first-phase-04-1/sand/Rough.jpg?url';
import gravelAlbedoUrl from '../../code-first-phase-04-1/landscape/gravel-Diffuse.jpg?url';
import gravelNormalUrl from '../../code-first-phase-04-1/landscape/gravel-nor_gl.jpg?url';
import { loadTerrainTexture, swatch } from './terrain';

export async function createTerrainMaterial(signal: AbortSignal, resources: Set<{ dispose(): void }>) {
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

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .97 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = /* glsl */ `
      attribute float duneAmount, rimAmount;
      varying float vDuneRelief, vRim;
      varying vec2 vEastSouth;
      varying vec2 vSlope;
    ` + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */ `
      #include <begin_vertex>
      vEastSouth = position.xz;
      vDuneRelief = duneAmount;
      vRim = rimAmount;
      vSlope = normal.xz;
    `);

    shader.fragmentShader = /* glsl */ `
      uniform sampler2D sandNormal, sandRoughness, gravelAlbedo, gravelNormal;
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
      float broad = groundNoise(p * .053);
      float patches = groundNoise(p * .19 + vec2(38.1, 20.7));
      float erosion = groundNoise(p * .63 + vec2(-1.5, 8.2));
      float dust = smoothstep(.18, .78, broad * .57 + patches * .32 + erosion * .11);
      float duneBody = smoothstep(.12, 2.35, vDuneRelief);
      float western = (1.0 - smoothstep(-390.0, -227.0, p.x + p.y * .12 + (broad - .5) * 45.0));
      float cover = max(western, duneBody * .98) * (1.0 - vRim);
      float loose = mix(.23 + dust * .46, .98, duneBody);
      float lee = smoothstep(.09, .58, dot(vSlope, wind)) * duneBody;
      float crown = smoothstep(2.4, 6.5, vDuneRelief) * (1.0 - lee);

      vec2 drift = vec2(broad, groundNoise(p * .10 + vec2(-66.2, 73.6)));
      vec2 sandUv = windSpace * .56 + drift * .53;
      vec2 gravelUv = windSpace * .69 + drift * .39;
      vec3 gravel = texture2D(gravelAlbedo, gravelUv).rgb;
      float pebbles = dot(gravel, vec3(.2126, .7152, .0722));
      vec3 flats = mix(mix(sandyPlain, rockFace, .57), mix(sandyPlain, edgeCrown, .35), dust);
      flats *= .80 + .69 * pebbles + erosion * .19;

      vec3 sunnySand = mix(sandyPlain, duneCrest, .33);
      sunnySand = mix(sunnySand, edgeCrown, .22 + crown * .41);
      vec3 slipSand = mix(duneLee, cutStratum, .23);
      vec3 dunes = mix(sunnySand, slipSand, lee * .68);
      dunes *= .90 + dust * .14 + erosion * .055;
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(flats, dunes, duneBody), cover);
    `).replace('#include <roughnessmap_fragment>', /* glsl */ `
      #include <roughnessmap_fragment>
      float sandRough = texture2D(sandRoughness, sandUv).r;
      roughnessFactor = mix(roughnessFactor, mix(.96, .77 + .21 * sandRough, loose), cover);
    `).replace('#include <normal_fragment_maps>', /* glsl */ `
      #include <normal_fragment_maps>
      vec3 grains = texture2D(sandNormal, sandUv).xyz * 2.0 - 1.0;
      vec3 gravelN = texture2D(gravelNormal, gravelUv).xyz * 2.0 - 1.0;
      float phase = windSpace.x * 11.4 + 3.4 * sin(windSpace.y * .38 + broad * 3.1)
        + 1.7 * sin(windSpace.x * .32 - windSpace.y * .63);
      // Filter the small ripples before they cross the pixel scale in the overview.
      float secondary = phase * 1.43 + sin(windSpace.y * 1.1) * 2.3;
      float ripple = cos(phase) * (1.0 - smoothstep(.7, 2.7, fwidth(phase)))
        + .32 * cos(secondary) * (1.0 - smoothstep(.7, 2.7, fwidth(secondary)));
      float ripplePatch = groundNoise(p * .29 + drift * 1.25);
      float driftStrength = (.018 + smoothstep(.34, .73, ripplePatch * .62 + patches * .38) * .15)
        * loose * (1.0 - .74 * lee);
      vec2 micro = mix(gravelN.xy * .26, grains.xy * .29, loose);
      micro.x += ripple * driftStrength;
      normal = normalize(groundTangent(-vViewPosition, normal, sandUv) * vec3(micro * cover, 1.0));
    `);
  };
  return material;
}
