import * as T from 'three';

const scans = import.meta.glob<string>(
  ['../research/junagarh/materials/*/*.jpg', '../code-first-phase-04-1/stone/*.jpg'],
  { eager: true, import: 'default', query: '?url' },
);

export async function loadPalette(renderer: T.WebGLRenderer) {
  const loader = new T.TextureLoader();
  const textures = new Set<T.Texture>();
  async function scan(folder: string, channel: string, color = false) {
    const file = Object.keys(scans).find((name) => name.endsWith('/' + folder + '/' + channel + '.jpg'));
    if (!file) throw new Error('Missing scan ' + folder + '/' + channel);
    const map = await loader.loadAsync(scans[file]);
    textures.add(map);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (color) map.colorSpace = T.SRGBColorSpace;
    return map;
  }

  try {
    const names = ['stone', 'old_sandstone_02', 'red_sandstone_wall', 'fine_grained_wood', 'rusty_metal', 'dry_ground_01'];
    const requests = await Promise.allSettled([
      ...names.flatMap((name) => [scan(name, 'Diffuse', true), scan(name, 'nor_gl'), scan(name, 'Rough')]),
      scan('stone', 'AO'), scan('stone', 'Displacement'),
    ]);
    const loaded = requests.map((result) => {
      if (result.status === 'rejected') throw result.reason;
      return result.value;
    });
    const maps = names.map((_, i) => ({
      map: loaded[i * 3], normalMap: loaded[i * 3 + 1], roughnessMap: loaded[i * 3 + 2],
    }));
    const [aoMap, relief] = loaded.slice(-2);

    function surface(color: string, roughness: number, source?: number, strength = .6, lift = 0) {
      const material = new T.MeshStandardMaterial({
        color, roughness, vertexColors: true, ...maps[source ?? -1],
        normalScale: new T.Vector2(strength, strength),
        ...(source === 0 ? { aoMap, aoMapIntensity: .5, bumpMap: relief, bumpScale: .021 } : {}),
      });
      if (source !== undefined && source !== 3 && source !== 4) {
        material.customProgramCacheKey = () => 'weathering-' + lift.toFixed(2);
        material.onBeforeCompile = (shader) => {
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 stonePoint;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nstonePoint = (modelMatrix * vec4(position, 1.0)).xyz;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>
              varying vec3 stonePoint;
              float patinaHash(vec3 p) { return fract(sin(dot(p,vec3(19.31,63.51,83.12)))*4375.81); }
              float patina(vec3 p) {
                vec3 a=floor(p), b=fract(p); b=b*b*(3.0-2.0*b);
                return mix(mix(mix(patinaHash(a),patinaHash(a+vec3(1,0,0)),b.x),
                  mix(patinaHash(a+vec3(0,1,0)),patinaHash(a+vec3(1,1,0)),b.x),b.y),
                  mix(mix(patinaHash(a+vec3(0,0,1)),patinaHash(a+vec3(1,0,1)),b.x),
                  mix(patinaHash(a+vec3(0,1,1)),patinaHash(a+vec3(1,1,1)),b.x),b.y),b.z);
              }`)
            .replace('#include <map_fragment>', `
              vec4 pigment = texture2D(map, vMapUv);
              vec3 p = stonePoint;
              float runoff = smoothstep(.57,.83,patina(p*vec3(3.7,.43,2.95))*.58 + patina(p*6.8)*.42);
              float splash = (1.0-smoothstep(.03,1.62,p.y)) * patina(p*4.3);
              float grain = patina(p*.86)*.12 + patina(p*7.0)*.11;
              diffuseColor.rgb *= mix(pigment.rgb,vec3(1.0),${lift.toFixed(2)})
                * (0.88 + grain) * mix(vec3(1.0),vec3(.48,.40,.31),runoff*.47+splash*.34);
            `);
        };
      }
      return material;
    }

    const palette = {
      rampart: surface('#b07158', 1, 0, .69, .45),
      rampartDark: surface('#a26146', 1, 1, .58, .52),
      dressed: surface('#bb8b64', 1, 0, .56, .49),
      detailRed: surface('#a46854', 1, 0, .62, .57),
      pale: surface('#d6c6a4', 1, 0, .59, .64),
      recess: surface('#b29b7a', 1, 0, .57, .59),
      vault: surface('#655847', 1, 0, .50, .54),
      mortar: surface('#95775c', 1, 1, .42, .53),
      paving: surface('#817e72', 1, 2, .58, .35),
      asphalt: surface('#6a665f', 1, 5, .2, .78),
      wood: surface('#6e4332', .89, 3, .55),
      iron: surface('#665746', .87, 4, .57),
      shadow: surface('#33291e', 1),
      shutter: surface('#4c5143', 1),
      elephant: surface('#3e4241', .87, 0, .24, .81),
      cloth: surface('#a8786e', 1, 0, .13, .91),
      ivory: surface('#dfcca8', .88, 0, .12, .96),
      rider: surface('#c6bda9', .92, 0, .14, .93),
      head: surface('#b28157', .94),
      foliage: surface('#60694a', .96),
      canopy: surface('#39524d', .94),
      lime: surface('#e1d1ac', .93, 0, .29, .85),
      flag: surface('#d6a062', .84),
    };
    palette.iron.metalness = .42;
    palette.canopy.side = T.DoubleSide;
    return { palette, textures };
  } catch (error) {
    textures.forEach((texture) => texture.dispose());
    throw error;
  }
}

export type Palette = Awaited<ReturnType<typeof loadPalette>>['palette'];
