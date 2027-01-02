// Phase 05.9G — Original code-first parametric geometry for the Kirti Stambha
// complex and adjacent Digambara Jain temple (Chittorgarh, Maru-Gurjara / Solanki
// style). Uses triplanar-textured sandstone materials (jainWall/jainStone/jainCarved/
// jainSculpt/jainAttendant/jainDeep), smooth welded sculpture normals, and crisp
// architectural moldings. Zero external models or new textures; zero Hindu flags.
import * as T from 'three'

const TAU = Math.PI * 2
const SIGNS = [-1, 1]
const SQ = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
const poly = n => Array.from({length: n}, (_, i) => [Math.sin(TAU * i / n), Math.cos(TAU * i / n)])
const OCT = poly(8)
const CUT = [[-0.78, 1], [0.78, 1], [1, 0.78], [1, -0.78], [0.78, -1], [-0.78, -1], [-1, -0.78], [-1, 0.78]]
const FLUTED24 = poly(24).map(([x, z], i) => (i % 2 ? [x * 0.87, z * 0.87] : [x, z]))
const FLUTED24_SOFT = poly(24).map(([x, z], i) => (i % 2 ? [x * 0.945, z * 0.945] : [x, z]))
const FLUTED16 = poly(16).map(([x, z], i) => (i % 2 ? [x * 0.89, z * 0.89] : [x, z]))
const FLUTED16_SOFT = poly(16).map(([x, z], i) => (i % 2 ? [x * 0.945, z * 0.945] : [x, z]))

// Stepped sapta-ratha horizontal plan matching 12th-century Maru-Gurjara towers.
function makeRatha(proj = 1, deep = 1) {
  const pts = []
  const b = 0.27, p1 = 0.49, p2 = 0.67, k = 0.84
  const d1 = 0.84 + 0.08 * deep, d2 = 0.90 + 0.06 * deep, d3 = 0.95 + 0.05 * proj
  const face = [
    [-k, 0.84], [-p2, 0.84], [-p2, d1], [-p1, d1], [-p1, d2],
    [-b, d2], [-b, d3], [b, d3], [b, d2], [p1, d2], [p1, d1], [p2, d1], [p2, 0.84]
  ]
  for (let i = 0; i < 4; i++) {
    for (const [x, z] of face) {
      pts.push(
        i === 0 ? [x, z] :
        i === 1 ? [z, -x] :
        i === 2 ? [-x, -z] : [-z, x]
      )
    }
  }
  return pts
}
const RATHA = makeRatha(1.0, 1.0)
const RATHA_BOLD = makeRatha(1.45, 1.35)
const RATHA_SHARP = makeRatha(0.75, 0.8)

function rotY(x, y, z, side) {
  switch (side & 3) {
    case 1: return [z, y, -x]
    case 2: return [-x, y, -z]
    case 3: return [-z, y, x]
    default: return [x, y, z]
  }
}

