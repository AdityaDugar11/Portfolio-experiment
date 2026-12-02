import * as T from 'three';
import {
  type BastionSpec,
  type ChhatriSpec,
  type JharokhaSpec,
  type PalaceWingSpec,
  REALISM_PALETTE,
  type WallSegmentSpec,
} from './junagarh-realism-data';

export interface MeshAccumulator {
  pos: number[];
  norm: number[];
  uv: number[];
  col: number[];
  idx: number[];
}

export function createAcc(): MeshAccumulator {
  return { pos: [], norm: [], uv: [], col: [], idx: [] };
}

export function toBufferGeometry(acc: MeshAccumulator, name: string): T.BufferGeometry {
  const geom = new T.BufferGeometry();
  geom.name = name;
  geom.setAttribute('position', new T.Float32BufferAttribute(acc.pos, 3));
  geom.setAttribute('normal', new T.Float32BufferAttribute(acc.norm, 3));
  geom.setAttribute('uv', new T.Float32BufferAttribute(acc.uv, 2));
  geom.setAttribute('color', new T.Float32BufferAttribute(acc.col, 3));
  geom.setIndex(acc.idx);
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

function computePlanarUV(
  p: readonly [number, number, number],
  nx: number,
  ny: number,
  nz: number,
  uvScale: number,
): [number, number] {
  if (Math.abs(ny) > 0.72) {
    return [p[0] / uvScale, p[2] / uvScale];
  }
  const hLen = Math.hypot(nx, nz) || 1;
  const tx = -nz / hLen;
  const tz = nx / hLen;
  return [(p[0] * tx + p[2] * tz) / uvScale, p[1] / uvScale];
}

export function pushQuad(
  acc: MeshAccumulator,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  c: T.Color,
  shade = 1.0,
  uvScale = 0.68,
): void {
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
    const [u, v] = computePlanarUV(p, nx, ny, nz, uvScale);
    acc.uv.push(u, v);
    acc.col.push(r, g, b);
  }
  acc.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

export function pushTri(
  acc: MeshAccumulator,
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  c: T.Color,
  shade = 1.0,
  uvScale = 0.68,
): void {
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
    const [u, v] = computePlanarUV(p, nx, ny, nz, uvScale);
    acc.uv.push(u, v);
    acc.col.push(r, g, b);
  }
  acc.idx.push(base, base + 1, base + 2);
}

export function pushBox(
  acc: MeshAccumulator,
  x0: number, x1: number,
  y0: number, y1: number,
  z0: number, z1: number,
  c: T.Color,
  uvScale = 0.42,
  batter = 0,
  shade = 1.0,
  includeBottom = false,
): void {
  const tx0 = x0 + batter, tx1 = x1 - batter;
  const tz0 = z0 + batter, tz1 = z1 - batter;
  // +Y Top
  pushQuad(acc, [tx0, y1, tz1], [tx1, y1, tz1], [tx1, y1, tz0], [tx0, y1, tz0], c, shade * 1.03, uvScale);
  // -Y Bottom (only needed for overhanging eaves / brackets)
  if (includeBottom) {
    pushQuad(acc, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c, shade * 0.72, uvScale);
  }
  // +Z South
  pushQuad(acc, [x0, y0, z1], [x1, y0, z1], [tx1, y1, tz1], [tx0, y1, tz1], c, shade * 0.98, uvScale);
  // -Z North
  pushQuad(acc, [x1, y0, z0], [x0, y0, z0], [tx0, y1, tz0], [tx1, y1, tz0], c, shade * 0.93, uvScale);
  // +X East
  pushQuad(acc, [x1, y0, z1], [x1, y0, z0], [tx1, y1, tz0], [tx1, y1, tz1], c, shade * 1.01, uvScale);
  // -X West
  pushQuad(acc, [x0, y0, z0], [x0, y0, z1], [tx0, y1, tz1], [tx0, y1, tz0], c, shade * 0.92, uvScale);
}

/** Smooth-normal lathed ring band between (r0, y0) and (r1, y1). Hard-edged horizontally, smooth radially. */
export function pushSmoothCylinderBand(
  acc: MeshAccumulator,
  cx: number,
  cz: number,
  r0: number,
  y0: number,
  r1: number,
  y1: number,
  segs: number,
  c: T.Color,
  uvScale: number,
  shade = 1.0,
  outward = true,
): void {
  const dy = y1 - y0;
  const dr = r0 - r1;
  const nLen = Math.hypot(dy, dr) || 1;
  const ny = (outward ? dr : -dr) / nLen;
  const nr = (outward ? dy : -dy) / nLen;
  const circ = 2 * Math.PI * ((r0 + r1) * 0.5);

  const base = acc.pos.length / 3;
  const rr = Math.min(1, c.r * shade);
  const gg = Math.min(1, c.g * shade);
  const bb = Math.min(1, c.b * shade);

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const ang = t * Math.PI * 2;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const nx = ca * nr, nz = sa * nr;
    const u = (t * circ) / uvScale;
    // Bottom vertex
    acc.pos.push(cx + ca * r0, y0, cz + sa * r0);
    acc.norm.push(nx, ny, nz);
    acc.uv.push(u, y0 / uvScale);
    acc.col.push(rr, gg, bb);
    // Top vertex
    acc.pos.push(cx + ca * r1, y1, cz + sa * r1);
    acc.norm.push(nx, ny, nz);
    acc.uv.push(u, y1 / uvScale);
    acc.col.push(rr, gg, bb);
  }

  for (let i = 0; i < segs; i++) {
    const b0 = base + i * 2;
    const t0 = b0 + 1;
    const b1 = b0 + 2;
    const t1 = b0 + 3;
    if (outward) {
      acc.idx.push(b1, b0, t0, b1, t0, t1);
    } else {
      acc.idx.push(b0, b1, t0, b1, t1, t0);
    }
  }
}

/** Flat horizontal annular cap ring between inner radius rIn and outer radius rOut at height y. */
export function pushAnnularRing(
  acc: MeshAccumulator,
  cx: number,
  cz: number,
  rIn: number,
  rOut: number,
  y: number,
  segs: number,
  upward: boolean,
  c: T.Color,
  uvScale: number,
  shade = 1.0,
): void {
  const ny = upward ? 1 : -1;
  const base = acc.pos.length / 3;
  const rr = Math.min(1, c.r * shade);
  const gg = Math.min(1, c.g * shade);
  const bb = Math.min(1, c.b * shade);

  for (let i = 0; i <= segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const xIn = cx + ca * rIn, zIn = cz + sa * rIn;
    const xOut = cx + ca * rOut, zOut = cz + sa * rOut;
    acc.pos.push(xIn, y, zIn);
    acc.norm.push(0, ny, 0);
    acc.uv.push(xIn / uvScale, zIn / uvScale);
    acc.col.push(rr, gg, bb);

    acc.pos.push(xOut, y, zOut);
    acc.norm.push(0, ny, 0);
    acc.uv.push(xOut / uvScale, zOut / uvScale);
    acc.col.push(rr, gg, bb);
  }

  for (let i = 0; i < segs; i++) {
    const i0 = base + i * 2;
    const o0 = i0 + 1;
    const i1 = i0 + 2;
    const o1 = i0 + 3;
    if (upward) {
      acc.idx.push(i0, i1, o1, i0, o1, o0);
    } else {
      acc.idx.push(i1, i0, o1, i0, o0, o1);
    }
  }
}

