import {raster} from './field'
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
    const grid = land ? .01 : step
    root.traverseVisible((o) => {
      if (!o.isMesh) return
      const g = o.geometry,
        p = g.attributes.position,
        ix = g.index
      const key=o.material.name||o.name
      const stone={
        defense:0x914b30,palace:0xaf7446,trim:0xd59962,weathered:0x854730,pavement:0x956d50,
        rubble:0x735842,dressed:0xb58c62,plaster:0xedd6ad,paving:0x907657,interior:0x483326,
        timber:0x603b24,iron:0x39271c,garden:0x5c6930
      }
      const slot=key.replace('Kumbhalgarh ','')
      const base=id===0?(/red|bastion|merlon/i.test(o.name)?0x983f26:/ivory/i.test(o.name)?0xdec9ad:/pav/i.test(o.name)?0xb28659:0x914c28):
        id===3?(/lime|marble|plaster/i.test(key)?0xdec7a2:/garden|plant|soil/i.test(key)?0x607035:/roof|pav/i.test(key)?0x865c37:0xb37a40):
        stone[slot]??[0,0x985736,0x967452][id]
      const tint=new T.Color(land?0x507b72:base)
      if(!land&&o.material.color&&!o.material.map&&o.material.color.getHex()!==0xffffff)tint.lerp(o.material.color,.23)
      const color=tint.getHex(T.LinearSRGBColorSpace)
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
  if(id===3){rig.water.visible=true;batch(rig.water,true)}
  const grove=[]
  if(id===2&&lod===2){
    const group=rig.scene.getObjectByName('Aravalli woodland canopy, saplings and scrub')
    for(const o of group.children.slice(0,5)){
      for(let j=0;j<o.count;j+=2){
        o.getMatrixAt(j,tr)
        const [x,y,z]=v.setFromMatrixPosition(tr).toArray()
        if(Math.hypot(x-50,z-50)<430)grove.push(x,z,v.setFromMatrixScale(tr).x)
      }
    }
  }
  const field=lod===2?raster(rig.ground,id):new Int16Array()
  if(id===2)for(let j=0;j<colors.length;j++){const x=points[3*j],z=points[3*j+2];if(Math.hypot(x-50,z-50)>335){const delta=points[3*j+1]-rig.ground.userData.surface(x,z);colors[j]|=Math.max(1,Math.min(255,Math.round(100+delta*6)))<<24}}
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
  let raw=''
  for(const x of new Uint8Array(field.buffer))raw+=String.fromCharCode(x)
  return { grove,field:btoa(raw), data: btoa(s), count, architecture, triangles: faces.length / 3, step }
}
