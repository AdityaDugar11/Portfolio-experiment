import * as T from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import palette from './palette.json';
import atlasUrl from './data/terrain-atlas.webp?url';
import contactUrl from './data/contact-water.webp?url';
import reliefUrl from './data/measured-detail.webp?url';
import skyUrl from '../code-first-phase-04-1/landscape/sky.hdr?url';

type Swatch = keyof typeof palette;
export const color = (swatch: Swatch) => new T.Color(palette[swatch].hex);
export const swatch = (name: Swatch) => palette[name].hex;

const maps = import.meta.glob<string>(
  '../code-first-phase-04-1/{sand,stone,landscape}/*.jpg',
  { eager: true, query: '?url', import: 'default' },
);
const base = '../code-first-phase-04-1/';
const mapPaths = [
  'sand/Diffuse.jpg', 'sand/nor_gl.jpg', 'sand/Rough.jpg',
  'landscape/gravel-Diffuse.jpg', 'landscape/gravel-nor_gl.jpg', 'landscape/gravel-Rough.jpg',
  'stone/Diffuse.jpg', 'stone/nor_gl.jpg', 'stone/Rough.jpg', 'stone/AO.jpg', 'stone/Displacement.jpg',
];

const tangentFrame = `
  mat3 terrainTangent(vec3 eye, vec3 n, vec2 uv) {
    vec3 r = cross(dFdy(eye), n);
    vec3 s = cross(n, dFdx(eye));
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    vec3 t = r * dx.x + s * dy.x;
    vec3 b = r * dx.y + s * dy.y;
    float inv = inversesqrt(max(max(dot(t,t), dot(b,b)), 1e-9));
    return mat3(t*inv, b*inv, n);
  }
`;

