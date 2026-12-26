import * as T from 'three'
export function generate(i, signal, marks) {
  const w = new Worker(new URL('./ground.worker.js', import.meta.url), { type: 'module' })
  return new Promise((resolve, reject) => {
    const stop = () => {
      w.terminate()
      signal.removeEventListener('abort', cancel)
    }
    const cancel = () => {
      stop()
      reject(signal.reason)
    }
    signal.addEventListener('abort', cancel, { once: true })
    w.onerror = (e) => {
      stop()
      reject(Error(e.message))
    }
    w.onmessage = ({ data }) => {
      stop()
      marks.workerMs = data.workerMs
      marks.workerRequests = data.requests
      resolve(
        data.meshes.map(({ attributes, index, ...props }) => {
          const g = new T.BufferGeometry()
          for (const [key, a] of Object.entries(attributes))
            g.setAttribute(key, new T.BufferAttribute(...a))
          g.setIndex(new T.BufferAttribute(index, 1))
          return Object.assign(new T.Mesh(g, null), props)
        }),
      )
    }
    w.postMessage(i)
  })
}
