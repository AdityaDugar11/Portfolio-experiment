import * as T from 'three'
// Offline only. Cluster coincident vertices in native space, including instances.
export function derive(rig, id, lod) {
  const step = [0.36, 3, 4, 2.5][id] * (lod === 1 ? 0.21 : 1)
  const samples = [],
    points = [],
    faces = [],
    colors = [],
    ids = new Map(),
    seen = new Set()
  const v = new T.Vector3(),
    mat = new T.Matrix4(),
    tr = new T.Matrix4()
  function batch(root, land) {
    root.updateWorldMatrix(true, true)
    const grid = land ? step * (lod === 1 ? 6 : 3) : step
    root.traverseVisible((o) => {
      if (!o.isMesh) return
      const g = o.geometry,
        p = g.attributes.position,
        ix = g.index
      const tint = new T.Color(
        land
          ? [0xd2b587, 0x986d51, 0x797343, 0x928360][id]
          : [0xdc9065, 0xbb7651, 0xb29b80, 0xe5bc86][id],
      )
      if (!land && o.material.color) tint.lerp(o.material.color, 0.21)
      const color = tint.getHex(T.LinearSRGBColorSpace)
      function index(j) {
        v.fromBufferAttribute(p, ix ? ix.getX(j) : j).applyMatrix4(mat)
        const x = Math.round(v.x / grid),
          y = Math.round(v.y / grid),
          z = Math.round(v.z / grid)
        const key = [land, x, land ? 0 : y, z, color].join()
        if (!ids.has(key)) {
          ids.set(key, points.length / 3)
          samples.push(0)
          points.push(0, 0, 0)
          colors.push(color)
        }
        const k = ids.get(key),
          n = ++samples[k]
        points[3 * k] += (v.x - points[3 * k]) / n
        points[3 * k + 1] += (v.y - points[3 * k + 1]) / n
        points[3 * k + 2] += (v.z - points[3 * k + 2]) / n
        return k
      }
      for (let n = 0; n < (o.isInstancedMesh ? o.count : 1); n++) {
        mat.copy(o.matrixWorld)
        if (o.isInstancedMesh) {
          o.getMatrixAt(n, tr)
          mat.multiply(tr)
        }
        for (let j = 0; j < (ix || p).count; j += 3) {
          const a = index(j),
            b = index(j + 1),
            c = index(j + 2)
          if (a === b || b === c || a === c) continue
          const key = [a, b, c].sort((i, j) => i - j).join()
          if (!seen.has(key)) {
            faces.push(a, b, c)
            seen.add(key)
          }
        }
      }
    })
  }
  batch(rig.architecture, false)
  const architecture = faces.length / 3
  batch(rig.ground, true)
  const count = colors.length,
    buf = new ArrayBuffer(4 * (1 + 4 * count + faces.length)),
    u = new Uint32Array(buf)
  u[0] = count
  new Float32Array(buf, 4, 3 * count).set(points)
  u.set(colors, 1 + 3 * count)
  u.set(faces, 1 + 4 * count)
  let s = '',
    bytes = new Uint8Array(buf)
  for (let i = 0; i < bytes.length; i += 16384)
    s += String.fromCharCode(...bytes.subarray(i, i + 16384))
  return { data: btoa(s), count, architecture, triangles: faces.length / 3, step }
}
