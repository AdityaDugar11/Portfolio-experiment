// Phase 05.9F — Original code-first parametric geometry for the Kirti Stambha
// complex and adjacent Digambara Jain temple (Chittorgarh, Maru-Gurjara / Solanki
// style). Uses dedicated smooth-normal batches for carved sandstone sculpture and
// crisp-normal batches for architectural moldings. Zero external models or textures.
// Respects Digambara Adinatha kayotsarga iconography; zero Hindu saffron dhwajas.
import * as T from 'three'

const TAU = Math.PI * 2
const SIGNS = [-1, 1]
const SQ = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
const poly = n => Array.from({length: n}, (_, i) => [Math.sin(TAU * i / n), Math.cos(TAU * i / n)])
const OCT = poly(8)
const CUT = [[-0.78, 1], [0.78, 1], [1, 0.78], [1, -0.78], [0.78, -1], [-0.78, -1], [-1, -0.78], [-1, 0.78]]
const FLUTED24 = poly(24).map(([x, z], i) => (i % 2 ? [x * 0.87, z * 0.87] : [x, z]))
const FLUTED16 = poly(16).map(([x, z], i) => (i % 2 ? [x * 0.89, z * 0.89] : [x, z]))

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
    const g = y < 0.68 ? 0.78 + 0.22 * Math.max(0, y) / 0.68 : 1
    const v = tint * ao * g
    // Warm sunlit ochre-buff subtle shift in shadow cavities.
    return [v, v * (0.96 + 0.04 * ao), v * (0.89 + 0.11 * ao)]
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
    const wear = 0.965 + 0.035 * Math.sin(a[0] * 1.9 + a[2] * 1.4 + a[1] * 3.7)
    const col = warmShade(tint * wear * (underside ? 0.74 : 1), ao, a[1])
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
        const ao = aoFn ? aoFn(i, j, P[i][j], nn) : 1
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
    smoothTube(key, rings, tint, true, true, () => ao)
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
    pt, face, box, disc, loft, smoothTube, ellipsoid, finish,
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

// Carved Maru-Gurjara pilaster with kumbha base, octagonal/circular shaft,
// fluted ghata-pallava lotus capital, and projecting bracket abacus.
function jainPillar(k, x, y, z, r, h, mat = 'jainCarved', near = true) {
  if (!near) {
    k.disc(mat, x, y, z, r, h, 0.94, 0.92, OCT)
    k.box(mat, x, y, z, r * 2.5, h * 0.1, r * 2.5, 1.03, 1, CUT)
    k.box(mat, x, y + h * 0.88, z, r * 2.7, h * 0.12, r * 2.7, 1.05, 1.25, CUT)
    return
  }
  const prof = [
    [0.00, 1.55, 0.86], [0.06, 1.55, 0.96], [0.08, 1.25, 0.82],
    [0.11, 1.38, 1.05], [0.15, 1.12, 0.84], [0.19, 1.04, 0.98],
    [0.24, 0.92, 0.93], [0.30, 1.10, 1.06], [0.33, 0.88, 0.86],
    [0.54, 0.85, 0.99], [0.58, 1.06, 1.07], [0.61, 0.86, 0.85],
    [0.66, 1.18, 1.04], [0.70, 0.96, 0.84], [0.74, 1.32, 1.06],
    [0.78, 1.14, 0.83], [0.83, 1.48, 1.05], [0.87, 1.62, 1.08],
    [0.91, 1.28, 0.84], [0.95, 1.72, 1.06], [1.00, 1.78, 0.98],
  ]
  k.loft(mat, x, y, z, r, r, h, FLUTED16, prof, false)
  // Square kumbha plinth & lotus bracket abacus at top.
  k.box('jainStone', x, y, z, r * 3.1, h * 0.065, r * 3.1, 0.92, 1, CUT)
  k.box('jainStone', x, y + h * 0.94, z, r * 3.4, h * 0.06, r * 3.4, 1.04, 1.18, CUT)
  // Flared carved ghata-pallava bell collar.
  k.loft(mat, x, y + h * 0.72, z, r * 1.48, r * 1.48, h * 0.14, FLUTED16, [
    [0, 0.74, 0.88], [0.35, 0.94, 1.06], [0.72, 1.08, 1.08], [1, 0.92, 0.84]
  ], false)
}

// Double-lotus pedestal (padmapitha) supporting the Tirthankara sculpture.
function lotusPedestal(k, x, y, z, rx, rz, h, near = true) {
  const segs = near ? 20 : 10
  const outline = poly(segs).map(([a, b], i) => {
    const f = near ? (i % 2 ? 0.92 : 1.04) : 1
    return [a * f, b * f]
  })
  k.loft('jainCarved', x, y, z, rx, rz, h, outline, [
    [0.00, 1.05, 0.84],
    [0.24, 0.96, 0.95],
    [0.42, 0.78, 0.78],
    [0.58, 0.82, 0.90],
    [0.80, 1.02, 1.08],
    [1.00, 0.98, 1.02],
  ], true)
}

