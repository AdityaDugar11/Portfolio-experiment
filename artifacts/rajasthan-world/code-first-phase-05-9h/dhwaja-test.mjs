// Pure-Node topology & GPU wind-shader continuity verifier for dhwaja cloth
// geometry across near/mid/far LOD tiers and both 'fork' (Kumbha Shyam) and 'tri'
// (Kalika Mata / Samadhishvara / Meera) shapes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'

const src = readFileSync(resolve(import.meta.dirname, 'monuments.js'), 'utf8')
// Extract exact dhwaja() function body from monuments.js to guarantee we test
// the live production code rather than a duplicated reimplementation.
const match = src.match(/function dhwaja\(x,yBase,z,\{[\s\S]*?\n  \}\n/)
assert(match, 'Could not locate dhwaja() in monuments.js')

function buildFlag(shape, tier, params = {poleH:4.4, poleR:0.038, flagL:2.65, flagH:0.74, phase:1.3, angle:0.4014}) {
  const near = tier === 2, mid = tier > 0
  const tris = []
  const point = (x, y, z) => [x, y, z]
  const oct = null, square = null
  const disc = () => {}
  const cloth = (_key, _rgb, pts, uvs) => {
    const pushTri = (a, b, c) => tris.push({pts: [pts[a], pts[b], pts[c]], uvs: [uvs[a], uvs[b], uvs[c]]})
    pushTri(0, 1, 2)
    if (pts.length === 4) pushTri(0, 2, 3)
  }
  const fn = new Function('near', 'mid', 'point', 'oct', 'square', 'disc', 'cloth', `${match[0]}; return dhwaja;`)
  const dhwaja = fn(near, mid, point, oct, square, disc, cloth)
  dhwaja(0, 0, 0, {...params, shape})
  return tris
}

function windDisplace(p, uv, uWindTime, uWindMotion = 1) {
  const dhwU = uv[0], dhwPh = uv[1], dhwT = uWindTime * uWindMotion
  const s = Math.max(0, Math.min(1, dhwU / 0.22))
  const dhwAmp = s * s * (3 - 2 * s) * Math.pow(dhwU, 1.12)
  const w1 = Math.sin(dhwT * 2.6 + dhwPh - dhwU * 4.4)
  const w2 = Math.cos(dhwT * 4.1 + dhwPh * 1.7 - dhwU * 7.1) * 0.36
  const dhwSway = (w1 + w2) * dhwAmp * 0.135
  const dhwLift = (Math.sin(dhwT * 1.9 + dhwPh * 0.8 - dhwU * 3.2) * 0.05 + 0.025 * Math.sin(dhwT * 0.9 + dhwPh)) * dhwAmp
  return [p[0] - 0.39 * dhwSway, p[1] + dhwLift, p[2] + 0.92 * dhwSway]
}

const keyP = p => p.map(v => v.toFixed(6)).join(',')
const triArea = ([a, b, c]) => {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
  return 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)
}
const triNormal = ([a, b, c]) => {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
  const l = Math.hypot(nx, ny, nz) || 1
  return [nx / l, ny / l, nz / l]
}

