import {
  MeshStandardMaterial, RepeatWrapping, ShaderChunk, SRGBColorSpace, TextureLoader, Vector3,
  type Texture, type WebGLRenderer,
} from 'three';

const woodURL = new URL('../research/junagarh/materials/fine_grained_wood/Diffuse.jpg', import.meta.url).href;
const repairURL = new URL('../research/junagarh/materials/sandstone_blocks_04/Diffuse.jpg', import.meta.url).href;
const defenseURLs = [
  new URL('../research/junagarh/materials/red_sandstone_wall/Diffuse.jpg', import.meta.url).href,
  new URL('../research/junagarh/materials/red_sandstone_wall/nor_gl.jpg', import.meta.url).href,
  new URL('../research/junagarh/materials/red_sandstone_wall/Rough.jpg', import.meta.url).href,
];
const palaceURLs = [
  new URL('../research/junagarh/materials/old_sandstone_02/Diffuse.jpg', import.meta.url).href,
  new URL('../research/junagarh/materials/old_sandstone_02/nor_gl.jpg', import.meta.url).href,
  new URL('../research/junagarh/materials/old_sandstone_02/Rough.jpg', import.meta.url).href,
];
const rockURLs = [
  new URL('../code-first-phase-04-1/stone/Diffuse.jpg', import.meta.url).href,
  new URL('../code-first-phase-04-1/stone/nor_gl.jpg', import.meta.url).href,
  new URL('../code-first-phase-04-1/stone/Rough.jpg', import.meta.url).href,
];

export type Resource = { dispose(): void };

async function maps(urls: string[], renderer: WebGLRenderer, own: <T extends Resource>(item: T) => T) {
  const loader = new TextureLoader();
  const tasks = urls.map(async (url, index) => {
    const texture = own(await loader.loadAsync(url));
    if (index === 0) texture.colorSpace = SRGBColorSpace;
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture;
  });
  const results = await Promise.allSettled(tasks);
  return results.map((result) => {
    if (result.status === 'rejected') throw result.reason;
    return result.value;
  });
}

const rockMean = new Vector3(.3968,.2761,.1449);
const defenseMean = new Vector3(.2707,.2104,.1525);
const palaceMean = new Vector3(.2509,.1408,.0496);

// Smooth world-space modulation is shared across joined slabs and changes independently of the scan repeat.
const strata = `
float siteHash(vec3 p) {
  p = fract(p * vec3(.1031,.1099,.0973));
  p += dot(p,p.zyx + 31.32);
  return fract((p.x+p.y)*p.z);
}
float siteNoise(vec3 p) {
  vec3 a=floor(p), f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(mix(mix(siteHash(a),siteHash(a+vec3(1,0,0)),f.x),
                 mix(siteHash(a+vec3(0,1,0)),siteHash(a+vec3(1,1,0)),f.x),f.y),
             mix(mix(siteHash(a+vec3(0,0,1)),siteHash(a+vec3(1,0,1)),f.x),
                 mix(siteHash(a+vec3(0,1,1)),siteHash(a+vec3(1,1,1)),f.x),f.y),f.z);
}`;