// Digambara Adinatha standing Tirthankara in kayotsarga posture.
// Original smooth parametric anatomy carved from warm continuous sandstone.
// Height `H` measured from soles of feet (y0) to top of ushnisha crown.
function buildAdinatha(k, cx, y0, cz, H, near = true) {
  const s = H / 2.95 // canonical height 2.95m scaled cleanly to niche
  const segs = near ? 20 : 10
  const limbSegs = near ? 14 : 8
  const key = 'jainSculpt'

  // Slight natural hip-to-shoulder proportion & graceful Digambara silhouette:
  // Broad serene shoulders, tapered waist, gentle hip curve, continuous legs,
  // long relaxed arms hanging in kayotsarga slightly clear of thighs.
  const torsoRows = near ? [
    // [tH, rx, rz, zOff, chestMod, backMod]
    // Balanced Digambara kayotsarga proportions matching owner close-up photo:
    // fuller rounded chest, gentle athletic waist, natural hip curve, strong neck.
    [0.440, 0.145, 0.100, -0.024, 0.00, 0.00],  // tucked inner pelvic base (no front lip seam)
    [0.462, 0.236, 0.144, -0.010, 0.01, 0.02],  // lower pelvis / glute blend
    [0.494, 0.260, 0.158,  0.000, 0.02, 0.03],  // hips widest (natural gentle curve)
    [0.532, 0.244, 0.153,  0.006, 0.02, 0.02],  // iliac crest
    [0.576, 0.214, 0.142,  0.008, 0.01, -0.01], // calm serene waist
    [0.622, 0.234, 0.150,  0.012, 0.02, 0.00],  // lower ribcage
    [0.668, 0.282, 0.168,  0.018, 0.04, 0.00],  // mid ribcage
    [0.712, 0.318, 0.178,  0.020, 0.05, 0.00],  // broad rounded pectoral chest
    [0.746, 0.336, 0.166,  0.012, 0.03, 0.00],  // full upper chest / clavicle
    [0.774, 0.278, 0.140,  0.004, 0.01, 0.00],  // smooth trapezius slope
    [0.794, 0.170, 0.118,  0.004, 0.00, 0.00],  // neck base
    [0.818, 0.116, 0.106,  0.006, 0.00, 0.00],  // strong serene mid neck
    [0.858, 0.110, 0.100,  0.009, 0.00, 0.00],  // upper neck blended smoothly inside skull
  ] : [
    [0.448, 0.240, 0.144, -0.01, 0.00, 0.02],
    [0.492, 0.260, 0.156,  0.00, 0.02, 0.02],
    [0.576, 0.214, 0.142,  0.01, 0.01, 0.00],
    [0.715, 0.320, 0.176,  0.02, 0.04, 0.00],
    [0.778, 0.280, 0.140,  0.00, 0.00, 0.00],
    [0.848, 0.110, 0.100,  0.006, 0.00, 0.00],
  ]

  const torsoRings = torsoRows.map(([t, rx, rz, zo, cm, bm]) =>
    anRing(cx, y0 + t * H, cz + zo * s, rx * s, rz * s, segs, (sx, sz) => {
      let x = sx * rx * s
      let z = sz * rz * s
      // Subtle pectoral & navel surface modeling on front (+z).
      if (sz > 0) {
        const pec = Math.exp(-((Math.abs(sx) - 0.48) ** 2) / 0.12)
        z += cm * s * sz * (t > 0.69 && t < 0.76 ? pec * 1.15 : 0.7)
        // Soft navel dip around waist t ~ 0.57–0.59.
        if (near && t > 0.56 && t < 0.60 && Math.abs(sx) < 0.22) {
          z -= 0.014 * s * sz * (1 - Math.abs(sx) / 0.22)
        }
        // Subtle central sternum valley.
        if (near && t > 0.69 && t < 0.75 && Math.abs(sx) < 0.15) {
          z -= 0.010 * s * sz
        }
      } else {
        // Gentle lumbar & gluteal back curve.
        z -= bm * s * (-sz) * (1 - 0.25 * sx * sx)
      }
      return [x, z]
    })
  )
  k.smoothTube(key, torsoRings, 1.0, false, true, (i, j, p, n) => {
    // Gentle AO darkening at inner waist/armpit/under-chin transitions.
    const t = torsoRows[i][0]
    if (t > 0.79 && t < 0.84) return 0.92
    if (t < 0.48) return 0.94
    return 0.97 + 0.03 * Math.max(0, n[2])
  })

  // Head: slightly fuller serene oval face matching stone carving proportions.
  const hy = y0 + 0.908 * H
  const hrx = 0.148 * s, hry = 0.180 * s, hrz = 0.152 * s
  k.ellipsoid(key, cx, hy, cz + 0.014 * s, hrx, hry, hrz, near ? 22 : 8, near ? 24 : 10, 1.02, 1.0,
    (px, py, pz, th, phi) => {
      const ny = py / hry
      // Taper gently toward rounded chin (-y) while keeping serene cheekbones.
      const jaw = ny < 0 ? 1 - 0.19 * ((-ny) ** 1.7) : 1 + 0.03 * Math.sin(ny * Math.PI)
      px *= jaw
      pz *= (ny < -0.22 ? 0.94 : 1.0)
      if (near && pz > 0) {
        const ax = Math.abs(px / hrx)
        // Softly arched serene brow ridge.
        if (ny > 0.10 && ny < 0.30 && ax < 0.76) {
          pz += 0.024 * s * Math.cos(ax * 1.65) * Math.sin(((ny - 0.10) / 0.20) * Math.PI)
        }
        // Calm meditative half-closed eyes (clear readable carved lids).
        if (ny > -0.02 && ny < 0.14 && ax > 0.16 && ax < 0.58) {
          const ex = (ax - 0.37) / 0.21, ey = (ny - 0.06) / 0.075
          const d2 = ex * ex + ey * ey
          if (d2 < 1) pz -= 0.020 * s * (1 - d2)
        }
        // Defined classical nose bridge & rounded tip.
        if (ny > -0.28 && ny < 0.22 && ax < 0.21) {
          const nShape = Math.sin(((ny + 0.28) / 0.50) * Math.PI)
          const tip = ny < -0.06 ? 1.24 : 0.88
          pz += 0.044 * s * tip * (1 - (ax / 0.21) ** 1.4) * nShape
        }
        // Gentle full serene lips with subtle corner smile.
        if (ny > -0.50 && ny < -0.32 && ax < 0.36) {
          const lip = Math.sin(((ny + 0.50) / 0.18) * Math.PI)
          pz += 0.020 * s * (1 - (ax / 0.36) ** 2) * lip
        }
        // Soft rounded chin cushion.
        if (ny < -0.56 && ny > -0.88 && ax < 0.34) {
          const ch = Math.sin(((ny + 0.88) / 0.32) * Math.PI)
          pz += 0.018 * s * (1 - (ax / 0.34) ** 2) * ch
        }
      }
      return [px, py, pz]
    }
  )

  // Hair cap (dakshinavarta snail-shell contour) cleanly proud of cranium (zero z-fight)
  // + subtle ushnisha crown mound in matching warm carved sandstone.
  k.ellipsoid('jainCarved', cx, hy + 0.066 * s, cz - 0.012 * s,
    hrx * 1.075, hry * 0.64, hrz * 1.055, near ? 12 : 6, near ? 20 : 8, 0.90, 0.97)
  k.ellipsoid('jainCarved', cx, hy + 0.168 * s, cz - 0.008 * s,
    hrx * 0.44, hry * 0.22, hrz * 0.44, near ? 8 : 5, near ? 14 : 8, 0.91, 0.97)

  // Elongated earlobes (traditional lakshana of Tirthankaras).
  if (near) {
    for (const side of SIGNS) {
      k.ellipsoid(key, cx + side * 0.148 * s, hy - 0.044 * s, cz - 0.004 * s,
        0.026 * s, 0.082 * s, 0.038 * s, 8, 10, 0.97, 0.95)
    }
  }

  // Paired legs (slightly apart in authentic kayotsarga, continuous calves, knees & feet).
  const legRows = near ? [
    // [tH, xOff, rx, rz, zOff]
    [0.025, 0.105, 0.064, 0.068,  0.000], // ankle
    [0.085, 0.106, 0.070, 0.076, -0.006], // lower calf
    [0.165, 0.108, 0.092, 0.098, -0.012], // calf widest
    [0.245, 0.110, 0.086, 0.092,  0.004], // knee cap
    [0.315, 0.114, 0.112, 0.112,  0.006], // lower thigh
    [0.395, 0.118, 0.136, 0.130,  0.006], // mid thigh
    [0.470, 0.120, 0.144, 0.138,  0.006], // upper thigh blended into hips
    [0.515, 0.116, 0.140, 0.134,  0.002], // hip root seated inside pelvis
  ] : [
    [0.025, 0.108, 0.066, 0.070, 0.000],
    [0.175, 0.108, 0.092, 0.095, -0.008],
    [0.255, 0.110, 0.088, 0.092, 0.004],
    [0.475, 0.116, 0.140, 0.136, 0.000],
  ]
  for (const side of SIGNS) {
    const rings = legRows.map(([t, xo, rx, rz, zo]) =>
      anRing(cx + side * xo * s, y0 + t * H, cz + zo * s, rx * s, rz * s, limbSegs)
    )
    k.smoothTube(key, rings, 0.99, true, true, (i, j, p, n) => {
      // Soft shadow where inner thighs nearly touch.
      const inner = (p[0] - cx) * side < 0 ? 0.91 : 1.0
      return inner * (0.95 + 0.05 * Math.max(0, n[2]))
    })
    // Planted forward-facing foot resting solidly on the lotus pedestal (y0).
    k.ellipsoid(key, cx + side * 0.106 * s, y0 + 0.028 * s, cz + 0.062 * s,
      0.066 * s, 0.036 * s, 0.128 * s, near ? 8 : 5, near ? 12 : 8, 0.98, 0.94)
  }

  // Paired arms in authentic meditative kayotsarga posture:
  // Single continuous sculpted tube curving seamlessly out from inside upper chest
  // over rounded deltoid shoulder (no detached shoulder-cap ridge!) straight down
  // beside hip/thigh to relaxed sculpted fingers.
  const armRows = near ? [
    // [tH, xOff, rx, rz, zOff]
    [0.372, 0.340, 0.032, 0.044,  0.020], // relaxed fingertips beside mid-thigh
    [0.405, 0.352, 0.046, 0.058,  0.018], // palm / lower hand
    [0.452, 0.355, 0.048, 0.048,  0.014], // wrist
    [0.525, 0.360, 0.064, 0.066,  0.006], // mid forearm
    [0.592, 0.356, 0.072, 0.074, -0.002], // elbow
    [0.658, 0.344, 0.088, 0.088,  0.002], // upper arm / bicep
    [0.706, 0.324, 0.104, 0.104,  0.008], // outer deltoid curve
    [0.736, 0.292, 0.112, 0.110,  0.010], // shoulder crown rounding
    [0.752, 0.242, 0.108, 0.104,  0.010], // upper clavicle blend inside chest
    [0.756, 0.185, 0.088, 0.088,  0.008], // deep seated shoulder root
  ] : [
    [0.375, 0.344, 0.040, 0.054, 0.018],
    [0.455, 0.355, 0.048, 0.050, 0.014],
    [0.590, 0.356, 0.072, 0.072, -0.002],
    [0.728, 0.300, 0.108, 0.106,  0.008],
    [0.752, 0.215, 0.094, 0.092,  0.008],
  ]
  for (const side of SIGNS) {
    const rings = armRows.map(([t, xo, rx, rz, zo]) =>
      anRing(cx + side * xo * s, y0 + t * H, cz + zo * s, rx * s, rz * s, limbSegs)
    )
    k.smoothTube(key, rings, 0.99, true, true, (i, j, p, n) => {
      const inner = (p[0] - cx) * side < 0 ? 0.90 : 1.0
      return inner * (0.95 + 0.05 * Math.max(0, n[2]))
    })
  }

  // Carved circular prabhamandala (delicate lotus halo disc matching reference
  // photo) + tucked stone-carved attendant/vine relief flanking both calves.
  if (near) {
    const haloZ = cz - 0.155 * s
    const haloR = 0.42 * s
    const segH = 28
    const rim = (r, dz, wave = 0) => Array.from({length: segH}, (_, i) => {
      const a = (i / segH) * TAU
      const rf = r * (1 + wave * Math.cos(a * 14))
      return k.pt(cx + Math.cos(a) * rf, hy + 0.02 * s + Math.sin(a) * rf, haloZ + dz)
    })
    const fCtr = k.pt(cx, hy + 0.02 * s, haloZ + 0.048 * s)
    const rIn = rim(haloR * 0.72, 0.040 * s, 0.0)
    const rMid = rim(haloR * 0.94, 0.032 * s, 0.045)
    const rBack = rim(haloR * 0.94, -0.02 * s, 0.045)
    for (let i = 0; i < segH; i++) {
      const j = (i + 1) % segH
      k.face('jainCarved', 0.98, fCtr, rIn[i], rIn[j], null, 0.92)
      k.face('jainCarved', i % 2 ? 0.90 : 1.04, rIn[i], rMid[i], rMid[j], rIn[j], 0.92)
      k.face('jainCarved', 0.80, rBack[i], rBack[j], rMid[j], rMid[i], 0.88)
    }
    // Carved low-relief lotus scroll & attendant plinth nestled snugly against calves.
    for (const side of SIGNS) {
      const vr = []
      for (let t = 0; t <= 8; t++) {
        const u = t / 8
        const vx = cx + side * (0.245 + 0.025 * Math.sin(u * Math.PI * 2.0)) * s
        const vy = y0 + (0.02 + u * 0.34) * H
        const vz = cz - 0.095 * s
        const rad = (0.095 - 0.048 * u) * s
        vr.push(anRing(vx, vy, vz, rad, rad * 0.75, 10))
      }
      k.smoothTube('jainCarved', vr, 0.88, true, true)
    }
  }
}

