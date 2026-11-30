import * as T from 'three';
import {
  BASTIONS_37,
  COURTYARD_PAVING,
  CURTAIN_SEGMENTS,
  JUNAGARH_PALETTE,
  PALACE_VOLUMES,
  type PalaceVolume,
} from './junagarh-data';

interface MeshAccumulator {
  pos: number[];
  norm: number[];
  col: number[];
  idx: number[];
}

function createAcc(): MeshAccumulator {
  return { pos: [], norm: [], col: [], idx: [] };
}

function pushQuad(
  acc: MeshAccumulator,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  c: T.Color,
  shade = 1.0,
) {
  const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
  const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
  let nx = ay * bz - az * by;
  let ny = az * bx - ax * bz;
  let nz = ax * by - ay * bx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;

  const base = acc.pos.length / 3;
  const r = Math.min(1, c.r * shade);
  const g = Math.min(1, c.g * shade);
  const b = Math.min(1, c.b * shade);
  for (const p of [p0, p1, p2, p3]) {
    acc.pos.push(p[0], p[1], p[2]);
    acc.norm.push(nx, ny, nz);
    acc.col.push(r, g, b);
  }
  acc.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function pushTri(
  acc: MeshAccumulator,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  c: T.Color,
  shade = 1.0,
) {
  const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
  const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
  let nx = ay * bz - az * by;
  let ny = az * bx - ax * bz;
  let nz = ax * by - ay * bx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;

  const base = acc.pos.length / 3;
  const r = Math.min(1, c.r * shade);
  const g = Math.min(1, c.g * shade);
  const b = Math.min(1, c.b * shade);
  for (const p of [p0, p1, p2]) {
    acc.pos.push(p[0], p[1], p[2]);
    acc.norm.push(nx, ny, nz);
    acc.col.push(r, g, b);
  }
  acc.idx.push(base, base + 1, base + 2);
}

/** Add an axis-aligned box with slight upward taper (batter) and crisp face normals. */
function pushTaperedBox(
  acc: MeshAccumulator,
  x0: number, x1: number,
  y0: number, y1: number,
  z0: number, z1: number,
  batter: number,
  c: T.Color,
  topShade = 1.04,
  sideShade = 0.96,
) {
  const bx0 = x0, bx1 = x1, bz0 = z0, bz1 = z1;
  const tx0 = x0 + batter, tx1 = x1 - batter;
  const tz0 = z0 + batter, tz1 = z1 - batter;

  // +Y Top
  pushQuad(acc, [tx0, y1, tz1], [tx1, y1, tz1], [tx1, y1, tz0], [tx0, y1, tz0], c, topShade);
  // +Z South
  pushQuad(acc, [bx0, y0, bz1], [bx1, y0, bz1], [tx1, y1, tz1], [tx0, y1, tz1], c, sideShade);
  // -Z North
  pushQuad(acc, [bx1, y0, bz0], [bx0, y0, bz0], [tx0, y1, tz0], [tx1, y1, tz0], c, sideShade * 0.94);
  // +X East
  pushQuad(acc, [bx1, y0, bz1], [bx1, y0, bz0], [tx1, y1, tz0], [tx1, y1, tz1], c, sideShade * 1.02);
  // -X West
  pushQuad(acc, [bx0, y0, bz0], [bx0, y0, bz1], [tx0, y1, tz1], [tx0, y1, tz0], c, sideShade * 0.92);
}

/** Add a sloped chhajja (overhanging Rajput eave) skirt around a palace box. */
function pushChhajjaEave(
  acc: MeshAccumulator,
  x0: number, x1: number,
  y: number,
  z0: number, z1: number,
  proj: number,
  drop: number,
  c: T.Color,
) {
  const ox0 = x0 - proj, ox1 = x1 + proj, oz0 = z0 - proj, oz1 = z1 + proj;
  const ey = y - drop;
  // South eave slope
  pushQuad(acc, [ox0, ey, oz1], [ox1, ey, oz1], [x1, y, z1], [x0, y, z1], c, 0.96);
  // North eave slope
  pushQuad(acc, [ox1, ey, oz0], [ox0, ey, oz0], [x0, y, z0], [x1, y, z0], c, 0.92);
  // East eave slope
  pushQuad(acc, [ox1, ey, oz1], [ox1, ey, oz0], [x1, y, z0], [x1, y, z1], c, 1.00);
  // West eave slope
  pushQuad(acc, [ox0, ey, oz0], [ox0, ey, oz1], [x0, y, z1], [x0, y, z0], c, 0.90);
}

/** Add a battered wall prism between two XZ endpoints, sunk below ground (y = -0.40). */
function pushWallRun(
  acc: MeshAccumulator,
  x0: number, z0: number,
  x1: number, z1: number,
  y0: number, y1a: number, y1b: number,
  halfThick: number,
  batterTop: number,
  c: T.Color,
  merlonStep = 0.56,
) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return;
  // Outward/normal right-hand perpendicular in XZ: (+dz, -dx) normalized
  const nx = dz / len, nz = -dx / len;
  const tb = Math.max(0.06, halfThick - batterTop);

  const aOutB: [number, number, number] = [x0 + nx * halfThick, y0, z0 + nz * halfThick];
  const bOutB: [number, number, number] = [x1 + nx * halfThick, y0, z1 + nz * halfThick];
  const aInB:  [number, number, number] = [x0 - nx * halfThick, y0, z0 - nz * halfThick];
  const bInB:  [number, number, number] = [x1 - nx * halfThick, y0, z1 - nz * halfThick];

  const aOutT: [number, number, number] = [x0 + nx * tb, y1a, z0 + nz * tb];
  const bOutT: [number, number, number] = [x1 + nx * tb, y1b, z1 + nz * tb];
  const aInT:  [number, number, number] = [x0 - nx * tb, y1a, z0 - nz * tb];
  const bInT:  [number, number, number] = [x1 - nx * tb, y1b, z1 - nz * tb];

  // Outer wall face
  pushQuad(acc, bOutB, aOutB, aOutT, bOutT, c, 1.00);
  // Inner wall face
  pushQuad(acc, aInB, bInB, bInT, aInT, c, 0.90);
  // Top walkway
  pushQuad(acc, bOutT, aOutT, aInT, bInT, c, 1.04);

  // Rounded-profile merlon battlements along the outer parapet edge
  if (merlonStep > 0 && len > 0.7) {
    const count = Math.max(1, Math.floor(len / merlonStep));
    const mw = Math.min(0.32, (len / count) * 0.62);
    const mh = 0.14;
    const mt = 0.10;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const cx = x0 + dx * t;
      const cz = z0 + dz * t;
      const cy = y1a + (y1b - y1a) * t;
      const ux = (dx / len) * (mw * 0.5);
      const uz = (dz / len) * (mw * 0.5);
      const uxTop = ux * 0.65;
      const uzTop = uz * 0.65;
      const oX = nx * tb, oZ = nz * tb;
      const iX = nx * (tb - mt), iZ = nz * (tb - mt);

      // Stepped/chamfered merlon crest (5 quads = 10 tris)
      const p0: [number, number, number] = [cx - ux + oX, cy, cz - uz + oZ];
      const p1: [number, number, number] = [cx + ux + oX, cy, cz + uz + oZ];
      const p2: [number, number, number] = [cx + uxTop + oX, cy + mh, cz + uzTop + oZ];
      const p3: [number, number, number] = [cx - uxTop + oX, cy + mh, cz - uzTop + oZ];

      const q0: [number, number, number] = [cx - ux + iX, cy, cz - uz + iZ];
      const q1: [number, number, number] = [cx + ux + iX, cy, cz + uz + iZ];
      const q2: [number, number, number] = [cx + uxTop + iX, cy + mh, cz + uzTop + iZ];
      const q3: [number, number, number] = [cx - uxTop + iX, cy + mh, cz - uzTop + iZ];

      pushQuad(acc, p1, p0, p3, p2, c, 1.03);
      pushQuad(acc, q0, q1, q2, q3, c, 0.88);
      pushQuad(acc, p3, p2, q2, q3, c, 1.06);
      pushQuad(acc, p0, q0, q3, p3, c, 0.94);
      pushQuad(acc, q1, p1, p2, q2, c, 0.96);
    }
  }
}