/** Add one true semicircular rounded-arch Rajput merlon (kangura) centered at (cx, cy, cz), facing (nx, nz). */
export function pushRoundedMerlon(
  acc: MeshAccumulator,
  cx: number,
  cy: number,
  cz: number,
  nx: number,
  nz: number,
  width: number,
  height: number,
  thick: number,
  c: T.Color,
  uvScale = 0.42,
  arcSegs = 8,
): void {
  const tx = -nz, tz = nx; // Tangent along parapet run
  const hw = width * 0.5;
  const baseH = height * 0.42;
  const archR = hw;
  const archH = height - baseH;
  const oX = nx * (thick * 0.5);
  const oZ = nz * (thick * 0.5);
  const iX = -oX;
  const iZ = -oZ;

  // Profile points from right base (-0.04 sunk into parapet) -> shoulder -> rounded crest -> left base
  const pts: [number, number][] = [
    [-hw, -0.04],
    [-hw, baseH],
  ];
  for (let s = 1; s < arcSegs; s++) {
    const a = Math.PI - (s / arcSegs) * Math.PI;
    pts.push([Math.cos(a) * archR, baseH + Math.sin(a) * archH]);
  }
  pts.push([hw, baseH], [hw, -0.04]);

  const toWorld = (u: number, v: number, offX: number, offZ: number): [number, number, number] => [
    cx + tx * u + offX,
    cy + v,
    cz + tz * u + offZ,
  ];

  // Outer & inner faces (triangulated fan from center of merlon face)
  const midU = 0, midV = baseH * 0.5;
  for (let k = 0; k < pts.length - 1; k++) {
    const [u0, v0] = pts[k];
    const [u1, v1] = pts[k + 1];
    // Outer face
    pushTri(acc, toWorld(midU, midV, oX, oZ), toWorld(u1, v1, oX, oZ), toWorld(u0, v0, oX, oZ), c, 1.02, uvScale);
    // Inner face
    pushTri(acc, toWorld(midU, midV, iX, iZ), toWorld(u0, v0, iX, iZ), toWorld(u1, v1, iX, iZ), c, 0.88, uvScale);
    // Rim thickness connecting outer and inner outline
    pushQuad(
      acc,
      toWorld(u0, v0, oX, oZ),
      toWorld(u1, v1, oX, oZ),
      toWorld(u1, v1, iX, iZ),
      toWorld(u0, v0, iX, iZ),
      c,
      1.05,
      uvScale,
    );
  }
}

/** Build shared rounded merlon unit geometry for instancing along walls (facing +Z, width=1, height=1, thick=1). */
export function createRoundedMerlonUnitGeometry(colorHex: string): T.BufferGeometry {
  const acc = createAcc();
  const c = new T.Color(colorHex);
  pushRoundedMerlon(acc, 0, 0, 0, 0, 1, 1.0, 1.0, 1.0, c, 1.4, 8);
  return toBufferGeometry(acc, 'junagarh-rounded-merlon-unit');
}

/** Build high-detail hero bastion directly into accumulators (44-48 radial segs + embrasure recesses + merlon ring). */
export function pushHeroBastion(
  redAcc: MeshAccumulator,
  recessAcc: MeshAccumulator,
  spec: BastionSpec,
  cRed: T.Color,
  cPlinth: T.Color,
  cRecess: T.Color,
): void {
  const segs = spec.heroSegments ?? 44;
  const r = spec.radius;
  const h = spec.height;
  const yBot = -0.35;
  const yPlinth = 0.14;
  const yBelt0 = h * 0.84;
  const yBelt1 = h * 0.89;
  const yWalk = h * 0.91;
  const yParapet = h;
  const rPlinth = r * 1.07;
  const rBase = r * 1.00;
  const rNeck = r * 0.90;
  const rBelt = r * 0.945;
  const rTop = r * 0.89;
  const rIn = r * 0.77;

  // 1. Stepped sandstone base plinth
  pushSmoothCylinderBand(redAcc, spec.x, spec.z, rPlinth, yBot, rPlinth * 0.985, yPlinth, segs, cPlinth, 0.68, 0.94);
  pushAnnularRing(redAcc, spec.x, spec.z, rBase * 0.96, rPlinth * 0.985, yPlinth, segs, true, cPlinth, 0.68, 1.02);

  // 2. Smooth battered main curved sandstone drum
  pushSmoothCylinderBand(redAcc, spec.x, spec.z, rBase, yPlinth, rNeck, yBelt0, segs, cRed, 0.68, 1.00);

  // 3. Crisp hard-edged projecting stone torus/cornice belt below parapet
  pushAnnularRing(redAcc, spec.x, spec.z, rNeck * 0.98, rBelt, yBelt0, segs, false, cRed, 0.68, 0.76);
  pushSmoothCylinderBand(redAcc, spec.x, spec.z, rBelt, yBelt0, rBelt * 0.995, yBelt1, segs, cRed, 0.68, 1.04);
  pushAnnularRing(redAcc, spec.x, spec.z, rTop * 0.98, rBelt * 0.995, yBelt1, segs, true, cRed, 0.68, 1.06);

  // 4. Upper parapet collar & recessed inner walkway
  pushSmoothCylinderBand(redAcc, spec.x, spec.z, rTop, yBelt1, rTop * 0.99, yParapet, segs, cRed, 0.68, 1.00);
  pushSmoothCylinderBand(redAcc, spec.x, spec.z, rIn, yWalk, rIn, yParapet, segs, cRed, 0.68, 0.86, false);
  pushAnnularRing(redAcc, spec.x, spec.z, rIn, rTop * 0.99, yParapet, segs, true, cRed, 0.68, 1.04);
  // Roof floor disc
  const floorBase = redAcc.pos.length / 3;
  redAcc.pos.push(spec.x, yWalk, spec.z);
  redAcc.norm.push(0, 1, 0);
  redAcc.uv.push(spec.x / 0.42, spec.z / 0.42);
  redAcc.col.push(cRed.r * 0.96, cRed.g * 0.96, cRed.b * 0.96);
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const px = spec.x + Math.cos(a) * rIn;
    const pz = spec.z + Math.sin(a) * rIn;
    redAcc.pos.push(px, yWalk, pz);
    redAcc.norm.push(0, 1, 0);
    redAcc.uv.push(px / 0.42, pz / 0.42);
    redAcc.col.push(cRed.r * 0.96, cRed.g * 0.96, cRed.b * 0.96);
  }
  for (let i = 0; i < segs; i++) {
    redAcc.idx.push(floorBase, floorBase + i + 2, floorBase + i + 1);
  }

  // 5. Rounded Rajput merlons + recessed dark embrasures around bastion parapet
  const merlons = spec.merlonCount ?? 14;
  const merlonW = Math.min(0.35, ((2 * Math.PI * rTop) / merlons) * 0.86);
  const merlonH = 0.165;
  const merlonT = 0.11;
  const rMerlon = rTop * 0.99 - merlonT * 0.5;
  for (let i = 0; i < merlons; i++) {
    const ang = ((i + 0.5) / merlons) * Math.PI * 2;
    const nx = Math.cos(ang), nz = Math.sin(ang);
    pushRoundedMerlon(
      redAcc,
      spec.x + nx * rMerlon,
      yParapet,
      spec.z + nz * rMerlon,
      nx,
      nz,
      merlonW,
      merlonH,
      merlonT,
      cRed,
      0.68,
      8,
    );
    // Recessed embrasure slit niche below/between merlons on outer collar
    if (i % 2 === 0) {
      const eAng = (i / merlons) * Math.PI * 2;
      const enx = Math.cos(eAng), enz = Math.sin(eAng);
      const etx = -enz, etz = enx;
      const ew = 0.045, eY0 = yBelt1 + 0.02, eY1 = yParapet - 0.015;
      const er = rTop + 0.004;
      const p0: [number, number, number] = [spec.x + enx * er - etx * ew, eY0, spec.z + enz * er - etz * ew];
      const p1: [number, number, number] = [spec.x + enx * er + etx * ew, eY0, spec.z + enz * er + etz * ew];
      const p2: [number, number, number] = [spec.x + enx * er + etx * ew, eY1, spec.z + enz * er + etz * ew];
      const p3: [number, number, number] = [spec.x + enx * er - etx * ew, eY1, spec.z + enz * er - etz * ew];
      pushQuad(recessAcc, p0, p1, p2, p3, cRecess, 0.85, 0.42);
    }
  }
}