function makeBatcher(root, materials) {
  const batches = new Map()
  let side = 0
  const pt = (x, y, z) => rotY(x, y, z, side)

  function get(key) {
    let b = batches.get(key)
    if (!b) {
      b = {pos: [], nor: [], col: [], uv: [], idx: []}
      batches.set(key, b)
    }
    return b
  }

  function pushVert(b, p, n, c, u, v) {
    b.pos.push(p[0], p[1], p[2])
    b.nor.push(n[0], n[1], n[2])
    b.col.push(c[0], c[1], c[2])
    b.uv.push(u, v)
    return (b.pos.length / 3) - 1
  }

  function warmShade(tint, ao = 1, y = 1) {
    const g = y < 0.72 ? 0.72 + 0.28 * Math.max(0, y) / 0.72 : 1
    const v = tint * ao * g
    // Natural sandstone shadow warmth (deeper warm umber in recesses & undersides).
    return [v, v * (0.94 + 0.06 * ao), v * (0.85 + 0.15 * ao)]
  }

  function triNormal(a, b, c) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    const l2 = nx * nx + ny * ny + nz * nz
    if (l2 < 1e-12) return null
    const inv = 1 / Math.sqrt(l2)
    return [nx * inv, ny * inv, nz * inv]
  }

  // Flat-normal architectural face (crisp carved edges, world-metre UVs).
  function face(key, tint, a, b, c, d, ao = 1) {
    const n = triNormal(a, b, c) || (d ? triNormal(a, c, d) : null)
    if (!n) return
    const batch = get(key)
    const horiz = Math.abs(n[1]) > Math.max(Math.abs(n[0]), Math.abs(n[2]))
    const underside = horiz && n[1] < -0.2
    const wear = 0.94 + 0.06 * Math.sin(a[0] * 2.1 + a[2] * 1.55 + a[1] * 4.3)
    const col = warmShade(tint * wear * (underside ? 0.60 : 1), ao, a[1])
    const len = Math.hypot(n[0], n[2]) || 1
    const pts = d ? [a, b, c, d] : [a, b, c]
    const start = batch.pos.length / 3
    for (const p of pts) {
      const u = horiz ? p[0] : (p[0] * n[2] - p[2] * n[0]) / len
      const v = horiz ? -p[2] : p[1]
      pushVert(batch, p, n, col, u, v)
    }
    if (d) {
      const a1 = triNormal(a, b, c), a2 = triNormal(a, c, d)
      if (a1) batch.idx.push(start, start + 1, start + 2)
      if (a2) batch.idx.push(start, start + 2, start + 3)
    } else {
      batch.idx.push(start, start + 1, start + 2)
    }
  }

  function box(key, x, y, z, w, h, d, tint = 1, ratio = 1, outline = SQ, ao = 1) {
    const ring = (lvl, r) => outline.map(([u, v]) => pt(x + u * w * r * 0.5, lvl, z + v * d * r * 0.5))
    const lo = ring(y, 1), hi = ring(y + h, ratio)
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length
      face(key, tint, lo[i], lo[j], hi[j], hi[i], ao)
    }
    if (outline === SQ) {
      face(key, tint, hi[0], hi[1], hi[2], hi[3], ao)
      face(key, tint * 0.68, lo[3], lo[2], lo[1], lo[0], ao)
    } else {
      const bot = pt(x, y, z), top = pt(x, y + h, z)
      for (let i = 0; i < lo.length; i++) {
        const j = (i + 1) % lo.length
        face(key, tint, top, hi[i], hi[j], null, ao)
        face(key, tint * 0.68, bot, lo[j], lo[i], null, ao)
      }
    }
  }

  function disc(key, x, y, z, r, h, tint = 1, ratio = 1, outline = OCT, ao = 1) {
    box(key, x, y, z, r * 2, h, r * 2, tint, ratio, outline, ao)
  }

  function loft(key, x, y, z, rx, rz, h, outline, profile, capEnds = true, ao = 1) {
    let prev = null
    for (const [t, r, tint = 1] of profile) {
      const row = outline.map(([a, b]) => pt(x + a * rx * r, y + t * h, z + b * rz * r))
      if (prev) {
        for (let i = 0; i < row.length; i++) {
          const j = (i + 1) % row.length
          face(key, tint, prev[i], prev[j], row[j], row[i], ao)
        }
      } else if (capEnds) {
        const ctr = pt(x, y + t * h, z)
        for (let i = 0; i < row.length; i++) {
          const j = (i + 1) % row.length
          face(key, 0.7 * tint, ctr, row[j], row[i], null, ao)
        }
      }
      prev = row
    }
    if (capEnds && prev) {
      const last = profile[profile.length - 1]
      const top = pt(x, y + h * last[0], z)
      for (let i = 0; i < prev.length; i++) {
        const j = (i + 1) % prev.length
        face(key, 0.94 * (last[2] ?? 1), top, prev[i], prev[j], null, ao)
      }
    }
  }

  // Smooth indexed loft with averaged welded normals for organic stone sculpture.
  // rings: array of arrays of [x, y, z] in local (pre-rotY) coordinates, closed loop.
  function smoothTube(key, rings, tint = 1, capStart = true, capEnd = true, aoFn = null) {
    if (rings.length < 2) return
    const segs = rings[0].length
    const rows = rings.length
    const batch = get(key)
    const startIdx = batch.pos.length / 3

    // Transform rings to world-local rotated coords and accumulate smooth normals.
    const P = rings.map(r => r.map(([x, y, z]) => pt(x, y, z)))
    const N = P.map(r => r.map(() => [0, 0, 0]))
    const addN = (i, j, n) => {
      N[i][j][0] += n[0]
      N[i][j][1] += n[1]
      N[i][j][2] += n[2]
    }
    const tris = []
    for (let i = 0; i < rows - 1; i++) {
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs
        const a = P[i][j], b = P[i][jn], c = P[i + 1][jn], d = P[i + 1][j]
        const n1 = triNormal(a, b, c)
        if (n1) {
          addN(i, j, n1); addN(i, jn, n1); addN(i + 1, jn, n1)
          tris.push([i * segs + j, i * segs + jn, (i + 1) * segs + jn])
        }
        const n2 = triNormal(a, c, d)
        if (n2) {
          addN(i, j, n2); addN(i + 1, jn, n2); addN(i + 1, j, n2)
          tris.push([i * segs + j, (i + 1) * segs + jn, (i + 1) * segs + j])
        }
      }
    }
    for (let i = 0; i < rows; i++) {
      const vCoord = i / (rows - 1)
      for (let j = 0; j < segs; j++) {
        const nv = N[i][j]
        const nl = Math.hypot(nv[0], nv[1], nv[2]) || 1
        const nn = [nv[0] / nl, nv[1] / nl, nv[2] / nl]
        const ao = aoFn ? aoFn(i, j, P[i][j], nn, rings[i][j]) : 1
        const c = warmShade(tint, ao, P[i][j][1])
        pushVert(batch, P[i][j], nn, c, j / segs, vCoord)
      }
    }
    for (const [a, b, c] of tris) {
      batch.idx.push(startIdx + a, startIdx + b, startIdx + c)
    }

    // Optional rounded pole caps (using average ring center + outward normal).
    if (capStart) {
      const r0 = P[0]
      let cx = 0, cy = 0, cz = 0
      for (const p of r0) { cx += p[0]; cy += p[1]; cz += p[2] }
      const ctr = [cx / segs, cy / segs, cz / segs]
      const capIdx = batch.pos.length / 3
      const dn = triNormal(ctr, r0[1], r0[0]) || [0, -1, 0]
      pushVert(batch, ctr, dn, warmShade(tint * 0.86, 0.9, ctr[1]), 0.5, 0)
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs
        if (triNormal(ctr, r0[jn], r0[j])) {
          batch.idx.push(capIdx, startIdx + jn, startIdx + j)
        }
      }
    }
    if (capEnd) {
      const rL = P[rows - 1]
      const base = startIdx + (rows - 1) * segs
      let cx = 0, cy = 0, cz = 0
      for (const p of rL) { cx += p[0]; cy += p[1]; cz += p[2] }
      const ctr = [cx / segs, cy / segs, cz / segs]
      const capIdx = batch.pos.length / 3
      const un = triNormal(ctr, rL[0], rL[1]) || [0, 1, 0]
      pushVert(batch, ctr, un, warmShade(tint * 1.03, 1.0, ctr[1]), 0.5, 1)
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs
        if (triNormal(ctr, rL[j], rL[jn])) {
          batch.idx.push(capIdx, base + j, base + jn)
        }
      }
    }
  }

  // Smooth sculpted loft for turned carved stone (pilaster shafts, lotus pedestal,
  // saucer dome, amalaka/kalasha) with welded normals so curves catch warm sunlight.
  function smoothLoft(key, x, y, z, rx, rz, h, outline, profile, capEnds = true, ao = 1) {
    const rings = profile.map(([t, r]) => outline.map(([a, b]) => [x + a * rx * r, y + t * h, z + b * rz * r]))
    const avgTint = profile.reduce((s, p) => s + (p[2] ?? 1), 0) / profile.length
    smoothTube(key, rings, avgTint, capEnds, capEnds, (i) => ao * (0.94 + 0.06 * ((profile[i][2] ?? 1) - 0.90) / 0.18))
  }

  // Smooth sculpted ellipsoid (used for serene head features, knees, shoulders, lotus buds).
  function ellipsoid(key, cx, cy, cz, rx, ry, rz, lat, lon, tint = 1, ao = 1, shapeFn = null) {
    const rings = []
    for (let i = 1; i < lat; i++) {
      const phi = (i / lat) * Math.PI // 0 = bottom (-y), PI = top (+y)
      const sy = -Math.cos(phi)
      const sr = Math.sin(phi)
      const row = []
      for (let j = 0; j < lon; j++) {
        const th = (j / lon) * TAU
        let px = Math.sin(th) * sr * rx
        let py = sy * ry
        let pz = Math.cos(th) * sr * rz
        if (shapeFn) {
          const out = shapeFn(px, py, pz, th, phi)
          px = out[0]; py = out[1]; pz = out[2]
        }
        row.push([cx + px, cy + py, cz + pz])
      }
      rings.push(row)
    }
    smoothTube(key, rings, tint, true, true, typeof ao === 'function' ? ao : () => ao)
  }

  function finish() {
    for (const [key, b] of batches) {
      if (!b.idx.length) continue
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(b.nor, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(b.col, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
      g.setIndex(b.idx)
      const mesh = new T.Mesh(g, materials[key] ?? materials.pale)
      mesh.name = root.name + '/' + key
      mesh.castShadow = mesh.receiveShadow = true
      root.add(mesh)
    }
  }

  return {
    pt, face, box, disc, loft, smoothLoft, smoothTube, ellipsoid, finish,
    rotate: i => { side = i },
    four: fn => { for (let i = 0; i < 4; i++) { side = i; fn(i) } side = 0 },
  }
}

// Helper: elliptical ring in XZ with optional subtle harmonic sculpting (for anatomy).
function anRing(cx, y, cz, rx, rz, segs, modFn = null) {
  const row = []
  for (let j = 0; j < segs; j++) {
    const th = (j / segs) * TAU
    const sx = Math.sin(th), sz = Math.cos(th)
    let px = sx * rx, pz = sz * rz
    if (modFn) {
      const m = modFn(sx, sz, th)
      px = m[0]; pz = m[1]
    }
    row.push([cx + px, y, cz + pz])
  }
  return row
}

// Carved Maru-Gurjara pilaster with kumbha base, smooth turned/fluted shaft,
// fluted ghata-pallava lotus capital, and projecting bracket abacus.
function jainPillar(k, x, y, z, r, h, mat = 'jainCarved', near = true) {
  if (!near) {
    k.disc(mat, x, y, z, r, h, 0.94, 0.92, OCT)
    k.box(mat, x, y, z, r * 2.5, h * 0.1, r * 2.5, 1.03, 1, CUT)
    k.box(mat, x, y + h * 0.88, z, r * 2.7, h * 0.12, r * 2.7, 1.05, 1.25, CUT)
    return
  }
  const prof = [
    [0.00, 1.32, 0.88], [0.07, 1.32, 0.96], [0.10, 1.06, 0.86],
    [0.14, 1.12, 1.02], [0.18, 0.96, 0.90], [0.22, 0.92, 0.98],
    [0.34, 0.90, 0.97], [0.38, 1.02, 1.04], [0.41, 0.88, 0.89],
    [0.62, 0.86, 0.98], [0.66, 0.98, 1.04], [0.69, 0.88, 0.90],
    [0.74, 0.96, 0.98], [0.78, 1.12, 1.04], [0.83, 1.24, 1.06],
    [0.88, 1.10, 0.90], [0.92, 1.28, 1.02], [0.95, 1.36, 1.05],
    [1.00, 1.38, 0.98],
  ]
  k.smoothLoft(mat, x, y, z, r, r, h, FLUTED24_SOFT, prof, false)
  // Crisp square kumbha plinth & lotus bracket abacus at top.
  k.box('jainStone', x, y, z, r * 2.72, h * 0.065, r * 2.72, 0.92, 1, CUT)
  k.box('jainStone', x, y + h * 0.94, z, r * 2.94, h * 0.06, r * 2.94, 1.02, 1.10, CUT)
  // Subtle flared ghata-pallava bell collar.
  k.smoothLoft(mat, x, y + h * 0.74, z, r * 1.26, r * 1.26, h * 0.13, FLUTED24_SOFT, [
    [0, 0.76, 0.89], [0.38, 0.94, 1.04], [0.72, 1.06, 1.06], [1, 0.92, 0.88]
  ], false)
}

// Double-lotus pedestal (padmapitha) supporting the Tirthankara sculpture.
function lotusPedestal(k, x, y, z, rx, rz, h, near = true) {
  const segs = near ? 28 : 10
  const outline = poly(segs).map(([a, b], i) => {
    const f = near ? (i % 2 ? 0.94 : 1.03) : 1
    return [a * f, b * f]
  })
  k.smoothLoft('jainCarved', x, y, z, rx, rz, h, outline, [
    [0.00, 1.04, 0.86],
    [0.24, 0.96, 0.96],
    [0.42, 0.80, 0.82],
    [0.58, 0.84, 0.92],
    [0.80, 1.01, 1.06],
    [1.00, 0.97, 1.00],
  ], true)
}

// Digambara Adinatha standing Tirthankara in kayotsarga posture.
// Calibrated directly to the owner's Kirti Stambha niche close-up reference:
// dignified, broad-shouldered stocky silhouette with SHORT strong neck, crisp
// carved facial planes, straight close-hanging arms flowing smoothly off rounded
// deltoids, rounded overhanging chattra canopy cushion, and tucked dark lotus
// backing relief.
function buildAdinatha(k, cx, y0, cz, H, near = true) {
  const s = H / 2.95 // canonical height 2.95m scaled cleanly to niche
  const segs = near ? 22 : 10
  const limbSegs = near ? 14 : 8
  const key = 'jainSculpt'

  // Stocky dignified Maru-Gurjara kayotsarga torso: broad square-rounded
  // horizontal shoulder line & SHORT strong neck (matches owner close-up photo).
  // Shoulders stay broad without separate ball-joint spheres; lower hips tuck
  // flush behind upper thighs to eliminate horizontal seam/lip artifacts.
  const torsoRows = near ? [
    // [tH, rx, rz, zOff, chestMod, backMod]
    [0.432, 0.184, 0.104, -0.016, 0.000, 0.000], // tucked completely behind thigh cleft
    [0.456, 0.236, 0.134, -0.002, 0.002, 0.008], // smooth lower pelvic blend
    [0.486, 0.262, 0.152,  0.006, 0.006, 0.018], // smooth hip transition
    [0.518, 0.270, 0.158,  0.008, 0.012, 0.022], // fuller rounded hips
    [0.554, 0.252, 0.152,  0.008, 0.015, 0.014], // lower abdomen
    [0.590, 0.228, 0.146,  0.010, 0.016, 0.000], // calm full waist
    [0.634, 0.262, 0.158,  0.014, 0.024, 0.000], // lower ribcage
    [0.680, 0.300, 0.172,  0.016, 0.034, 0.000], // full chest tapering into arms
    [0.720, 0.312, 0.174,  0.014, 0.034, 0.000], // rounded pectoral chest
    [0.752, 0.290, 0.162,  0.010, 0.018, 0.000], // shoulder turn blended with arms
    [0.774, 0.246, 0.146,  0.006, 0.006, 0.000], // smooth trapezius curve
    [0.790, 0.188, 0.128,  0.005, 0.000, 0.000], // inner shoulder curve
    [0.804, 0.142, 0.118,  0.006, 0.000, 0.000], // sturdy neck root
    [0.822, 0.128, 0.114,  0.008, 0.000, 0.000], // short strong neck
    [0.848, 0.124, 0.112,  0.010, 0.000, 0.000], // blended smoothly inside skull
  ] : [
    [0.440, 0.190, 0.112, -0.012, 0.00, 0.00],
    [0.518, 0.270, 0.156,  0.004, 0.01, 0.02],
    [0.590, 0.228, 0.146,  0.010, 0.01, 0.00],
    [0.720, 0.312, 0.174,  0.014, 0.034, 0.00],
    [0.774, 0.246, 0.144,  0.006, 0.00, 0.00],
    [0.846, 0.124, 0.112,  0.008, 0.00, 0.00],
  ]

  const torsoRings = torsoRows.map(([t, rx, rz, zo, cm, bm]) =>
    anRing(cx, y0 + t * H, cz + zo * s, rx * s, rz * s, segs, (sx, sz) => {
      let x = sx * rx * s
      let z = sz * rz * s
      if (sz > 0) {
        const pec = Math.exp(-((Math.abs(sx) - 0.45) ** 2) / 0.16)
        z += cm * s * sz * (t > 0.67 && t < 0.76 ? pec * 1.1 : 0.65)
        // Soft rounded stone navel recess at t ~ 0.56–0.61.
        if (near && t > 0.56 && t < 0.61 && Math.abs(sx) < 0.20) {
          z -= 0.014 * s * sz * (1 - Math.abs(sx) / 0.20)
        }
        // Subtle central sternum relief.
        if (near && t > 0.685 && t < 0.745 && Math.abs(sx) < 0.14) {
          z -= 0.008 * s * sz
        }
        // Subtle horizontal trivalya crease rings across short neck.
        if (near && t > 0.804 && t < 0.830) {
          z -= 0.003 * s * sz * Math.sin((t - 0.804) / 0.026 * Math.PI * 2)
        }
      } else {
        z -= bm * s * (-sz) * (1 - 0.25 * sx * sx)
      }
      return [x, z]
    })
  )
  k.smoothTube(key, torsoRings, 1.0, true, true, (i, j, p, n) => {
    const t = torsoRows[i][0]
    if (t > 0.800 && t < 0.832) return 0.94
    return 0.96 + 0.04 * Math.max(0, n[2])
  })

  // Head: dignified classical oval matching owner close-up photo, crisp straight
  // nose ridge, serene carved almond eyelids, calm lips, subtle crevice tinting.
  const hy = y0 + 0.876 * H
  const hrx = 0.158 * s, hry = 0.186 * s, hrz = 0.158 * s
  const hcz = cz + 0.014 * s
  k.ellipsoid(key, cx, hy, hcz, hrx, hry, hrz, near ? 40 : 8, near ? 44 : 10, 1.02,
    near ? (i, j, p, n, lp) => {
      const lx = lp[0] - cx, ly = lp[1] - hy, lz = lp[2] - hcz
      if (lz <= 0) return 0.96
      const ny = ly / hry, ax = Math.abs(lx / hrx)
      const fw = Math.min(1, lz / (hrz * 0.45))
      // Soft dark carved stone accents for eyes, brow underside, nostrils, lip line & hairline.
      const eyeLine = Math.exp(-(((ax - 0.34) / 0.16) ** 2 + ((ny - 0.085) / 0.032) ** 2))
      const browShade = Math.exp(-(((ax - 0.34) / 0.22) ** 2 + ((ny - 0.21) / 0.042) ** 2))
      const nostril = Math.exp(-(((ax - 0.115) / 0.055) ** 2 + ((ny + 0.165) / 0.030) ** 2))
      const lipPart = Math.exp(-((ax / 0.21) ** 2 + ((ny + 0.345) / 0.022) ** 2))
      const hairRim = ny > 0.42 ? Math.min(1, (ny - 0.42) / 0.14) * 0.07 : 0
      return 1.0 - fw * (0.14 * eyeLine + 0.05 * browShade + 0.10 * nostril + 0.13 * lipPart) - hairRim
    } : 1.0,
    (px, py, pz) => {
      const ny = py / hry
      const jaw = ny < 0 ? 1 - 0.18 * ((-ny) ** 1.75) : 1 + 0.04 * Math.sin(ny * Math.PI)
      px *= jaw
      pz *= (ny < -0.28 ? 0.93 : 1.0)
      if (near && pz > 0) {
        const ax = Math.abs(px / hrx)
        const frontW = Math.min(1, pz / (hrz * 0.42))
        // Gentle classical arched brow (soft enough to keep eyes warmly lit).
        pz += 0.006 * s * frontW * Math.exp(-(((ny - 0.26) / 0.08) ** 2)) * Math.exp(-((ax / 0.60) ** 2))
        // Serene almond meditative eyes with crisp upper lid ridge.
        const ex = (ax - 0.34) / 0.15, ey = (ny - 0.085) / 0.048
        pz -= 0.006 * s * frontW * Math.exp(-(ex * ex + ey * ey))
        pz += 0.008 * s * frontW * Math.exp(-(ex * ex + (((ny - 0.105) / 0.022) ** 2)))
        // Crisp narrow straight nose bridge + rounded tip.
        const nBridge = Math.exp(-((ax / 0.082) ** 2)) * Math.exp(-(((ny + 0.005) / 0.21) ** 2))
        const nTip = Math.exp(-((ax / 0.125) ** 2)) * Math.exp(-(((ny + 0.135) / 0.072) ** 2))
        pz += (0.036 * nBridge + 0.032 * nTip) * s * frontW
        // Gentle rounded cheeks.
        pz += 0.011 * s * frontW * Math.exp(-(((ax - 0.43) / 0.22) ** 2 + ((ny + 0.08) / 0.16) ** 2))
        // Defined serene lips & calm parting line.
        const lipEnv = Math.exp(-((ax / 0.22) ** 2)) * Math.exp(-(((ny + 0.34) / 0.062) ** 2))
        pz += 0.020 * s * frontW * lipEnv
        pz -= 0.010 * s * frontW * Math.exp(-((ax / 0.20) ** 2)) * Math.exp(-(((ny + 0.345) / 0.016) ** 2))
        // Smooth rounded chin.
        pz += 0.014 * s * frontW * Math.exp(-((ax / 0.24) ** 2)) * Math.exp(-(((ny + 0.60) / 0.15) ** 2))
      }
      return [px, py, pz]
    }
  )

  // Flush carved dakshinavarta curl cap hugging the cranium cleanly (no visor shelf).
  k.ellipsoid(key, cx, hy + 0.108 * s, cz - 0.004 * s,
    hrx * 0.996, hry * 0.38, hrz * 0.996, near ? 16 : 6, near ? 28 : 8, 0.94, 0.98,
    (px, py, pz) => {
      if (py < 0) {
        const f = 0.96 + 0.04 * (1 + py / (hry * 0.38))
        px *= f; pz *= f
      }
      return [px, py, pz]
    })
  k.ellipsoid(key, cx, hy + 0.168 * s, cz - 0.006 * s,
    hrx * 0.42, hry * 0.15, hrz * 0.42, near ? 10 : 5, near ? 16 : 8, 0.93, 0.98)

  // Elongated earlobes (traditional Digambara Tirthankara lakshana).
  if (near) {
    for (const side of SIGNS) {
      k.ellipsoid(key, cx + side * 0.154 * s, hy - 0.056 * s, cz - 0.002 * s,
        0.025 * s, 0.090 * s, 0.036 * s, 10, 14, 0.97, 0.94)
    }
  }

  // Paired straight kayotsarga legs firmly grounded on lotus pedestal top with
  // upper thighs meeting smoothly beneath the rounded lower pelvic taper.
  const legRows = near ? [
    [0.012, 0.090, 0.068, 0.074,  0.000],
    [0.086, 0.092, 0.078, 0.084, -0.004],
    [0.172, 0.092, 0.104, 0.110, -0.008],
    [0.256, 0.094, 0.100, 0.106,  0.006],
    [0.330, 0.092, 0.130, 0.130,  0.008],
    [0.408, 0.096, 0.152, 0.154,  0.008],
    [0.474, 0.098, 0.160, 0.162,  0.008],
    [0.514, 0.100, 0.150, 0.154,  0.006],
  ] : [
    [0.012, 0.092, 0.070, 0.076, 0.000],
    [0.176, 0.094, 0.102, 0.106, -0.006],
    [0.260, 0.096, 0.100, 0.104, 0.005],
    [0.484, 0.098, 0.156, 0.156, 0.006],
  ]
  for (const side of SIGNS) {
    const rings = legRows.map(([t, xo, rx, rz, zo]) =>
      anRing(cx + side * xo * s, y0 + t * H, cz + zo * s, rx * s, rz * s, limbSegs)
    )
    k.smoothTube(key, rings, 0.99, true, false, (i, j, p, n) => {
      const inner = (p[0] - cx) * side < 0 ? 0.93 : 1.0
      return inner * (0.95 + 0.05 * Math.max(0, n[2]))
    })
    if (near) {
      k.ellipsoid(key, cx + side * 0.094 * s, y0 + 0.266 * H, cz + 0.048 * s,
        0.068 * s, 0.074 * s, 0.068 * s, 8, 12, 1.0, 0.96)
    }
    k.ellipsoid(key, cx + side * 0.090 * s, y0 + 0.020 * H, cz + 0.064 * s,
      0.074 * s, 0.036 * s, 0.134 * s, near ? 8 : 5, near ? 12 : 8, 0.97, 0.92)
  }

  // Close-hanging kayotsarga arms curving organically out of rounded deltoids
  // (upper arm z & width match torso chest plane to avoid diagonal peg seams).
  const armRows = near ? [
    [0.370, 0.308, 0.032, 0.042,  0.018], // relaxed fingertips beside thigh
    [0.408, 0.322, 0.046, 0.054,  0.016], // palm flat toward thigh
    [0.460, 0.330, 0.052, 0.056,  0.012], // wrist
    [0.528, 0.334, 0.070, 0.074,  0.006], // forearm
    [0.592, 0.334, 0.084, 0.088,  0.002], // elbow
    [0.650, 0.328, 0.102, 0.110,  0.004], // full upper arm / bicep
    [0.696, 0.312, 0.114, 0.124,  0.006], // rounded outer shoulder curve
    [0.730, 0.286, 0.118, 0.128,  0.008], // flush rounded deltoid cap
    [0.756, 0.242, 0.104, 0.116,  0.008], // merging smoothly into trapezius
    [0.774, 0.192, 0.080, 0.098,  0.006], // buried inside upper chest
  ] : [
    [0.374, 0.314, 0.038, 0.050,  0.014],
    [0.462, 0.330, 0.052, 0.054,  0.010],
    [0.596, 0.332, 0.082, 0.086,  0.002],
    [0.728, 0.284, 0.112, 0.120,  0.006],
  ]
  for (const side of SIGNS) {
    const rings = armRows.map(([t, xo, rx, rz, zo]) =>
      anRing(cx + side * xo * s, y0 + t * H, cz + zo * s, rx * s, rz * s, limbSegs)
    )
    k.smoothTube(key, rings, 0.99, true, true, (i, j, p, n) => {
      const t = armRows[i][0]
      const inner = t >= 0.68 ? 1.0 : ((p[0] - cx) * side < 0 ? 0.93 : 1.0)
      return inner * (0.96 + 0.04 * Math.max(0, n[2]))
    })
  }

  // Carved dome-shaped chattra parasol floating cleanly above crown + solid
  // recessed scalloped prabhavali halo medallion tucked against the back wall.
  if (near) {
    k.ellipsoid('jainSculpt', cx, hy + 0.236 * s, cz - 0.11 * s,
      0.38 * s, 0.022 * s, 0.18 * s, 8, 22, 0.88, 0.90)
    k.ellipsoid('jainSculpt', cx, hy + 0.260 * s, cz - 0.11 * s,
      0.32 * s, 0.056 * s, 0.16 * s, 10, 22, 0.94, 0.95)
    k.ellipsoid('jainSculpt', cx, hy + 0.03 * s, cz - 0.24 * s,
      0.36 * s, 0.29 * s, 0.038 * s, 16, 36, 0.80, 0.82,
      (px, py, pz) => {
        const ang = Math.atan2(py / (0.29 * s), px / (0.36 * s))
        const sc = 1 + 0.038 * Math.cos(ang * 16)
        return [px * sc, py * sc, pz]
      })
    k.ellipsoid('jainSculpt', cx, hy + 0.03 * s, cz - 0.226 * s,
      0.27 * s, 0.22 * s, 0.036 * s, 10, 24, 0.86, 0.85)
    for (const side of SIGNS) {
      const vr = []
      for (let t = 0; t <= 6; t++) {
        const u = t / 6
        const vx = cx + side * (0.205 + 0.020 * Math.sin(u * Math.PI * 1.6)) * s
        const vy = y0 + (0.02 + u * 0.27) * H
        const vz = cz - 0.13 * s
        const rad = (0.060 - 0.028 * u) * s
        vr.push(anRing(vx, vy, vz, rad, rad * 0.65, 9))
      }
      k.smoothTube('jainSculpt', vr, 0.84, true, false)
    }
  }
}

// Miniature seated Jina in padmasana for upper niche shrine tympanum.
function buildSeatedJina(k, cx, y0, cz, H) {
  const s = H / 0.85
  // Crossed lotus legs base firmly resting on tympanum shelf.
  k.ellipsoid('jainAttendant', cx, y0 + 0.11 * s, cz + 0.02 * s, 0.30 * s, 0.11 * s, 0.18 * s, 12, 18, 0.98, 0.96)
  const rings = [
    [0.14, 0.165, 0.112], [0.22, 0.156, 0.110], [0.31, 0.138, 0.104],
    [0.40, 0.172, 0.114], [0.47, 0.176, 0.112], [0.515, 0.140, 0.098],
    [0.545, 0.096, 0.084], [0.595, 0.084, 0.078]
  ].map(([t, rx, rz]) => anRing(cx, y0 + t * s, cz, rx * s, rz * s, 16))
  k.smoothTube('jainAttendant', rings, 1.0, false, true)
  // Smooth continuous arms tucked cleanly inside broad shoulders (no ball joints).
  for (const side of SIGNS) {
    const arm = [
      [0.205, side * 0.056 * s, 0.036, 0.038, 0.092],
      [0.215, side * 0.108 * s, 0.040, 0.040, 0.080],
      [0.250, side * 0.154 * s, 0.044, 0.044, 0.056],
      [0.305, side * 0.178 * s, 0.046, 0.046, 0.028],
      [0.365, side * 0.180 * s, 0.050, 0.050, 0.008],
      [0.420, side * 0.160 * s, 0.054, 0.054, -0.002],
      [0.460, side * 0.118 * s, 0.048, 0.048, -0.006],
    ].map(([t, xo, rx, rz, zo]) => anRing(cx + xo, y0 + t * s, cz + zo * s, rx * s, rz * s, 10))
    k.smoothTube('jainAttendant', arm, 0.98, true, true)
  }
  k.ellipsoid('jainAttendant', cx, y0 + 0.642 * s, cz + 0.008 * s, 0.098 * s, 0.118 * s, 0.100 * s, 16, 20, 1.0,
    (i, j, p, n, lp) => {
      const ly = lp[1] - (y0 + 0.642 * s), lx = lp[0] - cx, lz = lp[2] - (cz + 0.008 * s)
      if (lz <= 0) return 0.95
      const ny = ly / (0.118 * s), ax = Math.abs(lx / (0.098 * s))
      const eye = Math.exp(-(((ax - 0.34) / 0.16) ** 2 + ((ny - 0.08) / 0.045) ** 2))
      const lip = Math.exp(-((ax / 0.22) ** 2 + ((ny + 0.34) / 0.032) ** 2))
      return 0.99 - 0.12 * eye - 0.10 * lip
    },
    (px, py, pz) => {
      if (pz > 0) {
        const ny = py / (0.118 * s), ax = Math.abs(px / (0.098 * s))
        pz += 0.006 * s * Math.exp(-(((ny - 0.24) / 0.10) ** 2)) * Math.exp(-((ax / 0.56) ** 2))
        pz += 0.018 * s * Math.exp(-((ax / 0.13) ** 2)) * Math.exp(-(((ny + 0.04) / 0.18) ** 2))
        pz += 0.009 * s * Math.exp(-((ax / 0.24) ** 2)) * Math.exp(-(((ny + 0.34) / 0.07) ** 2))
      }
      return [px, py, pz]
    })
  k.ellipsoid('jainAttendant', cx, y0 + 0.728 * s, cz - 0.004 * s, 0.048 * s, 0.028 * s, 0.048 * s, 8, 12, 0.93, 0.97)
}

// Flanking tribhanga attendant / dikpala relief figure firmly grounded on a
// carved lotus base in paler weathered buff sandstone (matches owner reference).
function buildAttendant(k, cx, y0, cz, H) {
  const s = H / 1.85
  const segs = 16
  const sway = (cx > 0 ? 1 : -1) * 0.050 * s
  // Shallow lotus pedestal cushion directly beneath attendant's feet.
  lotusPedestal(k, cx, y0 - 0.02, cz + 0.01 * s, 0.28 * s, 0.18 * s, 0.095, true)
  const fy = y0 + 0.068
  const torsoBase = fy
  const fH = H - 0.04
  const rings = [
    [0.422,  sway * 0.52, 0.112, 0.068, -0.012],
    [0.456,  sway * 0.64, 0.148, 0.090,  0.002],
    [0.492,  sway * 0.74, 0.164, 0.102,  0.004],
    [0.530,  sway * 0.80, 0.136, 0.098,  0.004],
    [0.600,  sway * 0.44, 0.160, 0.108,  0.006],
    [0.660,  sway * 0.04, 0.178, 0.114,  0.006],
    [0.710, -sway * 0.18, 0.170, 0.110,  0.004],
    [0.748, -sway * 0.24, 0.136, 0.096,  0.002],
    [0.774, -sway * 0.24, 0.088, 0.078,  0.002],
    [0.812, -sway * 0.24, 0.078, 0.070,  0.004],
  ].map(([t, xo, rx, rz, zo]) => anRing(cx + xo, torsoBase + t * fH, cz + zo * s, rx * s, rz * s, segs))
  k.smoothTube('jainAttendant', rings, 0.98, true, true)
  // Grounded legs starting squarely inside sculpted feet on lotus cushion top!
  for (const side of SIGNS) {
    const leg = [
      [0.005, side * 0.068 * s, 0.048, 0.050],
      [0.14, side * 0.070 * s + sway * 0.28, 0.058, 0.060],
      [0.25, side * 0.070 * s + sway * 0.50, 0.070, 0.072],
      [0.37, side * 0.066 * s + sway * 0.60, 0.092, 0.094],
      [0.48, side * 0.062 * s + sway * 0.58, 0.102, 0.104],
    ].map(([t, xo, rx, rz]) => anRing(cx + xo, torsoBase + t * fH, cz + 0.004 * s, rx * s, rz * s, 10))
    k.smoothTube('jainAttendant', leg, 0.97, true, false)
    // Planted sculpted feet resting squarely on lotus cushion.
    k.ellipsoid('jainAttendant', cx + side * 0.068 * s, torsoBase + 0.016 * fH, cz + 0.042 * s,
      0.052 * s, 0.028 * s, 0.088 * s, 8, 12, 0.96, 0.94)
  }
  // Smooth continuous arms merging flush with rounded torso shoulders.
  for (const side of SIGNS) {
    const arm = [
      [0.486, side * 0.164 * s + sway * 0.42, 0.032, 0.038, 0.016],
      [0.548, side * 0.180 * s + sway * 0.24, 0.042, 0.044, 0.010],
      [0.616, side * 0.182 * s + sway * 0.04, 0.050, 0.054, 0.004],
      [0.684, side * 0.168 * s - sway * 0.16, 0.062, 0.070, 0.004],
      [0.716, side * 0.150 * s - sway * 0.20, 0.060, 0.068, 0.002],
      [0.740, side * 0.120 * s - sway * 0.22, 0.048, 0.056, 0.000],
    ].map(([t, xo, rx, rz, zo]) => anRing(cx + xo, torsoBase + t * fH, cz + zo * s, rx * s, rz * s, 10))
    k.smoothTube('jainAttendant', arm, 0.98, true, true)
  }
  // Head with carved facial relief & subtle crevice tint + snug kirita crown.
  const hy = torsoBase + 0.850 * fH
  const hcx = cx - sway * 0.24, hcz = cz + 0.01 * s
  k.ellipsoid('jainAttendant', hcx, hy, hcz, 0.098 * s, 0.118 * s, 0.102 * s, 16, 22, 1.0,
    (i, j, p, n, lp) => {
      const lx = lp[0] - hcx, ly = lp[1] - hy, lz = lp[2] - hcz
      if (lz <= 0) return 0.96
      const ny = ly / (0.118 * s), ax = Math.abs(lx / (0.098 * s))
      const eye = Math.exp(-(((ax - 0.34) / 0.16) ** 2 + ((ny - 0.07) / 0.045) ** 2))
      const lip = Math.exp(-((ax / 0.24) ** 2 + ((ny + 0.34) / 0.032) ** 2))
      const nose = Math.exp(-(((ax - 0.11) / 0.07) ** 2 + ((ny + 0.15) / 0.035) ** 2))
      return 0.99 - 0.14 * eye - 0.11 * lip - 0.08 * nose
    },
    (px, py, pz) => {
      if (pz > 0) {
        const ny = py / (0.118 * s), ax = Math.abs(px / (0.098 * s))
        const fw = Math.min(1, pz / (0.048 * s))
        pz += 0.007 * s * fw * Math.exp(-(((ny - 0.22) / 0.10) ** 2)) * Math.exp(-((ax / 0.58) ** 2))
        pz -= 0.006 * s * fw * Math.exp(-(((ax - 0.34) / 0.16) ** 2 + ((ny - 0.07) / 0.055) ** 2))
        pz += 0.024 * s * fw * Math.exp(-((ax / 0.12) ** 2 + ((ny + 0.03) / 0.18) ** 2))
        pz += 0.013 * s * fw * Math.exp(-((ax / 0.24) ** 2 + ((ny + 0.34) / 0.065) ** 2))
      }
      return [px, py, pz]
    })
  k.smoothLoft('jainCarved', hcx, hy + 0.056 * s, hcz - 0.002 * s, 0.092 * s, 0.092 * s, 0.165 * s, FLUTED16_SOFT, [
    [0, 1.02, 0.90], [0.16, 1.04, 1.04], [0.30, 0.88, 0.92], [0.46, 0.90, 1.02],
    [0.66, 0.68, 0.96], [0.84, 0.44, 1.02], [1, 0.20, 0.90]
  ], true)
}

// Smooth sculpted multi-cusped foliated torana arch using welded smoothTube normals.
// Uses sin(t*PI*4)^2 so t=0.5 reaches a proud central apex framed by 4 scallops.
function toranaArch(k, x, y, z, w, h, depth, mat = 'jainCarved') {
  const segs = 44
  const profSegs = 12
  const cusp = t => 1 - 0.055 * (Math.sin(t * Math.PI * 4) ** 2)
  const rings = []
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    const a = Math.PI * (1 - t)
    const ca = Math.cos(a), sa = Math.sin(a)
    const c = cusp(t)
    const rxC = w * 0.50 * c, ryC = h * 0.98 * c
    const cx = x + ca * rxC, cy = y + sa * ryC
    const radW = w * 0.046, radD = depth * 0.50
    const row = []
    for (let j = 0; j < profSegs; j++) {
      const th = (j / profSegs) * TAU
      const rOff = Math.cos(th) * radW
      const zOff = Math.sin(th) * radD
      row.push([cx + ca * rOff, cy + sa * rOff, z + zOff])
    }
    rings.push(row)
  }
  k.smoothTube(mat, rings, 1.01, true, true)
}

