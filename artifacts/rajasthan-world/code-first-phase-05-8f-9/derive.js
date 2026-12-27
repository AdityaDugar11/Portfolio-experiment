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

    root.traverseVisible((o) => {
      if (!o.isMesh) return
      const g = o.geometry,
        p = g.attributes.position,
        ix = g.index
      const key=o.material.name||o.name
      const fine=id===3&&/earth|lime|path|court|quay|jali/.test(key)
      const structure=id===2&&/rubble|dressed|paving|plaster/i.test(key)
      const paving=id===0&&key.startsWith('M5_')
      const grid=land||paving||(id===2&&/rubble|paving/i.test(key))?.01:fine?(lod===2?.54:.24):structure?(lod===2?2.35:.64):step
      const stone={
        defense:0x825339,palace:0xaf7446,trim:0xd59962,weathered:0x734f3b,pavement:0x956d50,
        pale:0xd5ae87,recess:0x35291f,carving:0xb88156,tile:0x766653,rubble:0x695645,dressed:0xb58c62,plaster:0xedd6ad,paving:0x907657,interior:0x483326,
        timber:0x603b24,iron:0x39271c,garden:0x5c6930
      }
      const slot=key.replace('Kumbhalgarh ','')
      // Junagarh's native material keys distinguish the palace and recessed
      // stone even on batches whose historical object name ends in "-red".
      const sandstone={M1:0x79432b,M2:0x986139,M3:0xb6814e,M3B:0x4c3021,
        M4:0xdec9ad,M5:0xc0a688,M6:0x512c16,M7:0x352b23}
      const base=id===0?(sandstone[key.split('_')[0]]??0x905830):
        id===3?({earth:0x566235,path:0xd7bb9a,lime:0xe7d1b2,quay:0xbc9067,cream:0xdec7a2,roof:0x79604b,base:0x845438,wood:0x5a3826,paving:0x997b5d,green_inlay:0x516640,red:0x995438}[key]??0xab7946):
        stone[slot]??[0,0x83553c,0x967452][id]
      const tint=new T.Color(land?0x507b72:base)
      if(!land&&o.material.color&&!o.material.map&&o.material.color.getHex()!==0xffffff)tint.lerp(o.material.color,.23)
      const color=tint.getHex(T.LinearSRGBColorSpace)
      function index(j) {
        v.fromBufferAttribute(p, ix ? ix.getX(j) : j).applyMatrix4(mat)
        if(paving)v.y+=.017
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
  function clean(start){
    const p=Float32Array.from(points),a=new T.Vector3(),b=a.clone(),c=a.clone()
    let out=start
    for(let j=start;j<faces.length;j+=3){
      a.fromArray(p,3*faces[j]);b.fromArray(p,3*faces[j+1]);c.fromArray(p,3*faces[j+2])
      if(b.sub(a).cross(c.sub(a)).lengthSq()<=1e-13)continue
      for(let k=0;k<3;k++)faces[out++]=faces[j+k]
    }
    faces.length=out
  }
  clean(0)
  const architecture = faces.length / 3
  if(id===3){rig.water.visible=true;batch(rig.water,true);clean(architecture*3)}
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
  if(id===2)for(let j=0;j<colors.length;j++){const x=points[3*j],z=points[3*j+2];if(Math.hypot(x-50,z-50)>168){const delta=points[3*j+1]-rig.ground.userData.surface(x,z);colors[j]|=Math.max(1,Math.min(255,Math.round(128+delta*5)))<<24}}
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