export async function loadMaterials(renderer: T.WebGLRenderer, textures: Set<T.Texture>, signal: AbortSignal) {
  const track = <Texture extends T.Texture>(texture: Texture) => {
    if (signal.aborted) {
      texture.dispose();
      signal.throwIfAborted();
    }
    textures.add(texture);
    return texture;
  };
  const loader = new T.TextureLoader();
  const load = async (url: string, albedo = false, tile = false) => {
    const texture = track(await loader.loadAsync(url).catch(() => {
      throw new Error(`Could not load material asset ${url.split('/').at(-1)}. Check the local checkout and refresh.`);
    }));
    if (albedo) texture.colorSpace = T.SRGBColorSpace;
    if (tile) texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture;
  };
  const [atlas, contact, measured, environment, pbr] = await Promise.all([
    load(atlasUrl),
    load(contactUrl),
    load(reliefUrl),
    new RGBELoader().loadAsync(skyUrl).then((texture) => {
      track(texture);
      texture.mapping = T.EquirectangularReflectionMapping;
      return texture;
    }, () => { throw new Error('Could not load the sunset lighting map. Check the local checkout and refresh.'); }),
    Promise.all(mapPaths.map((path) => load(maps[base + path], path.endsWith('Diffuse.jpg'), true))),
  ]);
  const [sandColor, sandNormal, sandRough, gravelColor, gravelNormal, gravelRough,
    rockColor, rockNormal, rockRough, rockAo, rockHeight] = pbr;

  const surface = new T.MeshStandardMaterial({ roughness: .91, envMapIntensity: .57 });
  surface.onBeforeCompile = (shader) => {
    for (const [name, value] of Object.entries({
      atlas, measured, sandColor, sandNormal, sandRough, gravelColor, gravelNormal, gravelRough,
      rockColor, rockNormal, rockRough, rockAo, rockHeight,
      duneCrest: color('duneCrest'), duneLee: color('duneLee'), plain: color('sandyPlain'),
      dry: color('dryTransition'), stoneLit: color('rockFace'), stoneDark: color('rockShade'),
      leafLit: color('leafHighlight'), leafDark: color('leafShade'), roadTint: color('road'),
      rimColor: color('edgeCrown'),
    })) shader.uniforms[name] = { value };
    shader.vertexShader = `
      attribute vec4 terrainWeights;
      attribute float dune;
      attribute float edge;
      varying vec3 terrainPosition;
      varying vec4 weights;
      varying float duneAmount;
      varying float rim;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      terrainPosition = position;
      weights = terrainWeights;
      duneAmount = dune;
      rim = edge;
    `);
    shader.fragmentShader = `
      ${tangentFrame}
      uniform sampler2D atlas, measured;
      uniform sampler2D sandColor, sandNormal, sandRough, gravelColor, gravelNormal, gravelRough;
      uniform sampler2D rockColor, rockNormal, rockRough, rockAo, rockHeight;
      uniform vec3 duneCrest, duneLee, plain, dry, stoneLit, stoneDark, leafLit, leafDark, roadTint, rimColor;
      varying vec3 terrainPosition;
      varying vec4 weights;
      varying float duneAmount;
      varying float rim;

      float hash21(vec2 p) {
        return fract(sin(dot(p, vec2(113.11, 283.97))) * 43758.5453);
      }
      float noise21(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.0 - 2.0*f);
        return mix(mix(hash21(i), hash21(i+vec2(1,0)), f.x),
          mix(hash21(i+vec2(0,1)), hash21(i+vec2(1,1)), f.x), f.y);
      }
      float lum(vec3 rgb) {
        return dot(rgb, vec3(.2126, .7152, .0722));
      }
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 p = terrainPosition.xz;
      vec2 mapUV = vec2((p.x+500.0)/1005.0, (410.0-p.y)/902.5);
      vec3 geography = texture2D(atlas, mapUV).rgb;
      float macro = noise21(p*.053)*.56 + noise21(p*.19)*.30 + noise21(p*.72)*.14;
      vec3 physicalNormal = normalize(cross(dFdx(terrainPosition), dFdy(terrainPosition)));
      float steepness = 1.0 - sqrt(abs(physicalNormal.y));
      float exposed = smoothstep(.033, .34, steepness + (weights.w-.45)*.15)
        * (1.0 - smoothstep(.04, .56, duneAmount));
      float highRock = smoothstep(7.0, 32.0, terrainPosition.y) * .61 * weights.w;
      float rock = clamp(exposed*.97 + highRock, 0.0, 1.0);
      float sand = smoothstep(.21,.91,weights.x+clamp(duneAmount*.7,0.0,.4));
      float green = smoothstep(.21,.72,weights.y*(.58+geography.g*1.51) + (macro-.5)*.50);
      green *= (1.0 - rock*.86) * (1.0 - smoothstep(.05,.43,duneAmount));
      vec2 warp = vec2(noise21(p*.12), noise21(p*.113+71.0));
      vec2 sandUv = p*.24 + warp*.38;
      vec2 gravelUv = mat2(.78, -.63, .63, .78)*p*.22 + warp*.39;
      vec2 rockUv = vec2(p.x*.15+p.y*.081, p.y*.092+terrainPosition.y*.12) + warp*.32;
      float s = lum(texture2D(sandColor, sandUv).rgb);
      float g = lum(texture2D(gravelColor, gravelUv).rgb);
      float r = lum(texture2D(rockColor, rockUv).rgb);
      vec2 fineUV = rockUv * mat2(.81, .59, -.59, .81) * 2.17 + vec2(.13,.43);
      float fineRock = lum(texture2D(rockColor, fineUV).rgb);
      float rHeight = texture2D(rockHeight, rockUv).r;
      float stoneGrain = noise21(vec2(p.x*1.02+p.y*.47,terrainPosition.y*.83+p.y*.33));
      float fracture = noise21(vec2(p.x*1.7+p.y*.98,(terrainPosition.y+p.y*.07)*.24));
      float stratification = noise21(vec2(p.x*.16+p.y*.37,(terrainPosition.y+p.y*.11)*2.10));
      vec3 sandTint = mix(mix(plain, duneLee, .23), duneCrest, smoothstep(.02,.48,duneAmount));
      float looseGrain = lum(texture2D(sandColor, sandUv*2.73+warp*.41).rgb);
      sandTint *= (.66 + .48 * s + .21 * looseGrain + macro*.22 + (geography.r-.5)*.79);
      vec3 dryTint = mix(plain, dry, .44 + macro*.38) * (.61 + .62*g + (geography.r-.5)*.67);
      vec3 leaves = mix(leafDark*.83, leafLit*.88, clamp(macro*.89 + g*.53 + (geography.r-.5)*.34,0.0,1.0));
      vec3 mineral = mix(stoneDark*.43, stoneLit*1.32,
        clamp(r*.73 + stoneGrain*.51 + rHeight*.38 + (geography.r-.5)*.98,0.0,1.0));
      mineral *= .38 + fracture*.41 + stratification*.34 + fineRock*.28;
      vec3 land = mix(mix(dryTint, sandTint, sand), leaves, green*.98);
      land = mix(land, mineral, rock*.93);
      land *= weights.z*.44 + .59;
      land = mix(land, mix(duneLee, rimColor, .64 + macro*.27), rim*.86);
      land = mix(land, roadTint*.80, geography.b*(.22 + .23*macro)*(1.0-rim)*(1.0-steepness*.4));
      diffuseColor.rgb *= land;
    `).replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      roughnessFactor = clamp(mix(mix(texture2D(gravelRough,gravelUv).g,
         texture2D(sandRough,sandUv).g,sand),texture2D(rockRough,rockUv).g,rock)*.34 + .55,.69,.95);
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec3 sandN = texture2D(sandNormal,sandUv).xyz*2.0-1.0;
      vec3 soilN = texture2D(gravelNormal,gravelUv).xyz*2.0-1.0;
      vec3 rockN = texture2D(rockNormal,rockUv).xyz*2.0-1.0;
      vec3 rockMicro = texture2D(rockNormal,fineUV).xyz*2.0-1.0;
      rockN.xy += rockMicro.xy*.43;
      vec3 mapped = mix(mix(soilN,sandN,sand),rockN,rock);
      mapped.xy *= mix(.32,1.05,rock);
      vec2 geologicalDetail = texture2D(measured,mapUV).rg * 2.0 - 1.0;
      mapped.xy += (vec2(fracture, stratification)-.5) * rock*.32;
      mapped.xy += geologicalDetail * mix(.12,.65,rock) * (1.0-smoothstep(.09,.65,duneAmount));
      normal = normalize(terrainTangent(-vViewPosition,normal,rockUv) * mapped);
    `).replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      float atlasAO = mix(1.0,texture2D(rockAo,rockUv).r,rock*.55);
      reflectedLight.indirectDiffuse *= atlasAO * (.68 + weights.z*.32);
    `);
  };

  const cutaway = new T.MeshStandardMaterial({
    map: rockColor, normalMap: rockNormal, normalScale: new T.Vector2(1.08, .92),
    roughnessMap: rockRough, roughness: .96, aoMap: rockAo, aoMapIntensity: .65,
    vertexColors: true, envMapIntensity: .48,
  });
  cutaway.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 earthPoint;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      earthPoint = position;
    `);
    shader.fragmentShader = `
      varying vec3 earthPoint;
      float earthHash(vec2 p) { return fract(sin(dot(p,vec2(171.33,71.83)))*43758.5453); }
      float earthNoise(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.0-2.0*f);
        return mix(mix(earthHash(i),earthHash(i+vec2(1,0)),f.x),
          mix(earthHash(i+vec2(0,1)),earthHash(i+vec2(1,1)),f.x),f.y);
      }
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float along = earthPoint.x*.58 + earthPoint.z*.76;
      float level = earthPoint.y + 2.9*sin(earthPoint.x*.18+earthPoint.z*.11)
        + 1.4*earthNoise(earthPoint.xz*.32);
      float bed = earthNoise(vec2(along*.20,level*.72));
      float broken = earthNoise(vec2(along*.86,earthPoint.y*.81));
      float grit = earthNoise(vec2(along*3.1,earthPoint.y*2.57));
      diffuseColor.rgb *= .86 + bed*.65 + broken*.49 + grit*.49;
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec2 fracture = vec2(broken,bed) - .5;
      normal = normalize(normal + tbn*vec3(fracture*.26,0.0));
    `);
  };

  const water = new T.MeshPhysicalMaterial({
    roughness: .28, metalness: .05, clearcoat: .48, clearcoatRoughness: .22,
    envMapIntensity: 1.22,
  });
  water.onBeforeCompile = (shader) => {
    shader.uniforms.depthAtlas = { value: contact };
    shader.uniforms.deep = { value: color('deepWater').multiplyScalar(.57) };
    shader.uniforms.shallows = { value: color('shallowWater').multiplyScalar(.91) };
    shader.uniforms.shore = { value: color('dryTransition').multiplyScalar(.66) };
    shader.vertexShader = 'varying vec2 waterXZ;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      waterXZ = position.xz;
    `);
    shader.fragmentShader = `
      ${tangentFrame}
      varying vec2 waterXZ;
      uniform sampler2D depthAtlas;
      uniform vec3 deep, shallows, shore;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 wuv = vec2((waterXZ.x+500.0)/1005.0, (410.0-waterXZ.y)/902.5);
      vec3 bathymetry = texture2D(depthAtlas,wuv).rgb;
      float pattern = sin(waterXZ.x*.91 + sin(waterXZ.y*.72))*sin(waterXZ.y*1.71);
      vec3 waterColor = mix(shore, mix(shallows, deep, smoothstep(.03,.73,bathymetry.g)),
                            smoothstep(.17,.88,bathymetry.b));
      diffuseColor.rgb *= waterColor * (.96 + pattern*.057);
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec2 p = waterXZ;
      vec2 ripple = vec2(sin(p.x*4.3 + p.y*6.17) + .45*sin(p.x*2.2 - p.y*5.3),
                        sin(p.y*4.7 - p.x*3.41) + .44*sin(p.y*8.1 + p.x*2.4));
      normal = normalize(terrainTangent(-vViewPosition,normal,p) * vec3(ripple*.073,1.0));
    `);
  };

  const ground = new T.MeshBasicMaterial({ toneMapped: false });
  ground.onBeforeCompile = (shader) => {
    shader.uniforms.contactAtlas = { value: contact };
    shader.uniforms.cocoa = { value: color('backdrop') };
    shader.uniforms.umber = { value: color('backdropShade') };
    shader.uniforms.glow = { value: color('backdropLight') };
    shader.uniforms.shade = { value: color('contactShade') };
    shader.vertexShader = 'varying vec2 groundXZ;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      groundXZ = (modelMatrix*vec4(position,1.0)).xz;
    `);
    shader.fragmentShader = `
      varying vec2 groundXZ;
      uniform sampler2D contactAtlas;
      uniform vec3 cocoa, umber, glow, shade;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 uv = vec2((groundXZ.x+500.0)/1005.0, (410.0-groundXZ.y)/902.5);
      float contactShade = texture2D(contactAtlas,clamp(uv,0.0,1.0)).r;
      float key = exp(-dot((groundXZ-vec2(-180.0,150.0))*.0014,
                          (groundXZ-vec2(-180.0,150.0))*.0014));
      vec3 surface = mix(mix(umber,cocoa,.47),glow,key);
      float grain = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
      diffuseColor.rgb *= mix(surface, shade*.36, contactShade*.91)*(.982+grain*.036);
    `);
  };
  return { surface, cutaway, water, ground, environment };
}