// Dense carved dentil / beaded lotus-petal frieze proud of a horizontal band.
function bossFrieze(k, x, y, z, w, count, rMax = 0.075, mat = 'jainCarved') {
  const n = Math.max(count, Math.round(count * 1.65))
  const step = w / n
  const r = Math.min(step * 0.36, rMax * 0.72)
  for (let i = 0; i < n; i++) {
    const bx = x + (i + 0.5) * step - w * 0.5
    k.box(mat, bx, y - r * 0.78, z + r * 0.38, r * 1.48, r * 1.56, r * 0.76, i % 2 ? 1.03 : 0.95, 0.88, CUT)
  }
}

// Carved recessed window / niche for upper tower levels & temple jangha walls.
function ornateMiniNiche(k, x, y, z, w, h, mat = 'jainCarved', near = true) {
  k.box('jainDeep', x, y, z - 0.05, w, h, 0.20, 0.78, 1, SQ, 0.82)
  for (const s of SIGNS) {
    k.box(mat, x + s * w * 0.56, y - 0.06, z + 0.08, w * 0.16, h + 0.12, 0.24, 0.96, 1, SQ)
  }
  k.box(mat, x, y - 0.10, z + 0.12, w * 1.44, 0.13, 0.38, 0.90, 1, CUT)
  k.box(mat, x, y + h, z + 0.15, w * 1.58, 0.15, 0.48, 1.06, 1.12, CUT)
  if (near) {
    k.loft(mat, x, y + h + 0.15, z + 0.13, w * 0.70, 0.27, h * 0.27, CUT, [
      [0, 1.0, 0.96], [0.52, 0.70, 1.06], [1, 0.20, 0.90]
    ], true)
  }
}

