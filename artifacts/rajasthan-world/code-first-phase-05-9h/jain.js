// Phase 05.9H — Reference-first architectural & sculptural reconstruction for the
// Kirti Stambha complex and adjacent Digambara Jain temple (Chittorgarh, Maru-Gurjara
// style). Features harmonized ashlar/sandstone PBR materials, multi-tiered pitha plinth,
// dense miniature Jina gallery bands, layered phamsana/udgama pediments, natural
// kayotsarga Digambara sculpture anatomy, and restored open recessed East temple entrance.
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

// Helper: 5-face outward relief block (omits hidden -Z rear face to reduce tris & z-fighting).
function reliefSlab(k, key, x, y, z, w, h, d, tint = 1, ao = 1) {
  const x0 = x - w * 0.5, x1 = x + w * 0.5, y0 = y, y1 = y + h, z0 = z, z1 = z + d
  const p = (px, py, pz) => k.pt(px, py, pz)
  const a00 = p(x0, y0, z0), a10 = p(x1, y0, z0), a11 = p(x1, y1, z0), a01 = p(x0, y1, z0)
  const b00 = p(x0, y0, z1), b10 = p(x1, y0, z1), b11 = p(x1, y1, z1), b01 = p(x0, y1, z1)
  k.face(key, tint, b00, b10, b11, b01, ao) // front +Z
  k.face(key, tint * 0.96, b10, a10, a11, b11, ao) // right +X
  k.face(key, tint * 0.96, a00, b00, b01, a01, ao) // left -X
  k.face(key, tint * 1.04, b01, b11, a11, a01, ao) // top +Y
  k.face(key, tint * 0.72, a00, a10, b10, b00, ao) // underside -Y
}

// Carved Maru-Gurjara pilaster with stepped kumbha base, slender fluted/banded shaft,
// fluted ghata-pallava foliage-vase capital, and delicate stepped bracket abacus.
function jainPillar(k, x, y, z, r, h, mat = 'jainCarved', near = true) {
  if (!near) {
    k.disc(mat, x, y, z, r * 0.92, h, 0.95, 0.92, OCT)
    k.box(mat, x, y, z, r * 2.25, h * 0.08, r * 2.25, 0.98, 1, CUT)
    k.box(mat, x, y + h * 0.90, z, r * 2.35, h * 0.10, r * 2.35, 1.03, 1.18, CUT)
    return
  }
  const prof = [
    [0.00, 1.24, 0.88], [0.06, 1.24, 0.96], [0.09, 0.98, 0.86],
    [0.13, 1.06, 1.02], [0.16, 0.86, 0.90], [0.22, 0.82, 0.98],
    [0.36, 0.80, 0.97], [0.40, 0.94, 1.04], [0.43, 0.78, 0.89],
    [0.64, 0.76, 0.98], [0.68, 0.92, 1.04], [0.71, 0.80, 0.90],
    [0.76, 0.88, 0.98], [0.80, 1.06, 1.04], [0.85, 1.16, 1.06],
    [0.90, 0.96, 0.90], [0.94, 1.12, 1.02], [0.97, 1.18, 1.05],
    [1.00, 1.20, 0.98],
  ]
  const outline = r >= 0.17 ? FLUTED24_SOFT : FLUTED16_SOFT
  k.smoothLoft(mat, x, y, z, r, r, h, outline, prof, false)
  // Layered square plinth base + thin delicate projecting abacus brackets (not chunky blocks).
  k.box('jainCarved', x, y, z, r * 2.38, h * 0.055, r * 2.38, 0.92, 1, CUT)
  k.box('jainCarved', x, y + h * 0.935, z, r * 2.38, h * 0.032, r * 2.38, 1.00, 1.08, CUT)
  k.box('jainStone', x, y + h * 0.967, z, r * 2.66, h * 0.033, r * 2.66, 1.04, 1.06, CUT)
  // Fluted ghata-pallava bell collar.
  k.smoothLoft(mat, x, y + h * 0.75, z, r * 1.14, r * 1.14, h * 0.12, outline, [
    [0, 0.76, 0.89], [0.38, 0.94, 1.04], [0.72, 1.05, 1.06], [1, 0.90, 0.88]
  ], false)
}