const results = []
for (const shape of ['fork', 'tri']) {
  for (const tier of [0, 1, 2]) {
    const tris = buildFlag(shape, tier)
    // 1. Finite coords & non-degenerate triangles
    const vertMap = new Map()
    const vPos = []
    const vUv = []
    const indexed = []
    for (const tri of tris) {
      for (const c of [...tri.pts.flat(), ...tri.uvs.flat()]) assert(Number.isFinite(c), 'Non-finite attribute')
      const area = triArea(tri.pts)
      assert(area > 1e-4, `Degenerate triangle area=${area} for ${shape} tier=${tier}`)
      const ids = tri.pts.map((p, k) => {
        const key = keyP(p)
        if (!vertMap.has(key)) {
          vertMap.set(key, vPos.length)
          vPos.push(p); vUv.push(tri.uvs[k])
        } else {
          // Verify shared position also has identical UV (prevents wind tears!)
          const id = vertMap.get(key)
          assert(Math.abs(vUv[id][0] - tri.uvs[k][0]) < 1e-9 && Math.abs(vUv[id][1] - tri.uvs[k][1]) < 1e-9,
            `UV mismatch at shared vertex ${key}`)
        }
        return vertMap.get(key)
      })
      indexed.push(ids)
    }

    // 2. Consistent winding normal direction across entire cloth surface
    const n0 = triNormal(tris[0].pts)
    for (let i = 1; i < tris.length; i++) {
      const ni = triNormal(tris[i].pts)
      const dot = n0[0] * ni[0] + n0[1] * ni[1] + n0[2] * ni[2]
      assert(dot > 0.999, `Inconsistent winding dot=${dot} on ${shape} tier=${tier} tri=${i}`)
    }

    // 3. Connected components == 1
    const adj = Array.from({length: tris.length}, () => new Set())
    const edgeUse = new Map()
    for (let ti = 0; ti < indexed.length; ti++) {
      const t = indexed[ti]
      for (let e = 0; e < 3; e++) {
        const a = t[e], b = t[(e + 1) % 3]
        const ek = a < b ? `${a}|${b}` : `${b}|${a}`
        if (!edgeUse.has(ek)) edgeUse.set(ek, [])
        edgeUse.get(ek).push(ti)
      }
    }
    for (const users of edgeUse.values()) {
      assert(users.length <= 2, 'Non-manifold edge detected')
      if (users.length === 2) {
        adj[users[0]].add(users[1]); adj[users[1]].add(users[0])
      }
    }
    const seen = new Set([0]), queue = [0]
    while (queue.length) {
      const cur = queue.pop()
      for (const nxt of adj[cur]) if (!seen.has(nxt)) { seen.add(nxt); queue.push(nxt) }
    }
    assert.equal(seen.size, tris.length, `Disconnected cloth component on ${shape} tier=${tier}`)

    // 4. Boundary loops == 1 (ZERO interior holes!)
    const boundaryAdj = new Map()
    for (const [ek, users] of edgeUse) {
      if (users.length === 1) {
        const [a, b] = ek.split('|').map(Number)
        if (!boundaryAdj.has(a)) boundaryAdj.set(a, [])
        if (!boundaryAdj.has(b)) boundaryAdj.set(b, [])
        boundaryAdj.get(a).push(b); boundaryAdj.get(b).push(a)
      }
    }
    for (const [v, nbrs] of boundaryAdj) {
      assert.equal(nbrs.length, 2, `Pinched/non-simple boundary vertex ${v} degree=${nbrs.length} on ${shape} tier=${tier}`)
    }
    const bVisited = new Set()
    let loops = 0
    for (const v of boundaryAdj.keys()) {
      if (bVisited.has(v)) continue
      loops++
      const stack = [v]
      while (stack.length) {
        const cur = stack.pop()
        if (bVisited.has(cur)) continue
        bVisited.add(cur)
        for (const nxt of boundaryAdj.get(cur)) if (!bVisited.has(nxt)) stack.push(nxt)
      }
    }
    assert.equal(loops, 1, `Expected 1 external boundary loop, got ${loops} on ${shape} tier=${tier}`)

    // 5. Shared-edge deformation continuity & no collapsed tris across wind phases
    let maxGap = 0, minDeformedArea = Infinity
    for (const [t, motion] of [[0, 1], [0.9, 1], [1.8, 1], [3.0, 1], [1.2, 0]]) {
      for (const tri of tris) {
        const dpts = tri.pts.map((p, k) => windDisplace(p, tri.uvs[k], t, motion))
        minDeformedArea = Math.min(minDeformedArea, triArea(dpts))
        for (let k = 0; k < 3; k++) {
          const id = vertMap.get(keyP(tri.pts[k]))
          const ref = windDisplace(vPos[id], vUv[id], t, motion)
          const gap = Math.hypot(dpts[k][0] - ref[0], dpts[k][1] - ref[1], dpts[k][2] - ref[2])
          maxGap = Math.max(maxGap, gap)
        }
      }
    }
    assert(maxGap < 1e-9, `Wind deformation crack gap=${maxGap}`)
    assert(minDeformedArea > 1e-4, `Triangle collapsed under wind area=${minDeformedArea}`)
    results.push({shape, tier, triangles: tris.length, vertices: vPos.length, boundaryLoops: loops, maxGap, minDeformedArea: +minDeformedArea.toFixed(5)})
  }
}

console.log('DHWAJA TOPOLOGY VERDICT: PASS')
console.table(results)