/** Shared smooth 36-segment instanced bastion drum unit for secondary perimeter bastions (radius=1, height=1). */
export function createInstancedBastionGeometry(colorHex: string, uvScale = 0.50): T.BufferGeometry {
  const acc = createAcc();
  const c = new T.Color(colorHex);
  const segs = 36;
  pushSmoothCylinderBand(acc, 0, 0, 1.07, -0.35, 1.05, 0.10, segs, c, uvScale, 0.94);
  pushAnnularRing(acc, 0, 0, 0.96, 1.05, 0.10, segs, true, c, uvScale, 1.02);
  pushSmoothCylinderBand(acc, 0, 0, 1.00, 0.10, 0.90, 0.84, segs, c, uvScale, 1.00);
  pushAnnularRing(acc, 0, 0, 0.88, 0.95, 0.84, segs, false, c, uvScale, 0.78);
  pushSmoothCylinderBand(acc, 0, 0, 0.95, 0.84, 0.945, 0.89, segs, c, uvScale, 1.04);
  pushAnnularRing(acc, 0, 0, 0.88, 0.945, 0.89, segs, true, c, uvScale, 1.05);
  pushSmoothCylinderBand(acc, 0, 0, 0.89, 0.89, 0.885, 1.00, segs, c, uvScale, 1.00);
  pushSmoothCylinderBand(acc, 0, 0, 0.77, 0.91, 0.77, 1.00, segs, c, uvScale, 0.86, false);
  pushAnnularRing(acc, 0, 0, 0.77, 0.885, 1.00, segs, true, c, uvScale, 1.04);

  const floorBase = acc.pos.length / 3;
  acc.pos.push(0, 0.91, 0);
  acc.norm.push(0, 1, 0);
  acc.uv.push(0, 0);
  acc.col.push(c.r * 0.96, c.g * 0.96, c.b * 0.96);
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    acc.pos.push(Math.cos(a) * 0.77, 0.91, Math.sin(a) * 0.77);
    acc.norm.push(0, 1, 0);
    acc.uv.push(Math.cos(a), Math.sin(a));
    acc.col.push(c.r * 0.96, c.g * 0.96, c.b * 0.96);
  }
  for (let i = 0; i < segs; i++) acc.idx.push(floorBase, floorBase + i + 2, floorBase + i + 1);

  const merlons = 12;
  for (let i = 0; i < merlons; i++) {
    const a = ((i + 0.5) / merlons) * Math.PI * 2;
    const nx = Math.cos(a), nz = Math.sin(a);
    pushRoundedMerlon(acc, nx * 0.83, 1.00, nz * 0.83, nx, nz, 0.36, 0.14, 0.11, c, uvScale, 6);
  }
  return toBufferGeometry(acc, 'junagarh-bastion-smooth-unit');
}

/** Build a battered curtain wall run with stepped plinth, cornice belt, inner walkway, and collects merlon transforms. */
export function pushCurtainWallRun(
  redAcc: MeshAccumulator,
  recessAcc: MeshAccumulator,
  seg: WallSegmentSpec,
  yBot: number,
  cRed: T.Color,
  cPlinth: T.Color,
  cRecess: T.Color,
  merlonMatrices: T.Matrix4[],
): void {
  const dx = seg.x1 - seg.x0;
  const dz = seg.z1 - seg.z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.08) return;
  const tx = dx / len, tz = dz / len;
  const nx = dz / len, nz = -dx / len; // Outward perpendicular (+X for N->S east wall)
  const htBase = seg.thickness * 0.5;
  const htTop = Math.max(0.10, htBase - 0.07);
  const yPlinth = 0.14;
  const yBelt0 = seg.height - 0.14;
  const yBelt1 = seg.height - 0.09;
  const yTop = seg.height;

  const pt = (along: number, y: number, outOffset: number): [number, number, number] => [
    seg.x0 + tx * along + nx * outOffset,
    y,
    seg.z0 + tz * along + nz * outOffset,
  ];

  // 1. Stepped plinth base
  const pOut = htBase + 0.05;
  pushQuad(redAcc, pt(len, yBot, pOut), pt(0, yBot, pOut), pt(0, yPlinth, pOut - 0.01), pt(len, yPlinth, pOut - 0.01), cPlinth, 0.94);
  pushQuad(redAcc, pt(len, yPlinth, pOut - 0.01), pt(0, yPlinth, pOut - 0.01), pt(0, yPlinth, htBase), pt(len, yPlinth, htBase), cPlinth, 1.03);
  pushQuad(redAcc, pt(0, yBot, -htBase), pt(len, yBot, -htBase), pt(len, yPlinth, -htBase), pt(0, yPlinth, -htBase), cPlinth, 0.88);

  // 2. Main battered wall body up to belt
  pushQuad(redAcc, pt(len, yPlinth, htBase), pt(0, yPlinth, htBase), pt(0, yBelt0, htTop), pt(len, yBelt0, htTop), cRed, 1.00);
  pushQuad(redAcc, pt(0, yPlinth, -htBase), pt(len, yPlinth, -htBase), pt(len, yBelt1, -htTop), pt(0, yBelt1, -htTop), cRed, 0.88);

  // 3. Projecting horizontal stone torus/cornice belt along outer face
  const bOut = htTop + 0.04;
  pushQuad(redAcc, pt(0, yBelt0, htTop), pt(len, yBelt0, htTop), pt(len, yBelt0, bOut), pt(0, yBelt0, bOut), cRed, 0.76);
  pushQuad(redAcc, pt(len, yBelt0, bOut), pt(0, yBelt0, bOut), pt(0, yBelt1, bOut), pt(len, yBelt1, bOut), cRed, 1.04);
  pushQuad(redAcc, pt(len, yBelt1, bOut), pt(0, yBelt1, bOut), pt(0, yBelt1, htTop), pt(len, yBelt1, htTop), cRed, 1.06);

  // 4. Parapet collar + inner chemin-de-ronde walkway
  const pThick = 0.11;
  pushQuad(redAcc, pt(len, yBelt1, htTop), pt(0, yBelt1, htTop), pt(0, yTop, htTop), pt(len, yTop, htTop), cRed, 1.00);
  pushQuad(redAcc, pt(0, yBelt1, htTop - pThick), pt(len, yBelt1, htTop - pThick), pt(len, yTop, htTop - pThick), pt(0, yTop, htTop - pThick), cRed, 0.86);
  pushQuad(redAcc, pt(len, yTop, htTop), pt(0, yTop, htTop), pt(0, yTop, htTop - pThick), pt(len, yTop, htTop - pThick), cRed, 1.05);
  pushQuad(redAcc, pt(len, yBelt1, htTop - pThick), pt(0, yBelt1, htTop - pThick), pt(0, yBelt1, -htTop), pt(len, yBelt1, -htTop), cRed, 0.98);

  // 5. Recessed slit embrasures along outer parapet collar
  if (seg.embrasureStep && len > 1.0) {
    const eCount = Math.max(1, Math.floor(len / seg.embrasureStep));
    for (let i = 0; i < eCount; i++) {
      const s = ((i + 0.5) / eCount) * len;
      const ew = 0.032;
      pushQuad(
        recessAcc,
        pt(s - ew, yBelt1 + 0.015, htTop + 0.004),
        pt(s + ew, yBelt1 + 0.015, htTop + 0.004),
        pt(s + ew, yTop - 0.015, htTop + 0.004),
        pt(s - ew, yTop - 0.015, htTop + 0.004),
        cRecess,
        0.80,
      );
    }
  }

  // 6. Instanced rounded Rajput merlons along outer crest
  if (seg.hasMerlons && len > 0.55) {
    const pitch = 0.34;
    const count = Math.max(1, Math.floor(len / pitch));
    const mw = Math.min(0.28, (len / count) * 0.80);
    const mh = 0.18;
    const mt = 0.10;
    const rotY = Math.atan2(nx, nz);
    const m = new T.Matrix4();
    const pos = new T.Vector3();
    const quat = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rotY);
    const scl = new T.Vector3(mw, mh, mt);

    for (let i = 0; i < count; i++) {
      const s = ((i + 0.5) / count) * len;
      const [mx, my, mz] = pt(s, yTop, htTop - mt * 0.5);
      pos.set(mx, my, mz);
      m.compose(pos, quat, scl);
      merlonMatrices.push(m.clone());
    }
  }
}