// Complete cardinal Adinatha sculptural shrine composition matching the owner's
// reference photographs (deep dark-umber recess, paired carved kumbha pilasters
// with ghata-pallava capitals, paler flanking tribhanga attendants, mini seated
// Jina rathika, scalloped torana arch, upper miniature frieze band).
function buildMainShrineFace(k, y, zFace, near = true) {
  const nicheW = 1.62, nicheH = 3.22, baseY = y + 0.96
  // Deep dark-umber recessed sandstone sanctum backing for crisp sculptural depth.
  k.box('jainDeep', 0, baseY - 0.06, zFace - 0.08, nicheW + 0.16, nicheH + 1.08, 0.28, 0.78, 1, SQ, 0.80)
  // Recessed inner side reveals framing the darker Adinatha sculpture.
  for (const s of SIGNS) {
    k.box('jainWall', s * (nicheW * 0.5 + 0.14), baseY - 0.04, zFace + 0.18, 0.28, nicheH + 0.96, 0.72, 0.84, 1, SQ, 0.82)
  }
  // Double-lotus pedestal seated firmly on the niche sill.
  lotusPedestal(k, 0, baseY, zFace + 0.34, 0.62, 0.34, 0.32, near)
  // Main standing Digambara Adinatha sculpture in kayotsarga posture.
  buildAdinatha(k, 0, baseY + 0.31, zFace + 0.36, near ? 2.86 : 2.78, near)

  // Molded sill & carved balustrade frieze directly beneath the Tirthankara niche.
  k.box('jainCarved', 0, baseY - 0.22, zFace + 0.36, nicheW + 0.98, 0.22, 0.86, 0.92, 1, CUT)
  k.box('jainStone', 0, baseY - 0.44, zFace + 0.42, nicheW + 1.24, 0.22, 0.96, 0.86, 1.08, CUT)
  if (near) {
    bossFrieze(k, 0, baseY - 0.11, zFace + 0.78, nicheW + 0.46, 9, 0.085)
    for (const s of SIGNS) {
      for (let j = 0; j < 3; j++) {
        k.box('jainCarved', s * 1.16, baseY - 0.58 - j * 0.14, zFace + 0.56 - j * 0.09,
          0.74 - j * 0.14, 0.14, 0.66 - j * 0.12, 0.90 + j * 0.04, 1.06, CUT)
      }
    }
  }

  // Paired monumental carved pilasters flanking the central niche.
  for (const s of SIGNS) {
    const px = s * 1.16
    jainPillar(k, px, y + 0.46, zFace + 0.50, 0.20, 4.18, 'jainCarved', near)
    k.box('jainCarved', px, y + 4.64, zFace + 0.52, 0.86, 0.22, 0.86, 1.04, 1.10, CUT)
    k.box('jainStone', px, y + 4.86, zFace + 0.54, 1.00, 0.18, 0.98, 1.06, 1.04, CUT)
  }

  // Upper niche hood: scalloped foliated torana arch anchored directly inside
  // flanking pilaster shafts (x = ±1.16) + miniature seated Jina.
  if (near) {
    toranaArch(k, 0, baseY + 2.96, zFace + 0.50, 2.18, 1.12, 0.24, 'jainCarved')
    const my = baseY + 3.26
    k.box('jainDeep', 0, my, zFace + 0.30, 0.56, 0.62, 0.18, 0.76, 1, SQ, 0.80)
    k.box('jainCarved', 0, my - 0.07, zFace + 0.42, 0.76, 0.08, 0.34, 1.02, 1.08, CUT)
    for (const s of SIGNS) k.box('jainCarved', s * 0.32, my, zFace + 0.40, 0.10, 0.62, 0.22, 1.04, 1, CUT)
    k.loft('jainCarved', 0, my + 0.62, zFace + 0.38, 0.48, 0.32, 0.26, CUT, [
      [0, 1.0, 0.98], [0.45, 0.76, 1.06], [0.8, 0.45, 1.02], [1, 0.22, 0.92]
    ], true)
    buildSeatedJina(k, 0, my + 0.02, zFace + 0.50, 0.52)
  }
  // Stepped Maru-Gurjara projecting lintel, pediment cornice & upper miniature relief band.
  k.box('jainCarved', 0, y + 5.02, zFace + 0.48, 3.16, 0.26, 1.14, 1.02, 1.08, CUT)
  k.box('jainStone', 0, y + 5.28, zFace + 0.54, 3.46, 0.22, 1.30, 1.06, 1.10, CUT)
  if (near) {
    bossFrieze(k, 0, y + 5.15, zFace + 1.05, 2.95, 14, 0.078)
    // Miniature seated-niche frieze band mirroring the dense carved course above
    // the main Adinatha lintel in the owner's reference photograph.
    for (let mIdx = -2; mIdx <= 2; mIdx++) {
      const rx = mIdx * 0.56
      k.box('jainDeep', rx, y + 5.52, zFace + 0.36, 0.32, 0.36, 0.14, 0.76, 1, SQ, 0.80)
      k.box('jainCarved', rx, y + 5.88, zFace + 0.40, 0.44, 0.10, 0.22, 1.04, 0.82, CUT)
    }
  }

  // Flanking outer pratiratha niches with carved lotus corbels & paler tribhanga attendants.
  for (const s of SIGNS) {
    const ax = s * 2.18
    const ay = y + 0.92
    k.box('jainDeep', ax, ay, zFace - 0.18, 0.80, 2.18, 0.24, 0.78, 1, SQ, 0.80)
    k.box('jainCarved', ax, ay - 0.20, zFace + 0.08, 1.08, 0.20, 0.60, 0.92, 1.18, CUT)
    k.box('jainCarved', ax, ay - 0.42, zFace + 0.04, 0.76, 0.22, 0.48, 0.84, 1.38, CUT)
    for (const t of SIGNS) {
      jainPillar(k, ax + t * 0.44, ay, zFace + 0.08, 0.095, 2.18, 'jainCarved', near)
    }
    if (near) {
      buildAttendant(k, ax, ay + 0.02, zFace + 0.06, 1.82)
      k.loft('jainCarved', ax, ay + 2.20, zFace + 0.06, 0.64, 0.42, 0.86, CUT, [
        [0.00, 1.08, 0.90], [0.18, 0.94, 1.05], [0.22, 1.00, 0.88],
        [0.45, 0.78, 1.06], [0.50, 0.84, 0.90], [0.74, 0.54, 1.05], [1.00, 0.20, 0.92]
      ], true)
    } else {
      k.box('jainCarved', ax, ay + 2.18, zFace + 0.06, 1.02, 0.56, 0.56, 1.0, 0.3, CUT)
    }
    jainPillar(k, s * 2.94, y + 0.42, zFace - 0.18, 0.21, 4.18, 'jainCarved', near)
  }
}

