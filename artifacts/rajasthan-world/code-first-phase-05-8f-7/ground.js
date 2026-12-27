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
      Object.assign(marks,data.metrics)
      marks.workerMs = data.workerMs
      marks.workerRequests = data.requests
      resolve(
        data.meshes.map(({ attributes, index, matrix, color,slot, ...props }) => {
          const g = new T.BufferGeometry()
          for (const [key, a] of Object.entries(attributes))
            g.setAttribute(key, new T.BufferAttribute(...a))
          if(index)g.setIndex(new T.BufferAttribute(...index))
          const o=matrix?new T.InstancedMesh(g,null,matrix[0].length/16):new T.Mesh(g,null)
          if(matrix)o.instanceMatrix=new T.InstancedBufferAttribute(...matrix)
          if(color)o.instanceColor=new T.InstancedBufferAttribute(...color)
          o.userData.slot=slot
          return Object.assign(o,props)
        }),
      )
    }
    w.postMessage(i)
  })
}