/** Add genuine 3D pointed-arch East Portal frame + recessed vault tunnel. */
function buildEastPortal(
  buffAcc: MeshAccumulator,
  umberAcc: MeshAccumulator,
  buffColor: T.Color,
  umberColor: T.Color,
) {
  // Portal sits on East curtain at x = 15.32, spanning z = [-5.17, -3.10]
  const xFront = 15.68;
  const xBack = 14.42;
  const zNorth = -5.17;
  const zSouth = -3.10;
  const zMid = (zNorth + zSouth) * 0.5;
  const halfOuter = (zSouth - zNorth) * 0.5; // 1.035
  const archHalf = 0.60;
  const springY = 0.72;
  const apexY = 1.24;
  const frameTopY = 1.56;
  const yBase = -0.35;

  // Flanking rectangular frame piers (north & south of opening)
  pushTaperedBox(buffAcc, xBack, xFront, yBase, frameTopY, zNorth, zMid - archHalf, 0.02, buffColor, 1.05, 1.00);
  pushTaperedBox(buffAcc, xBack, xFront, yBase, frameTopY, zMid + archHalf, zSouth, 0.02, buffColor, 1.05, 1.00);

  // Crown cornice & stepped upper parapet over gateway
  pushTaperedBox(buffAcc, xBack - 0.04, xFront + 0.06, frameTopY, frameTopY + 0.14, zNorth - 0.06, zSouth + 0.06, 0.01, buffColor, 1.06, 1.02);

  // Genuine pointed arch spandrel & intrados segments (6 segments per half-arch)
  const segs = 6;
  const archPt = (side: -1 | 1, t: number): [number, number] => {
    // Pointed ogee/four-centered Rajput arch curve from springing (t=0) to apex (t=1)
    const ang = t * (Math.PI * 0.5);
    const dz = side * archHalf * Math.pow(Math.cos(ang), 0.85);
    const dy = springY + (apexY - springY) * Math.sin(ang);
    return [zMid + dz, dy];
  };

  for (const side of [-1, 1] as const) {
    const zEdge = side < 0 ? zMid - archHalf : zMid + archHalf;
    for (let i = 0; i < segs; i++) {
      const [za, ya] = archPt(side, i / segs);
      const [zb, yb] = archPt(side, (i + 1) / segs);

      // Front spandrel face (pointing +X)
      if (side < 0) {
        pushQuad(buffAcc, [xFront, ya, za], [xFront, frameTopY, zEdge], [xFront, frameTopY, zMid], [xFront, yb, zb], buffColor, 1.02);
        // Arch soffit/intrados connecting front to back reveal
        pushQuad(buffAcc, [xFront, ya, za], [xFront, yb, zb], [xBack, yb, zb], [xBack, ya, za], buffColor, 0.80);
        // Back spandrel face (pointing -X)
        pushQuad(buffAcc, [xBack, frameTopY, zEdge], [xBack, ya, za], [xBack, yb, zb], [xBack, frameTopY, zMid], buffColor, 0.90);
      } else {
        pushQuad(buffAcc, [xFront, frameTopY, zEdge], [xFront, ya, za], [xFront, yb, zb], [xFront, frameTopY, zMid], buffColor, 1.02);
        pushQuad(buffAcc, [xFront, yb, zb], [xFront, ya, za], [xBack, ya, za], [xBack, yb, zb], buffColor, 0.80);
        pushQuad(buffAcc, [xBack, ya, za], [xBack, frameTopY, zEdge], [xBack, frameTopY, zMid], [xBack, yb, zb], buffColor, 0.90);
      }
    }
  }

  // Deep recessed umber shadow tunnel behind arch (authentic portal depth, facing +X toward viewer)
  const xTunnel = xBack - 0.85;
  pushQuad(umberAcc, [xTunnel, yBase, zMid - archHalf], [xTunnel, frameTopY - 0.12, zMid - archHalf],
    [xTunnel, frameTopY - 0.12, zMid + archHalf], [xTunnel, yBase, zMid + archHalf], umberColor, 0.72);
  // Vault ceiling inside arch tunnel (facing downward -Y)
  pushQuad(umberAcc, [xTunnel, apexY - 0.04, zMid - archHalf], [xFront - 0.1, apexY - 0.04, zMid - archHalf],
    [xFront - 0.1, apexY - 0.04, zMid + archHalf], [xTunnel, apexY - 0.04, zMid + archHalf], umberColor, 0.65);
  // Side reveals inside arch (facing inward toward zMid)
  pushQuad(umberAcc, [xFront - 0.05, yBase, zMid - archHalf], [xTunnel, yBase, zMid - archHalf],
    [xTunnel, springY + 0.15, zMid - archHalf], [xFront - 0.05, springY + 0.15, zMid - archHalf], umberColor, 0.85);
  pushQuad(umberAcc, [xTunnel, yBase, zMid + archHalf], [xFront - 0.05, yBase, zMid + archHalf],
    [xFront - 0.05, springY + 0.15, zMid + archHalf], [xTunnel, springY + 0.15, zMid + archHalf], umberColor, 0.85);
  // Portal ground threshold (facing +Y)
  pushQuad(umberAcc, [xTunnel, 0.02, zMid + archHalf], [xFront, 0.02, zMid + archHalf],
    [xFront, 0.02, zMid - archHalf], [xTunnel, 0.02, zMid - archHalf], umberColor, 1.05);

  // Small vertical flanking stone element left of portal (observed in R01)
  pushTaperedBox(buffAcc, xFront + 0.05, xFront + 0.34, yBase, 1.18, zSouth + 0.12, zSouth + 0.42, 0.02, buffColor, 1.02, 0.98);
  // Outer gateway merlon crest
  const merlonCount = 4;
  for (let i = 0; i < merlonCount; i++) {
    const mz = zNorth + ((zSouth - zNorth) * (i + 0.5)) / merlonCount;
    pushTaperedBox(buffAcc, xFront - 0.10, xFront + 0.04, frameTopY + 0.14, frameTopY + 0.28, mz - 0.15, mz + 0.15, 0.02, buffColor, 1.05, 1.0);
  }
  void halfOuter;
}