// Graceful projecting balcony with carved balustrade, pillars & sloping chhajja.
function buildBalcony(k, zFace, y, w, h, near = true) {
  k.box('jainStone', 0, y - 0.20, zFace + 0.44, w + 0.36, 0.20, 1.08, 0.90, 1.08, CUT)
  if (near) {
    for (const s of SIGNS) {
      for (let j = 0; j < 3; j++) {
        k.box('jainCarved', s * w * 0.34, y - 0.38 - j * 0.14, zFace + 0.42 - j * 0.09,
          0.34 - j * 0.05, 0.14, 0.62 - j * 0.10, 0.92, 1.08, CUT)
      }
    }
  }
  // Deep dark recessed interior opening behind balustrade.
  k.box('jainDeep', 0, y, zFace - 0.06, w * 0.72, h, 0.24, 0.74, 1, SQ, 0.78)
  k.box('jainCarved', 0, y, zFace + 0.82, w, 0.48, 0.16, 0.96, 1, SQ)
  if (near) bossFrieze(k, 0, y + 0.24, zFace + 0.90, w * 0.9, 8, 0.075)
  for (const s of SIGNS) {
    jainPillar(k, s * w * 0.42, y + 0.48, zFace + 0.80, 0.10, h - 0.48, 'jainCarved', near)
  }
  k.box('jainCarved', 0, y + h, zFace + 0.46, w + 0.58, 0.18, 1.26, 1.04, 1.12, CUT)
  k.box('jainStone', 0, y + h + 0.18, zFace + 0.42, w + 0.40, 0.14, 1.04, 1.06, 0.96, CUT)
}