/** Construct a recessed pointed-arch bay (genuine 0.14-unit recessed opening, piers, arch spandrel, sill, and shadow wall). */
function pushRecessedArchBay(
  wallAcc: MeshAccumulator,
  recessAcc: MeshAccumulator,
  origin: [number, number, number],
  tx: number,
  tz: number,
  nx: number,
  nz: number,
  bayW: number,
  bayH: number,
  depth: number,
  isColonnade: boolean,
  cWall: T.Color,
  cRecess: T.Color,
  uvScale: number,
): void {
  const hw = bayW * 0.5;
  const pierW = bayW * (isColonnade ? 0.15 : 0.22);
  const openHW = hw - pierW;
  const sillH = isColonnade ? 0.03 : bayH * 0.22;
  const springY = bayH * (isColonnade ? 0.64 : 0.60);
  const apexY = bayH * (isColonnade ? 0.88 : 0.82);

  const P = (u: number, v: number, d = 0): [number, number, number] => [
    origin[0] + tx * u + nx * d,
    origin[1] + v,
    origin[2] + tz * u + nz * d,
  ];

  // Recessed interior shadow backplane (0.015 in front of core mass to prevent coplanar z-fighting) + reveals
  const dBack = depth - 0.018;
  pushQuad(recessAcc, P(openHW, sillH, -dBack), P(-openHW, sillH, -dBack), P(-openHW, apexY + 0.04, -dBack), P(openHW, apexY + 0.04, -dBack), cRecess, 0.72, uvScale);
  // Sill floor & soffit
  pushQuad(wallAcc, P(openHW, sillH, 0), P(-openHW, sillH, 0), P(-openHW, sillH, -depth), P(openHW, sillH, -depth), cWall, 0.96, uvScale);
  // Side jamb reveals
  pushQuad(wallAcc, P(-openHW, sillH, 0), P(-openHW, sillH, -depth), P(-openHW, springY, -depth), P(-openHW, springY, 0), cWall, 0.80, uvScale);
  pushQuad(wallAcc, P(openHW, sillH, -depth), P(openHW, sillH, 0), P(openHW, springY, 0), P(openHW, springY, -depth), cWall, 0.80, uvScale);

  // Subtle carved central mullion/jali frame inside window openings
  if (!isColonnade && openHW > 0.10) {
    const mw = 0.022;
    const md = -depth * 0.55;
    pushQuad(wallAcc, P(mw, sillH, md), P(-mw, sillH, md), P(-mw, apexY - 0.02, md), P(mw, apexY - 0.02, md), cWall, 0.88, uvScale);
  }

  // Left & Right front piers + Sill dado
  pushQuad(wallAcc, P(hw, 0, 0), P(-hw, 0, 0), P(-hw, sillH, 0), P(hw, sillH, 0), cWall, 0.98, uvScale);
  pushQuad(wallAcc, P(-openHW, sillH, 0), P(-hw, sillH, 0), P(-hw, bayH, 0), P(-openHW, bayH, 0), cWall, 1.00, uvScale);
  pushQuad(wallAcc, P(hw, sillH, 0), P(openHW, sillH, 0), P(openHW, bayH, 0), P(hw, bayH, 0), cWall, 1.00, uvScale);

  // Projecting sill molding ledge
  const sillProj = 0.025;
  pushQuad(wallAcc, P(openHW + 0.03, sillH - 0.025, sillProj), P(-openHW - 0.03, sillH - 0.025, sillProj), P(-openHW - 0.03, sillH, sillProj), P(openHW + 0.03, sillH, sillProj), cWall, 1.04, uvScale);
  pushQuad(wallAcc, P(openHW + 0.03, sillH, sillProj), P(-openHW - 0.03, sillH, sillProj), P(-openHW - 0.03, sillH, 0), P(openHW + 0.03, sillH, 0), cWall, 1.06, uvScale);

  // Pointed Rajput arch head (5 segments per side)
  const archSegs = 5;
  const archPt = (side: -1 | 1, t: number): [number, number] => {
    const a = t * Math.PI * 0.5;
    return [side * openHW * Math.pow(Math.cos(a), 0.82), springY + (apexY - springY) * Math.sin(a)];
  };
  for (const side of [-1, 1] as const) {
    const edgeU = side * openHW;
    for (let s = 0; s < archSegs; s++) {
      const [u0, v0] = archPt(side, s / archSegs);
      const [u1, v1] = archPt(side, (s + 1) / archSegs);
      if (side < 0) {
        pushQuad(wallAcc, P(u0, v0, 0), P(edgeU, bayH, 0), P(0, bayH, 0), P(u1, v1, 0), cWall, 1.01, uvScale);
        pushQuad(wallAcc, P(u0, v0, 0), P(u1, v1, 0), P(u1, v1, -depth), P(u0, v0, -depth), cWall, 0.78, uvScale);
      } else {
        pushQuad(wallAcc, P(edgeU, bayH, 0), P(u0, v0, 0), P(u1, v1, 0), P(0, bayH, 0), cWall, 1.01, uvScale);
        pushQuad(wallAcc, P(u1, v1, 0), P(u0, v0, 0), P(u0, v0, -depth), P(u1, v1, -depth), cWall, 0.78, uvScale);
      }
    }
  }
}