// Miniature seated Jina in padmasana for upper niche shrine tympanum.
function buildSeatedJina(k, cx, y0, cz, H) {
  const s = H / 0.85
  // Smooth crossed lotus legs base.
  k.ellipsoid('jainSculpt', cx, y0 + 0.11 * s, cz + 0.02 * s, 0.30 * s, 0.115 * s, 0.19 * s, 10, 16, 0.99, 0.98)
  // Smooth upright curved torso in meditative posture (no angular diamond steps).
  const rings = [
    [0.14, 0.145, 0.105], [0.20, 0.155, 0.112], [0.28, 0.130, 0.100],
    [0.35, 0.150, 0.108], [0.42, 0.180, 0.116], [0.47, 0.172, 0.108],
    [0.51, 0.125, 0.090], [0.54, 0.078, 0.072], [0.58, 0.072, 0.068]
  ].map(([t, rx, rz]) => anRing(cx, y0 + t * s, cz, rx * s, rz * s, 16))
  k.smoothTube('jainSculpt', rings, 1.0, false, true)
  // Curved arms resting calmly inward into lap dhyana mudra.
  for (const side of SIGNS) {
    const arm = [
      [0.20, side * 0.08 * s, 0.036, 0.038, 0.09],
      [0.24, side * 0.18 * s, 0.044, 0.044, 0.06],
      [0.34, side * 0.21 * s, 0.052, 0.052, 0.02],
      [0.43, side * 0.19 * s, 0.062, 0.060, 0.00],
      [0.47, side * 0.12 * s, 0.056, 0.054, 0.00],
    ].map(([t, xo, rx, rz, zo]) => anRing(cx + xo, y0 + t * s, cz + zo * s, rx * s, rz * s, 10))
    k.smoothTube('jainSculpt', arm, 0.99, true, true)
  }
  // Serene head & ushnisha.
  k.ellipsoid('jainSculpt', cx, y0 + 0.65 * s, cz + 0.008 * s, 0.096 * s, 0.124 * s, 0.102 * s, 10, 14, 1.02, 0.99)
  k.ellipsoid('jainCarved', cx, y0 + 0.76 * s, cz - 0.004 * s, 0.048 * s, 0.036 * s, 0.048 * s, 8, 10, 0.92, 0.97)
}