/** Add recessed architectural window/arcade bays onto a palace wall face without Boolean ops. */
function pushRecessedBays(
  umberAcc: MeshAccumulator,
  vol: PalaceVolume,
  umberColor: T.Color,
) {
  if (!vol.recessedBays) return;
  const { side, count, rows } = vol.recessedBays;
  const rowSpan = vol.height * 0.72;
  const rowStart = vol.baseY + vol.height * 0.18;

  for (let r = 0; r < rows; r++) {
    const ry0 = rowStart + (r / rows) * rowSpan;
    const ry1 = ry0 + (rowSpan / rows) * 0.58;
    const isNS = side === 'N' || side === 'S';
    const span = isNS ? (vol.x1 - vol.x0) : (vol.z1 - vol.z0);
    const margin = span * 0.12;
    const usable = span - margin * 2;
    if (usable <= 0.2) continue;

    for (let c = 0; c < count; c++) {
      const center = (isNS ? vol.x0 : vol.z0) + margin + (usable * (c + 0.5)) / count;
      const hw = Math.min(0.24, (usable / count) * 0.30);
      const eps = 0.015;
      if (side === 'E') {
        const x = vol.x1 + eps;
        pushQuad(umberAcc, [x, ry0, center + hw], [x, ry0, center - hw], [x, ry1, center - hw], [x, ry1, center + hw], umberColor, 0.95);
      } else if (side === 'W') {
        const x = vol.x0 - eps;
        pushQuad(umberAcc, [x, ry0, center - hw], [x, ry0, center + hw], [x, ry1, center + hw], [x, ry1, center - hw], umberColor, 0.92);
      } else if (side === 'S') {
        const z = vol.z1 + eps;
        pushQuad(umberAcc, [center - hw, ry0, z], [center + hw, ry0, z], [center + hw, ry1, z], [center - hw, ry1, z], umberColor, 0.94);
      } else {
        const z = vol.z0 - eps;
        pushQuad(umberAcc, [center + hw, ry0, z], [center - hw, ry0, z], [center - hw, ry1, z], [center + hw, ry1, z], umberColor, 0.90);
      }
    }
  }
}