// Kirti Stambha 7-storey Maru-Gurjara tower (Phase 05.9G realistic sandstone
// recovery matching owner wide & close-up reference photographs).
function buildTower(k, near, mid) {
  // Multi-course molded jagati plinth (replaces flat beige tray of 05.9F while
  // keeping exact footprint 12.6×12.6m and court coping anchor at 0.75m).
  k.box('jainWall', 0, -2.7, 0, 12.6, 3.04, 12.6, 0.86, 1, SQ)
  if (mid) {
    k.box('jainCarved', 0, 0.34, 0, 12.88, 0.14, 12.88, 0.92, 0.98, SQ)
    k.box('jainWall', 0, 0.48, 0, 12.56, 0.14, 12.56, 0.84, 1.0, SQ)
    k.box('jainCarved', 0, 0.62, 0, 12.92, 0.16, 12.92, 1.02, 0.98, SQ)
    k.box('jainStone', 0, 0.78, 0, 12.64, 0.13, 12.64, 1.04, 1.0, SQ)
    // Stepped molded adhishthana plinth directly beneath the sapta-ratha shaft.
    k.box('jainCarved', 0, 0.91, 0, 9.86, 0.18, 9.86, 0.88, 0.96, RATHA_BOLD)
    k.box('jainWall', 0, 1.09, 0, 9.48, 0.16, 9.48, 0.82, 1.0, RATHA_BOLD)
    k.box('jainCarved', 0, 1.25, 0, 9.54, 0.18, 9.54, 1.04, 0.93, RATHA_BOLD)
  } else {
    k.box('jainStone', 0, 0.34, 0, 12.84, 0.57, 12.84, 0.96, 1, SQ)
  }

  // Slender tapering 7-storey Maru-Gurjara profile (~23.3m total with low chhatri).
  const levels = [1.43, 4.45, 10.65, 13.75, 16.25, 18.45, 20.30]
  const widths = [8.14, 7.08, 5.44, 4.66, 4.10, 3.80]
  for (let i = 0; i < 6; i++) {
    const y = levels[i], h = levels[i + 1] - y
    const w = widths[i]
    const shape = mid ? RATHA : CUT
    // Coursed sandstone tier core (jainWall) + carved moldings (jainCarved).
    // Clean chamfered horizontal cornice/plinth ledges eliminate sawtooth fins.
    const ledgeShape = (i === 0 || i === 1) ? CUT : shape
    k.box('jainWall', 0, y, 0, w, h - 0.18, w, 0.94, 0.982, shape)
    k.box('jainCarved', 0, y, 0, w + 0.34, 0.30, w + 0.34, 0.90, 0.96, ledgeShape)
    k.box('jainCarved', 0, y + h - 0.38, 0, w + 0.32, 0.22, w + 0.32, 1.00, 1.06, ledgeShape)
    k.box('jainStone', 0, y + h - 0.16, 0, w + 0.42, 0.16, w + 0.42, 1.04, 0.98, ledgeShape)

    if (!mid) continue
    k.four(side => {
      const z = w * 0.5
      if (i === 0 && side === 0) {
        // South carved entrance portal (grounded on top of south stair).
        k.box('jainCarved', 0, y - 0.52, z + 0.22, 1.98, 2.75, 0.56, 0.92, 1, CUT)
        k.box('jainDeep', 0, y - 0.44, z + 0.46, 1.24, 2.18, 0.20, 0.72, 1, SQ, 0.76)
        for (const s of SIGNS) jainPillar(k, s * 0.78, y - 0.44, z + 0.50, 0.13, 2.22, 'jainCarved', near)
        k.box('jainCarved', 0, y + 1.82, z + 0.52, 2.20, 0.22, 0.76, 1.06, 1.12, CUT)
      } else if (i === 0) {
        ornateMiniNiche(k, 0, y + 0.52, z + 0.08, 1.12, 1.56, 'jainCarved', near)
      } else if (i === 1) {
        buildMainShrineFace(k, y, z * 1.0225 + 0.04, near)
      } else if (i === 2) {
        ornateMiniNiche(k, 0, y + 0.46, z + 0.08, 1.22, 1.72, 'jainCarved', near)
      } else if (i === 3) {
        buildBalcony(k, z, y + 0.34, 2.10, 1.54, near)
      } else {
        ornateMiniNiche(k, 0, y + 0.32, z + 0.06, 0.96, h * 0.50, 'jainCarved', near)
      }

      if (near && i !== 1) {
        // Vertical ratha pilasters & mid-height shadow band to break blank wall faces.
        for (const s of SIGNS) {
          jainPillar(k, s * w * 0.31, y + 0.32, z * 0.91, 0.13, h - 0.70, 'jainCarved', false)
          k.box('jainCarved', s * w * 0.31, y + h * 0.48, z * 0.94, 0.44, 0.14, 0.38, 1.02, 1.08, CUT)
        }
        bossFrieze(k, 0, y + 0.17, z + 0.32, w * 0.54, 7, 0.075)
        if (i >= 2) {
          bossFrieze(k, 0, y + h - 0.27, z + 0.31, w * 0.64, 9, 0.07)
        }
      }
    })
  }

  // Summit open 12-pillared pavilion (chhatri) flaring gracefully on stepped
  // corbel brackets + thin overhanging chhajja + LOW shallow hipped roof
  // (matches owner wide reference photo instead of chunky 05.9F block stack!).
  const pBase = 20.30
  k.box('jainStone', 0, pBase, 0, 5.14, 0.30, 5.14, 0.90, 1.10, CUT)
  k.box('jainCarved', 0, pBase + 0.30, 0, 5.42, 0.18, 5.42, 1.04, 1.06, CUT)
  const pY = pBase + 0.48
  const pH = 2.48
  k.four(() => {
    for (const u of [-2.26, -0.75, 0.75]) {
      jainPillar(k, u, pY, 2.26, 0.18, pH, 'jainCarved', near)
    }
    k.box('jainCarved', 0, pY, 2.26, 4.52, 0.42, 0.20, 0.94, 1, SQ)
    if (near) {
      bossFrieze(k, 0, pY + 0.21, 2.36, 4.24, 12, 0.068)
      for (const cx of [-1.50, 0, 1.50]) {
        toranaArch(k, cx, pY + pH - 0.78, 2.26, 1.30, 0.64, 0.22, 'jainCarved')
      }
      // Deeply stepped underside bracket cornice.
      for (let j = 0; j < 3; j++) {
        k.box('jainCarved', 0, pBase - 0.48 + j * 0.16, 1.92 + j * 0.16, 2.9 + j * 0.5, 0.16, 0.48, 0.88 + j * 0.05, 1.08, CUT)
      }
    }
  })

  // Crisp overhanging sloping chhajja + sleek low shallow pyramidal roof + finial.
  const rY = pY + pH
  k.box('jainCarved', 0, rY, 0, 5.20, 0.16, 5.20, 0.76, 1.12, CUT)
  k.box('jainStone', 0, rY + 0.16, 0, 6.26, 0.14, 6.26, 1.04, 0.90, CUT)
  // Low shallow stepped hipped crown (total roof height ~0.78m, matching photo!).
  k.loft('jainWall', 0, rY + 0.30, 0, 2.76, 2.76, 0.74, mid ? CUT : SQ, [
    [0.00, 1.00, 0.96], [0.28, 0.86, 1.02], [0.34, 0.88, 0.88],
    [0.64, 0.56, 1.04], [0.70, 0.58, 0.90], [1.00, 0.24, 0.96]
  ], true)
  const ty = rY + 1.04
  k.smoothLoft('jainCarved', 0, ty, 0, 0.58, 0.58, 0.24, mid ? FLUTED24 : OCT, [
    [0, 0.65, 0.88], [0.42, 1.02, 1.06], [0.72, 0.98, 1.02], [1, 0.54, 0.86]
  ], true)
  k.smoothLoft('jainStone', 0, ty + 0.24, 0, 0.26, 0.26, 0.54, FLUTED16, [
    [0, 0.85, 0.92], [0.28, 0.68, 0.86], [0.58, 0.98, 1.08], [0.82, 0.42, 0.96], [1, 0.10, 1.04]
  ], true)
}

