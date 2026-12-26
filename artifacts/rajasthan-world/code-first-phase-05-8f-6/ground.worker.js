import { terrain as mehrangarh } from '../code-first-phase-05-4d/geometry'
import { terrain as kumbhalgarh } from '../code-first-phase-05-6b/environment'
self.onmessage = ({ data: id }) => {
  const start = performance.now()
  const list = id === 1 ? mehrangarh({}, (x) => x) : [kumbhalgarh({}).mesh]
  const transfer = []
  const meshes = list.map((o) => {
    const g = o.geometry,
      attributes = {}
    for (const [key, a] of Object.entries(g.attributes)) {
      attributes[key] = [a.array, a.itemSize]
      transfer.push(a.array.buffer)
    }
    transfer.push(g.index.array.buffer)
    return {
      attributes,
      index: g.index.array,
      name: o.name,
      receiveShadow: o.receiveShadow,
      castShadow: o.castShadow,
    }
  })
  self.postMessage(
    {
      meshes,
      workerMs: performance.now() - start,
      requests: performance.getEntriesByType('resource').map((e) => e.toJSON()),
    },
    transfer,
  )
}