/** Build shared unit bastion drum geometry (radius=1, height=1 in local Y=[0,1], sunk base to -0.4). */
function createBastionGeometry(colorHex: string): T.BufferGeometry {
  const acc = createAcc();
  const c = new T.Color(colorHex);
  const sides = 14;
  const rBot = 1.02;
  const rTop = 0.91;
  const yBot = -0.40;
  const yTop = 1.00;
  const yMerlon = 1.11;

  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = ((i + 1) / sides) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const shade = 0.93 + 0.09 * Math.max(0, c0 * 0.7 + s0 * 0.7);

    // Drum face (outward normal)
    pushQuad(
      acc,
      [c1 * rBot, yBot, s1 * rBot],
      [c0 * rBot, yBot, s0 * rBot],
      [c0 * rTop, yTop, s0 * rTop],
      [c1 * rTop, yTop, s1 * rTop],
      c,
      shade,
    );
    // Top roof disc sector (facing +Y upward)
    pushTri(acc, [0, yTop - 0.03, 0], [c0 * (rTop * 0.88), yTop - 0.03, s0 * (rTop * 0.88)], [c1 * (rTop * 0.88), yTop - 0.03, s1 * (rTop * 0.88)], c, 1.03);
    // Alternating parapet merlons around bastion crown
    if (i % 2 === 0) {
      const rIn = rTop * 0.84;
      pushQuad(acc, [c1 * rTop, yTop, s1 * rTop], [c0 * rTop, yTop, s0 * rTop], [c0 * rTop, yMerlon, s0 * rTop], [c1 * rTop, yMerlon, s1 * rTop], c, shade * 1.04);
      pushQuad(acc, [c0 * rIn, yTop, s0 * rIn], [c1 * rIn, yTop, s1 * rIn], [c1 * rIn, yMerlon, s1 * rIn], [c0 * rIn, yMerlon, s0 * rIn], c, 0.88);
      pushQuad(acc, [c1 * rTop, yMerlon, s1 * rTop], [c0 * rTop, yMerlon, s0 * rTop], [c0 * rIn, yMerlon, s0 * rIn], [c1 * rIn, yMerlon, s1 * rIn], c, 1.06);
    }
  }
  return toBufferGeometry(acc, 'junagarh-bastion-unit');
}