/** Build a multi-storey articulated palace wing with real recessed arcades/windows, chhajja eaves, brackets & parapet. */
export function pushArticulatedPalaceWing(
  accs: { red: MeshAccumulator; buff: MeshAccumulator; ivory: MeshAccumulator; recess: MeshAccumulator },
  colors: { red: T.Color; buff: T.Color; ivory: T.Color; recess: T.Color },
  wing: PalaceWingSpec,
  merlonMatrices: T.Matrix4[],
  ornamentUvScale = 0.36,
): void {
  let curY = wing.baseY === 0 ? 0.0 : wing.baseY;
  // Ground plinth skirt if anchored at terrain level
  if (wing.baseY === 0) {
    pushBox(accs.red, wing.x0 - 0.05, wing.x1 + 0.05, -0.35, 0.14, wing.z0 - 0.05, wing.z1 + 0.05, colors.red, 0.42, 0.02, 0.92);
    curY = 0.14;
  }

  let topX0 = wing.x0, topX1 = wing.x1, topZ0 = wing.z0, topZ1 = wing.z1;
  let topAcc = accs.red;
  let topCol = colors.red;
  let topUv = 0.42;

  for (const st of wing.storeys) {
    const sx0 = wing.x0 + st.inset;
    const sx1 = wing.x1 - st.inset;
    const sz0 = wing.z0 + st.inset;
    const sz1 = wing.z1 - st.inset;
    const sy0 = curY;
    const sy1 = curY + st.height;
    const matAcc = st.material === 'ivory' ? accs.ivory : st.material === 'buff' ? accs.buff : accs.red;
    const matCol = st.material === 'ivory' ? colors.ivory : st.material === 'buff' ? colors.buff : colors.red;
    const uvScale = st.material === 'red' ? 0.42 : 0.36;

    const faces: ('N' | 'S' | 'E' | 'W')[] = [];
    if (st.bays) {
      const s = st.bays.side;
      if (s === 'ALL' || s === 'N' || s === 'NS') faces.push('N');
      if (s === 'ALL' || s === 'S' || s === 'NS') faces.push('S');
      if (s === 'ALL' || s === 'E' || s === 'EW') faces.push('E');
      if (s === 'ALL' || s === 'W' || s === 'EW') faces.push('W');
    }

    // Core inner mass (recessed slightly on articulated bay faces so windows don't z-fight)
    const recessD = 0.13;
    const ix0 = faces.includes('W') ? sx0 + recessD : sx0;
    const ix1 = faces.includes('E') ? sx1 - recessD : sx1;
    const iz0 = faces.includes('N') ? sz0 + recessD : sz0;
    const iz1 = faces.includes('S') ? sz1 - recessD : sz1;

    if (ix1 > ix0 + 0.08 && iz1 > iz0 + 0.08) {
      pushBox(matAcc, ix0, ix1, sy0, sy1, iz0, iz1, matCol, uvScale, 0.0, 0.96);
    } else {
      pushBox(matAcc, sx0, sx1, sy0, sy1, sz0, sz1, matCol, uvScale, 0.0, 0.96);
    }

    // Horizontal stone string-course band at base of storey
    pushBox(matAcc, sx0 - 0.025, sx1 + 0.025, sy0, sy0 + 0.045, sz0 - 0.025, sz1 + 0.025, matCol, uvScale, 0.0, 1.03, true);

    // Construct real 3D recessed window/arcade bays on each articulated face
    const pitch = st.bays?.pitch ?? 0.90;
    for (const face of faces) {
      const isNS = face === 'N' || face === 'S';
      const span = isNS ? (sx1 - sx0) : (sz1 - sz0);
      const count = Math.max(1, Math.floor((span - 0.24) / pitch));
      const bayW = (span - 0.20) / count;
      const cornerW = (span - bayW * count) * 0.5;
      const nx = face === 'E' ? 1 : face === 'W' ? -1 : 0;
      const nz = face === 'S' ? 1 : face === 'N' ? -1 : 0;
      const tx = -nz, tz = nx;
      const bayH = st.height - 0.09;

      // Corner quoins/piers
      const fX = face === 'E' ? sx1 : face === 'W' ? sx0 : (sx0 + sx1) * 0.5;
      const fZ = face === 'S' ? sz1 : face === 'N' ? sz0 : (sz0 + sz1) * 0.5;
      for (const endSign of [-1, 1]) {
        const uCenter = endSign * (span * 0.5 - cornerW * 0.5);
        const u0 = uCenter - cornerW * 0.5, u1 = uCenter + cornerW * 0.5;
        pushQuad(
          matAcc,
          [fX + tx * u1, sy0 + 0.045, fZ + tz * u1],
          [fX + tx * u0, sy0 + 0.045, fZ + tz * u0],
          [fX + tx * u0, sy1 - 0.045, fZ + tz * u0],
          [fX + tx * u1, sy1 - 0.045, fZ + tz * u1],
          matCol,
          1.01,
          uvScale,
        );
      }

      for (let b = 0; b < count; b++) {
        const u = -span * 0.5 + cornerW + bayW * (b + 0.5);
        pushRecessedArchBay(
          matAcc,
          accs.recess,
          [fX + tx * u, sy0 + 0.045, fZ + tz * u],
          tx,
          tz,
          nx,
          nz,
          bayW,
          bayH,
          recessD,
          Boolean(st.colonnade),
          matCol,
          colors.recess,
          uvScale,
        );
      }
    }

    // Sloped projecting chhajja eave + supporting corbel brackets
    if (st.chhajja) {
      const eY = sy1 - 0.03;
      const proj = 0.14;
      const drop = 0.065;
      const ox0 = sx0 - proj, ox1 = sx1 + proj, oz0 = sz0 - proj, oz1 = sz1 + proj;
      const ey = eY - drop;
      const eaveAcc = st.material === 'ivory' ? accs.ivory : accs.buff;
      const eaveCol = st.material === 'ivory' ? colors.ivory : colors.buff;
      pushQuad(eaveAcc, [ox0, ey, oz1], [ox1, ey, oz1], [sx1, eY, sz1], [sx0, eY, sz1], eaveCol, 0.98, ornamentUvScale);
      pushQuad(eaveAcc, [ox1, ey, oz0], [ox0, ey, oz0], [sx0, eY, sz0], [sx1, eY, sz0], eaveCol, 0.94, ornamentUvScale);
      pushQuad(eaveAcc, [ox1, ey, oz1], [ox1, ey, oz0], [sx1, eY, sz0], [sx1, eY, sz1], eaveCol, 1.02, ornamentUvScale);
      pushQuad(eaveAcc, [ox0, ey, oz0], [ox0, ey, oz1], [sx0, eY, sz1], [sx0, eY, sz0], eaveCol, 0.92, ornamentUvScale);
      // Eave underside shadow strip
      pushQuad(eaveAcc, [sx0, eY - 0.015, sz1], [sx1, eY - 0.015, sz1], [ox1, ey - 0.012, oz1], [ox0, ey - 0.012, oz1], eaveCol, 0.72, ornamentUvScale);
      pushQuad(eaveAcc, [sx1, eY - 0.015, sz0], [sx0, eY - 0.015, sz0], [ox0, ey - 0.012, oz0], [ox1, ey - 0.012, oz0], eaveCol, 0.70, ornamentUvScale);
      pushQuad(eaveAcc, [sx1, eY - 0.015, sz1], [sx1, eY - 0.015, sz0], [ox1, ey - 0.012, oz0], [ox1, ey - 0.012, oz1], eaveCol, 0.74, ornamentUvScale);
      pushQuad(eaveAcc, [sx0, eY - 0.015, sz0], [sx0, eY - 0.015, sz1], [ox0, ey - 0.012, oz1], [ox0, ey - 0.012, oz0], eaveCol, 0.68, ornamentUvScale);

      if (st.brackets) {
        const bStep = 0.36;
        const bY0 = eY - 0.13, bY1 = eY - 0.03;
        for (const face of faces) {
          const isNS = face === 'N' || face === 'S';
          const span = isNS ? (sx1 - sx0) : (sz1 - sz0);
          const bc = Math.max(2, Math.floor(span / bStep));
          for (let i = 0; i < bc; i++) {
            const p = (isNS ? sx0 : sz0) + ((i + 0.5) / bc) * span;
            if (face === 'E') pushBox(matAcc, sx1, sx1 + 0.07, bY0, bY1, p - 0.025, p + 0.025, matCol, ornamentUvScale, 0, 0.85, true);
            else if (face === 'W') pushBox(matAcc, sx0 - 0.07, sx0, bY0, bY1, p - 0.025, p + 0.025, matCol, ornamentUvScale, 0, 0.85, true);
            else if (face === 'S') pushBox(matAcc, p - 0.025, p + 0.025, bY0, bY1, sz1, sz1 + 0.07, matCol, ornamentUvScale, 0, 0.85, true);
            else pushBox(matAcc, p - 0.025, p + 0.025, bY0, bY1, sz0 - 0.07, sz0, matCol, ornamentUvScale, 0, 0.85, true);
          }
        }
      }
    }

    curY = sy1;
    topX0 = sx0; topX1 = sx1; topZ0 = sz0; topZ1 = sz1;
    topAcc = matAcc; topCol = matCol; topUv = uvScale;
  }

  // Rooftop parapet / merlons / balustrade
  if (wing.roofParapet === 'merlons') {
    const pThick = 0.08;
    const pH = 0.09;
    pushBox(topAcc, topX0, topX1, curY, curY + pH, topZ0, topZ0 + pThick, topCol, topUv, 0, 0.98);
    pushBox(topAcc, topX0, topX1, curY, curY + pH, topZ1 - pThick, topZ1, topCol, topUv, 0, 0.98);
    pushBox(topAcc, topX0, topX0 + pThick, curY, curY + pH, topZ0 + pThick, topZ1 - pThick, topCol, topUv, 0, 0.98);
    pushBox(topAcc, topX1 - pThick, topX1, curY, curY + pH, topZ0 + pThick, topZ1 - pThick, topCol, topUv, 0, 0.98);

    const addMerlonRow = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const count = Math.max(2, Math.floor(len / 0.26));
      const rotY = Math.atan2(nx, nz);
      const quat = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rotY);
      const scl = new T.Vector3(Math.min(0.20, (len / count) * 0.78), 0.12, 0.07);
      const pos = new T.Vector3();
      const m = new T.Matrix4();
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        pos.set(x0 + (x1 - x0) * t, curY + pH, z0 + (z1 - z0) * t);
        m.compose(pos, quat, scl);
        merlonMatrices.push(m.clone());
      }
    };
    addMerlonRow(topX0, topZ1 - 0.04, topX1, topZ1 - 0.04, 0, 1);
    addMerlonRow(topX1, topZ0 + 0.04, topX0, topZ0 + 0.04, 0, -1);
    addMerlonRow(topX1 - 0.04, topZ0, topX1 - 0.04, topZ1, 1, 0);
    addMerlonRow(topX0 + 0.04, topZ1, topX0 + 0.04, topZ0, -1, 0);
  } else if (wing.roofParapet === 'balustrade') {
    const pThick = 0.07;
    const pH = 0.11;
    pushBox(topAcc, topX0, topX1, curY, curY + pH, topZ0, topZ0 + pThick, topCol, topUv, 0, 0.98);
    pushBox(topAcc, topX0, topX1, curY, curY + pH, topZ1 - pThick, topZ1, topCol, topUv, 0, 0.98);
    pushBox(topAcc, topX0, topX0 + pThick, curY, curY + pH, topZ0 + pThick, topZ1 - pThick, topCol, topUv, 0, 0.98);
    pushBox(topAcc, topX1 - pThick, topX1, curY, curY + pH, topZ0 + pThick, topZ1 - pThick, topCol, topUv, 0, 0.98);
  } else if (wing.roofParapet === 'cornice') {
    pushBox(topAcc, topX0 - 0.03, topX1 + 0.03, curY, curY + 0.06, topZ0 - 0.03, topZ1 + 0.03, topCol, topUv, 0.01, 1.03);
  }

  // Curved bangla/vaulted roofs on the two distinctive pale rooftop pavilions (R01 skyline)
  if (wing.id === 'pale_pavilion_south_1' || wing.id === 'pale_pavilion_south_2') {
    const cx = (topX0 + topX1) * 0.5;
    const cz = (topZ0 + topZ1) * 0.5;
    const rx = (topX1 - topX0) * 0.46;
    const yDrum = curY + 0.06;
    // Octagonal collar drum transitioning smoothly into curved dome
    pushSmoothCylinderBand(accs.ivory, cx, cz, rx * 0.88, yDrum, rx * 0.84, yDrum + 0.07, 16, colors.ivory, ornamentUvScale, 1.02);
    pushAnnularRing(accs.ivory, cx, cz, 0, rx * 0.88, yDrum + 0.07, 16, true, colors.ivory, ornamentUvScale, 1.04);
    // Smooth 16-segment curved cupola dome + kalash finial
    const domeSegs = 16;
    const yD0 = yDrum + 0.07;
    const rings: [number, number][] = [
      [0.84, yD0],
      [0.82, yD0 + 0.08],
      [0.64, yD0 + 0.16],
      [0.34, yD0 + 0.22],
      [0.05, yD0 + 0.26],
    ];
    for (let r = 0; r < rings.length - 1; r++) {
      const [s0, y0] = rings[r];
      const [s1, y1] = rings[r + 1];
      pushSmoothCylinderBand(accs.ivory, cx, cz, rx * s0, y0, rx * s1, y1, domeSegs, colors.ivory, ornamentUvScale, 1.04);
    }
    pushSmoothCylinderBand(accs.buff, cx, cz, 0.04, yD0 + 0.26, 0.008, yD0 + 0.36, 10, colors.buff, ornamentUvScale, 1.05);
  }
}