// Double-lotus pedestal (padmapitha) supporting the Tirthankara sculpture.
function lotusPedestal(k, x, y, z, rx, rz, h, near = true) {
  const segs = near ? 24 : 10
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
// Calibrated directly to the owner's close-up reference photo: broad square-rounded
// classical shoulders merging smoothly into tight straight close-hanging arms,
// calm weathered sandstone face with integral cranial hairline/ushnisha (no beret seam),
// natural V-groin transition into symmetrical calves, carved lotus prabhavali anchored
// flush into the sandstone niche back-slab, and flanking lower-corner devotee reliefs.
function buildAdinatha(k, cx, y0, cz, H, near = true) {
  const s = H / 2.95
  const segs = near ? 24 : 10
  const limbSegs = near ? 14 : 8
  const key = 'jainSculpt'

  // Classical broad-shouldered torso tapering cleanly to slim yogic waist & smooth pelvis cup.
  const torsoRows = near ? [
    // [tH, rx, rz, zOff, chestMod, backMod]
    [0.452, 0.146, 0.088, -0.016, 0.000, 0.000], // seamlessly tucked inside rounded hip-thigh bridge
    [0.470, 0.228, 0.138,  0.002, 0.004, 0.010],
    [0.494, 0.254, 0.152,  0.008, 0.008, 0.016], // rounded hips wrapping upper thighs cleanly
    [0.520, 0.252, 0.152,  0.008, 0.010, 0.016],
    [0.554, 0.232, 0.146,  0.008, 0.012, 0.010],
    [0.588, 0.214, 0.140,  0.010, 0.014, 0.000], // serene yogic waist
    [0.636, 0.258, 0.156,  0.014, 0.022, 0.000], // ribcage swell
    [0.684, 0.296, 0.170,  0.016, 0.032, 0.000], // broad sculptural chest
    [0.720, 0.312, 0.168,  0.014, 0.028, 0.000], // pectoral plane
    [0.746, 0.308, 0.160,  0.010, 0.014, 0.000], // broad square-rounded shoulders
    [0.770, 0.272, 0.144,  0.006, 0.004, 0.000], // natural shoulder-top slope
    [0.794, 0.184, 0.126,  0.004, 0.000, 0.000], // smooth trapezius collar
    [0.812, 0.128, 0.114,  0.006, 0.000, 0.000], // sturdy neck base
    [0.830, 0.120, 0.110,  0.008, 0.000, 0.000], // short compact classical neck
    [0.854, 0.118, 0.108,  0.010, 0.000, 0.000], // blended smoothly inside skull
  ] : [
    [0.458, 0.164, 0.098, -0.010, 0.00, 0.00],
    [0.514, 0.254, 0.152,  0.006, 0.01, 0.02],
    [0.586, 0.212, 0.140,  0.010, 0.01, 0.00],
    [0.722, 0.310, 0.168,  0.014, 0.03, 0.00],
    [0.770, 0.272, 0.144,  0.006, 0.00, 0.00],
    [0.850, 0.120, 0.108,  0.008, 0.00, 0.00],
  ]

  const torsoRings = torsoRows.map(([t, rx, rz, zo, cm, bm]) =>
    anRing(cx, y0 + t * H, cz + zo * s, rx * s, rz * s, segs, (sx, sz) => {
      let x = sx * rx * s
      let z = sz * rz * s
      if (sz > 0) {
        const pec = Math.exp(-((Math.abs(sx) - 0.44) ** 2) / 0.18)
        z += cm * s * sz * (t > 0.67 && t < 0.76 ? pec * 1.05 : 0.60)
        // Soft natural stone navel & sternum relief.
        if (near && t > 0.56 && t < 0.61 && Math.abs(sx) < 0.18) {
          z -= 0.011 * s * sz * (1 - Math.abs(sx) / 0.18)
        }
        if (near && t > 0.685 && t < 0.745 && Math.abs(sx) < 0.14) {
          z -= 0.006 * s * sz
        }
        // Subtle lower abdominal V-contour above thigh join.
        if (t < 0.505 && Math.abs(sx) < 0.20) {
          z -= 0.008 * s * sz * (1 - (t - 0.45) / 0.055) * (1 - Math.abs(sx) / 0.20)
        }
      } else {
        z -= bm * s * (-sz) * (1 - 0.25 * sx * sx)
      }
      return [x, z]
    })
  )
  k.smoothTube(key, torsoRings, 1.0, true, true, (i, j, p, n) => {
    const t = torsoRows[i][0]
    if (t > 0.806 && t < 0.834) return 0.96
    return 0.97 + 0.03 * Math.max(0, n[2])
  })

  // One-piece carved sandstone cranium + sculpted meditative features & integral ushnisha crest
  // (smooth brow arches, closed almond eyelids, straight nose bridge, serene full lips, rounded jaw).
  const hy = y0 + 0.878 * H
  const hrx = 0.158 * s, hry = 0.182 * s, hrz = 0.154 * s
  const hcz = cz + 0.014 * s
  k.ellipsoid(key, cx, hy, hcz, hrx, hry, hrz, near ? 44 : 8, near ? 48 : 10, 1.0,
    near ? (i, j, p, n, lp) => {
      const lx = lp[0] - cx, ly = lp[1] - hy, lz = lp[2] - hcz
      const ny = ly / hry, ax = Math.abs(lx / hrx)
      const hairTint = ny > 0.48 ? 0.955 : 1.0
      if (lz <= 0) return 0.965 * hairTint
      const fw = Math.min(1, lz / (hrz * 0.46))
      const eyeCrease = Math.exp(-(((ax - 0.33) / 0.18) ** 2 + ((ny - 0.065) / 0.036) ** 2))
      const browShade = Math.exp(-(((ax - 0.32) / 0.25) ** 2 + ((ny - 0.18) / 0.055) ** 2))
      const lipPart = Math.exp(-((ax / 0.23) ** 2 + ((ny + 0.325) / 0.028) ** 2))
      return hairTint * (1.0 - fw * (0.064 * eyeCrease + 0.032 * browShade + 0.062 * lipPart))
    } : 1.0,
    (px, py, pz) => {
      const ny = py / hry
      const jaw = ny < 0 ? 1 - 0.18 * ((-ny) ** 1.75) : 1 + 0.03 * Math.sin(ny * Math.PI)
      px *= jaw
      pz *= (ny < -0.26 ? 0.90 : 1.0)
      if (near && pz > 0) {
        const ax = Math.abs(px / hrx)
        const fw = Math.min(1, pz / (hrz * 0.42))
        // Arched Maru-Gurjara brow ridge & subtle orbital hollow with convex closed almond eyelids.
        const browArc = 0.24 - 0.05 * ((ax - 0.24) ** 2)
        pz += 0.012 * s * fw * Math.exp(-(((ny - browArc) / 0.075) ** 2)) * Math.exp(-((ax / 0.64) ** 2))
        const ex = (ax - 0.33) / 0.20, ey = (ny - 0.085) / 0.078
        pz -= 0.011 * s * fw * Math.exp(-(ex * ex + ey * ey))
        pz += 0.013 * s * fw * Math.exp(-(((ax - 0.33) / 0.17) ** 2 + ((ny - 0.092) / 0.036) ** 2))
        // Proportional straight sculpted nose bridge + softly flared nostrils (never sharp pyramid).
        const nBridge = Math.exp(-((ax / 0.13) ** 2)) * Math.exp(-(((ny - 0.02) / 0.21) ** 2))
        const nTip = Math.exp(-((ax / 0.18) ** 2)) * Math.exp(-(((ny + 0.135) / 0.085) ** 2))
        pz += (0.022 * nBridge + 0.016 * nTip) * s * fw
        // Full calm cheeks, sculpted bow lips & graceful oval chin.
        pz += 0.011 * s * fw * Math.exp(-(((ax - 0.42) / 0.24) ** 2 + ((ny + 0.08) / 0.17) ** 2))
        const lipEnv = Math.exp(-((ax / 0.25) ** 2)) * Math.exp(-(((ny + 0.32) / 0.072) ** 2))
        pz += 0.018 * s * fw * lipEnv
        pz -= 0.008 * s * fw * Math.exp(-((ax / 0.22) ** 2)) * Math.exp(-(((ny + 0.325) / 0.022) ** 2))
        pz += 0.016 * s * fw * Math.exp(-((ax / 0.26) ** 2)) * Math.exp(-(((ny + 0.56) / 0.15) ** 2))
      }
      // Subtle integral cranial hairline crest & low classical ushnisha dome on crown top.
      if (ny > 0.46) {
        const ax = px / hrx, az = pz / hrz
        const hEdge = Math.min(1, Math.max(0, (ny - (0.48 - 0.04 * ax * ax)) / 0.10))
        const curlStep = 0.005 * s * hEdge
        px += curlStep * (px / (Math.hypot(px, pz) || 1))
        pz += curlStep * (pz / (Math.hypot(px, pz) || 1))
        const rTop = Math.hypot(ax, az)
        if (ny > 0.70 && rTop < 0.48) {
          py += 0.044 * s * Math.pow(Math.cos((rTop / 0.48) * Math.PI * 0.5), 1.35)
        }
      }
      return [px, py, pz]
    }
  )

  // Compact elongated earlobes tucked closely beside cheeks/neck.
  if (near) {
    for (const side of SIGNS) {
      k.ellipsoid(key, cx + side * 0.148 * s, hy - 0.052 * s, hcz - 0.006 * s,
        0.022 * s, 0.082 * s, 0.032 * s, 8, 12, 0.98, 0.96)
    }
  }

  // Symmetrical straight kayotsarga legs tucked cleanly inside hip bowl (zero groin seam overlap).
  const legRows = near ? [
    [0.010, 0.086, 0.066, 0.072,  0.000],
    [0.086, 0.088, 0.076, 0.082, -0.004],
    [0.174, 0.088, 0.102, 0.108, -0.008],
    [0.258, 0.090, 0.098, 0.106,  0.006],
    [0.338, 0.090, 0.126, 0.128,  0.008],
    [0.412, 0.094, 0.140, 0.142,  0.006],
    [0.464, 0.094, 0.132, 0.134,  0.002],
    [0.496, 0.086, 0.102, 0.104, -0.006],
  ] : [
    [0.010, 0.088, 0.068, 0.074, 0.000],
    [0.176, 0.090, 0.100, 0.104, -0.006],
    [0.262, 0.092, 0.098, 0.102, 0.005],
    [0.472, 0.094, 0.130, 0.132, 0.000],
  ]
  for (const side of SIGNS) {
    const rings = legRows.map(([t, xo, rx, rz, zo]) =>
      anRing(cx + side * xo * s, y0 + t * H, cz + zo * s, rx * s, rz * s, limbSegs)
    )
    k.smoothTube(key, rings, 0.99, true, false, (i, j, p, n) => {
      const inner = (p[0] - cx) * side < 0 ? 0.94 : 1.0
      return inner * (0.96 + 0.04 * Math.max(0, n[2]))
    })
    if (near) {
      k.ellipsoid(key, cx + side * 0.090 * s, y0 + 0.266 * H, cz + 0.044 * s,
        0.064 * s, 0.070 * s, 0.064 * s, 8, 12, 1.0, 0.97)
    }
    k.ellipsoid(key, cx + side * 0.086 * s, y0 + 0.020 * H, cz + 0.060 * s,
      0.072 * s, 0.034 * s, 0.130 * s, near ? 8 : 5, near ? 12 : 8, 0.98, 0.94)
  }

  // Long close-hanging straight kayotsarga arms arching softly off smooth rounded deltoid shoulders.
  const armRows = near ? [
    [0.365, 0.274, 0.022, 0.042, 0.018], // slender fingertips flush beside mid-thigh
    [0.408, 0.282, 0.036, 0.054, 0.016], // inward-facing palm
    [0.456, 0.290, 0.048, 0.054, 0.012], // wrist
    [0.530, 0.300, 0.066, 0.072, 0.006], // forearm
    [0.602, 0.306, 0.078, 0.086, 0.002], // elbow close to waist
    [0.668, 0.310, 0.094, 0.106, 0.006], // upper bicep
    [0.718, 0.308, 0.102, 0.118, 0.008], // outer deltoid curve
    [0.742, 0.290, 0.098, 0.114, 0.008], // curved shoulder-top cap
    [0.760, 0.256, 0.090, 0.108, 0.007], // blended cleanly into torso shoulder
    [0.774, 0.205, 0.072, 0.088, 0.006],
  ] : [
    [0.370, 0.278, 0.030, 0.046, 0.016],
    [0.460, 0.292, 0.048, 0.052, 0.010],
    [0.604, 0.306, 0.076, 0.084, 0.002],
    [0.726, 0.300, 0.100, 0.114, 0.008],
  ]
  for (const side of SIGNS) {
    const rings = armRows.map(([t, xo, rx, rz, zo]) =>
      anRing(cx + side * xo * s, y0 + t * H, cz + zo * s, rx * s, rz * s, limbSegs)
    )
    k.smoothTube(key, rings, 0.99, true, true, (i, j, p, n) => {
      const t = armRows[i][0]
      const inner = t >= 0.70 ? 1.0 : ((p[0] - cx) * side < 0 ? 0.94 : 1.0)
      return inner * (0.96 + 0.04 * Math.max(0, n[2]))
    })
  }

  // Carved sandstone stele backing slab + integrated circular prabhavali halo + anchored
  // chattra umbrella + flanking lower-leg donor acolytes (replaces floating frisbee & leg worms).
  if (near) {
    // Integrated circular smooth molded halo embedded against the back stele (zero buzzsaw teeth).
    k.ellipsoid('jainCarved', cx, hy + 0.01 * s, cz - 0.145 * s,
      0.34 * s, 0.28 * s, 0.040 * s, 14, 28, 0.90, 0.92)
    k.ellipsoid('jainSculpt', cx, hy + 0.01 * s, cz - 0.128 * s,
      0.25 * s, 0.20 * s, 0.036 * s, 12, 24, 0.96, 0.95)
    // Wall-anchored triple chattra bracketed from the recessed back slab (no floating gap).
    k.box('jainCarved', cx, hy + 0.21 * s, cz - 0.15 * s, 0.18 * s, 0.14 * s, 0.16 * s, 0.88, 1, SQ)
    k.ellipsoid('jainCarved', cx, hy + 0.242 * s, cz - 0.06 * s,
      0.32 * s, 0.026 * s, 0.19 * s, 8, 22, 0.92, 0.92)
    k.ellipsoid('jainCarved', cx, hy + 0.274 * s, cz - 0.06 * s,
      0.25 * s, 0.048 * s, 0.15 * s, 10, 20, 0.96, 0.96)
    // Flanking miniature kneeling/standing devotees nestled beside Adinatha's lower calves.
    for (const side of SIGNS) {
      const dx = cx + side * 0.285 * s, dz = cz - 0.055 * s
      k.ellipsoid('jainCarved', dx, y0 + 0.04 * H, dz, 0.088 * s, 0.04 * H, 0.075 * s, 6, 10, 0.90, 0.90)
      k.smoothLoft('jainAttendant', dx, y0 + 0.04 * H, dz, 0.072 * s, 0.058 * s, 0.145 * H, poly(10), [
        [0, 1.04, 0.92], [0.45, 0.92, 0.98], [0.85, 0.96, 1.0], [1, 0.54, 0.94]
      ], true)
      k.ellipsoid('jainAttendant', dx, y0 + 0.21 * H, dz + 0.01 * s, 0.046 * s, 0.052 * s, 0.048 * s, 8, 12, 0.97, 0.95)
    }
  }
}

// Miniature seated Jina in dhyana-mudra for upper niche tympanum (classical broad-shouldered proportions).
function buildSeatedJina(k, cx, y0, cz, H) {
  const s = H / 0.85
  // Wide crossed lotus legs base firmly seated on shelf.
  k.ellipsoid('jainAttendant', cx, y0 + 0.105 * s, cz + 0.015 * s, 0.34 * s, 0.105 * s, 0.18 * s, 10, 18, 0.98, 0.96)
  const rings = [
    [0.14, 0.175, 0.114], [0.22, 0.155, 0.108], [0.31, 0.132, 0.102],
    [0.40, 0.182, 0.114], [0.47, 0.194, 0.112], [0.515, 0.146, 0.096],
    [0.545, 0.088, 0.080], [0.595, 0.076, 0.072]
  ].map(([t, rx, rz]) => anRing(cx, y0 + t * s, cz, rx * s, rz * s, 16))
  k.smoothTube('jainAttendant', rings, 1.0, false, true)
  for (const side of SIGNS) {
    const arm = [
      [0.215, side * 0.054 * s, 0.036, 0.038, 0.092],
      [0.225, side * 0.114 * s, 0.040, 0.040, 0.080],
      [0.260, side * 0.166 * s, 0.044, 0.044, 0.054],
      [0.320, side * 0.190 * s, 0.046, 0.046, 0.026],
      [0.385, side * 0.192 * s, 0.050, 0.050, 0.008],
      [0.440, side * 0.172 * s, 0.052, 0.052, -0.002],
      [0.470, side * 0.128 * s, 0.046, 0.046, -0.006],
    ].map(([t, xo, rx, rz, zo]) => anRing(cx + xo, y0 + t * s, cz + zo * s, rx * s, rz * s, 10))
    k.smoothTube('jainAttendant', arm, 0.98, true, true)
  }
  k.ellipsoid('jainAttendant', cx, y0 + 0.642 * s, cz + 0.008 * s, 0.096 * s, 0.116 * s, 0.098 * s, 14, 18, 1.0, 0.98,
    (px, py, pz) => {
      const ny = py / (0.116 * s), ax = Math.abs(px / (0.096 * s))
      if (pz > 0) {
        pz += 0.005 * s * Math.exp(-(((ny - 0.24) / 0.10) ** 2)) * Math.exp(-((ax / 0.56) ** 2))
        pz += 0.014 * s * Math.exp(-((ax / 0.14) ** 2)) * Math.exp(-(((ny + 0.03) / 0.18) ** 2))
        pz += 0.007 * s * Math.exp(-((ax / 0.24) ** 2)) * Math.exp(-(((ny + 0.32) / 0.07) ** 2))
      }
      if (ny > 0.72 && Math.hypot(ax, pz / (0.098 * s)) < 0.48) py += 0.028 * s
      return [px, py, pz]
    })
}

// Flanking sculpted tribhanga attendant relief on carved stone stele backplate
// with folded dhoti drape, katisutra sash, crooked arm gesture, and tiered kirita crown.
function buildAttendant(k, cx, y0, cz, H) {
  const s = H / 1.85
  const segs = 16
  const dir = cx >= 0 ? 1 : -1
  const sway = dir * 0.048 * s
  // Relief stele backplate anchoring attendant clearly as stone high-relief (never a floating doll).
  k.box('jainWall', cx, y0 + 0.02, cz - 0.11 * s, 0.58 * s, H * 0.96, 0.08 * s, 0.90, 1, SQ)
  lotusPedestal(k, cx, y0 - 0.02, cz + 0.01 * s, 0.27 * s, 0.17 * s, 0.095, true)
  const fy = y0 + 0.068
  const torsoBase = fy
  const fH = H - 0.04
  const rings = [
    [0.422,  sway * 0.48, 0.116, 0.072, -0.010],
    [0.460,  sway * 0.62, 0.150, 0.092,  0.002],
    [0.494,  sway * 0.72, 0.162, 0.102,  0.004],
    [0.530,  sway * 0.78, 0.132, 0.096,  0.004],
    [0.600,  sway * 0.42, 0.156, 0.106,  0.006],
    [0.662,  sway * 0.04, 0.178, 0.114,  0.006],
    [0.712, -sway * 0.18, 0.174, 0.110,  0.004],
    [0.748, -sway * 0.24, 0.138, 0.096,  0.002],
    [0.774, -sway * 0.24, 0.088, 0.078,  0.002],
    [0.812, -sway * 0.24, 0.078, 0.070,  0.004],
  ].map(([t, xo, rx, rz, zo]) => anRing(cx + xo, torsoBase + t * fH, cz + zo * s, rx * s, rz * s, segs))
  k.smoothTube('jainAttendant', rings, 0.98, true, true)
  // Carved katisutra waist belt & hanging diagonal dhoti drapery sash across legs.
  k.smoothLoft('jainCarved', cx + sway * 0.72, torsoBase + 0.478 * fH, cz + 0.006 * s,
    0.168 * s, 0.110 * s, 0.068 * fH, poly(14), [
      [0, 0.96, 0.90], [0.45, 1.06, 1.06], [1, 0.95, 0.92]
    ], true)
  k.smoothLoft('jainCarved', cx + sway * 0.48, torsoBase + 0.20 * fH, cz + 0.056 * s,
    0.048 * s, 0.038 * s, 0.29 * fH, poly(10), [
      [0, 0.55, 0.88], [0.5, 0.96, 1.04], [1, 1.02, 0.96]
    ], true)
  // Necklace collar torus relief on upper chest.
  k.smoothLoft('jainCarved', cx - sway * 0.18, torsoBase + 0.748 * fH, cz + 0.014 * s,
    0.116 * s, 0.098 * s, 0.034 * fH, poly(14), [[0, 0.96, 0.90], [0.5, 1.05, 1.04], [1, 0.96, 0.92]], true)

  for (const side of SIGNS) {
    const leg = [
      [0.005, side * 0.066 * s, 0.048, 0.050],
      [0.14, side * 0.068 * s + sway * 0.26, 0.058, 0.060],
      [0.25, side * 0.068 * s + sway * 0.48, 0.070, 0.072],
      [0.37, side * 0.064 * s + sway * 0.58, 0.092, 0.094],
      [0.48, side * 0.060 * s + sway * 0.56, 0.100, 0.102],
    ].map(([t, xo, rx, rz]) => anRing(cx + xo, torsoBase + t * fH, cz + 0.004 * s, rx * s, rz * s, 10))
    k.smoothTube('jainAttendant', leg, 0.97, true, false)
    k.ellipsoid('jainAttendant', cx + side * 0.066 * s, torsoBase + 0.016 * fH, cz + 0.040 * s,
      0.050 * s, 0.026 * s, 0.084 * s, 8, 12, 0.97, 0.94)
  }
  // Asymmetric sculptural gesture: outer arm crooked holding lotus/chamara toward shoulder, inner hand resting by hip.
  for (const side of SIGNS) {
    const isOuter = side === dir
    const arm = (isOuter ? [
      [0.642, side * 0.205 * s - sway * 0.05, 0.036, 0.040, 0.075], // raised hand by chest/shoulder
      [0.576, side * 0.228 * s + sway * 0.05, 0.046, 0.048, 0.028], // bent elbow
      [0.660, side * 0.184 * s - sway * 0.14, 0.060, 0.068, 0.004], // upper arm
      [0.718, side * 0.156 * s - sway * 0.20, 0.060, 0.068, 0.002],
      [0.742, side * 0.124 * s - sway * 0.22, 0.048, 0.056, 0.000],
    ] : [
      [0.492, side * 0.158 * s + sway * 0.50, 0.034, 0.040, 0.022], // hand resting lightly by hip
      [0.572, side * 0.194 * s + sway * 0.22, 0.046, 0.048, 0.008],
      [0.668, side * 0.172 * s - sway * 0.14, 0.060, 0.068, 0.004],
      [0.718, side * 0.150 * s - sway * 0.20, 0.060, 0.068, 0.002],
      [0.742, side * 0.122 * s - sway * 0.22, 0.048, 0.056, 0.000],
    ]).map(([t, xo, rx, rz, zo]) => anRing(cx + xo, torsoBase + t * fH, cz + zo * s, rx * s, rz * s, 10))
    k.smoothTube('jainAttendant', arm, 0.98, true, true)
  }
  const hy = torsoBase + 0.850 * fH
  const hcx = cx - sway * 0.24, hcz = cz + 0.01 * s
  k.ellipsoid('jainAttendant', hcx, hy, hcz, 0.098 * s, 0.116 * s, 0.100 * s, 14, 20, 1.0, 0.98,
    (px, py, pz) => {
      if (pz > 0) {
        const ny = py / (0.116 * s), ax = Math.abs(px / (0.098 * s))
        const fw = Math.min(1, pz / (0.048 * s))
        pz += 0.006 * s * fw * Math.exp(-(((ny - 0.22) / 0.10) ** 2)) * Math.exp(-((ax / 0.56) ** 2))
        pz += 0.016 * s * fw * Math.exp(-((ax / 0.13) ** 2 + ((ny + 0.02) / 0.18) ** 2))
        pz += 0.009 * s * fw * Math.exp(-((ax / 0.24) ** 2 + ((ny + 0.32) / 0.065) ** 2))
      }
      return [px, py, pz]
    })
  // Tall tiered Maru-Gurjara kirita mukuta crown seated snugly on skull.
  k.smoothLoft('jainCarved', hcx, hy + 0.054 * s, hcz - 0.002 * s, 0.096 * s, 0.096 * s, 0.19 * s, FLUTED16_SOFT, [
    [0, 1.04, 0.90], [0.18, 1.06, 1.05], [0.34, 0.86, 0.90], [0.52, 0.90, 1.04],
    [0.68, 0.68, 0.94], [0.84, 0.46, 1.04], [1, 0.18, 0.90]
  ], true)
}

// Smooth sculpted multi-cusped foliated torana arch using welded smoothTube normals.
function toranaArch(k, x, y, z, w, h, depth, mat = 'jainCarved') {
  const segs = 40
  const profSegs = 10
  const cusp = t => 1 - 0.060 * (Math.sin(t * Math.PI * 4) ** 2)
  const rings = []
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    const a = Math.PI * (1 - t)
    const ca = Math.cos(a), sa = Math.sin(a)
    const c = cusp(t)
    const rxC = w * 0.50 * c, ryC = h * 0.98 * c
    const cx = x + ca * rxC, cy = y + sa * ryC
    const radW = w * 0.044, radD = depth * 0.48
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
  const n = Math.max(count, Math.round(count * 1.55))
  const step = w / n
  const r = Math.min(step * 0.36, rMax * 0.72)
  for (let i = 0; i < n; i++) {
    const bx = x + (i + 0.5) * step - w * 0.5
    reliefSlab(k, mat, bx, y - r * 0.80, z, r * 1.46, r * 1.60, r * 1.15, i % 2 ? 1.03 : 0.95)
  }
}

// Tiered Maru-Gurjara stepped phamsana canopy roof replacing crude single cone blocks.
function phamsanaCanopy(k, x, y, z, w, d, h, tiers = 3, mat = 'jainCarved', near = true) {
  const stepH = h / (tiers + 0.7)
  let cy = y
  for (let t = 0; t < tiers; t++) {
    const f = 1 - t * (0.64 / Math.max(1, tiers))
    k.box(mat, x, cy, z, w * f, stepH * 0.54, d * f, 1.04 - t * 0.02, 0.90, CUT)
    k.box('jainWall', x, cy + stepH * 0.54, z, w * (f - 0.10), stepH * 0.32, d * (f - 0.10), 0.78, 1.0, CUT)
    cy += stepH * 0.86
  }
  if (near) {
    k.smoothLoft('jainStone', x, cy, z, w * 0.16, d * 0.16, stepH * 0.95, FLUTED16, [
      [0, 0.65, 0.90], [0.42, 1.02, 1.06], [0.76, 0.52, 0.94], [1, 0.14, 1.02]
    ], true)
  }
}

// Stepped Maru-Gurjara udgama/rathika pediment gable with central dark niche & finial.
function udgamaPediment(k, x, y, z, w, h, d, mat = 'jainCarved', near = true) {
  phamsanaCanopy(k, x, y, z, w, d, h * 0.85, 3, mat, near)
  if (near) {
    k.box('jainDeep', x, y + h * 0.04, z + d * 0.36, w * 0.28, h * 0.36, 0.14, 0.72, 1, SQ, 0.80)
    k.box(mat, x, y + h * 0.40, z + d * 0.40, w * 0.36, h * 0.08, 0.20, 1.04, 1.08, CUT)
  }
}

// Dense horizontal carved gallery band of miniature pillared Jina aedicules.
// Eliminates bare tower walls using compact 5-face relief slabs (ultra-low tris).
function miniJinaBand(k, x, y, z, w, h, count, mat = 'jainCarved', hasJina = true) {
  const step = w / count
  const cellW = step * 0.82
  for (let i = 0; i < count; i++) {
    const cx = x + (i + 0.5) * step - w * 0.5
    // Dark shadowed aedicule recess pocket
    reliefSlab(k, 'jainDeep', cx, y + h * 0.06, z, cellW * 0.60, h * 0.58, 0.05, 0.72, 0.82)
    // Flanking mini pilaster ribs
    for (const s of SIGNS) {
      reliefSlab(k, mat, cx + s * cellW * 0.36, y + h * 0.02, z + 0.01, cellW * 0.18, h * 0.72, 0.11, 0.96)
    }
    // Tiny sculpted seated Jina relief block inside each miniature niche
    if (hasJina) {
      reliefSlab(k, 'jainAttendant', cx, y + h * 0.10, z + 0.04, cellW * 0.34, h * 0.22, 0.06, 0.98)
      reliefSlab(k, 'jainAttendant', cx, y + h * 0.32, z + 0.045, cellW * 0.18, h * 0.18, 0.065, 1.02)
    }
    // Stepped eave hood catching bright top highlight & dark undercut
    reliefSlab(k, mat, cx, y + h * 0.72, z, cellW * 1.02, h * 0.14, 0.15, 1.05)
    reliefSlab(k, 'jainStone', cx, y + h * 0.86, z, cellW * 0.64, h * 0.11, 0.12, 1.01)
  }
}

// Carved recessed window / niche with tiered udgama pediment for lower tower levels & temple jangha walls.
function ornateMiniNiche(k, x, y, z, w, h, mat = 'jainCarved', near = true) {
  k.box('jainDeep', x, y, z - 0.05, w, h, 0.20, 0.76, 1, SQ, 0.80)
  for (const s of SIGNS) {
    k.box(mat, x + s * w * 0.56, y - 0.06, z + 0.08, w * 0.16, h + 0.12, 0.24, 0.96, 1, SQ)
  }
  k.box(mat, x, y - 0.10, z + 0.12, w * 1.44, 0.13, 0.38, 0.90, 1, CUT)
  k.box(mat, x, y + h, z + 0.15, w * 1.56, 0.14, 0.46, 1.05, 1.10, CUT)
  if (near) {
    phamsanaCanopy(k, x, y + h + 0.14, z + 0.12, w * 1.38, 0.48, h * 0.32, 3, mat, true)
  }
}

// Complete cardinal Adinatha sculptural shrine composition matching the owner's
// reference photographs (shadowed sandstone back-slab, paired ghata-pallava pilasters,
// integrated circular prabhavali & anchored chattra, lower-corner devotees, cusped
// torana arch, stepped udgama pinnacle & mini Jina frieze band, flanking tribhanga
// attendants under multi-tiered phamsana canopies, corner karna fluted pilasters).
function buildMainShrineFace(k, y, zFace, near = true) {
  const nicheW = 1.56, nicheH = 3.16, baseY = y + 0.98
  // Shadowed sandstone shrine back-slab close behind Adinatha (no gaping empty cavern).
  k.box('jainDeep', 0, baseY - 0.04, zFace - 0.16, nicheW + 0.18, nicheH + 1.04, 0.24, 0.72, 1, SQ, 0.78)
  k.box('jainWall', 0, baseY - 0.02, zFace + 0.08, nicheW + 0.02, nicheH + 0.88, 0.10, 0.78, 1, SQ, 0.84)
  // Deep recessed side jamb reveals framing the central Adinatha panel.
  for (const s of SIGNS) {
    k.box('jainWall', s * (nicheW * 0.5 + 0.14), baseY - 0.02, zFace + 0.14, 0.26, nicheH + 0.94, 0.64, 0.84, 1, SQ, 0.82)
  }
  // Double-lotus pedestal seated firmly on the sill.
  lotusPedestal(k, 0, baseY, zFace + 0.31, 0.60, 0.32, 0.29, near)
  // Main standing Digambara Adinatha sculpture in kayotsarga posture.
  buildAdinatha(k, 0, baseY + 0.28, zFace + 0.34, near ? 2.86 : 2.78, near)

  // Molded sill & carved balustrade frieze directly beneath the Tirthankara niche.
  k.box('jainCarved', 0, baseY - 0.20, zFace + 0.34, nicheW + 0.96, 0.20, 0.82, 0.92, 1, CUT)
  k.box('jainStone', 0, baseY - 0.42, zFace + 0.40, nicheW + 1.22, 0.22, 0.92, 0.88, 1.06, CUT)
  if (near) {
    bossFrieze(k, 0, baseY - 0.10, zFace + 0.74, nicheW + 0.48, 9, 0.080)
    for (const s of SIGNS) {
      for (let j = 0; j < 3; j++) {
        k.box('jainCarved', s * 1.14, baseY - 0.56 - j * 0.13, zFace + 0.52 - j * 0.09,
          0.70 - j * 0.12, 0.13, 0.62 - j * 0.10, 0.90 + j * 0.04, 1.06, CUT)
      }
    }
  }

  // Paired monumental carved pilasters flanking the central niche.
  for (const s of SIGNS) {
    const px = s * 1.14
    jainPillar(k, px, y + 0.48, zFace + 0.46, 0.185, 4.16, 'jainCarved', near)
    k.box('jainCarved', px, y + 4.64, zFace + 0.48, 0.74, 0.18, 0.76, 1.02, 1.06, CUT)
    k.box('jainStone', px, y + 4.82, zFace + 0.50, 0.88, 0.16, 0.88, 1.05, 1.04, CUT)
  }

  // Upper niche hood: scalloped foliated torana arch + framed miniature Jina niche.
  if (near) {
    toranaArch(k, 0, baseY + 2.94, zFace + 0.46, 2.12, 1.08, 0.20, 'jainCarved')
    const my = baseY + 3.24
    k.box('jainDeep', 0, my, zFace + 0.26, 0.54, 0.58, 0.16, 0.74, 1, SQ, 0.80)
    k.box('jainCarved', 0, my - 0.07, zFace + 0.36, 0.74, 0.07, 0.30, 1.02, 1.06, CUT)
    for (const s of SIGNS) jainPillar(k, s * 0.30, my, zFace + 0.36, 0.055, 0.58, 'jainCarved', false)
    phamsanaCanopy(k, 0, my + 0.58, zFace + 0.34, 0.78, 0.40, 0.36, 3, 'jainCarved', true)
    buildSeatedJina(k, 0, my + 0.01, zFace + 0.46, 0.50)
  }
  // Stepped Maru-Gurjara projecting lintel, miniature Jina frieze & central udgama spirelet.
  k.box('jainCarved', 0, y + 4.98, zFace + 0.44, 3.06, 0.22, 1.04, 1.02, 1.06, CUT)
  k.box('jainStone', 0, y + 5.20, zFace + 0.50, 3.34, 0.18, 1.18, 1.05, 1.08, CUT)
  if (near) {
    bossFrieze(k, 0, y + 5.09, zFace + 0.96, 2.86, 13, 0.074)
    miniJinaBand(k, 0, y + 5.38, zFace + 0.26, 2.84, 0.46, 6, 'jainCarved', true)
    udgamaPediment(k, 0, y + 5.38, zFace + 0.42, 1.56, 0.96, 0.62, 'jainCarved', true)
  }

  // Flanking outer pratiratha niches with carved sandstone relief backs, attendants & tiered phamsana roofs.
  for (const s of SIGNS) {
    const ax = s * 2.16
    const ay = y + 0.94
    k.box('jainWall', ax, ay, zFace - 0.16, 0.78, 2.14, 0.22, 0.72, 1, SQ, 0.80)
    k.box('jainWall', ax, ay + 0.02, zFace - 0.06, 0.72, 2.10, 0.08, 0.76, 1, SQ, 0.84)
    k.box('jainCarved', ax, ay - 0.18, zFace + 0.06, 1.04, 0.18, 0.56, 0.92, 1.14, CUT)
    k.box('jainCarved', ax, ay - 0.38, zFace + 0.02, 0.74, 0.20, 0.44, 0.86, 1.28, CUT)
    for (const t of SIGNS) {
      jainPillar(k, ax + t * 0.42, ay, zFace + 0.06, 0.088, 2.14, 'jainCarved', near)
    }
    if (near) {
      buildAttendant(k, ax, ay + 0.02, zFace + 0.06, 1.80)
      k.box('jainCarved', ax, ay + 2.14, zFace + 0.06, 1.02, 0.12, 0.62, 1.02, 1.06, CUT)
      phamsanaCanopy(k, ax, ay + 2.26, zFace + 0.04, 0.98, 0.64, 0.84, 3, 'jainCarved', true)
    } else {
      k.box('jainCarved', ax, ay + 2.14, zFace + 0.06, 0.98, 0.52, 0.56, 1.0, 0.35, CUT)
    }
    // Corner karna fluted piers + horizontal relief collar tying face edges smoothly.
    jainPillar(k, s * 2.94, y + 0.44, zFace - 0.18, 0.19, 4.20, 'jainCarved', near)
  }
}

// Graceful projecting balcony with carved balustrade, twin central balusters, & chhajja.
function buildBalcony(k, zFace, y, w, h, near = true) {
  k.box('jainStone', 0, y - 0.18, zFace + 0.42, w + 0.34, 0.18, 1.02, 0.90, 1.08, CUT)
  if (near) {
    for (const s of SIGNS) {
      for (let j = 0; j < 3; j++) {
        k.box('jainCarved', s * w * 0.34, y - 0.35 - j * 0.13, zFace + 0.40 - j * 0.09,
          0.32 - j * 0.05, 0.13, 0.58 - j * 0.10, 0.92, 1.08, CUT)
      }
    }
  }
  k.box('jainDeep', 0, y, zFace - 0.06, w * 0.78, h, 0.22, 0.70, 1, SQ, 0.78)
  k.box('jainCarved', 0, y, zFace + 0.78, w, 0.44, 0.16, 0.96, 1, SQ)
  if (near) {
    bossFrieze(k, 0, y + 0.22, zFace + 0.86, w * 0.9, 8, 0.070)
    // Central slim stone mullions creating authentic 3-bay gallery shadow slots.
    for (const s of SIGNS) {
      jainPillar(k, s * w * 0.16, y + 0.44, zFace + 0.76, 0.068, h - 0.44, 'jainCarved', false)
    }
  }
  for (const s of SIGNS) {
    jainPillar(k, s * w * 0.42, y + 0.44, zFace + 0.76, 0.095, h - 0.44, 'jainCarved', near)
  }
  k.box('jainCarved', 0, y + h, zFace + 0.44, w + 0.54, 0.16, 1.22, 1.04, 1.10, CUT)
  k.box('jainStone', 0, y + h + 0.16, zFace + 0.40, w + 0.38, 0.13, 1.00, 1.06, 0.96, CUT)
}

// Kirti Stambha 7-storey Maru-Gurjara tower (Phase 05.9H architectural reconstruction:
// multi-course sweeping pyramidal pitha plinth, kumbha drum collar, Story 1 Adinatha shrine
// with udgama crest & phamsana side roofs, Story 2-4 dense miniature Jina gallery bands
// with corner urushringas, flaring inverted corbel neck & stepped-bhadra summit chhatri).
function buildTower(k, near, mid) {
  // Grounded courtyard anchor & stepped pyramidal pitha plinth (preserves 12.6x12.6 base
  // footprint & y=0.91 south stair landing without creating a glaring smooth beige tray).
  k.box('jainWall', 0, -2.7, 0, 12.6, 3.04, 12.6, 0.84, 1, SQ)
  if (mid) {
    // Lower weathered ashlar terrace steps climbing cleanly from 0.34 -> 0.91.
    k.box('jainCarved', 0, 0.34, 0, 12.68, 0.18, 12.68, 0.92, 0.98, SQ)
    k.box('jainWall', 0, 0.52, 0, 12.16, 0.20, 12.16, 0.88, 1.0, SQ)
    k.box('jainWall', 0, 0.72, 0, 11.68, 0.19, 11.68, 0.92, 1.0, SQ)
    // Multi-tiered pyramidal pitha / adhishthana rising 0.91 -> 2.30 (matches wide photo!).
    const pithaTiers = [
      ['jainCarved', 0.91, 0.22, 10.24, 0.90, 0.97],
      ['jainWall',   1.13, 0.18,  9.76, 0.80, 1.00],
      ['jainCarved', 1.31, 0.22,  9.64, 0.96, 0.96],
      ['jainWall',   1.53, 0.18,  9.08, 0.82, 1.00],
      ['jainCarved', 1.71, 0.22,  8.96, 1.02, 0.95],
      ['jainWall',   1.93, 0.22,  8.48, 0.88, 1.00],
      ['jainStone',  2.15, 0.15,  8.42, 1.03, 0.96],
    ]
    for (const [mat, py, ph, pw, tint, ratio] of pithaTiers) {
      k.box(mat, 0, py, 0, pw, ph, pw, tint, ratio, RATHA_BOLD)
    }
    if (near) {
      k.four(side => {
        if (side !== 0) {
          miniJinaBand(k, 0, 1.92, 4.18, 3.80, 0.36, 7, 'jainCarved', true)
        }
        bossFrieze(k, 0, 2.24, 4.18, 4.80, 12, 0.068)
      })
      // Projecting South approach stairs climbing through the pyramidal pitha (z=4.25..6.34)
      // directly onto the Storey 0 threshold sill at y=2.30!
      for (let st = 0; st < 6; st++) {
        const sy = 0.91 + st * (1.39 / 6)
        const sz = 6.18 - st * 0.34
        k.box('jainWall', 0, sy, sz, 2.02, 1.39 / 6 + 0.02, 0.38, st % 2 ? 0.90 : 0.96, 1, SQ)
        k.box('jainStone', 0, sy + 1.39 / 6 - 0.04, sz + 0.14, 2.06, 0.05, 0.12, 1.02, 1, SQ)
      }
      for (const s of SIGNS) {
        k.box('jainCarved', s * 1.16, 0.91, 5.28, 0.30, 1.18, 1.95, 0.92, 0.94, SQ)
      }
    }
  } else {
    k.box('jainStone', 0, 0.34, 0, 12.64, 0.57, 12.64, 0.94, 1, SQ)
    k.box('jainWall', 0, 0.91, 0, 9.60, 1.39, 9.60, 0.90, 0.86, CUT)
  }

  // Slender tapering 7-storey Maru-Gurjara profile (~24.48m top Kalasha height).
  const levels = [2.30, 5.15, 11.20, 14.40, 16.95, 19.05, 20.65]
  const widths = [7.88, 6.96, 5.32, 4.56, 4.02, 3.74]
  for (let i = 0; i < 6; i++) {
    const y = levels[i], h = levels[i + 1] - y
    const w = widths[i]
    const shape = mid ? RATHA : CUT
    const ledgeShape = (i === 0 || i === 1) ? CUT : shape

    // Uppermost transition storey 5 forms the signature flaring inverted corbel neck.
    if (i === 5) {
      const corbels = 5
      for (let c = 0; c < corbels; c++) {
        const cy = y + c * (h / corbels)
        const cw = w + c * 0.36
        k.box('jainWall', 0, cy, 0, cw, (h / corbels) * 0.52, cw, 0.84, 1, CUT)
        k.box('jainCarved', 0, cy + (h / corbels) * 0.52, 0, cw + 0.24, (h / corbels) * 0.48, cw + 0.24, 1.00 + c * 0.01, 1.06, CUT)
        if (near) {
          k.four(() => bossFrieze(k, 0, cy + (h / corbels) * 0.90, cw * 0.5 + 0.10, cw * 0.82, 8 + c, 0.068))
        }
      }
      continue
    }

    k.box('jainWall', 0, y, 0, w, h - 0.16, w, 0.94, 0.985, shape)
    k.box('jainCarved', 0, y, 0, w + 0.32, 0.28, w + 0.32, 0.90, 0.96, ledgeShape)
    k.box('jainCarved', 0, y + h - 0.36, 0, w + 0.30, 0.20, w + 0.30, 1.00, 1.06, ledgeShape)
    k.box('jainStone', 0, y + h - 0.16, 0, w + 0.40, 0.16, w + 0.40, 1.04, 0.98, ledgeShape)

    // Iconic bulbous rounded kumbha torus drum wrapping upper Storey 0 under Adinatha balcony!
    if (i === 0 && mid) {
      k.smoothLoft('jainStone', 0, y + h - 0.92, 0, w * 0.535, w * 0.535, 0.54, CUT, [
        [0.00, 0.92, 0.86], [0.28, 1.02, 0.98], [0.55, 1.06, 1.05], [0.82, 1.00, 0.94], [1.00, 0.90, 0.86]
      ], false)
    }

    if (!mid) continue
    k.four(side => {
      const z = w * 0.5
      if (i === 0 && side === 0) {
        // South carved entrance portal (grounded on top of upper pyramidal stair at y=2.30).
        k.box('jainCarved', 0, y, z + 0.20, 1.92, 2.26, 0.48, 0.94, 1, CUT)
        k.box('jainDeep', 0, y + 0.04, z + 0.40, 1.14, 1.92, 0.18, 0.68, 1, SQ, 0.76)
        for (const s of SIGNS) jainPillar(k, s * 0.74, y + 0.04, z + 0.44, 0.12, 1.94, 'jainCarved', near)
        k.box('jainCarved', 0, y + 1.98, z + 0.46, 2.10, 0.18, 0.68, 1.04, 1.08, CUT)
        if (near) {
          udgamaPediment(k, 0, y + 2.16, z + 0.42, 1.76, 0.72, 0.52, 'jainCarved', true)
          for (const s of SIGNS) {
            ornateMiniNiche(k, s * 2.26, y + 0.48, z * 0.92, 0.76, 1.16, 'jainCarved', near)
          }
        }
      } else if (i === 0) {
        ornateMiniNiche(k, 0, y + 0.48, z + 0.08, 1.10, 1.48, 'jainCarved', near)
        if (near) {
          for (const s of SIGNS) ornateMiniNiche(k, s * 2.24, y + 0.48, z * 0.92, 0.72, 1.14, 'jainCarved', false)
        }
      } else if (i === 1) {
        buildMainShrineFace(k, y, z * 1.0225 + 0.04, near)
      } else if (i === 2) {
        // Dense multi-tiered miniature Jina gallery bands covering Storey 2 (no giant black hole!).
        if (near) {
          for (let b = 0; b < 4; b++) {
            const by = y + 0.28 + b * 0.64
            miniJinaBand(k, 0, by, z * 1.005, 2.38, 0.52, 5, 'jainCarved', true)
            for (const s of SIGNS) {
              miniJinaBand(k, s * 1.74, by, z * 0.90, 0.96, 0.52, 2, 'jainCarved', false)
            }
            if (b < 3) {
              k.box('jainStone', 0, by + 0.53, z * 0.52, w * 0.98, 0.10, 0.54, 1.02, 1.02, CUT)
            }
          }
          // Small centered upper gallery shrine aperture matching photograph top of Storey 2.
          k.box('jainDeep', 0, y + 2.24, z + 0.06, 0.66, 0.54, 0.18, 0.70, 1, SQ, 0.78)
          for (const s of SIGNS) jainPillar(k, s * 2.36, y + 0.28, z * 0.88, 0.11, h - 0.64, 'jainCarved', false)
        } else {
          ornateMiniNiche(k, 0, y + 0.65, z + 0.08, 1.12, 1.50, 'jainCarved', false)
        }
      } else if (i === 3) {
        buildBalcony(k, z, y + 0.30, 1.98, 1.48, near)
        if (near) {
          // Flanking curvilinear corner urushringa turrets beside Storey 3 balcony!
          for (const s of SIGNS) {
            const ux = s * w * 0.37, uz = z * 0.90
            k.box('jainCarved', ux, y + 0.28, uz, 0.76, 0.42, 0.68, 0.96, 1, CUT)
            k.loft('jainStone', ux, y + 0.70, uz, 0.36, 0.34, 1.18, RATHA, [
              [0, 1.0, 0.96], [0.45, 0.80, 1.02], [0.80, 0.50, 0.96], [1, 0.22, 1.0]
            ], true)
            k.smoothLoft('jainCarved', ux, y + 1.88, uz, 0.14, 0.14, 0.20, FLUTED16, [
              [0, 0.7, 0.9], [0.45, 1.0, 1.05], [1, 0.3, 0.92]
            ], true)
          }
        }
      } else {
        // Storey 4: banded miniature niches + twin gallery relief bays.
        if (near) {
          miniJinaBand(k, 0, y + 0.30, z * 1.005, 1.96, 0.46, 5, 'jainCarved', true)
          miniJinaBand(k, 0, y + 0.86, z * 1.005, 1.96, 0.46, 5, 'jainCarved', true)
          k.box('jainDeep', 0, y + 0.90, z + 0.08, 0.62, 0.48, 0.16, 0.72, 1, SQ, 0.80)
          for (const s of SIGNS) jainPillar(k, s * 1.46, y + 0.26, z * 0.91, 0.10, h - 0.60, 'jainCarved', false)
        } else {
          ornateMiniNiche(k, 0, y + 0.30, z + 0.06, 0.92, h * 0.48, 'jainCarved', false)
        }
      }

      if (near && i !== 1) {
        bossFrieze(k, 0, y + 0.15, z + 0.30, w * 0.52, 7, 0.070)
        if (i >= 2) {
          bossFrieze(k, 0, y + h - 0.26, z + 0.29, w * 0.62, 9, 0.068)
        }
      }
    })
  }

  // Summit open 12-pillared pavilion (chhatri) with stepped-bhadra double thin chhajja eaves.
  const pBase = 20.65
  k.box('jainStone', 0, pBase, 0, 5.26, 0.28, 5.26, 0.92, 1.06, CUT)
  k.box('jainCarved', 0, pBase + 0.28, 0, 5.48, 0.18, 5.48, 1.04, 1.04, CUT)
  const pY = pBase + 0.46
  const pH = 2.40
  k.four(() => {
    for (const u of [-2.26, -0.75, 0.75]) {
      jainPillar(k, u, pY, 2.26, 0.155, pH, 'jainCarved', near)
    }
    k.box('jainCarved', 0, pY, 2.26, 4.52, 0.40, 0.18, 0.94, 1, SQ)
    if (near) {
      bossFrieze(k, 0, pY + 0.20, 2.35, 4.24, 12, 0.065)
      for (const cx of [-1.50, 0, 1.50]) {
        toranaArch(k, cx, pY + pH - 0.72, 2.26, 1.26, 0.60, 0.20, 'jainCarved')
      }
    }
  })

  // Wide wafer-thin overhanging lower chhajja + stepped proud central bhadra upper eave & finial!
  const rY = pY + pH
  k.box('jainCarved', 0, rY, 0, 5.24, 0.15, 5.24, 0.76, 1.10, CUT)
  k.box('jainStone', 0, rY + 0.15, 0, 6.28, 0.12, 6.28, 1.04, 0.92, CUT)
  // Proud central stepped bhadra canopy crown inside top roof (characteristic of wide photo!).
  k.box('jainWall', 0, rY + 0.27, 0, 3.32, 0.22, 3.32, 0.94, 1, SQ)
  k.box('jainStone', 0, rY + 0.49, 0, 3.86, 0.11, 3.86, 1.04, 0.94, CUT)
  k.loft('jainWall', 0, rY + 0.60, 0, 1.66, 1.66, 0.48, mid ? CUT : SQ, [
    [0.00, 1.00, 0.96], [0.45, 0.72, 1.02], [1.00, 0.34, 0.96]
  ], true)
  const ty = rY + 1.08
  k.smoothLoft('jainCarved', 0, ty, 0, 0.48, 0.48, 0.20, mid ? FLUTED24 : OCT, [
    [0, 0.65, 0.88], [0.42, 1.02, 1.06], [0.72, 0.98, 1.02], [1, 0.54, 0.86]
  ], true)
  k.smoothLoft('jainStone', 0, ty + 0.20, 0, 0.22, 0.22, 0.44, FLUTED16, [
    [0, 0.85, 0.92], [0.28, 0.68, 0.86], [0.58, 0.98, 1.08], [0.82, 0.42, 0.96], [1, 0.10, 1.04]
  ], true)
}

// Adjacent Maru-Gurjara / Solanki Digambara Jain temple (east of Kirti Stambha).
// Phase 05.9H reconstruction: unified 5-course weathered sandstone jagati plinth,
// tall ornate mandapa with adhishthana courses, projecting bhadra balconies, low
// concentric stone-ribbed corbelled dome, soaring clustered sekhari shikhara (~71%
// Kirti height) with sukanasa gable, and RESTORED OPEN RECESSED EAST ENTRANCE portal
// aligned directly with the East stone steps (zero solid blocking wall across doorway!).
function buildJainTemple(k, near, mid) {
  const ox = 13.72, L = 13.8, W = 9.8, H = 16.95, r = 2.95
  const sx = ox - L * 0.22 // sanctum center (~10.68)
  const mx = ox + L * 0.14 // mandapa center (~15.65)
  const mHalfX = 2.75, mHalfZ = 2.75 // mandapa x in [12.90, 18.40], z in [-2.75, +2.75]
  const floor = 1.24, eave = 5.85, my = 5.65

  // 1. Unified 5-course deeply molded sandstone jagati plinth (meets East stairs at x=19.654, y=1.24).
  const jX = ox - L * 0.03, jW = L * 0.92, jD = W * 0.98
  k.box('jainWall', jX, -2.7, 0, jW, floor + 1.88, jD, 0.84, 1, SQ)
  if (mid) {
    k.box('jainCarved', jX, floor - 0.82, 0, L * 0.96, 0.16, W * 1.04, 0.90, 0.96, SQ)
    k.box('jainWall', jX, floor - 0.66, 0, jW, 0.16, W * 0.99, 0.82, 1.0, SQ)
    k.box('jainCarved', jX, floor - 0.50, 0, L * 0.95, 0.16, W * 1.03, 0.98, 0.97, SQ)
    k.box('jainWall', jX, floor - 0.34, 0, jW, 0.14, W * 0.99, 0.84, 1.0, SQ)
    // Weathered ashlar paving top deck (ends 05.9G glaring white concrete slab contrast).
    k.box('jainWall', jX, floor - 0.20, 0, L * 0.965, 0.20, W * 1.045, 0.96, 0.985, SQ)
  } else {
    k.box('jainWall', jX, floor - 0.82, 0, L * 0.96, 0.82, W * 1.04, 0.92, 1, SQ)
  }

  // 2. Sanctum (garbhagriha) tall adhishthana & jangha walls (y = 1.24 .. 5.85).
  k.box('jainWall', sx, floor, 0, r * 2.02, eave - floor, r * 2.02, 0.95, 1, mid ? RATHA : CUT)
  k.box('jainCarved', sx, floor, 0, r * 2.24, 0.56, r * 2.24, 0.90, 0.92, mid ? RATHA : CUT)
  k.box('jainCarved', sx, eave - 0.52, 0, r * 2.34, 0.52, r * 2.34, 1.04, 1.08, mid ? RATHA : CUT)
  if (mid) {
    // Rich horizontal adhishthana courses beneath the tall sanctum jangha niches.
    for (const [ay, ah, sc, tint] of [
      [0.56, 0.18, 2.18, 0.84], [0.74, 0.18, 2.24, 1.02], [0.92, 0.16, 2.14, 0.88]
    ]) {
      k.box('jainCarved', sx, floor + ay, 0, r * sc, ah, r * sc, tint, 0.96, RATHA)
    }
    for (const s of SIGNS) {
      ornateMiniNiche(k, sx, floor + 1.48, s * (r + 0.08), 1.08, 1.88, 'jainCarved', near)
      if (near) {
        for (const t of SIGNS) {
          jainPillar(k, sx + t * r * 0.48, floor + 1.08, s * (r * 0.95), 0.145, eave - floor - 1.60, 'jainCarved', near)
        }
        bossFrieze(k, sx, floor + 0.84, s * (r + 0.20), r * 1.32, 9, 0.072)
        miniJinaBand(k, sx, floor + 3.66, s * (r * 0.99), r * 1.64, 0.42, 4, 'jainCarved', true)
      }
    }
    // West rear face niche.
    k.rotate(3)
    ornateMiniNiche(k, 0, floor + 1.48, -(sx - r - 0.08), 1.08, 1.88, 'jainCarved', near)
    k.rotate(0)
  }

  // 3. Tall Grand Clustered Sekhari Maru-Gurjara Shikhara (~17.3m = ~71% of Kirti height!).
  const top = H * 0.94, rise = top - eave
  const nSeg = near ? 20 : mid ? 9 : 4
  const prof = [[0, 1.0, 0.96]]
  for (let i = 1; i <= nSeg; i++) {
    const t = i / nSeg
    const rad = 0.24 + 0.76 * Math.pow(1 - Math.pow(t, 1.72), 0.65)
    if (near && i < nSeg) {
      prof.push([t - 0.011, rad + 0.022, 0.86], [t - 0.003, rad + 0.028, 1.05])
    }
    prof.push([t, rad, i % 2 ? 0.91 : 1.02])
  }
  k.loft('jainStone', sx, eave, 0, r, r, rise, mid ? RATHA : CUT, prof, true)

  if (mid) {
    const rings = near ? [
      [8, 0.92, 0.25, 0.36, 0.00], // lower shoulder turrets tightly hugging spire
      [4, 0.80, 0.29, 0.54, 0.10], // tall cardinal mid urushringas
      [4, 0.64, 0.22, 0.42, 0.38], // upper cardinal spirelets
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
            uProf.push([ut - 0.016, ur + 0.024, 0.85], [ut - 0.004, ur + 0.030, 1.04])
          }
          uProf.push([ut, ur, kIdx % 2 ? 0.91 : 1.02])
        }
        k.loft('jainCarved', ux, ty, uz, rr, rr, th, mid ? RATHA : OCT, uProf, true)
        k.smoothLoft('jainStone', ux, ty + th, uz, rr * 0.44, rr * 0.44, rr * 0.56, FLUTED16, [
          [0, 0.72, 0.90], [0.35, 1.0, 1.05], [0.62, 0.55, 0.94], [1, 0.12, 1.02]
        ], true)
      }
    }
    if (near) {
      for (const s of SIGNS) {
        ornateMiniNiche(k, sx, eave + 0.75, s * (r * 0.94), 0.82, 1.08, 'jainCarved', false)
      }
    }
    // Projecting stepped sukanasa gable bridging between mandapa dome & tall shikhara spire.
    k.box('jainWall', sx + r * 0.96, eave, 0, 1.24, 2.95, 2.68, 0.94, 0.92, CUT)
    k.box('jainCarved', sx + r * 0.96, eave + 2.95, 0, 1.12, 0.24, 2.52, 1.02, 1.04, CUT)
    k.loft('jainStone', sx + r * 0.94, eave + 3.19, 0, 0.58, 1.16, 1.05, CUT, [
      [0, 1.0, 0.96], [0.5, 0.72, 1.02], [1, 0.34, 0.95]
    ], true)
  }
  // Crown amalaka + kalasha finial (strictly zero Hindu saffron flag).
  k.smoothLoft('jainCarved', sx, top, 0, r * 0.34, r * 0.34, 0.64, near ? FLUTED24 : OCT, [
    [0, 0.62, 0.88], [0.32, 1.0, 1.06], [0.68, 0.96, 1.02], [1, 0.54, 0.86]
  ], true)
  k.smoothLoft('jainStone', sx, top + 0.64, 0, r * 0.17, r * 0.17, 0.88, FLUTED16, [
    [0, 0.86, 0.90], [0.3, 0.65, 0.86], [0.58, 0.96, 1.08], [0.82, 0.42, 0.96], [1, 0.10, 1.04]
  ], true)

  // 4. Antarala connector & Tall Mandapa with RESTORED OPEN EAST DOORWAY PORTAL!
  // Never emit a solid box spanning x in [16.45, 18.40], z in [-0.94, +0.94], y in [floor, floor+2.88]!
  k.box('jainWall', ox - L * 0.06, floor, 0, L * 0.22, my - floor, W * 0.44, 0.86, 1, SQ)
  const portalHalfZ = 0.94
  const doorH = 2.88
  const vestX = mx + 0.80 // 16.45 (back of recessed 1.95m deep entrance vestibule)
  const eastX = mx + mHalfX // 18.40 (outer mandapa east wall plane)
  // South & North wing walls leaving center open along x in [vestX, eastX].
  for (const s of SIGNS) {
    const wingZ = s * ((portalHalfZ + mHalfZ) * 0.5)
    k.box('jainWall', mx, floor, wingZ, mHalfX * 2, my - floor, mHalfZ - portalHalfZ, 0.95, 1, SQ)
  }
  // Solid rear hall core behind vestibule (x in [mx-mHalfX, vestX]).
  k.box('jainWall', (mx - mHalfX + vestX) * 0.5, floor, 0, vestX - (mx - mHalfX), my - floor, portalHalfZ * 2, 0.94, 1, SQ)
  // Upper lintel spandrel above the open doorway architrave (y = floor+doorH .. my).
  k.box('jainWall', (vestX + eastX) * 0.5, floor + doorH, 0, eastX - vestX, my - (floor + doorH), portalHalfZ * 2, 0.94, 1, SQ)
  // Walkable stone vestibule threshold paving & shadowed inner sanctum axis doorframe.
  k.box('jainWall', (vestX + eastX) * 0.5, floor - 0.16, 0, eastX - vestX + 0.4, 0.16, portalHalfZ * 2 + 0.2, 0.92, 1, SQ)
  k.box('jainDeep', vestX + 0.06, floor, 0, 0.12, doorH - 0.04, portalHalfZ * 1.94, 0.72, 1, SQ, 0.78)
  if (mid) {
    // Subtle carved inner garbhagriha doorway jambs, low sill & lintel inside vestibule (outside |ez|<=0.40 raycast corridor!).
    k.box('jainWall', vestX + 0.18, floor, 0, 0.22, 0.08, portalHalfZ * 1.90, 0.74, 1, SQ, 0.80)
    k.box('jainWall', vestX + 0.18, floor + 2.28, 0, 0.22, 0.24, portalHalfZ * 1.90, 0.70, 1, SQ, 0.78)
    for (const s of SIGNS) {
      k.box('jainWall', vestX + 0.18, floor + 0.08, s * 0.76, 0.22, 2.20, 0.32, 0.70, 1, SQ, 0.78)
    }
  }
  // Inner vestibule side stone reveals & doorway ceiling soffit.
  for (const s of SIGNS) {
    k.box('jainWall', (vestX + eastX) * 0.5, floor, s * (portalHalfZ + 0.03), eastX - vestX, doorH, 0.06, 0.82, 1, SQ, 0.84)
  }
  k.box('jainCarved', (vestX + eastX) * 0.5, floor + doorH - 0.08, 0, eastX - vestX, 0.08, portalHalfZ * 2, 0.84, 1, SQ, 0.84)

  // Continuous wrap-around mandapa horizontal courses & corner-aligned pilasters (skipping East doorway!).
  if (mid) {
    for (const s of SIGNS) {
      // Mitered adhishthana plinth ledges seated strictly below pilaster base height (floor+0.84).
      for (const [ay, ah, proj, tint] of [
        [0.16, 0.26, 0.16, 0.88], [0.44, 0.20, 0.20, 1.02], [0.66, 0.18, 0.15, 0.90]
      ]) {
        k.box('jainCarved', mx, floor + ay, s * (mHalfZ + proj * 0.40), mHalfX * 2 + proj * 1.60, ah, proj, tint, 1, SQ)
      }
      // Grand projecting central bhadra pillared balcony window (matches combined photo!).
      ornateMiniNiche(k, mx, floor + 1.48, s * (mHalfZ + 0.08), 1.42, 1.78, 'jainCarved', near)
      if (near) {
        bossFrieze(k, mx, floor + 0.90, s * (mHalfZ + 0.16), mHalfX * 1.88, 12, 0.066)
        for (const t of SIGNS) {
          jainPillar(k, mx + t * 2.38, floor + 0.84, s * (mHalfZ + 0.02), 0.145, my - floor - 0.84, 'jainCarved', near)
          k.box('jainWall', mx + t * 1.34, floor + 1.56, s * (mHalfZ - 0.01), 0.56, 1.36, 0.12, 0.72, 1, SQ, 0.80)
          k.box('jainCarved', mx + t * 1.34, floor + 2.92, s * (mHalfZ + 0.06), 0.68, 0.11, 0.24, 1.02, 1.06, CUT)
          k.box('jainAttendant', mx + t * 1.34, floor + 1.66, s * (mHalfZ + 0.06), 0.28, 0.78, 0.08, 0.98, 1, SQ)
          k.ellipsoid('jainAttendant', mx + t * 1.34, floor + 2.58, s * (mHalfZ + 0.07), 0.10, 0.12, 0.08, 8, 10, 1.0, 0.98)
        }
        miniJinaBand(k, mx, floor + 0.96, s * (mHalfZ + 0.12), mHalfX * 1.56, 0.40, 6, 'jainCarved', false)
      }
    }
  }

  // 5. Restored Ornate East Doorway Jambs, Threshold, Lintel & Grounded 4-Column Porch (k.rotate(1) faces +X East!).
  k.rotate(1)
  // Low chamfered stone threshold sill (udumbara) at doorway base (y = floor .. floor+0.12).
  k.box('jainCarved', 0, floor, eastX + 0.04, portalHalfZ * 2.15, 0.12, 0.34, 0.98, 0.90, CUT)
  // Stepped carved dvara-shakha portal jambs framing |xLocal| >= 0.94 cleanly across ALL LOD tiers.
  for (const s of SIGNS) {
    k.box('jainCarved', s * 1.06, floor, eastX + 0.06, 0.24, doorH, 0.28, 0.96, 1, SQ)
    k.box('jainStone', s * 1.24, floor, eastX + 0.02, 0.18, doorH, 0.20, 0.90, 1, SQ)
    if (near) jainPillar(k, s * 1.12, floor + 0.12, eastX + 0.18, 0.105, doorH - 0.16, 'jainCarved', true)
  }
  // Ornate carved uttiranga lintel spanning the doorway + upper udgama pediment gable.
  k.box('jainCarved', 0, floor + doorH - 0.04, eastX + 0.10, 2.74, 0.34, 0.40, 1.04, 1.06, CUT)
  if (mid) {
    udgamaPediment(k, 0, floor + doorH + 0.30, eastX + 0.12, 2.10, 0.90, 0.46, 'jainCarved', near)
    // Wing-wall adhishthana moldings mitered cleanly with N/S wall courses (strictly outside |z| < 1.15).
    for (const s of SIGNS) {
      for (const [ay, ah, proj, tint] of [[0.16, 0.26, 0.16, 0.88], [0.44, 0.20, 0.20, 1.02], [0.66, 0.18, 0.15, 0.90]]) {
        k.box('jainCarved', s * (1.96 + proj * 0.40), floor + ay, eastX + proj * 0.40, 1.62 + proj * 0.80, ah, proj, tint, 1, SQ)
      }
      jainPillar(k, s * 2.58, floor + 0.84, eastX + 0.02, 0.14, my - floor - 0.84, 'jainCarved', near)
    }
  }
  // Grounded 4-Column East Entrance Porch (mukhamandapa) extending over East stair landing.
  const porchH = 3.04
  const porchTopY = floor + porchH
  const porchFrontZ = eastX + 1.02 // x = 19.42 (safely inside east plinth terrace x=20.00 & behind stair top x=19.654)
  for (const s of SIGNS) {
    jainPillar(k, s * 1.18, floor, porchFrontZ, 0.165, porchH, 'jainCarved', near)
    if (mid) jainPillar(k, s * 1.18, floor, eastX + 0.22, 0.14, porchH, 'jainCarved', near)
    // Side porch seat-rail architrave eaves beam.
    k.box('jainCarved', s * 1.18, porchTopY - 0.10, (eastX + porchFrontZ) * 0.5, 0.36, 0.18, 1.12, 1.0, 1, SQ)
  }
  // Grounded porch beam architrave & tiered phamsana pyramid canopy (replaces yellow mushroom cap!).
  k.box('jainCarved', 0, porchTopY, eastX + 0.56, 2.86, 0.24, 1.48, 1.02, 1.06, CUT)
  k.box('jainStone', 0, porchTopY + 0.24, eastX + 0.58, 3.16, 0.12, 1.72, 1.04, 0.94, CUT)
  if (near) {
    toranaArch(k, 0, porchTopY - 0.70, porchFrontZ, 2.16, 0.68, 0.18, 'jainCarved')
    bossFrieze(k, 0, porchTopY + 0.12, eastX + 1.24, 2.66, 10, 0.068)
  }
  phamsanaCanopy(k, 0, porchTopY + 0.36, eastX + 0.54, 2.64, 1.38, 1.02, 3, 'jainCarved', near)
  k.rotate(0)

  // 6. Mandapa Superstructure Cornices, Attic Samvarana Frame & Tiered Corbelled Stone Dome.
  k.box('jainCarved', mx, my, 0, mHalfX * 2 + 0.72, 0.26, mHalfZ * 2 + 0.72, 1.03, 1.06, CUT)
  k.box('jainStone', mx, my + 0.26, 0, mHalfX * 2 + 0.92, 0.14, mHalfZ * 2 + 0.92, 0.96, 1.0, CUT)
  // Low samvarana attic neck + weathered stone corbelled dome with crisp horizontal course rings.
  k.box('jainWall', mx, my + 0.40, 0, mHalfX * 1.76, 0.54, mHalfZ * 1.76, 0.90, 0.96, CUT)
  k.box('jainCarved', mx, my + 0.94, 0, mHalfX * 1.82, 0.14, mHalfZ * 1.82, 1.02, 1.04, CUT)
  const dmR = mHalfX * 0.94, dmH = dmR * 0.72, dmY = my + 1.08
  const dRows = near ? [
    [0.00, 1.00, 0.92], [0.16, 0.96, 1.02], [0.22, 0.90, 0.88],
    [0.38, 0.84, 1.02], [0.44, 0.77, 0.88], [0.62, 0.67, 1.03],
    [0.78, 0.48, 0.96], [0.90, 0.30, 1.02], [1.00, 0.14, 0.98]
  ] : [
    [0.00, 1.00, 0.94], [0.52, 0.76, 1.00], [1.00, 0.14, 1.00]
  ]
  k.smoothLoft('jainWall', mx, dmY, 0, dmR, dmR, dmH, mid ? FLUTED24 : OCT, dRows, true)
  k.smoothLoft('jainCarved', mx, dmY + dmH, 0, dmR * 0.17, dmR * 0.17, 0.46, FLUTED16, [
    [0, 0.88, 0.92], [0.45, 1.0, 1.06], [0.75, 0.55, 0.96], [1, 0.12, 1.02]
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
