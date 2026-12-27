import { Texture } from 'three'
import lists from './prefetch.json'
// One pending selection. The browser retains the encoded HTTP cache. Only decoded
// images shared across the two stone sets survive disposal, capped at 16 MiB.
const shared = new Map(),
  limit = 16 * 1024 * 1024
let resident = 0
const reusable = new Set(lists[2].filter((x) => lists[3].includes(x)))
export function prefetch(id, signal, marks) {
  const images = new Map(),
    base = performance.now()
  marks.images = []
  async function read(url, name) {
    if (shared.has(name)) {
      const { image } = shared.get(name)
      marks.images.push({ name, cache: true })
      return image
    }
    const response = await fetch(url, { signal, priority: 'low' })
    if (!response.ok) throw Error('Texture ' + response.status + ' ' + name)
    const blob = await response.blob(),
      src = URL.createObjectURL(blob)
    const image = new Image(),
      begin = performance.now()
    try {
      image.src = src
      await image.decode()
      signal.throwIfAborted()
      marks.images.push({ name, ready: performance.now() - base, decode: performance.now() - begin })
      if (reusable.has(name) && !shared.has(name)) {
        const bytes = image.width * image.height * 4
        if (resident + bytes <= limit) {
          shared.set(name, { image, bytes })
          resident += bytes
        }
      }
      marks.sharedBytes = resident
      return image
    } finally {
      URL.revokeObjectURL(src)
    }
  }
  for (const name of lists[id]) {
    const task = read('/assets/' + name, name)
    task.catch(() => {})
    images.set(name, task)
  }
  return async (url) => {
    const name = url.split('/').pop()
    const image = await (images.get(name) ?? read(url, name))
    signal.throwIfAborted()
    const t = new Texture(image)
    t.userData.shared=shared.has(name)
    t.needsUpdate = true
    return t
  }
}
export function clearImages() {
  shared.clear()
  resident = 0
}