function stone(textures: Texture[], color: number, mean: Vector3, weathering: number, norm: number, repairMap?: Texture) {
  const material = new MeshStandardMaterial({
    color, map: textures[0], normalMap: textures[1], roughnessMap: textures[2], roughness: .97,
  });
  material.normalScale.set(norm,norm);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.stoneMean = { value: mean };
    shader.uniforms.weathering = { value: weathering };
    if (repairMap) shader.uniforms.repairMap = { value: repairMap };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStonePosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStonePosition = (modelMatrix * vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vStonePosition; uniform vec3 stoneMean; uniform float weathering;
        ${repairMap ? 'uniform sampler2D repairMap;' : ''}
        ${strata}`)
      .replace('#include <map_fragment>', `
        vec3 p = vStonePosition;
        float weather = siteNoise(p*vec3(.135,.045,.135));
        float repair = siteNoise(p*vec3(.19,.45,.19));
        float bedWear = siteNoise(vec3(p.x*.027,p.y*.88,p.z*.027));
        float run = smoothstep(.48,.83,siteNoise(p*vec3(.34,.046,.34))) *
                    smoothstep(.34,.73,siteNoise(p*vec3(.07,.14,.07)));
        vec2 shift=vec2(.35*(siteNoise(p*vec3(.054,.12,.054))-.5),0.0);
        vec2 stoneUV=vMapUv+shift;
        vec3 sourceRGB=texture2D(map,stoneUV).rgb;
        vec3 response=clamp(sourceRGB / stoneMean,vec3(.23),vec3(2.2));
        float bedding = p.y*2.65 + siteNoise(p*.06)*.33;
        float line = abs(fract(bedding + .5)-.5);
        float seam = (1.0-smoothstep(.014,.046,line)) *
          (1.0-smoothstep(.17,.70,fwidth(bedding))) * smoothstep(.30,.63,repair);
        float weatheredBeds = siteNoise(vec3(p.x*.105,p.y*1.35,p.z*.105));
        float age = .40*(weather-.48) + .32*(bedWear-.50) - .60*run - .20*seam;
        age += ${repairMap ? '(.15*(weatheredBeds-.38) - .27*smoothstep(.57,.82,weatheredBeds)*weather)' : '0.0'};
        vec3 responseRGB=mix(vec3(1.0),response,.86);
        ${repairMap ? `
          vec3 alternate = texture2D(repairMap,stoneUV*.61 + vec2(.33,.27)).rgb /
                           vec3(.5631,.3788,.2183);
          responseRGB *= mix(vec3(1.0),clamp(alternate,vec3(.42),vec3(1.8)),.31);
        ` : ''}
        diffuseColor.rgb *= responseRGB * (1.0+age*weathering);
      `)
      .replace('#include <roughnessmap_fragment>', ShaderChunk.roughnessmap_fragment.replace(
        'vRoughnessMapUv );', 'vRoughnessMapUv + shift );'))
      .replace('#include <normal_fragment_maps>', ShaderChunk.normal_fragment_maps.replace(
        'vNormalMapUv ).xyz', '(vNormalMapUv + shift) ).xyz'));
  };
  material.customProgramCacheKey = () => repairMap ? 'mehrangarh-repair-stone' : 'mehrangarh-rgb-weathered-stone';
  return material;
}

export async function makeMaterials(renderer: WebGLRenderer, own: <T extends Resource>(item: T) => T) {
  const [defense, palace, rock, [repair], [wood]] = await Promise.all([
    maps(defenseURLs, renderer, own), maps(palaceURLs, renderer, own), maps(rockURLs, renderer, own), maps([repairURL],renderer,own), maps([woodURL],renderer,own),
  ]);
  const simple = (color: number) => own(new MeshStandardMaterial({ color, roughness: .9 }));
  const terrain = own(new MeshStandardMaterial({
    color: 0xffffff, map: rock[0], normalMap: rock[1], roughnessMap: rock[2],
    roughness: 1, vertexColors: true,
  }));

  terrain.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vRockPoint; varying vec3 vRockNormal;';
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${varying}`)
      .replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvRockPoint = transformed; vRockNormal = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${varying}
        const vec3 rockMean=vec3(${rockMean.toArray().join(',')}); ${strata}`)
      .replace('#include <map_fragment>', `
        vec3 rockWeight = pow(abs(normalize(vRockNormal)),vec3(4.0));
        rockWeight /= dot(rockWeight,vec3(1.0));
        vec3 rockUV = vRockPoint / 4.7;
        vec3 rockGrain = texture2D(map,rockUV.zy).rgb * rockWeight.x
                      + texture2D(map,rockUV.xz).rgb * rockWeight.y
                      + texture2D(map,rockUV.xy).rgb * rockWeight.z;
        float ledges = vRockPoint.y*.49 + vRockPoint.x*.087 - vRockPoint.z*.057
                     + siteNoise(vRockPoint*.06) * 1.15;
        float seam = abs(fract(ledges+.5)-.5);
        float bank = (1.0-smoothstep(.025,.18,seam))*(1.0-rockWeight.y)
                    * smoothstep(.26,.71,siteNoise(vRockPoint*vec3(.07,.18,.07)));
        float broad = siteNoise(vRockPoint*vec3(.10,.13,.10));
        float dark = .83 + .41 * broad - .24 * bank;
        diffuseColor.rgb *= clamp(rockGrain/rockMean,vec3(.31),vec3(2.05))*dark;
      `)
      .replace('#include <roughnessmap_fragment>', `
        float roughnessFactor = roughness *
          (texture2D(roughnessMap,rockUV.zy).g*rockWeight.x
         + texture2D(roughnessMap,rockUV.xz).g*rockWeight.y
         + texture2D(roughnessMap,rockUV.xy).g*rockWeight.z);
      `)
      .replace('#include <normal_fragment_maps>', `
        vec2 nX = texture2D(normalMap,rockUV.zy).xy*2.0-1.0;
        vec2 nY = texture2D(normalMap,rockUV.xz).xy*2.0-1.0;
        vec2 nZ = texture2D(normalMap,rockUV.xy).xy*2.0-1.0;
        vec3 relief = vec3(0.0,nX.y,nX.x)*rockWeight.x +
                      vec3(nY.x,0.0,nY.y)*rockWeight.y +
                      vec3(nZ.x,nZ.y,0.0)*rockWeight.z;
        normal = normalize(normal + mat3(viewMatrix)*relief*.90);
      `);
  };
  return {
    terrain,
    defense: own(stone(defense, 0xa17359, defenseMean, .98, .97, repair)),
    palace: own(stone(palace, 0xbe9368, palaceMean, .56, .78)),
    trim: own(stone(palace, 0xd1a572, palaceMean, .43, .75)),
    weathered: own(stone(defense, 0x795142, defenseMean, 1.12, 1.00, repair)),
    timber: own(new MeshStandardMaterial({color:0x6f5546,map:wood,roughness:.89})),
    iron: own(new MeshStandardMaterial({color:0x3c312b,roughness:.68,metalness:.28})),
    pavement: own(stone(palace, 0x938375, palaceMean, .61, .74)),
    pale: simple(0xcab892),
    carving: simple(0xa67d56),
    recess: simple(0x35291f),
    tile: simple(0x766757),
    plant: simple(0xffffff),
  };
}

export type Materials = Awaited<ReturnType<typeof makeMaterials>>;