// Flanking tribhanga attendant / dikpala relief figure on lotus corbel.
function buildAttendant(k, cx, y0, cz, H) {
  const s = H / 1.85
  const segs = 16
  // Subtle S-curve sway (tribhanga) characteristic of Maru-Gurjara flanking niches.
  const sway = (cx > 0 ? 1 : -1) * 0.055 * s
  const rings = [
    [0.41,  sway * 0.5, 0.115, 0.085],
    [0.45,  sway * 0.7, 0.155, 0.108],
    [0.52,  sway * 0.9, 0.132, 0.098],
    [0.59,  sway * 0.5, 0.152, 0.108],
    [0.65,  sway * 0.1, 0.178, 0.116],
    [0.71, -sway * 0.3, 0.188, 0.112],
    [0.74, -sway * 0.4, 0.158, 0.098],
    [0.77, -sway * 0.3, 0.082, 0.072],
    [0.81, -sway * 0.3, 0.072, 0.068],
  ].map(([t, xo, rx, rz]) => anRing(cx + xo, y0 + t * H, cz, rx * s, rz * s, segs))
  k.smoothTube('jainSculpt', rings, 0.98, false, true)
  // Graceful slightly tilted legs seated seamlessly deep inside hip block.
  for (const side of SIGNS) {
    const leg = [
      [0.02, side * 0.074 * s, 0.045, 0.048],
      [0.14, side * 0.074 * s + sway * 0.32, 0.056, 0.058],
      [0.24, side * 0.075 * s + sway * 0.55, 0.066, 0.066],
      [0.36, side * 0.074 * s + sway * 0.62, 0.084, 0.084],
      [0.46, side * 0.068 * s + sway * 0.58, 0.092, 0.090],
    ].map(([t, xo, rx, rz]) => anRing(cx + xo, y0 + t * H, cz, rx * s, rz * s, 10))
    k.smoothTube('jainSculpt', leg, 0.97, true, true)
  }
  // Smooth continuous sculpted arms curving cleanly from deep inside shoulders.
  for (const side of SIGNS) {
    const arm = [
      [0.48, side * 0.185 * s + sway * 0.45, 0.032, 0.036, 0.024],
      [0.54, side * 0.212 * s + sway * 0.25, 0.042, 0.044, 0.022],
      [0.61, side * 0.218 * s + sway * 0.05, 0.048, 0.048, 0.016],
      [0.67, side * 0.200 * s - sway * 0.18, 0.058, 0.056, 0.010],
      [0.71, side * 0.162 * s - sway * 0.30, 0.064, 0.060, 0.006],
      [0.72, side * 0.112 * s - sway * 0.32, 0.056, 0.054, 0.002],
    ].map(([t, xo, rx, rz, zo]) => anRing(cx + xo, y0 + t * H, cz + zo * s, rx * s, rz * s, 10))
    k.smoothTube('jainSculpt', arm, 0.97, true, true)
  }
  // Head + tall conical kirita/crown headdress matching flanking attendant photos.
  const hy = y0 + 0.855 * H
  k.ellipsoid('jainSculpt', cx - sway * 0.3, hy, cz + 0.01 * s, 0.095 * s, 0.118 * s, 0.102 * s, 10, 12, 1.0, 0.98)
  k.loft('jainCarved', cx - sway * 0.3, hy + 0.08 * s, cz + 0.005 * s, 0.094 * s, 0.094 * s, 0.19 * s, OCT, [
    [0, 1.05, 0.95], [0.45, 0.86, 1.06], [0.78, 0.56, 1.02], [1, 0.22, 0.90]
  ], true)
}

// Scalloped foliated torana arch over the main Tirthankara niche.
function toranaArch(k, x, y, z, w, h, depth, mat = 'jainCarved') {
  const segs = 16
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs
    const a0 = Math.PI * (1 - t0), a1 = Math.PI * (1 - t1)
    const cusp = t => 1 - 0.16 * Math.abs(Math.sin(t * Math.PI * 5))
    const pIn = (a, t, dz) => k.pt(x + Math.cos(a) * w * 0.48 * cusp(t), y + Math.sin(a) * h * 0.92 * cusp(t), z + dz)
    const pOut = (a, dz) => k.pt(x + Math.cos(a) * w * 0.58, y + Math.sin(a) * h * 1.12, z + dz)
    const f0 = pIn(a0, t0, depth * 0.5), f1 = pIn(a1, t1, depth * 0.5)
    const o0 = pOut(a0, depth * 0.5), o1 = pOut(a1, depth * 0.5)
    const b0 = pIn(a0, t0, -depth * 0.5), b1 = pIn(a1, t1, -depth * 0.5)
    k.face(mat, 1.07, f0, f1, o1, o0, 0.95)
    k.face(mat, 0.78, b0, b1, f1, f0, 0.86)
  }
}

// Carved frieze row of subtle diamond/lotus bosses proud of a horizontal band.
function bossFrieze(k, x, y, z, w, count, rMax = 0.11, mat = 'jainCarved') {
  const step = w / count
  const r = Math.min(step * 0.43, rMax)
  for (let i = 0; i < count; i++) {
    const bx = x + (i + 0.5) * step - w * 0.5
    const tip = k.pt(bx, y, z + r * 0.85)
    const c = [
      k.pt(bx - r, y, z), k.pt(bx, y - r, z),
      k.pt(bx + r, y, z), k.pt(bx, y + r, z)
    ]
    for (let j = 0; j < 4; j++) {
      k.face(mat, j % 2 ? 1.08 : 0.84, c[j], c[(j + 1) % 4], tip, null, 0.94)
    }
  }
}

