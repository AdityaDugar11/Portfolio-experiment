import * as T from 'three'
import manifest from './evidence/models.json'
export const views = manifest.filter((x) => x.lod === 2).map((x) => x.view)
export const scales = [1, 0.115, 0.095, 0.14]
export async function mesh(id, lod, signal) {
  const response = await fetch('/lod/' + id + '-' + lod + '.bin', { signal, priority: 'high' })
  if (!response.ok) throw Error('Missing derivative ' + id)
  const buffer = await response.arrayBuffer(),
    start = performance.now()
  const n = new Uint32Array(buffer)[0],
    g = new T.BufferGeometry(),
    colors = new Uint8Array(n * 3)
  const raw = new Uint32Array(buffer, 4 + n * 12, n)
  raw.forEach((c, i) => {
    colors[i * 3] = c >> 16
    colors[i * 3 + 1] = c >> 8
    colors[i * 3 + 2] = c
  })
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(buffer, 4, 3 * n), 3))
  g.setAttribute('color', new T.BufferAttribute(colors, 3, true))
  g.setIndex(new T.BufferAttribute(new Uint32Array(buffer, 4 + 16 * n), 1))
  g.computeVertexNormals()
  const m = new T.MeshStandardMaterial({ flatShading: false, vertexColors: true, roughness: 0.92 })
  // Limit local relief to a cartographic footprint on the frozen terrain.
  const site = new T.Vector3(...views[id][1])
  const radius = [31, 340, 365, 280][id]
  const limit = { value: radius }
  m.onBeforeCompile = (s) => {
    s.uniforms.radius = limit
    s.uniforms.center = { value: site }
    s.vertexShader =
      'varying vec3 localPoint;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n localPoint=position;',
      )
    s.fragmentShader =
      'varying vec3 localPoint;uniform vec3 center;uniform float radius;\n' +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\n if(distance(localPoint.xz,center.xz)>radius)discard;',
      )
  }
  const o = new T.Mesh(g, m)
  o.userData = { limit, radius, parse: performance.now() - start }
  return o
}
