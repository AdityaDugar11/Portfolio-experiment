import * as T from 'three'
import { release } from './metrics'
export async function local(id, r, signal, marks, landscape) {
  const resources = new Set()
  try {
    if (id === 3) {
      const { amber } = await import('../code-first-phase-05-8f-4/preview')
      const a = await amber(r, signal, marks, landscape)
      a.eye = a.camera.position.toArray()
      a.target = a.controls.target.toArray()
      a.fov = a.camera.fov
      return a
    }
    const { build } = await import('./forts')
    const a = await build(id, r, signal, resources, marks, landscape)
    if (id === 2) {
      a.sun.position.set(247, 399, 559)
      a.sun.intensity = 3.38
      a.sun.color.set(0xffe2b0)
      a.scene.children.find((o) => o.isHemisphereLight).intensity = 1.38
    }
    a.camera = new T.PerspectiveCamera(a.fov, 1, id === 0 ? 0.055 : 0.25, id === 0 ? 1800 : 15000)
    a.sun.shadow.mapSize.setScalar(innerWidth < 760 ? 1024 : 2048)
    a.draw = () => {
      a.update(a.camera)
      r.render(a.scene, a.camera)
    }
    a.dispose = () => release(a.scene, resources)
    return a
  } catch (e) {
    for (const o of resources) o.dispose()
    throw e
  }
}