// Carved recessed window / niche for upper tower levels & temple jangha walls.
function ornateMiniNiche(k, x, y, z, w, h, mat = 'jainCarved', near = true) {
  k.box('jainDeep', x, y, z - 0.04, w, h, 0.18, 0.80, 1, SQ, 0.90)
  for (const s of SIGNS) {
    k.box(mat, x + s * w * 0.56, y - 0.06, z + 0.08, w * 0.16, h + 0.12, 0.24, 0.96, 1, SQ)
  }
  k.box(mat, x, y - 0.09, z + 0.12, w * 1.42, 0.12, 0.36, 0.92, 1, CUT)
  k.box(mat, x, y + h, z + 0.14, w * 1.56, 0.15, 0.46, 1.06, 1.12, CUT)
  if (near) {
    k.loft(mat, x, y + h + 0.15, z + 0.12, w * 0.68, 0.26, h * 0.26, CUT, [
      [0, 1.0, 0.98], [0.55, 0.68, 1.06], [1, 0.22, 0.92]
    ], true)
  }
}

// Complete cardinal Adinatha sculptural shrine composition matching the owner's
// reference photographs (deep warm recess, paired carved pilasters with lotus
// capitals, flanking tribhanga attendants, mini seated Jina, scalloped torana).
function buildMainShrineFace(k, y, zFace, near = true) {
  const nicheW = 1.62, nicheH = 3.22, baseY = y + 0.96
  // Deep recessed warm sandstone sanctum backing (NOT pitch black).
  k.box('jainDeep', 0, baseY - 0.06, zFace - 0.06, nicheW + 0.14, nicheH + 1.06, 0.26, 0.88, 1, SQ, 0.92)
  // Recessed inner side reveals framing the sculpture in warm shadow.
  for (const s of SIGNS) {
    k.box('jainStone', s * (nicheW * 0.5 + 0.14), baseY - 0.04, zFace + 0.18, 0.28, nicheH + 0.96, 0.72, 0.88, 1, SQ, 0.88)
  }
  // Double-lotus pedestal seated firmly on the niche sill.
  lotusPedestal(k, 0, baseY, zFace + 0.34, 0.62, 0.34, 0.32, near)
  // Main standing Digambara Adinatha sculpture in kayotsarga posture.
  buildAdinatha(k, 0, baseY + 0.31, zFace + 0.36, near ? 2.86 : 2.78, near)

  // Molded sill & carved balustrade frieze directly beneath the Tirthankara niche.
  k.box('jainCarved', 0, baseY - 0.22, zFace + 0.36, nicheW + 0.98, 0.22, 0.86, 0.94, 1, CUT)
  k.box('jainStone', 0, baseY - 0.44, zFace + 0.42, nicheW + 1.24, 0.22, 0.96, 0.90, 1.08, CUT)
  if (near) {
    bossFrieze(k, 0, baseY - 0.11, zFace + 0.78, nicheW + 0.46, 10, 0.085)
    // Lower corbelled bracket drops directly under both main pilasters.
    for (const s of SIGNS) {
      for (let j = 0; j < 3; j++) {
        k.box('jainCarved', s * 1.16, baseY - 0.58 - j * 0.14, zFace + 0.56 - j * 0.09,
          0.74 - j * 0.14, 0.14, 0.66 - j * 0.12, 0.94 + j * 0.03, 1.06, CUT)
      }
    }
  }

  // Paired monumental carved pilasters flanking the central niche.
  for (const s of SIGNS) {
    const px = s * 1.16
    jainPillar(k, px, y + 0.46, zFace + 0.50, 0.24, 4.18, 'jainCarved', near)
    // Rich projecting capital cornice stack above each pilaster.
    k.box('jainCarved', px, y + 4.64, zFace + 0.52, 0.98, 0.22, 0.96, 1.05, 1.12, CUT)
    k.box('jainStone', px, y + 4.86, zFace + 0.54, 1.14, 0.18, 1.10, 1.08, 1.05, CUT)
  }

  // Upper niche hood: scalloped foliated torana arch + miniature seated Jina shrine!
  if (near) {
    toranaArch(k, 0, baseY + 3.06, zFace + 0.58, 1.66, 1.02, 0.26, 'jainCarved')
    // Mini aedicule housing a serene seated Jina above Adinatha's halo.
    const my = baseY + 3.26
    k.box('jainDeep', 0, my, zFace + 0.30, 0.56, 0.62, 0.18, 0.88, 1, SQ, 0.92)
    k.box('jainCarved', 0, my - 0.07, zFace + 0.42, 0.76, 0.08, 0.34, 1.02, 1.08, CUT)
    for (const s of SIGNS) k.box('jainCarved', s * 0.32, my, zFace + 0.40, 0.10, 0.62, 0.22, 1.04, 1, CUT)
    k.loft('jainCarved', 0, my + 0.62, zFace + 0.38, 0.48, 0.32, 0.26, CUT, [
      [0, 1.0, 0.98], [0.45, 0.76, 1.06], [0.8, 0.45, 1.02], [1, 0.22, 0.92]
    ], true)
    buildSeatedJina(k, 0, my + 0.02, zFace + 0.50, 0.52)
  }
  // Stepped Maru-Gurjara projecting lintel & pediment cornice crowning the bay.
  k.box('jainCarved', 0, y + 5.02, zFace + 0.48, 3.14, 0.26, 1.12, 1.02, 1.08, CUT)
  k.box('jainStone', 0, y + 5.28, zFace + 0.54, 3.44, 0.22, 1.28, 1.08, 1.10, CUT)
  if (near) bossFrieze(k, 0, y + 5.15, zFace + 1.04, 2.95, 16, 0.078)

  // Flanking outer pratiratha niches with carved lotus corbels & tribhanga attendants.
  for (const s of SIGNS) {
    const ax = s * 2.18
    const ay = y + 0.92
    k.box('jainDeep', ax, ay, zFace - 0.16, 0.78, 2.18, 0.22, 0.86, 1, SQ, 0.92)
    k.box('jainCarved', ax, ay - 0.20, zFace + 0.08, 1.06, 0.20, 0.58, 0.94, 1.18, CUT)
    k.box('jainCarved', ax, ay - 0.42, zFace + 0.04, 0.74, 0.22, 0.46, 0.86, 1.38, CUT)
    for (const t of SIGNS) {
      jainPillar(k, ax + t * 0.44, ay, zFace + 0.08, 0.095, 2.18, 'jainCarved', near)
    }
    if (near) {
      buildAttendant(k, ax, ay + 0.02, zFace + 0.06, 1.82)
      // Tiered Maru-Gurjara mini-canopy pediment (replaces smooth cone).
      k.loft('jainCarved', ax, ay + 2.20, zFace + 0.06, 0.64, 0.42, 0.86, CUT, [
        [0.00, 1.08, 0.92], [0.18, 0.94, 1.05], [0.22, 1.00, 0.90],
        [0.45, 0.78, 1.06], [0.50, 0.84, 0.92], [0.74, 0.54, 1.05], [1.00, 0.20, 0.94]
      ], true)
    } else {
      k.box('jainCarved', ax, ay + 2.18, zFace + 0.06, 1.02, 0.56, 0.56, 1.0, 0.3, CUT)
    }
    // Outer framing corner pilaster.
    jainPillar(k, s * 2.94, y + 0.42, zFace - 0.18, 0.21, 4.18, 'jainCarved', near)
  }
}