// Adjacent Maru-Gurjara / Solanki Digambara Jain temple (east of Kirti Stambha).
// Calibrated closer to owner wide elevation reference: prouder multi-course
// molded jagati plinth, wider richly banded mandapa with projecting central
// bhadra balcony window, low saucer-like pale sandstone corbelled dome, and
// soaring tightly-clustered sekhari shikhara. Zero Hindu saffron dhwajas!
function buildJainTemple(k, near, mid) {
  const ox = 13.72, L = 13.8, W = 9.8, H = 12.6, r = 2.84
  const sx = ox - L * 0.22 // sanctum center
  const mx = ox + L * 0.13 // mandapa center
  const floor = 1.24, eave = 4.65, my = 4.25, mr = 3.16

  // 5-course deeply molded jagati plinth (khura / kumbha / kalasha / kapota)
  // matching the crisp horizontal light-and-shadow rhythm in the reference photo.
  k.box('jainWall', ox - L * 0.03, -2.7, 0, L * 0.92, floor + 1.88, W * 0.98, 0.82, 1, SQ)
  if (mid) {
    k.box('jainCarved', ox - L * 0.03, floor - 0.82, 0, L * 0.96, 0.16, W * 1.04, 0.90, 0.96, SQ)
    k.box('jainWall', ox - L * 0.03, floor - 0.66, 0, L * 0.92, 0.16, W * 0.99, 0.80, 1.0, SQ)
    k.box('jainCarved', ox - L * 0.03, floor - 0.50, 0, L * 0.95, 0.16, W * 1.03, 0.98, 0.97, SQ)
    k.box('jainWall', ox - L * 0.03, floor - 0.34, 0, L * 0.92, 0.14, W * 0.99, 0.84, 1.0, SQ)
    k.box('jainCarved', ox - L * 0.03, floor - 0.20, 0, L * 0.97, 0.20, W * 1.05, 1.05, 0.98, SQ)
  } else {
    k.box('jainStone', ox - L * 0.03, floor - 0.82, 0, L * 0.96, 0.82, W * 1.04, 0.92, 1, SQ)
  }

  // Sanctum (garbhagriha) jangha walls with carved vedibandha horizontal moldings.
  k.box('jainWall', sx, floor, 0, r * 2.02, eave - floor, r * 2.02, 0.95, 1, mid ? RATHA : CUT)
  k.box('jainCarved', sx, floor, 0, r * 2.24, 0.44, r * 2.24, 0.90, 0.92, mid ? RATHA : CUT)
  k.box('jainCarved', sx, eave - 0.48, 0, r * 2.36, 0.48, r * 2.36, 1.04, 1.09, mid ? RATHA : CUT)
  if (mid) {
    for (const s of SIGNS) {
      ornateMiniNiche(k, sx, floor + 1.04, s * (r + 0.08), 1.02, 1.62, 'jainCarved', near)
      if (near) {
        for (const t of SIGNS) {
          jainPillar(k, sx + t * r * 0.48, floor + 0.44, s * (r * 0.94), 0.14, eave - floor - 0.92, 'jainCarved', false)
        }
        bossFrieze(k, sx, floor + 0.22, s * (r + 0.18), r * 1.24, 9, 0.075)
        // Lower horizontal vedibandha shadow courses hugging the sanctum ratha wall.
        k.box('jainCarved', sx, floor + 0.56, 0, r * 2.12, 0.14, r * 2.12, 0.92, 1, mid ? RATHA : CUT)
        k.box('jainCarved', sx, floor + 0.84, 0, r * 2.18, 0.12, r * 2.18, 1.03, 1, mid ? RATHA : CUT)
      }
    }
    // West rear face niche.
    k.rotate(3)
    ornateMiniNiche(k, 0, floor + 1.04, -(sx - r - 0.08), 1.02, 1.62, 'jainCarved', near)
    k.rotate(0)
  }

  // Soaring clustered Sekhari Maru-Gurjara Shikhara with ribbed horizontal
  // bhumi-amalaka bands & tight clustering urushringa turrets.
  const top = H * 0.92, rise = top - eave
  const nSeg = near ? 18 : mid ? 9 : 4
  const prof = [[0, 1.0, 0.96]]
  for (let i = 1; i <= nSeg; i++) {
    const t = i / nSeg
    const rad = 0.25 + 0.75 * Math.pow(1 - Math.pow(t, 1.7), 0.66)
    if (near && i < nSeg) {
      prof.push([t - 0.012, rad + 0.022, 0.86], [t - 0.003, rad + 0.028, 1.05])
    }
    prof.push([t, rad, i % 2 ? 0.91 : 1.02])
  }
  k.loft('jainStone', sx, eave, 0, r, r, rise, mid ? RATHA : CUT, prof, true)

  if (mid) {
    const rings = near ? [
      [8, 0.92, 0.25, 0.38, 0.00], // lower shoulder turrets tightly hugging spire
      [4, 0.80, 0.28, 0.52, 0.12], // tall cardinal mid urushringas
      [4, 0.64, 0.22, 0.40, 0.38], // upper cardinal spirelets
    ] : [
      [4, 0.88, 0.25, 0.48, 0.04],
    ]
    for (const [cnt, radF, rrF, hF, yOff] of rings) {
      for (let i = 0; i < cnt; i++) {
        const ang = (TAU * i) / cnt
        const ux = sx + Math.sin(ang) * r * radF
        const uz = Math.cos(ang) * r * radF
        const rr = r * rrF, th = rise * hF, ty = eave + rise * yOff - 0.14
        const uSeg = near ? 12 : 6
        const uProf = [[0, 1.0, 0.94]]
        for (let kIdx = 1; kIdx <= uSeg; kIdx++) {
          const ut = kIdx / uSeg
          const ur = 0.22 + 0.78 * Math.pow(1 - Math.pow(ut, 1.65), 0.68)
          if (near && kIdx < uSeg) {
            uProf.push([ut - 0.018, ur + 0.024, 0.85], [ut - 0.004, ur + 0.030, 1.04])
          }
          uProf.push([ut, ur, kIdx % 2 ? 0.91 : 1.02])
        }
        k.loft('jainCarved', ux, ty, uz, rr, rr, th, mid ? RATHA : OCT, uProf, true)
        k.smoothLoft('jainStone', ux, ty + th, uz, rr * 0.44, rr * 0.44, rr * 0.56, FLUTED16, [
          [0, 0.72, 0.90], [0.35, 1.0, 1.05], [0.62, 0.55, 0.94], [1, 0.12, 1.02]
        ], true)
      }
    }
    // Projecting cardinal bhadra window niches at base of shikhara spine.
    if (near) {
      for (const s of SIGNS) {
        ornateMiniNiche(k, sx, eave + 0.65, s * (r * 0.94), 0.74, 0.92, 'jainCarved', false)
      }
    }
  }
  // Crown amalaka + kalasha finial (zero flag!).
  k.smoothLoft('jainCarved', sx, top, 0, r * 0.34, r * 0.34, 0.58, near ? FLUTED24 : OCT, [
    [0, 0.62, 0.88], [0.32, 1.0, 1.06], [0.68, 0.96, 1.02], [1, 0.54, 0.86]
  ], true)
  k.smoothLoft('jainStone', sx, top + 0.58, 0, r * 0.17, r * 0.17, 0.82, FLUTED16, [
    [0, 0.86, 0.90], [0.3, 0.65, 0.86], [0.58, 0.96, 1.08], [0.82, 0.42, 0.96], [1, 0.10, 1.04]
  ], true)

  // Antarala connector + proud wide ornate mandapa matching photo proportions.
  k.box('jainWall', ox - L * 0.04, floor, 0, L * 0.25, my - floor, W * 0.46, 0.84, 1, SQ)
  k.box('jainWall', mx, floor, 0, mr * 1.66, my - floor, mr * 1.66, 0.95, 1, SQ)
  k.box('jainDeep', ox + L * 0.05, floor, 0, 0.18, (my - floor) * 0.78, W * 0.16, 0.70, 1, SQ, 0.76)
  if (mid) {
    for (const s of SIGNS) {
      // Tightly framed vedibandha & upper cornice shadow courses along mandapa wall.
      for (const [ry, rh, proj, tint] of [
        [0.09, 0.20, 0.20, 0.90], [0.24, 0.14, 0.18, 1.03],
        [0.42, 0.16, 0.20, 0.92], [0.78, 0.18, 0.22, 1.00]
      ]) {
        k.box('jainCarved', mx, floor + (my - floor) * ry, s * (mr * 0.83 + proj * 0.30), mr * 1.66, rh, proj, tint, 1, SQ)
      }
      // Prominent projecting central bhadra balcony window with dark opening.
      ornateMiniNiche(k, mx, floor + 1.04, s * (mr * 0.86), 1.32, 1.48, 'jainCarved', near)
      if (near) {
        bossFrieze(k, mx, floor + 0.62, s * (mr * 0.92), mr * 1.50, 11, 0.070)
        for (const t of [-1, 1]) {
          jainPillar(k, mx + t * mr * 0.64, floor + 0.26, s * (mr * 0.85), 0.15, my - floor - 0.56, 'jainCarved', false)
          // Flanking recessed jangha sculptural wall panels.
          k.box('jainDeep', mx + t * mr * 0.44, floor + 1.24, s * (mr * 0.82), 0.62, 1.02, 0.12, 0.78, 1, SQ, 0.82)
        }
      }
    }
    // East pillared entrance porch with flared capitals & shallow carved dome.
    const px = mx + mr * 1.04, py = floor + (my - floor) * 0.82
    for (const s of SIGNS) {
      jainPillar(k, px + mr * 0.22, floor, s * mr * 0.38, 0.17, py - floor, 'jainCarved', near)
    }
    k.box('jainCarved', px, py, 0, mr * 0.98, 0.24, mr * 1.18, 1.04, 1.08, CUT)
    k.smoothLoft('jainStone', px + 0.18, py + 0.24, 0, mr * 0.30, mr * 0.30, mr * 0.24, near ? FLUTED24 : OCT, [
      [0, 1.0, 0.94], [0.55, 0.82, 1.04], [1, 0.25, 0.96]
    ], true)
  }
  // Projecting mandapa cornice & LOW shallow saucer-like pale sandstone dome
  // (smooth turned masonry profile matching owner reference photo!).
  k.box('jainCarved', mx, my, 0, mr * 2.00, 0.26, mr * 2.00, 1.03, 1.06, CUT)
  k.box('jainStone', mx, my + 0.26, 0, mr * 1.86, 0.14, mr * 1.86, 0.96, 1.0, CUT)
  const dmR = mr * 0.90, dmH = dmR * 0.44, dmY = my + 0.40
  const dRows = near ? [
    [0.00, 1.00, 0.94], [0.22, 0.96, 1.02], [0.46, 0.86, 0.98],
    [0.70, 0.68, 1.04], [0.88, 0.42, 0.98], [1.00, 0.14, 1.02]
  ] : [
    [0.00, 1.00, 0.94], [0.52, 0.82, 1.02], [1.00, 0.14, 1.02]
  ]
  k.smoothLoft('jainStone', mx, dmY, 0, dmR, dmR, dmH, mid ? FLUTED24 : OCT, dRows, true)
  k.smoothLoft('jainCarved', mx, dmY + dmH, 0, dmR * 0.16, dmR * 0.16, 0.42, FLUTED16, [
    [0, 0.9, 0.92], [0.45, 1.0, 1.06], [0.75, 0.55, 0.96], [1, 0.12, 1.02]
  ], true)
}

export function buildKirtiComplex(group, m, tier, {court, stairs, rotate}) {
  const near = tier === 2, mid = tier > 0
  // Preserve exact court footprint, coping height (0.75m), and entrance openings
  // required by verify.mjs and summit pavement graph!
  court(29, 17, 4.4, {cx: 6.7, y: 0.06, sideOpenings: [[1, 0, 3.8]]})
  stairs(0, 0.06, 6.34, 3.45, 0.85, 1.85, 5)
  // Temple east approach stair shares the precinct 'pale' batch.
  rotate(1)
  stairs(0, 0.06, 13.72 + 13.8 * 0.43, 9.8 * 0.23, 1.18, 13.8 * 0.088, 7)
  rotate(0)

  const k = makeBatcher(group, m)
  buildTower(k, near, mid)
  buildJainTemple(k, near, mid)
  k.finish()
}