/** Build detailed cantilevered Jharokha balcony module (local +Z outward, y=0 is floor deck). */
export function createJharokhaGeometry(
  variant: 'octagonal' | 'wide',
  colorHex: string,
  recessHex: string,
  uvScale = 0.36,
): T.BufferGeometry {
  const acc = createAcc();
  const c = new T.Color(colorHex);
  const cRec = new T.Color(recessHex);
  const halfW = variant === 'wide' ? 0.28 : 0.20;
  const proj = variant === 'wide' ? 0.20 : 0.22;
  const bracketCount = variant === 'wide' ? 5 : 4;

  // 1. Stepped carved stone corbel brackets underneath
  for (let i = 0; i < bracketCount; i++) {
    const bx = -halfW * 0.78 + (halfW * 1.56 * i) / (bracketCount - 1);
    pushBox(acc, bx - 0.022, bx + 0.022, -0.14, -0.07, 0.0, proj * 0.55, c, uvScale, 0, 0.80, true);
    pushBox(acc, bx - 0.024, bx + 0.024, -0.07, 0.0, 0.0, proj * 0.90, c, uvScale, 0, 0.88, true);
  }

  // 2. Moulded balcony sill slab & carved balustrade apron
  pushBox(acc, -halfW - 0.02, halfW + 0.02, 0.0, 0.035, 0.0, proj + 0.02, c, uvScale, 0, 0.98, true);
  pushBox(acc, -halfW, halfW, 0.035, 0.115, 0.0, proj, c, uvScale, 0.005, 1.00);

  // 3. Recessed window chamber + slender corner colonnettes
  const wTop = 0.27;
  pushBox(acc, -halfW * 0.78, halfW * 0.78, 0.115, wTop, 0.0, proj * 0.72, cRec, uvScale, 0, 0.72);
  // Corner piers/colonnettes
  for (const sx of [-1, 1]) {
    const cx = sx * (halfW - 0.025);
    pushBox(acc, cx - 0.024, cx + 0.024, 0.115, wTop, proj - 0.048, proj, c, uvScale, 0, 1.02);
    pushBox(acc, cx - 0.024, cx + 0.024, 0.115, wTop, 0.0, 0.048, c, uvScale, 0, 1.00);
  }
  if (variant === 'wide') {
    for (const mx of [-halfW * 0.32, halfW * 0.32]) {
      pushBox(acc, mx - 0.018, mx + 0.018, 0.115, wTop, proj - 0.036, proj, c, uvScale, 0, 1.00);
    }
  }

  // 4. Curved / sloped overhanging Bengal chhajja canopy & cornice
  const eProj = proj + 0.07;
  const eW = halfW + 0.06;
  pushQuad(acc, [-eW, wTop - 0.04, eProj], [eW, wTop - 0.04, eProj], [halfW, wTop + 0.03, 0], [-halfW, wTop + 0.03, 0], c, 1.04, uvScale);
  pushQuad(acc, [halfW, wTop + 0.03, 0], [eW, wTop - 0.04, eProj], [eW, wTop - 0.04, 0], [halfW, wTop + 0.03, 0], c, 0.96, uvScale);
  pushBox(acc, -halfW * 0.9, halfW * 0.9, wTop + 0.03, wTop + 0.08, 0.0, proj * 0.82, c, uvScale, 0.04, 1.05);

  return toBufferGeometry(acc, `junagarh-jharokha-${variant}`);
}

/** Build detailed rooftop Chhatri pavilion geometry with pillars, chhajja skirt, smooth onion dome, and kalash finial. */
export function createChhatriGeometry(
  variant: 'octagonal' | 'square',
  colorHex: string,
  finialHex: string,
  uvScale = 0.36,
): T.BufferGeometry {
  const acc = createAcc();
  const c = new T.Color(colorHex);
  const cFin = new T.Color(finialHex);
  const r = variant === 'octagonal' ? 0.32 : 0.28;
  const pillars = variant === 'octagonal' ? 8 : 4;

  // Moulded plinth
  pushSmoothCylinderBand(acc, 0, 0, r * 1.12, 0.0, r * 1.06, 0.06, pillars, c, uvScale, 0.96);
  pushAnnularRing(acc, 0, 0, 0, r * 1.06, 0.06, pillars, true, c, uvScale, 1.02);

  // Pillars + capitals
  const pH = 0.25;
  const rP = r * 0.84;
  for (let i = 0; i < pillars; i++) {
    const a = (i / pillars) * Math.PI * 2 + (variant === 'square' ? Math.PI * 0.25 : 0);
    const px = Math.cos(a) * rP, pz = Math.sin(a) * rP;
    pushBox(acc, px - 0.025, px + 0.025, 0.06, 0.06 + pH, pz - 0.025, pz + 0.025, c, uvScale, 0.002, 0.96);
    pushBox(acc, px - 0.036, px + 0.036, 0.06 + pH - 0.04, 0.06 + pH, pz - 0.036, pz + 0.036, c, uvScale, 0, 1.00, true);
  }

  // Projecting sloped chhajja eave + drum
  const yE = 0.06 + pH;
  pushSmoothCylinderBand(acc, 0, 0, r * 1.30, yE - 0.05, r * 1.02, yE + 0.03, pillars, c, uvScale, 1.02);
  pushAnnularRing(acc, 0, 0, r * 0.72, r * 1.30, yE - 0.05, pillars, false, c, uvScale, 0.72);
  pushAnnularRing(acc, 0, 0, 0, r * 1.02, yE + 0.03, pillars, true, c, uvScale, 1.04);

  // Smooth curved dome (16 radial segments x 5 profile rings)
  const dSegs = 16;
  const yD = yE + 0.03;
  const domeRings: [number, number][] = [
    [r * 0.88, yD],
    [r * 0.94, yD + 0.07],
    [r * 0.76, yD + 0.16],
    [r * 0.40, yD + 0.23],
    [r * 0.08, yD + 0.27],
  ];
  for (let k = 0; k < domeRings.length - 1; k++) {
    pushSmoothCylinderBand(acc, 0, 0, domeRings[k][0], domeRings[k][1], domeRings[k + 1][0], domeRings[k + 1][1], dSegs, c, uvScale, 1.04);
  }
  // Kalash spire finial
  pushSmoothCylinderBand(acc, 0, 0, 0.032, yD + 0.27, 0.006, yD + 0.37, 10, cFin, uvScale, 1.08);
  return toBufferGeometry(acc, `junagarh-chhatri-${variant}`);
}