// Graceful projecting balcony with carved balustrade, pillars & sloping chhajja.
function buildBalcony(k, zFace, y, w, h, near = true) {
  k.box('jainStone', 0, y - 0.20, zFace + 0.44, w + 0.34, 0.20, 1.06, 0.92, 1.08, CUT)
  if (near) {
    for (const s of SIGNS) {
      for (let j = 0; j < 3; j++) {
        k.box('jainCarved', s * w * 0.34, y - 0.38 - j * 0.14, zFace + 0.42 - j * 0.09,
          0.34 - j * 0.05, 0.14, 0.62 - j * 0.10, 0.94, 1.08, CUT)
      }
    }
  }
  // Recessed dark interior opening behind balustrade.
  k.box('jainDeep', 0, y, zFace - 0.04, w * 0.72, h, 0.22, 0.80, 1, SQ, 0.90)
  // Carved front kakshasana balustrade.
  k.box('jainCarved', 0, y, zFace + 0.82, w, 0.48, 0.16, 0.96, 1, SQ)
  if (near) bossFrieze(k, 0, y + 0.24, zFace + 0.90, w * 0.9, 9, 0.075)
  for (const s of SIGNS) {
    jainPillar(k, s * w * 0.42, y + 0.48, zFace + 0.80, 0.10, h - 0.48, 'jainCarved', near)
  }
  // Sloping chhajja eave.
  k.box('jainCarved', 0, y + h, zFace + 0.46, w + 0.56, 0.18, 1.24, 1.04, 1.12, CUT)
  k.box('jainStone', 0, y + h + 0.18, zFace + 0.42, w + 0.38, 0.14, 1.02, 1.06, 0.96, CUT)
}

// Kirti Stambha 7-storey Maru-Gurjara tower (refines Phase 05.9E).
function buildTower(k, near, mid) {
  // Molded stepped jagati plinth (matches original footprint and court anchor).
  k.box('jainStone', 0, -2.7, 0, 12.6, 3.22, 12.6, 0.88, 1, SQ)
  k.box('jainCarved', 0, 0.52, 0, 12.84, 0.20, 12.84, 0.96, 0.98, SQ)
  k.box('jainStone', 0, 0.72, 0, 12.68, 0.19, 12.68, 1.02, 1.0, SQ)
  if (mid) {
    // Rich molded adhishthana plinth steps directly beneath the tower shaft.
    k.box('jainCarved', 0, 0.91, 0, 9.76, 0.28, 9.76, 0.90, 0.96, RATHA_BOLD)
    k.box('jainStone', 0, 1.19, 0, 9.42, 0.24, 9.42, 1.04, 0.94, RATHA_BOLD)
  }

  // 7 distinct levels tapering gracefully up to the open 12-pillared summit pavilion
  // (preserves established ~23.5m tower height and narrow vertical Solanki rhythm).
  const levels = [1.43, 4.45, 10.65, 13.75, 16.25, 18.45, 20.30]
  const widths = [8.26, 7.18, 5.64, 4.82, 4.26, 3.96]
  for (let i = 0; i < 6; i++) {
    const y = levels[i], h = levels[i + 1] - y
    const w = widths[i]
    const shape = mid ? (i === 1 ? RATHA_BOLD : RATHA) : CUT
    // Core stepped stone tier body.
    k.box('jainStone', 0, y, 0, w, h - 0.18, w, 0.95, 0.985, shape)
    // Basal molded torus band.
    k.box('jainCarved', 0, y, 0, w + 0.62, 0.34, w + 0.62, 0.92, 0.93, shape)
    // Projecting upper cornice (kapota/chhajja ledge) catching warm sunlight.
    k.box('jainCarved', 0, y + h - 0.38, 0, w + 0.56, 0.22, w + 0.56, 1.02, 1.12, shape)
    k.box('jainStone', 0, y + h - 0.16, 0, w + 0.72, 0.16, w + 0.72, 1.06, 0.96, shape)

    if (!mid) continue
    k.four(side => {
      const z = w * 0.5
      if (i === 0 && side === 0) {
        // South carved entrance portal (grounded on top of south stair).
        k.box('jainCarved', 0, y - 0.52, z + 0.22, 1.98, 2.75, 0.56, 0.94, 1, CUT)
        k.box('jainDeep', 0, y - 0.44, z + 0.46, 1.24, 2.18, 0.18, 0.60, 1, SQ, 0.8)
        for (const s of SIGNS) jainPillar(k, s * 0.78, y - 0.44, z + 0.50, 0.13, 2.22, 'jainCarved', near)
        k.box('jainCarved', 0, y + 1.82, z + 0.52, 2.18, 0.22, 0.74, 1.06, 1.12, CUT)
      } else if (i === 0) {
        ornateMiniNiche(k, 0, y + 0.52, z + 0.08, 1.12, 1.56, 'jainCarved', near)
      } else if (i === 1) {
        // Main cardinal Adinatha sculptural shrine & flanking attendant niches!
        buildMainShrineFace(k, y, z * 1.0225 + 0.04, near)
      } else if (i === 2) {
        ornateMiniNiche(k, 0, y + 0.46, z + 0.08, 1.18, 1.72, 'jainCarved', near)
      } else if (i === 3) {
        buildBalcony(k, z, y + 0.34, 2.08, 1.54, near)
      } else {
        // Upper ornamental storey bands & small lattice openings.
        ornateMiniNiche(k, 0, y + 0.34, z + 0.06, 0.94, h * 0.48, 'jainCarved', near)
      }

      if (near && i !== 1) {
        // Engaged vertical ratha pilasters & horizontal sculptural bands.
        for (const s of SIGNS) {
          jainPillar(k, s * w * 0.31, y + 0.34, z * 0.91, 0.13, h - 0.72, 'jainCarved', false)
          for (let j = 0; j < 2; j++) {
            k.box('jainCarved', s * w * 0.31, y + 0.55 + (h - 1.1) * (j + 0.5) / 2, z * 0.93, 0.42, 0.13, 0.36, 1.03, 1.06, CUT)
          }
        }
        bossFrieze(k, 0, y + 0.17, z + 0.32, w * 0.52, 8, 0.075)
        if (i >= 2) {
          bossFrieze(k, 0, y + h - 0.27, z + 0.30, w * 0.62, 10, 0.07)
        }
      }
    })
  }

  // Summit open 12-pillared pavilion (chhatri / mandapa) + stepped pyramidal
  // phamsana/samvarana stone roof (replaces the heavy flat slab in 05.9E!).
  const pBase = 20.30
  k.box('jainStone', 0, pBase, 0, 5.10, 0.34, 5.10, 0.92, 1.08, CUT)
  k.box('jainCarved', 0, pBase + 0.34, 0, 5.36, 0.20, 5.36, 1.03, 1.06, CUT)
  const pY = pBase + 0.54
  const pH = 2.52
  k.four(() => {
    // 3 columns per side = 12-pillar open summit pavilion!
    for (const u of [-2.28, -0.76, 0.76]) {
      jainPillar(k, u, pY, 2.28, 0.19, pH, 'jainCarved', near)
    }
    // Carved low parapet balustrade around pavilion deck.
    k.box('jainCarved', 0, pY, 2.28, 4.56, 0.46, 0.20, 0.96, 1, SQ)
    if (near) {
      bossFrieze(k, 0, pY + 0.23, 2.38, 4.30, 14, 0.068)
      // Three scalloped openings per face.
      for (const cx of [-1.52, 0, 1.52]) {
        toranaArch(k, cx, pY + pH - 0.82, 2.28, 1.32, 0.68, 0.22, 'jainCarved')
      }
      // Corner bracket struts supporting eaves.
      for (let j = 0; j < 3; j++) {
        k.box('jainCarved', 0, pBase - 0.48 + j * 0.16, 1.98 + j * 0.14, 2.8 + j * 0.4, 0.16, 0.48, 0.94, 1.06, CUT)
      }
    }
  })

  // Sloping chhajja eaves + stepped pyramidal samvarana roof + fluted amalaka + kalasha.
  const rY = pY + pH
  k.box('jainCarved', 0, rY, 0, 5.26, 0.20, 5.26, 0.82, 1.08, CUT)
  k.box('jainStone', 0, rY + 0.20, 0, 6.08, 0.16, 6.08, 1.05, 0.96, CUT)
  const tiers = near ? 5 : 3
  let ty = rY + 0.36
  for (let t = 0; t < tiers; t++) {
    const f = 1 - t * (0.72 / tiers)
    const th = near ? 0.26 : 0.42
    k.box('jainStone', 0, ty, 0, 5.36 * f, th, 5.36 * f, t % 2 ? 0.92 : 1.03, 0.86, mid ? RATHA_SHARP : CUT)
    k.box('jainCarved', 0, ty + th * 0.65, 0, 5.56 * f, th * 0.35, 5.56 * f, 1.05, 0.92, CUT)
    ty += th
  }
  // Fluted amalaka & kalasha finial (NO flag/dhwaja on the Jain tower).
  k.loft('jainCarved', 0, ty, 0, 0.72, 0.72, 0.34, mid ? FLUTED24 : OCT, [
    [0, 0.65, 0.88], [0.4, 1.02, 1.06], [0.7, 0.98, 1.02], [1, 0.56, 0.86]
  ], true)
  k.loft('jainStone', 0, ty + 0.34, 0, 0.32, 0.32, 0.72, OCT, [
    [0, 0.85, 0.92], [0.25, 0.68, 0.86], [0.55, 0.98, 1.08], [0.8, 0.42, 0.96], [1, 0.10, 1.04]
  ], true)
}