/** Build shared instanced rooftop Chhatri pavilion geometry. */
function createChhatriGeometry(colorHex: string): T.BufferGeometry {
  const acc = createAcc();
  const c = new T.Color(colorHex);
  const w = 0.34, hPillar = 0.24, yDome = 0.38;

  // Plinth & 4 slim corner pillars
  pushTaperedBox(acc, -w, w, 0, 0.05, -w, w, 0.01, c, 1.0, 0.94);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * (w - 0.07), pz = sz * (w - 0.07);
      pushTaperedBox(acc, px - 0.035, px + 0.035, 0.05, 0.05 + hPillar, pz - 0.035, pz + 0.035, 0.0, c, 1.0, 0.92);
    }
  }
  // Eave slab + 6-sided cupola dome
  const yE = 0.05 + hPillar;
  pushTaperedBox(acc, -w * 1.15, w * 1.15, yE, yE + 0.05, -w * 1.15, w * 1.15, 0.02, c, 1.04, 0.96);
  const sides = 8;
  const rD = w * 0.86;
  const rMid = w * 0.56;
  const yMid = yE + 0.05 + (yDome - (yE + 0.05)) * 0.55;
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = ((i + 1) / sides) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    pushQuad(acc, [c1 * rD, yE + 0.05, s1 * rD], [c0 * rD, yE + 0.05, s0 * rD], [c0 * rMid, yMid, s0 * rMid], [c1 * rMid, yMid, s1 * rMid], c, 1.02);
    pushTri(acc, [c1 * rMid, yMid, s1 * rMid], [c0 * rMid, yMid, s0 * rMid], [0, yDome + 0.09, 0], c, 1.06);
  }
  return toBufferGeometry(acc, 'junagarh-chhatri-unit');
}

/** Build shared instanced cantilevered Jharokha balcony kiosk geometry (local +Z outward). */
function createJharokhaGeometry(colorHex: string): T.BufferGeometry {
  const acc = createAcc();
  const c = new T.Color(colorHex);
  // Corbel support + projecting bay + sloped canopy roof
  pushTaperedBox(acc, -0.14, 0.14, -0.08, 0.0, 0.0, 0.14, 0.03, c, 0.90, 0.85);
  pushTaperedBox(acc, -0.18, 0.18, 0.0, 0.24, 0.0, 0.22, 0.01, c, 1.00, 0.96);
  pushTaperedBox(acc, -0.22, 0.22, 0.24, 0.31, 0.0, 0.26, 0.06, c, 1.05, 0.98);
  return toBufferGeometry(acc, 'junagarh-jharokha-unit');
}

function toBufferGeometry(acc: MeshAccumulator, name: string): T.BufferGeometry {
  const geom = new T.BufferGeometry();
  geom.name = name;
  geom.setAttribute('position', new T.Float32BufferAttribute(acc.pos, 3));
  geom.setAttribute('normal', new T.Float32BufferAttribute(acc.norm, 3));
  geom.setAttribute('color', new T.Float32BufferAttribute(acc.col, 3));
  geom.setIndex(acc.idx);
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

export interface FortBuildStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textures: number;
  readonly bastions: number;
  readonly chhatris: number;
  readonly jharokhas: number;
}

export interface JunagarhBlockoutResult {
  readonly group: T.Group;
  readonly stats: FortBuildStats;
  readonly resources: { dispose(): void }[];
}

