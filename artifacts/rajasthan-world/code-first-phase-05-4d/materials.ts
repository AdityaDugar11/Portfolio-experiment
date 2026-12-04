import {
  MeshStandardMaterial, RepeatWrapping, ShaderChunk, SRGBColorSpace, TextureLoader, Vector3,
  type Texture, type WebGLRenderer,
} from 'three';

const woodURL = new URL('../research/junagarh/materials/fine_grained_wood/Diffuse.jpg', import.meta.url).href;
const defenseURLs = [
  new URL('./maps/sandstone-color.jpg', import.meta.url).href,
  new URL('./maps/sandstone-normal.jpg', import.meta.url).href,
  new URL('./maps/sandstone-roughness.jpg', import.meta.url).href,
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

function stone(textures: Texture[], color: number, mean: Vector3, norm: number) {
  const material = new MeshStandardMaterial({
    color, map: textures[0], normalMap: textures[1], roughnessMap: textures[2], roughness: .95,
  });
  material.normalScale.setScalar(norm);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.stoneMean = { value: mean };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 stoneMean;')
      .replace('#include <map_fragment>', ShaderChunk.map_fragment.replace(
        'diffuseColor *= sampledDiffuseColor;',
        'diffuseColor.rgb *= mix(vec3(1.0), clamp(sampledDiffuseColor.rgb / stoneMean,vec3(.28),vec3(1.99)),.73);'));
  };
  material.customProgramCacheKey = () => 'mehrangarh-carved-stone-v1';
  return material;
}

function masonry(textures: Texture[], color: number, damp: number) {
  const material = new MeshStandardMaterial({
    color,map:textures[0],normalMap:textures[1],roughnessMap:textures[2],roughness:1,
  });
  material.normalScale.set(.76,.76);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.damp = {value:damp};
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vFortStone;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvFortStone=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vFortStone;
        uniform float damp;
        ${strata}`)
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        float deposit=siteNoise(vFortStone*vec3(.154,.103,.154));
        float runs=siteNoise(vFortStone*vec3(.22,.048,.22));
        float darkScale = mix(.73,1.09,deposit) - damp*smoothstep(.50,.81,runs);
        diffuseColor.rgb *= darkScale;
      `);
  };
  material.customProgramCacheKey = () => 'mehrangarh-baked-ashlar-v1';
  return material;
}

export async function makeMaterials(renderer: WebGLRenderer, own: <T extends Resource>(item: T) => T) {
  const [defense, palace, rock, [wood]] = await Promise.all([
    maps(defenseURLs, renderer, own), maps(palaceURLs, renderer, own), maps(rockURLs, renderer, own), maps([woodURL],renderer,own),
  ]);
  for (const map of defense) map.repeat.set(4/10.4,4/5.6);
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
        float ledges = vRockPoint.y*.39 + vRockPoint.x*.102 - vRockPoint.z*.066
                     + siteNoise(vRockPoint*.06) * 1.15;
        float seam = abs(fract(ledges+.5)-.5);
        float bank = (1.0-smoothstep(.025,.18,seam))*(1.0-rockWeight.y)
                    * smoothstep(.26,.71,siteNoise(vRockPoint*vec3(.07,.18,.07)));
        float broad = siteNoise(vRockPoint*vec3(.10,.13,.10));
        float dark = .77 + .47 * broad - .22 * bank;
        diffuseColor.rgb *= clamp(rockGrain/rockMean,vec3(.26),vec3(2.15))*dark;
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
        normal = normalize(normal + mat3(viewMatrix)*relief*1.14);
      `);
  };
  return {
    terrain,
    defense: own(masonry(defense,0xffffff,.21)),
    palace: own(stone(palace,0xaf7c56,palaceMean,.83)),
    trim: own(stone(palace,0xd8a879,palaceMean,.73)),
    weathered: own(masonry(defense,0xc1a69c,.29)),
    timber: own(new MeshStandardMaterial({color:0x6f5546,map:wood,roughness:.89})),
    iron: own(new MeshStandardMaterial({color:0x3c312b,roughness:.68,metalness:.28})),
    pavement: own(stone(palace,0x9d8a73,palaceMean,.69)),
    pale: own(stone(palace,0xd3b38b,palaceMean,.64)),
    carving: own(stone(palace,0xba875b,palaceMean,.75)),
    recess: simple(0x35291f),
    tile: own(stone(palace,0x867462,palaceMean,.89)),
    plant: simple(0xffffff),
  };
}

export type Materials = Awaited<ReturnType<typeof makeMaterials>>;