/** Build the complete R01-grounded East Approach Gateway, Deep Vaulted Tunnel, Ascending Ramp & Foreground Wall. */
export function buildEastGatewayComplex(
  accs: {
    red: MeshAccumulator;
    buff: MeshAccumulator;
    ivory: MeshAccumulator;
    recess: MeshAccumulator;
    wood: MeshAccumulator;
    iron: MeshAccumulator;
    paving: MeshAccumulator;
  },
  colors: {
    red: T.Color;
    plinth: T.Color;
    buff: T.Color;
    ivory: T.Color;
    recess: T.Color;
    paving: T.Color;
    wood?: T.Color;
    iron?: T.Color;
    pavingUvScale?: number;
  },
  merlonMatrices: T.Matrix4[],
): void {
  // 1. East Portal tucked between giant right bastion (z=-6.92) and left flanking bastion (z=-3.55)
  const zN = -5.82;
  const zS = -4.18;
  const zMid = (zN + zS) * 0.5; // -5.00
  const xFront = 15.22;
  const xMidWall = 14.40;
  const xTunnelEnd = 13.00;
  const yBot = -0.35;

  const archOuterHW = 0.56;
  const archInnerHW = 0.46;
  const springOuterY = 0.68;
  const apexOuterY = 1.24;
  const springInnerY = 0.62;
  const apexInnerY = 1.12;
  const frameTopY = 1.46;

  // Flanking buff ashlar gateway piers & stepped plinths
  pushBox(accs.buff, xMidWall, xFront + 0.03, yBot, 0.14, zN - 0.04, zMid - archOuterHW, colors.buff, 0.36, 0.01, 0.96);
  pushBox(accs.buff, xMidWall, xFront + 0.03, yBot, 0.14, zMid + archOuterHW, zS + 0.04, colors.buff, 0.36, 0.01, 0.96);
  pushBox(accs.buff, xMidWall, xFront, 0.14, frameTopY, zN, zMid - archOuterHW, colors.buff, 0.36, 0.01, 1.00);
  pushBox(accs.buff, xMidWall, xFront, 0.14, frameTopY, zMid + archOuterHW, zS, colors.buff, 0.36, 0.01, 1.00);

  // Mid-height & crown projecting stone cornice moldings
  pushBox(accs.buff, xMidWall, xFront + 0.04, 0.66, 0.71, zN - 0.02, zMid - archOuterHW + 0.01, colors.buff, 0.36, 0, 1.04, true);
  pushBox(accs.buff, xMidWall, xFront + 0.04, 0.66, 0.71, zMid + archOuterHW - 0.01, zS + 0.02, colors.buff, 0.36, 0, 1.04, true);
  pushBox(accs.buff, xMidWall - 0.04, xFront + 0.06, frameTopY, frameTopY + 0.07, zN - 0.05, zS + 0.05, colors.buff, 0.36, 0, 1.05, true);
  // Dentil brackets under portal cornice
  for (let i = 0; i < 9; i++) {
    const dz = zN + 0.08 + ((zS - zN - 0.16) * i) / 8;
    pushBox(accs.buff, xFront, xFront + 0.04, frameTopY - 0.05, frameTopY, dz - 0.025, dz + 0.025, colors.buff, 0.36, 0, 0.90, true);
  }
  // Upper buff parapet above cornice + blind-arch recess panel
  pushBox(accs.buff, xMidWall, xFront + 0.02, frameTopY + 0.07, frameTopY + 0.21, zN - 0.02, zS + 0.02, colors.buff, 0.36, 0.01, 1.02);

  // Outer & Inner nested pointed-arch spandrels + vaulted tunnel
  const segs = 18;
  const archCurve = (hw: number, spring: number, apex: number, side: -1 | 1, t: number): [number, number] => {
    const offset = hw * 0.42;
    const r = hw + offset;
    const maxAng = Math.acos(offset / r);
    const a = t * maxAng;
    const z = zMid + side * (-offset + r * Math.cos(a));
    const yNorm = Math.sin(a) / Math.sin(maxAng);
    return [z, spring + (apex - spring) * yNorm];
  };

  const xStep = xFront - 0.14;
  for (const side of [-1, 1] as const) {
    const zEdge = zMid + side * archOuterHW;
    const zInEdge = zMid + side * archInnerHW;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs;
      const [za, ya] = archCurve(archOuterHW, springOuterY, apexOuterY, side, t0);
      const [zb, yb] = archCurve(archOuterHW, springOuterY, apexOuterY, side, t1);
      const [iza, iya] = archCurve(archInnerHW, springInnerY, apexInnerY, side, t0);
      const [izb, iyb] = archCurve(archInnerHW, springInnerY, apexInnerY, side, t1);

      if (side < 0) {
        pushQuad(accs.buff, [xFront, ya, za], [xFront, frameTopY, zEdge], [xFront, frameTopY, zMid], [xFront, yb, zb], colors.buff, 1.02, 0.36);
        pushQuad(accs.buff, [xFront, ya, za], [xFront, yb, zb], [xStep, yb, zb], [xStep, ya, za], colors.buff, 0.82, 0.36);
        // Recessed inner arch spandrel filling cleanly up to outer arch curve
        pushQuad(accs.buff, [xStep, iya, iza], [xStep, ya, za], [xStep, yb, zb], [xStep, iyb, izb], colors.buff, 0.94, 0.36);
        pushQuad(accs.recess, [xStep, iya, iza], [xStep, iyb, izb], [xTunnelEnd, iyb, izb], [xTunnelEnd, iya, iza], colors.recess, 0.72, 0.42);
      } else {
        pushQuad(accs.buff, [xFront, frameTopY, zEdge], [xFront, ya, za], [xFront, yb, zb], [xFront, frameTopY, zMid], colors.buff, 1.02, 0.36);
        pushQuad(accs.buff, [xFront, yb, zb], [xFront, ya, za], [xStep, ya, za], [xStep, yb, zb], colors.buff, 0.82, 0.36);
        pushQuad(accs.buff, [xStep, ya, za], [xStep, iya, iza], [xStep, iyb, izb], [xStep, yb, zb], colors.buff, 0.94, 0.36);
        pushQuad(accs.recess, [xStep, iyb, izb], [xStep, iya, iza], [xTunnelEnd, iya, iza], [xTunnelEnd, iyb, izb], colors.recess, 0.72, 0.42);
      }
    }
    // Inner arch jamb reveals down to ground (including springer step between springInnerY and springOuterY)
    if (side < 0) {
      pushQuad(accs.buff, [xFront, yBot, zEdge], [xStep, yBot, zEdge], [xStep, springOuterY, zEdge], [xFront, springOuterY, zEdge], colors.buff, 0.84, 0.36);
      pushQuad(accs.buff, [xStep, yBot, zEdge], [xStep, yBot, zInEdge], [xStep, springInnerY, zInEdge], [xStep, springOuterY, zEdge], colors.buff, 0.94, 0.36);
      pushQuad(accs.recess, [xStep, yBot, zInEdge], [xTunnelEnd, yBot, zInEdge], [xTunnelEnd, springInnerY, zInEdge], [xStep, springInnerY, zInEdge], colors.recess, 0.78, 0.42);
    } else {
      pushQuad(accs.buff, [xStep, yBot, zEdge], [xFront, yBot, zEdge], [xFront, springOuterY, zEdge], [xStep, springOuterY, zEdge], colors.buff, 0.84, 0.36);
      pushQuad(accs.buff, [xStep, yBot, zInEdge], [xStep, yBot, zEdge], [xStep, springOuterY, zEdge], [xStep, springInnerY, zInEdge], colors.buff, 0.94, 0.36);
      pushQuad(accs.recess, [xTunnelEnd, yBot, zInEdge], [xStep, yBot, zInEdge], [xStep, springInnerY, zInEdge], [xTunnelEnd, springInnerY, zInEdge], colors.recess, 0.78, 0.42);
    }
  }

  // Carved rosette medallions in outer arch spandrels (R03/R01)
  for (const rz of [zMid - 0.42, zMid + 0.42]) {
    pushSmoothCylinderBand(accs.buff, xFront + 0.015, rz, 0.05, 1.24, 0.04, 1.24, 12, colors.buff, 0.36, 1.06);
    pushBox(accs.buff, xFront, xFront + 0.018, 1.19, 1.29, rz - 0.05, rz + 0.05, colors.buff, 0.36, 0.01, 1.04);
  }

  // Recessed hinged double-leaf timber doors folded partially open inside gateway reveal (fine_grained_wood + iron bands)
  const cWood = colors.wood ?? new T.Color('#aa754d');
  const cIron = colors.iron ?? new T.Color('#3a322e');
  for (const side of [-1, 1] as const) {
    const zJamb = zMid + side * (archInnerHW - 0.02);
    const zTip = zJamb - side * 0.16;
    const xOuter = 14.68;
    const xInner = 14.24;
    pushBox(accs.wood, xInner, xOuter, 0.0, springInnerY + 0.16, Math.min(zJamb, zTip), Math.max(zJamb, zTip), cWood, 0.25, 0, 0.92, true);
    // Horizontal oxidized iron strap bands & elephant-spike stud bars (R05)
    for (const iy of [0.14, 0.32, 0.50, 0.66]) {
      pushBox(accs.iron, xInner - 0.01, xOuter + 0.01, iy - 0.012, iy + 0.012, Math.min(zJamb, zTip) - 0.008, Math.max(zJamb, zTip) + 0.008, cIron, 0.25, 0, 1.0);
    }
  }

  // Paved stone gateway floor running continuously through tunnel into inner courtyard
  pushBox(accs.paving, xTunnelEnd - 0.85, xFront + 0.40, -0.25, 0.02, zMid - archInnerHW - 0.05, zMid + archInnerHW + 0.05, colors.paving, colors.pavingUvScale ?? 0.36, 0, 1.0);

  // Higher red sandstone curtain wall behind/above the East Portal (visible directly over the gate in R01)
  pushBox(accs.red, xTunnelEnd + 0.2, xMidWall + 0.15, frameTopY - 0.05, 1.72, zN - 0.15, zS + 0.15, colors.red, 0.42, 0.02, 1.00);
  for (let i = 0; i < 5; i++) {
    const mz = zN + ((zS - zN) * (i + 0.5)) / 5;
    pushRoundedMerlon(accs.red, xMidWall + 0.08, 1.72, mz, 1, 0, 0.26, 0.18, 0.10, colors.red, 0.42, 8);
  }

  // 2. Ascending Sloped Rampart Wall (R01 center-left: climbs southward from z=-2.70 to z=+8.90)
  const rx0 = 15.68, rz0 = -2.75, ry0 = 0.72;
  const rx1 = 15.56, rz1 = 8.85, ry1 = 1.54;
  const rLen = Math.hypot(rx1 - rx0, rz1 - rz0);
  const rtx = (rx1 - rx0) / rLen, rtz = (rz1 - rz0) / rLen;
  const rnx = rtz, rnz = -rtx;
  const rThick = 0.22;
  const rTopThick = 0.16;

  const rPt = (t: number, yOff: number, outOff: number): [number, number, number] => [
    rx0 + (rx1 - rx0) * t + rnx * outOff,
    ry0 + (ry1 - ry0) * t + yOff,
    rz0 + (rz1 - rz0) * t + rnz * outOff,
  ];
  const rBasePt = (t: number, yAbs: number, outOff: number): [number, number, number] => [
    rx0 + (rx1 - rx0) * t + rnx * outOff,
    yAbs,
    rz0 + (rz1 - rz0) * t + rnz * outOff,
  ];

  // Rampart plinth & sloped battered wall body
  pushQuad(accs.red, rBasePt(1, -0.35, rThick + 0.04), rBasePt(0, -0.35, rThick + 0.04), rBasePt(0, 0.14, rThick + 0.03), rBasePt(1, 0.14, rThick + 0.03), colors.plinth, 0.94);
  pushQuad(accs.red, rBasePt(1, 0.14, rThick), rBasePt(0, 0.14, rThick), rPt(0, -0.10, rTopThick), rPt(1, -0.10, rTopThick), colors.red, 1.00);
  pushQuad(accs.red, rBasePt(0, -0.35, -rThick), rBasePt(1, -0.35, -rThick), rPt(1, 0.0, -rTopThick), rPt(0, 0.0, -rTopThick), colors.red, 0.88);
  // Sloped cornice molding & parapet collar
  pushQuad(accs.red, rPt(1, -0.10, rTopThick + 0.035), rPt(0, -0.10, rTopThick + 0.035), rPt(0, -0.05, rTopThick + 0.035), rPt(1, -0.05, rTopThick + 0.035), colors.red, 1.05);
  pushQuad(accs.red, rPt(1, -0.05, rTopThick), rPt(0, -0.05, rTopThick), rPt(0, 0.0, rTopThick), rPt(1, 0.0, rTopThick), colors.red, 1.00);
  pushQuad(accs.red, rPt(1, 0.0, rTopThick), rPt(0, 0.0, rTopThick), rPt(0, 0.0, -rTopThick), rPt(1, 0.0, -rTopThick), colors.red, 1.04);

  // Inclined stone ramp roadway behind the rampart wall (y = 0.04 rising to y = 1.16)
  pushQuad(
    accs.paving,
    [rx0 - rnx * 0.16, 0.04, rz0],
    [rx1 - rnx * 0.16, 1.16, rz1],
    [rx1 - rnx * 0.96, 1.16, rz1],
    [rx0 - rnx * 0.96, 0.04, rz0],
    colors.paving,
    0.98,
    0.36,
  );

  // 18 recessed vertical embrasure niches + 26 rounded Rajput merlons along the ascending rampart (R01)
  const embrasureCount = 18;
  for (let i = 0; i < embrasureCount; i++) {
    const t = (i + 0.5) / embrasureCount;
    const pBL = rPt(t - 0.005, -0.32, rTopThick + 0.01);
    const pBR = rPt(t + 0.005, -0.32, rTopThick + 0.01);
    const pTR = rPt(t + 0.005, -0.13, rTopThick + 0.01);
    const pTL = rPt(t - 0.005, -0.13, rTopThick + 0.01);
    pushQuad(accs.recess, pBL, pBR, pTR, pTL, colors.recess, 0.78);
  }
  const rampMerlons = 28;
  const rQuat = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.atan2(rnx, rnz));
  const rScl = new T.Vector3(0.34, 0.17, 0.10);
  const rPos = new T.Vector3();
  const rMat = new T.Matrix4();
  for (let i = 0; i < rampMerlons; i++) {
    const t = (i + 0.5) / rampMerlons;
    const [mx, my, mz] = rPt(t, 0.0, rTopThick - 0.05);
    rPos.set(mx, my, mz);
    rMat.compose(rPos, rQuat, rScl);
    merlonMatrices.push(rMat.clone());
  }

  // 3. Foreground Street-Side Garden Enclosure Wall with Thin Ivory Trim & Lantern Piers (R01 foreground)
  const fgX = 17.85;
  const fgRuns: [number, number][] = [
    [-10.20, -5.85],
    [-4.05, 11.40],
  ];
  for (const [za, zb] of fgRuns) {
    // Low red wall & coping cap
    pushBox(accs.red, fgX - 0.11, fgX + 0.11, -0.20, 0.34, za, zb, colors.plinth, 0.42, 0.01, 0.98);
    pushBox(accs.red, fgX - 0.14, fgX + 0.14, 0.34, 0.39, za - 0.02, zb + 0.02, colors.red, 0.42, 0.01, 1.04, true);

    // Thin ivory decorative rectangular/cusped panel border moldings (no solid white slabs!)
    const baySpan = zb - za;
    const bays = Math.max(1, Math.round(baySpan / 3.4));
    for (let b = 0; b < bays; b++) {
      const b0 = za + 0.26 + ((baySpan - 0.52) * b) / bays;
      const b1 = za + 0.26 + ((baySpan - 0.52) * (b + 1)) / bays - 0.22;
      if (b1 - b0 < 0.6) continue;
      const px = fgX + 0.112;
      const py0 = 0.09, py1 = 0.29, lt = 0.018;
      // Top & bottom thin ivory border lines
      pushQuad(accs.ivory, [px, py1 - lt, b1], [px, py1 - lt, b0], [px, py1, b0], [px, py1, b1], colors.ivory, 0.98, 0.36);
      pushQuad(accs.ivory, [px, py0, b1], [px, py0, b0], [px, py0 + lt, b0], [px, py0 + lt, b1], colors.ivory, 0.98, 0.36);
      // Left & right thin ivory border lines
      pushQuad(accs.ivory, [px, py0, b0 + lt], [px, py0, b0], [px, py1, b0], [px, py1, b0 + lt], colors.ivory, 0.98, 0.36);
      pushQuad(accs.ivory, [px, py0, b1], [px, py0, b1 - lt], [px, py1, b1 - lt], [px, py1, b1], colors.ivory, 0.98, 0.36);
    }
  }

  // Sandstone piers topped by miniature 4-pillar chhatri lantern finials (R01 foreground piers)
  for (const pz of [-9.90, -5.88, -4.02, -0.35, 4.10, 8.80]) {
    const isGatePier = Math.abs(pz + 5.88) < 0.1 || Math.abs(pz + 4.02) < 0.1;
    const hPier = isGatePier ? 0.68 : 0.60;
    const pw = isGatePier ? 0.16 : 0.13;
    pushBox(accs.red, fgX - pw, fgX + pw, -0.20, hPier, pz - pw, pz + pw, colors.plinth, 0.42, 0.01, 0.98);
    pushBox(accs.buff, fgX - pw - 0.03, fgX + pw + 0.03, hPier, hPier + 0.05, pz - pw - 0.03, pz + pw + 0.03, colors.buff, 0.36, 0.01, 1.04, true);
    // 4 tiny lantern pillars + pyramidal/domed lantern cap
    const lp = pw * 0.68;
    const ly0 = hPier + 0.05, ly1 = ly0 + 0.16;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        pushBox(accs.buff, fgX + sx * lp - 0.016, fgX + sx * lp + 0.016, ly0, ly1, pz + sz * lp - 0.016, pz + sz * lp + 0.016, colors.buff, 0.36, 0, 1.0);
      }
    }
    pushBox(accs.buff, fgX - pw - 0.03, fgX + pw + 0.03, ly1, ly1 + 0.035, pz - pw - 0.03, pz + pw + 0.03, colors.buff, 0.36, 0.02, 1.04, true);
    pushSmoothCylinderBand(accs.buff, fgX, pz, pw * 0.72, ly1 + 0.035, 0.01, ly1 + 0.13, 8, colors.buff, 0.36, 1.05);
  }
}
