import {
  MeshStandardMaterial, RepeatWrapping, ShaderChunk, SRGBColorSpace, TextureLoader,
  type Texture, type WebGLRenderer,
} from 'three';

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

function stone(textures: Texture[], color: number, mean: number, joints: number) {
  const material = new MeshStandardMaterial({
    color, map: textures[0], normalMap: textures[1], roughnessMap: textures[2], roughness: .93,
  });
  material.normalScale.set(.86,.86);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.stoneMean = { value: mean };
    shader.uniforms.jointPower = { value: joints };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStonePosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStonePosition = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    const albedo = ShaderChunk.map_fragment.replace(
      'diffuseColor *= sampledDiffuseColor;',
      `float grain = dot(sampledDiffuseColor.rgb, vec3(.2126,.7152,.0722)) / stoneMean;
       vec2 courses = vMapUv * vec2(5.6, 7.0);
       float bed = abs(fract(courses.y + .5) - .5);
       float head = abs(fract(courses.x + floor(courses.y) * .53 + .5) - .5);
       float line = max(1.0 - smoothstep(.014,.040 + fwidth(courses.y),bed),
                        .44 * (1.0 - smoothstep(.009,.031 + fwidth(courses.x),head)));
       float visible = 1.0 - smoothstep(.19,.80,max(fwidth(courses.x),fwidth(courses.y)));
       float stain = sin(vStonePosition.y * .24 + sin(vStonePosition.x*.09 + vStonePosition.z*.041)*.48);
       float broad = sin(vStonePosition.x*.051 + vStonePosition.z*.026) *
                     sin(vStonePosition.z*.098 + vStonePosition.y*.041);
       diffuseColor.rgb *= clamp(1.0 + (grain - 1.0) * .62,.48,1.47)
                         * (1.0 - line * jointPower * visible)
                         * (1.0 + stain *.075 + broad *.11);`,
    );
    // V5 attempted to replace code hidden in a shader include. Expand the exact chunks before editing them.
    const normal = ShaderChunk.normal_fragment_maps.replace(
      'mapN.xy *= normalScale;',
      'mapN.xy *= normalScale * (0.83 + 0.17 * (1.0 - smoothstep(0.025,0.18,length(fwidth(vNormalMapUv)))));',
    );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStonePosition; uniform float stoneMean; uniform float jointPower;')
      .replace('#include <map_fragment>', albedo)
      .replace('#include <normal_fragment_maps>', normal);
  };
  material.customProgramCacheKey = () => 'mehrangarh-native-masonry';
  return material;
}

export async function makeMaterials(renderer: WebGLRenderer, own: <T extends Resource>(item: T) => T) {
  const [defense, palace, rock] = await Promise.all([
    maps(defenseURLs, renderer, own), maps(palaceURLs, renderer, own), maps(rockURLs, renderer, own),
  ]);
  const simple = (color: number) => own(new MeshStandardMaterial({ color, roughness: .9 }));
  const terrain = own(new MeshStandardMaterial({
    color: 0xffffff, map: rock[0], normalMap: rock[1], roughnessMap: rock[2],
    roughness: 1, vertexColors: true,
  }));
  terrain.normalScale.set(1.12,1.12);
  terrain.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vRockPoint; varying vec3 vRockNormal;';
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${varying}`)
      .replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvRockPoint = transformed; vRockNormal = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${varying}`)
      .replace('#include <map_fragment>', `
        vec3 rockWeight = pow(abs(normalize(vRockNormal)),vec3(5.0));
        rockWeight /= dot(rockWeight,vec3(1.0));
        vec3 rockUV = vRockPoint / 6.0;
        vec3 rockGrain = texture2D(map,rockUV.zy).rgb * rockWeight.x
                      + texture2D(map,rockUV.xz).rgb * rockWeight.y
                      + texture2D(map,rockUV.xy).rgb * rockWeight.z;
        float mineral = dot(rockGrain,vec3(.2126,.7152,.0722));
        float ledges = sin(vRockPoint.y*.68 + vRockPoint.x*.091 - vRockPoint.z*.070
                           + sin(vRockPoint.x*.077 + vRockPoint.z*.140) * 1.8);
        diffuseColor.rgb *= clamp(.78 + (mineral-.29)*2.1,.35,1.27) *
                            (1.0 + ledges * .115 * (1.0-rockWeight.y));
      `)
      .replace('#include <normal_fragment_maps>', `
        vec2 nX = texture2D(normalMap,rockUV.zy).xy*2.0-1.0;
        vec2 nY = texture2D(normalMap,rockUV.xz).xy*2.0-1.0;
        vec2 nZ = texture2D(normalMap,rockUV.xy).xy*2.0-1.0;
        vec3 relief = vec3(0.0,nX.y,nX.x)*rockWeight.x +
                      vec3(nY.x,0.0,nY.y)*rockWeight.y +
                      vec3(nZ.x,nZ.y,0.0)*rockWeight.z;
        normal = normalize(normal + mat3(viewMatrix)*relief*.72);
      `);
  };
  return {
    terrain,
    defense: own(stone(defense, 0xa78367, .219, .13)),
    palace: own(stone(palace, 0xae7855, .158, .085)),
    trim: own(stone(palace, 0xcb9e75, .158, .06)),
    pavement: own(stone(palace, 0x9f8a70, .158, 0)),
    pale: simple(0xc1aa89),
    carving: simple(0xb8865f),
    recess: simple(0x3e2a20),
    tile: simple(0x766757),
    plant: simple(0xffffff),
  };
}

export type Materials = Awaited<ReturnType<typeof makeMaterials>>;