// Adjacent Maru-Gurjara / Solanki Jain temple (east of Kirti Stambha, offset 13.52).
// Replaces generic Hindu temple() call; matches owner wide elevation reference:
// molded jagati plinth, carved jangha walls, central gavaksh window, pale sandstone
// corbelled samvarana dome, clustered sekhari shikhara with urushringa turrets.
// Strictly NO saffron or white Hindu dhwajas.
function buildJainTemple(k, near, mid) {
  const ox = 13.52, L = 13.6, W = 9.2, H = 11.4, r = 2.68
  const sx = ox - L * 0.22 // sanctum center
  const mx = ox + L * 0.12 // mandapa center
  const floor = 1.06, eave = 4.22, my = 3.68, mr = 2.98

  // Deeply molded stepped jagati plinth (pitha / kumbha / kalasha / kapota).
  k.box('jainStone', ox - L * 0.03, -2.7, 0, L * 0.91, floor + 2.02, W * 0.98, 0.84, 1, SQ)
  if (mid) {
    k.box('jainCarved', ox - L * 0.03, floor - 0.68, 0, L * 0.94, 0.20, W * 1.02, 0.94, 0.97, SQ)
    k.box('jainStone', ox - L * 0.03, floor - 0.48, 0, L * 0.91, 0.22, W * 0.99, 0.88, 1.0, SQ)
    k.box('jainCarved', ox - L * 0.03, floor - 0.26, 0, L * 0.96, 0.26, W * 1.04, 1.04, 0.98, SQ)
  } else {
    k.box('jainStone', ox - L * 0.03, floor - 0.68, 0, L * 0.94, 0.68, W * 1.02, 0.94, 1, SQ)
  }

  // Sanctum (garbhagriha) jangha walls with carved horizontal moldings.
  k.box('jainStone', sx, floor, 0, r * 2.02, eave - floor, r * 2.02, 0.96, 1, mid ? RATHA : CUT)
  k.box('jainCarved', sx, floor, 0, r * 2.22, 0.42, r * 2.22, 0.92, 0.92, mid ? RATHA : CUT)
  k.box('jainCarved', sx, eave - 0.46, 0, r * 2.34, 0.46, r * 2.34, 1.05, 1.08, mid ? RATHA : CUT)
  if (mid) {
    for (const s of SIGNS) {
      ornateMiniNiche(k, sx, floor + 0.96, s * (r + 0.08), 0.96, 1.48, 'jainCarved', near)
      if (near) {
        for (const t of SIGNS) {
          jainPillar(k, sx + t * r * 0.48, floor + 0.42, s * (r * 0.94), 0.14, eave - floor - 0.88, 'jainCarved', false)
        }
        bossFrieze(k, sx, floor + 0.22, s * (r + 0.16), r * 1.2, 10, 0.075)
      }
    }
    // West back face niche.
    k.rotate(3)
    ornateMiniNiche(k, 0, floor + 0.96, -(sx - r - 0.08), 0.96, 1.48, 'jainCarved', near)
    k.rotate(0)
  }

  // Clustered Sekhari Maru-Gurjara Shikhara (tall graceful parabolic ribs + 3 tiers
  // of subsidiary urushringas around central spire, matching reference photo!).
  const top = H * 0.91, rise = top - eave
  const nSeg = near ? 14 : mid ? 8 : 4
  const prof = [[0, 1.0, 0.96]]
  for (let i = 1; i <= nSeg; i++) {
    const t = i / nSeg
    const rad = 0.26 + 0.74 * Math.pow(1 - Math.pow(t, 1.65), 0.68)
    if (near && i < nSeg) {
      prof.push([t - 0.012, rad + 0.025, 0.90], [t - 0.004, rad + 0.032, 1.06])
    }
    prof.push([t, rad, i % 2 ? 0.91 : 1.02])
  }
  k.loft('jainStone', sx, eave, 0, r, r, rise, mid ? RATHA_BOLD : CUT, prof, true)

  // Three nested tiers of bold projecting urushringa miniature spires creating the
  // iconic clustered Maru-Gurjara Sekhari shikhara silhouette (matching photo!).
  if (mid) {
    const rings = near ? [
      [8, 0.96, 0.26, 0.36, 0.00], // bold lower shoulder turrets proud of spire
      [4, 0.84, 0.29, 0.48, 0.12], // prominent cardinal mid urushringas
      [4, 0.68, 0.24, 0.38, 0.36], // upper cardinal spirelets
    ] : [
      [4, 0.92, 0.26, 0.46, 0.04],
    ]
    for (const [cnt, radF, rrF, hF, yOff] of rings) {
      for (let i = 0; i < cnt; i++) {
        const ang = (TAU * i) / cnt
        const ux = sx + Math.sin(ang) * r * radF
        const uz = Math.cos(ang) * r * radF
        const rr = r * rrF, th = rise * hF, ty = eave + rise * yOff - 0.16
        k.loft('jainCarved', ux, ty, uz, rr, rr, th, near ? CUT : OCT, [
          [0, 1.0, 0.93], [0.3, 0.94, 1.02], [0.6, 0.78, 0.96], [0.84, 0.52, 1.05], [1, 0.24, 0.90]
        ], true)
        k.loft('jainStone', ux, ty + th, uz, rr * 0.42, rr * 0.42, rr * 0.58, OCT, [
          [0, 0.7, 0.9], [0.35, 1.0, 1.06], [0.6, 0.55, 0.95], [1, 0.12, 1.02]
        ], true)
      }
    }
  }
  // Crown amalaka + kalasha finial (zero flag!).
  k.loft('jainCarved', sx, top, 0, r * 0.34, r * 0.34, 0.56, near ? FLUTED24 : OCT, [
    [0, 0.62, 0.88], [0.32, 1.0, 1.06], [0.68, 0.96, 1.02], [1, 0.54, 0.86]
  ], true)
  k.loft('jainStone', sx, top + 0.56, 0, r * 0.17, r * 0.17, 0.78, OCT, [
    [0, 0.86, 0.90], [0.3, 0.65, 0.86], [0.58, 0.96, 1.08], [0.82, 0.42, 0.96], [1, 0.10, 1.04]
  ], true)

  // Antarala connector + richly banded mandapa walls with projecting gavaksh windows.
  k.box('jainStone', ox - L * 0.04, floor, 0, L * 0.24, my - floor, W * 0.42, 0.86, 1, SQ)
  k.box('jainStone', mx, floor, 0, mr * 1.62, my - floor, mr * 1.62, 0.95, 1, SQ)
  k.box('jainDeep', ox + L * 0.05, floor, 0, 0.16, (my - floor) * 0.78, W * 0.16, 0.60, 1, SQ, 0.8)
  if (mid) {
    for (const s of SIGNS) {
      // Horizontal molded jangha stringcourses matching the reference photo's rhythm.
      for (const [ry, rh, proj, tint] of [[0.14, 0.22, 0.20, 0.92], [0.42, 0.16, 0.22, 1.05], [0.76, 0.20, 0.26, 0.96]]) {
        k.box('jainCarved', mx, floor + (my - floor) * ry, s * (mr * 0.81 + proj * 0.35), mr * 1.68, rh, proj, tint, 1, CUT)
      }
      // Central projecting carved balcony/gavaksh window with pediment.
      ornateMiniNiche(k, mx, floor + 0.78, s * (mr * 0.84), 1.18, 1.24, 'jainCarved', near)
      if (near) {
        bossFrieze(k, mx, floor + 0.56, s * (mr * 0.88), mr * 1.44, 12, 0.072)
        for (const t of [-1, 1]) {
          jainPillar(k, mx + t * mr * 0.62, floor + 0.22, s * (mr * 0.83), 0.14, my - floor - 0.52, 'jainCarved', false)
        }
      }
    }
    // East pillared entrance porch with flared capitals & shallow carved dome.
    const px = mx + mr * 1.04, py = floor + (my - floor) * 0.80
    for (const s of SIGNS) {
      jainPillar(k, px + mr * 0.24, floor, s * mr * 0.38, 0.17, py - floor, 'jainCarved', near)
    }
    k.box('jainCarved', px, py, 0, mr * 0.96, 0.24, mr * 1.14, 1.04, 1.08, CUT)
    k.loft('jainStone', px + 0.18, py + 0.24, 0, mr * 0.30, mr * 0.30, mr * 0.28, near ? FLUTED16 : OCT, [
      [0, 1.0, 0.94], [0.55, 0.82, 1.04], [1, 0.25, 0.96]
    ], true)
  }
  // Projecting mandapa cornice & warm pale carved sandstone corbelled dome
  // (replaces the dark grey rubble dome from Phase 05.9E!).
  k.box('jainCarved', mx, my, 0, mr * 1.98, 0.28, mr * 1.98, 1.04, 1.06, CUT)
  k.box('jainStone', mx, my + 0.28, 0, mr * 1.84, 0.14, mr * 1.84, 0.96, 1.0, CUT)
  const dmR = mr * 0.88, dmH = dmR * 0.66, dmY = my + 0.42
  const dRows = near ? [
    [0.00, 1.00, 0.92], [0.16, 0.97, 1.02], [0.22, 1.01, 1.06],
    [0.42, 0.88, 0.94], [0.48, 0.90, 1.05], [0.68, 0.70, 0.96],
    [0.84, 0.46, 1.04], [0.96, 0.20, 0.98], [1.00, 0.14, 1.02]
  ] : [
    [0.00, 1.00, 0.94], [0.48, 0.84, 1.02], [0.85, 0.44, 0.98], [1.00, 0.14, 1.02]
  ]
  k.loft('jainStone', mx, dmY, 0, dmR, dmR, dmH, mid ? FLUTED24 : OCT, dRows, true)
  k.loft('jainCarved', mx, dmY + dmH, 0, dmR * 0.17, dmR * 0.17, 0.46, OCT, [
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
  stairs(0, 0.06, 13.52 + 13.6 * 0.43, 9.2 * 0.23, 1.0, 13.6 * 0.088, 6)
  rotate(0)

  const k = makeBatcher(group, m)
  buildTower(k, near, mid)
  buildJainTemple(k, near, mid)
  k.finish()
}