export function buildJunagarhBlockout(): JunagarhBlockoutResult {
  const group = new T.Group();
  group.name = 'JunagarhFortBlockout_05_2B';
  const resources: { dispose(): void }[] = [];

  const redAcc = createAcc();
  const buffAcc = createAcc();
  const umberAcc = createAcc();
  const ivoryAcc = createAcc();
  const pavingAcc = createAcc();

  const cRed = new T.Color(JUNAGARH_PALETTE.redSandstone);
  const cRedDeep = new T.Color(JUNAGARH_PALETTE.redSandstoneDeep);
  const cBuff = new T.Color(JUNAGARH_PALETTE.buffSandstone);
  const cUmber = new T.Color(JUNAGARH_PALETTE.umberRecess);
  const cIvory = new T.Color(JUNAGARH_PALETTE.warmIvory);
  const cPaving = new T.Color(JUNAGARH_PALETTE.earthPaving);

  // 1. Outer Curtain Walls (grounded at y = -0.40)
  for (const seg of CURTAIN_SEGMENTS) {
    pushWallRun(redAcc, seg.x0, seg.z0, seg.x1, seg.z1, -0.40, seg.height, seg.height, seg.thickness * 0.5, 0.06, cRed, 0.62);
  }

  // 2. East Approach: Portal, Ascending Ramp Wall, and Foreground Street Enclosure (R01)
  buildEastPortal(buffAcc, umberAcc, cBuff, cUmber);

  // Ascending inclined ramp wall climbing southward from left of portal toward southern palace range
  pushWallRun(redAcc, 15.86, -1.65, 15.82, 9.25, -0.40, 0.64, 1.48, 0.24, 0.04, cRed, 0.56);

  // Foreground low street-side red enclosure wall with pale inset panels (R01 foreground separation)
  const fgX = 17.85;
  pushWallRun(redAcc, fgX, -9.80, fgX, -5.25, -0.30, 0.30, 0.30, 0.14, 0.02, cRedDeep, 0);
  pushWallRun(redAcc, fgX, -2.95, fgX, 11.40, -0.30, 0.30, 0.30, 0.14, 0.02, cRedDeep, 0);
  // Two entrance piers framing foreground opening + pale inset panel strips
  pushTaperedBox(redAcc, fgX - 0.20, fgX + 0.20, -0.30, 0.58, -5.45, -5.05, 0.02, cRedDeep, 1.04, 0.98);
  pushTaperedBox(redAcc, fgX - 0.20, fgX + 0.20, -0.30, 0.58, -3.15, -2.75, 0.02, cRedDeep, 1.04, 0.98);
  pushTaperedBox(buffAcc, fgX - 0.22, fgX + 0.22, 0.58, 0.68, -5.48, -5.02, 0.03, cBuff, 1.05, 1.00);
  pushTaperedBox(buffAcc, fgX - 0.22, fgX + 0.22, 0.58, 0.68, -3.18, -2.72, 0.03, cBuff, 1.05, 1.00);
  for (const [za, zb] of [[-9.2, -5.8], [-2.3, 1.6], [2.1, 6.2], [6.7, 10.8]]) {
    const px = fgX + 0.14;
    pushQuad(ivoryAcc, [px, 0.07, zb], [px, 0.07, za], [px, 0.24, za], [px, 0.24, zb], cIvory, 0.96);
  }

  // 3. Palace Volumes, Chhajja Eaves, Recessed Bays & Two Pale Rooftop Pavilions
  for (const vol of PALACE_VOLUMES) {
    const y0 = vol.baseY === 0 ? -0.30 : vol.baseY;
    const y1 = vol.baseY + vol.height;
    const targetAcc = vol.tier === 'ivory' ? ivoryAcc : vol.tier === 'upper' ? buffAcc : redAcc;
    const baseCol = vol.tier === 'ivory' ? cIvory : vol.tier === 'upper' ? cBuff : cRed;
    pushTaperedBox(targetAcc, vol.x0, vol.x1, y0, y1, vol.z0, vol.z1, 0.03, baseCol, 1.03, 0.98);
    if (vol.eave) {
      pushChhajjaEave(buffAcc, vol.x0, vol.x1, y1 - 0.04, vol.z0, vol.z1, 0.14, 0.07, cBuff);
    }
    pushRecessedBays(umberAcc, vol, cUmber);
  }

  // Gentle domed caps on the two distinctive pale southern pavilions + eastern citadel tower
  for (const id of ['pale_pavilion_south_1', 'pale_pavilion_south_2', 'east_citadel_tower']) {
    const v = PALACE_VOLUMES.find((item) => item.id === id)!;
    const cx = (v.x0 + v.x1) * 0.5;
    const cz = (v.z0 + v.z1) * 0.5;
    const rx = (v.x1 - v.x0) * 0.36;
    const rz = (v.z1 - v.z0) * 0.36;
    const yBase = v.baseY + v.height;
    pushTaperedBox(ivoryAcc, cx - rx * 1.1, cx + rx * 1.1, yBase, yBase + 0.16, cz - rz * 1.1, cz + rz * 1.1, 0.08, cIvory, 1.05, 1.00);
    pushTaperedBox(ivoryAcc, cx - rx * 0.65, cx + rx * 0.65, yBase + 0.16, yBase + 0.30, cz - rz * 0.65, cz + rz * 0.65, 0.18, cIvory, 1.08, 1.02);
  }

  // 4. Open-Sky Courtyard Paving Pads
  for (const pad of COURTYARD_PAVING) {
    pushTaperedBox(pavingAcc, pad.x0, pad.x1, -0.25, 0.02, pad.z0, pad.z1, 0.0, cPaving, 1.00, 0.92);
  }

  // Create shared matte PBR materials (0 textures)
  const makeMat = (name: string, roughness: number) => {
    const m = new T.MeshStandardMaterial({
      name,
      vertexColors: true,
      roughness,
      metalness: 0.02,
    });
    resources.push(m);
    return m;
  };

  const matRed = makeMat('M1_DulmeraRedSandstone', 0.90);
  const matBuff = makeMat('M2_MutedBuffSandstone', 0.87);
  const matUmber = makeMat('M3_UmberRecess', 0.95);
  const matIvory = makeMat('M4_WarmIvoryAccent', 0.83);
  const matPaving = makeMat('M5_EarthPaving', 0.94);

  let totalTris = 0;
  let drawCalls = 0;

  const addStaticMesh = (acc: MeshAccumulator, mat: T.MeshStandardMaterial, name: string, castShadow = true) => {
    if (acc.idx.length === 0) return;
    const geom = toBufferGeometry(acc, name);
    resources.push(geom);
    const mesh = new T.Mesh(geom, mat);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    totalTris += acc.idx.length / 3;
    drawCalls += 1;
  };

  addStaticMesh(redAcc, matRed, 'junagarh-red-masonry');
  addStaticMesh(buffAcc, matBuff, 'junagarh-buff-masonry');
  addStaticMesh(umberAcc, matUmber, 'junagarh-umber-recesses', false);
  addStaticMesh(ivoryAcc, matIvory, 'junagarh-ivory-accents');
  addStaticMesh(pavingAcc, matPaving, 'junagarh-courtyard-paving', false);

  // 5. Instanced 37 Bastions (1 draw call)
  const bastionGeom = createBastionGeometry(JUNAGARH_PALETTE.redSandstone);
  resources.push(bastionGeom);
  const bastionMesh = new T.InstancedMesh(bastionGeom, matRed, BASTIONS_37.length);
  bastionMesh.name = 'junagarh-37-bastions';
  bastionMesh.castShadow = true;
  bastionMesh.receiveShadow = true;
  const dummy = new T.Object3D();
  BASTIONS_37.forEach((b, i) => {
    dummy.position.set(b.x, 0, b.z);
    dummy.rotation.set(0, (i * 0.43) % (Math.PI * 2), 0);
    dummy.scale.set(b.radius, b.height, b.radius);
    dummy.updateMatrix();
    bastionMesh.setMatrixAt(i, dummy.matrix);
  });
  bastionMesh.instanceMatrix.needsUpdate = true;
  group.add(bastionMesh);
  totalTris += ((bastionGeom.index?.count ?? 0) / 3) * BASTIONS_37.length;
  drawCalls += 1;

  // 6. Instanced Rooftop Chhatris (1 draw call)
  const chhatriPlacements: [number, number, number, number][] = [
    // SW Quadrangle roof corners & ridges
    [-11.55, 2.18, 7.36, 0.95],
    [-11.55, 2.18, 12.20, 1.05],
    [-3.75, 2.48, 7.36, 0.95],
    [-3.75, 2.48, 12.20, 1.15],
    [-7.60, 2.80, 12.15, 0.95],
    // Southern Palace skyline chhatris (visible left in R01)
    [-4.50, 2.88, 15.20, 1.05],
    [-1.25, 2.88, 15.20, 1.05],
    [-4.50, 2.88, 17.65, 1.00],
    [-1.25, 2.88, 17.65, 1.00],
    [2.60, 2.05, 15.15, 0.90],
    // Eastern Citadel & Gatehouse skyline chhatris (visible behind gate in R01)
    [10.95, 2.93, -5.20, 1.05],
    [10.95, 2.93, -1.10, 1.05],
    [13.30, 2.15, -4.40, 0.92],
    [14.40, 1.66, 2.80, 0.90],
    [13.45, 1.72, -10.10, 0.92],
    // North-Central Prachina skyline chhatris
    [-5.30, 1.88, -8.20, 0.90],
    [-0.10, 1.88, -8.20, 0.90],
    [5.85, 1.48, -14.15, 0.88],
  ];
  const chhatriGeom = createChhatriGeometry(JUNAGARH_PALETTE.warmIvory);
  resources.push(chhatriGeom);
  const chhatriMesh = new T.InstancedMesh(chhatriGeom, matIvory, chhatriPlacements.length);
  chhatriMesh.name = 'junagarh-rooftop-chhatris';
  chhatriMesh.castShadow = true;
  chhatriMesh.receiveShadow = true;
  chhatriPlacements.forEach(([x, y, z, s], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    chhatriMesh.setMatrixAt(i, dummy.matrix);
  });
  chhatriMesh.instanceMatrix.needsUpdate = true;
  group.add(chhatriMesh);
  totalTris += ((chhatriGeom.index?.count ?? 0) / 3) * chhatriPlacements.length;
  drawCalls += 1;

  // 7. Instanced Cantilevered Jharokhas along palace upper facades (1 draw call)
  const jharokhaPlacements: [number, number, number, number][] = [
    // East-facing facade of SW Quadrangle East Wing (x = -3.38)
    [-3.38, 1.68, 8.40, Math.PI * 0.5],
    [-3.38, 1.68, 9.75, Math.PI * 0.5],
    [-3.38, 1.68, 11.10, Math.PI * 0.5],
    // East-facing facade of South Palace (x = -0.87, R01 left skyline)
    [-0.87, 1.65, 15.50, Math.PI * 0.5],
    [-0.87, 1.65, 16.50, Math.PI * 0.5],
    [-0.87, 1.65, 17.50, Math.PI * 0.5],
    [-1.15, 2.38, 15.80, Math.PI * 0.5],
    [-1.15, 2.38, 17.00, Math.PI * 0.5],
    // North-facing inner court jharokhas on SW Quad South Wing (z = 11.82)
    [-10.40, 1.72, 11.82, Math.PI],
    [-8.60, 1.72, 11.82, Math.PI],
    [-6.80, 1.72, 11.82, Math.PI],
    [-5.00, 1.72, 11.82, Math.PI],
    // East-facing facade of Eastern Citadel (x = 12.12 & 12.05)
    [12.12, 1.75, -4.80, Math.PI * 0.5],
    [12.12, 1.75, -3.40, Math.PI * 0.5],
    [12.12, 1.75, -2.00, Math.PI * 0.5],
    [12.12, 1.75, -0.70, Math.PI * 0.5],
    [12.05, 2.42, -4.30, Math.PI * 0.5],
    [12.05, 2.42, -2.10, Math.PI * 0.5],
    // South-facing facade of North-Central Prachina Range (z = -5.25 & -7.50)
    [-3.80, 1.18, -5.25, 0],
    [-2.30, 1.18, -5.25, 0],
    [-0.80, 1.18, -5.25, 0],
    [-4.40, 1.42, -7.50, 0],
    [-2.70, 1.42, -7.50, 0],
    [-1.00, 1.42, -7.50, 0],
  ];
  const jharokhaGeom = createJharokhaGeometry(JUNAGARH_PALETTE.buffSandstone);
  resources.push(jharokhaGeom);
  const jharokhaMesh = new T.InstancedMesh(jharokhaGeom, matBuff, jharokhaPlacements.length);
  jharokhaMesh.name = 'junagarh-jharokhas';
  jharokhaMesh.castShadow = true;
  jharokhaMesh.receiveShadow = true;
  jharokhaPlacements.forEach(([x, y, z, ry], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    jharokhaMesh.setMatrixAt(i, dummy.matrix);
  });
  jharokhaMesh.instanceMatrix.needsUpdate = true;
  group.add(jharokhaMesh);
  totalTris += ((jharokhaGeom.index?.count ?? 0) / 3) * jharokhaPlacements.length;
  drawCalls += 1;

  return {
    group,
    stats: {
      triangles: totalTris,
      drawCalls,
      textures: 0,
      bastions: BASTIONS_37.length,
      chhatris: chhatriPlacements.length,
      jharokhas: jharokhaPlacements.length,
    },
    resources,
  };
}
