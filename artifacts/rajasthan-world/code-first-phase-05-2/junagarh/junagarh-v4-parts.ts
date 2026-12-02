import * as T from 'three';
import {
  type BastionSpec,
  type PalaceWingSpec,
  type WallSegmentSpec,
} from './junagarh-realism-data';
import { V4_BASTIONS_37, V4_CURTAIN_SEGMENTS } from './junagarh-v4-data';
import {
  createAcc,
  type MeshAccumulator,
  pushAnnularRing,
  pushBox,
  pushQuad,
  pushSmoothCylinderBand,
  pushTri,
  toBufferGeometry,
} from './junagarh-realism-parts';

/**
 * Tall reference-matched Rajput sandstone merlon (kangura):
 * - Height-to-width ratio ~1.33 (vertical lower sides + pointed ogival crest, NOT squat semicircles).
 * - Optional recessed vertical loophole slit on outer face.
 */
export function pushV4Merlon(
  acc: MeshAccumulator,
  recessAcc: MeshAccumulator | null,
  cx: number,
  cy: number,
  cz: number,
  nx: number,
  nz: number,
  width: number,
  height: number,
  thick: number,
  c: T.Color,
  cRecess: T.Color | null,
  uvScale = 0.42,
  arcSegs = 8,
): void {
  const tx = -nz, tz = nx;
  const hw = width * 0.5;
  const baseH = height * 0.56;
  const archH = height - baseH;
  const oX = nx * (thick * 0.5);
  const oZ = nz * (thick * 0.5);
  const iX = -oX;
  const iZ = -oZ;

  // Profile: sunken base (-0.03) -> vertical straight shoulders -> pointed two-centered arch apex
  const pts: [number, number][] = [
    [-hw, -0.03],
    [-hw, baseH],
  ];
  for (let s = 1; s < arcSegs; s++) {
    const t = s / arcSegs;
    const angle = Math.PI * (1 - t);
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    // Slightly pointed ogival arch: pull x slightly inward toward apex
    const u = Math.sign(cosA) * Math.pow(Math.abs(cosA), 0.86) * hw;
    const v = baseH + Math.pow(sinA, 0.88) * archH;
    pts.push([u, v]);
  }
  pts.push([hw, baseH], [hw, -0.03], [-hw, -0.03]);

  const toWorld = (u: number, v: number, offX: number, offZ: number): [number, number, number] => [
    cx + tx * u + offX,
    cy + v,
    cz + tz * u + offZ,
  ];

  const midU = 0, midV = baseH * 0.52;
  for (let k = 0; k < pts.length - 1; k++) {
    const [u0, v0] = pts[k];
    const [u1, v1] = pts[k + 1];
    // CCW outward winding for outer face (+normal), inner face (-normal), and outward rim
    pushTri(acc, toWorld(midU, midV, oX, oZ), toWorld(u0, v0, oX, oZ), toWorld(u1, v1, oX, oZ), c, 1.02, uvScale);
    pushTri(acc, toWorld(midU, midV, iX, iZ), toWorld(u1, v1, iX, iZ), toWorld(u0, v0, iX, iZ), c, 0.86, uvScale);
    pushQuad(
      acc,
      toWorld(u0, v0, oX, oZ),
      toWorld(u0, v0, iX, iZ),
      toWorld(u1, v1, iX, iZ),
      toWorld(u1, v1, oX, oZ),
      c,
      1.05,
      uvScale,
    );
  }

  // Subtle recessed vertical loophole slit on outer merlon face (Refs A, B, C)
  if (recessAcc && cRecess) {
    const sw = width * 0.095;
    const sy0 = height * 0.18;
    const sy1 = height * 0.64;
    const off = 0.005;
    pushQuad(
      recessAcc,
      toWorld(-sw, sy0, oX + nx * off, oZ + nz * off),
      toWorld(sw, sy0, oX + nx * off, oZ + nz * off),
      toWorld(sw, sy1, oX + nx * off, oZ + nz * off),
      toWorld(-sw, sy1, oX + nx * off, oZ + nz * off),
      cRecess,
      0.74,
      uvScale,
    );
  }
}

/** Shared tall pointed-top merlon unit geometry for instancing (facing +Z, width=1, height=1, thick=1). */
export function createV4MerlonUnitGeometry(colorHex: string): T.BufferGeometry {
  const acc = createAcc();
  const c = new T.Color(colorHex);
  pushV4Merlon(acc, null, 0, 0, 0, 0, 1, 1.0, 1.0, 1.0, c, null, 0.95, 8);
  return toBufferGeometry(acc, 'junagarh-v4-merlon-unit');
}

/** Hero bastion with crisp stone plinth, horizontal cornice belt, recessed embrasures & tall V4 merlons. */
export function pushV4HeroBastion(
  redAcc: MeshAccumulator,
  recessAcc: MeshAccumulator,
  spec: BastionSpec,
  cRed: T.Color,
  cPlinth: T.Color,
  cRecess: T.Color,
  hasUpperWindow = false,
): void {
  const segs = spec.heroSegments ?? 48;
  const r = spec.radius;
  const h = spec.height;
  const yBot = -0.35;
  const yPlinth = 0.14;
  const yBelt0 = h * 0.80;
  const yBelt1 = h * 0.845;
  const yWalk = h * 0.87;
  const yParapet = h;
  const rPlinth = r * 1.06;
  const rBase = r * 1.00;
  const rNeck = r * 0.905;
  const rBelt = r * 0.945;
  const rTop = r * 0.895;
  const rIn = r * 0.77;
  const uvScale = 0.56;

  pushSmoothCylinderBand(redAcc, spec.x, spec.z, rPlinth, yBot, rPlinth * 0.985, yPlinth, segs, cPlinth, uvScale, 0.94);
  pushAnnularRing(redAcc, spec.x, spec.z, rBase * 0.96, rPlinth * 0.985, yPlinth, segs, true, cPlinth, uvScale, 1.02);
  pushSmoothCylinderBand(redAcc, spec.x, spec.z, rBase, yPlinth, rNeck, yBelt0, segs, cRed, uvScale, 1.00);

  // Projecting stone cornice belt below parapet
  pushAnnularRing(redAcc, spec.x, spec.z, rNeck * 0.98, rBelt, yBelt0, segs, false, cRed, uvScale, 0.76);
  pushSmoothCylinderBand(redAcc, spec.x, spec.z, rBelt, yBelt0, rBelt * 0.995, yBelt1, segs, cRed, uvScale, 1.04);
  pushAnnularRing(redAcc, spec.x, spec.z, rTop * 0.98, rBelt * 0.995, yBelt1, segs, true, cRed, uvScale, 1.06);

  // Substantial parapet collar + inner walkway
  pushSmoothCylinderBand(redAcc, spec.x, spec.z, rTop, yBelt1, rTop * 0.99, yParapet, segs, cRed, uvScale, 1.00);
  pushSmoothCylinderBand(redAcc, spec.x, spec.z, rIn, yWalk, rIn, yParapet, segs, cRed, uvScale, 0.86, false);
  pushAnnularRing(redAcc, spec.x, spec.z, rIn, rTop * 0.99, yParapet, segs, true, cRed, uvScale, 1.04);

  const floorBase = redAcc.pos.length / 3;
  redAcc.pos.push(spec.x, yWalk, spec.z);
  redAcc.norm.push(0, 1, 0);
  redAcc.uv.push(spec.x / uvScale, spec.z / uvScale);
  redAcc.col.push(cRed.r * 0.96, cRed.g * 0.96, cRed.b * 0.96);
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const px = spec.x + Math.cos(a) * rIn;
    const pz = spec.z + Math.sin(a) * rIn;
    redAcc.pos.push(px, yWalk, pz);
    redAcc.norm.push(0, 1, 0);
    redAcc.uv.push(px / uvScale, pz / uvScale);
    redAcc.col.push(cRed.r * 0.96, cRed.g * 0.96, cRed.b * 0.96);
  }
  for (let i = 0; i < segs; i++) {
    redAcc.idx.push(floorBase, floorBase + i + 2, floorBase + i + 1);
  }

  // Tall reference-matched battlements around parapet ring
  const merlons = spec.merlonCount ?? 16;
  const circ = 2 * Math.PI * rTop;
  const merlonW = Math.min(0.24, (circ / merlons) * 0.72);
  const merlonH = merlonW * 1.30;
  const merlonT = 0.11;
  const rMerlon = rTop * 0.99 - merlonT * 0.5;
  for (let i = 0; i < merlons; i++) {
    const ang = ((i + 0.5) / merlons) * Math.PI * 2;
    const nx = Math.cos(ang), nz = Math.sin(ang);
    pushV4Merlon(
      redAcc,
      recessAcc,
      spec.x + nx * rMerlon,
      yParapet,
      spec.z + nz * rMerlon,
      nx,
      nz,
      merlonW,
      merlonH,
      merlonT,
      cRed,
      cRecess,
      0.42,
      8,
    );
    // Vertical slit embrasures below parapet coping
    if (i % 2 === 0) {
      const eAng = (i / merlons) * Math.PI * 2;
      const enx = Math.cos(eAng), enz = Math.sin(eAng);
      const etx = -enz, etz = enx;
      const ew = 0.036, eY0 = yBelt1 + 0.02, eY1 = yParapet - 0.02;
      const er = rTop + 0.005;
      pushQuad(
        recessAcc,
        [spec.x + enx * er - etx * ew, eY0, spec.z + enz * er - etz * ew],
        [spec.x + enx * er + etx * ew, eY0, spec.z + enz * er + etz * ew],
        [spec.x + enx * er + etx * ew, eY1, spec.z + enz * er + etz * ew],
        [spec.x + enx * er - etx * ew, eY1, spec.z + enz * er - etz * ew],
        cRecess,
        0.78,
        0.42,
      );
    }
  }

  // Dark square upper defensive embrasure opening on left flanking bastion (seen in Ref A & C)
  if (hasUpperWindow) {
    const wx = spec.x + rNeck * 0.98;
    const wy0 = yBelt0 - 0.14;
    const wy1 = yBelt0 - 0.02;
    const wz0 = spec.z + 0.04;
    const wz1 = spec.z + 0.18;
    pushQuad(recessAcc, [wx, wy0, wz1], [wx, wy0, wz0], [wx, wy1, wz0], [wx, wy1, wz1], cRecess, 0.55, 0.42);
  }
}

/** Smooth 36-segment instanced bastion drum unit with tall V4 merlons. */
export function createV4InstancedBastionGeometry(colorHex: string, uvScale = 0.56): T.BufferGeometry {
  const acc = createAcc();
  const c = new T.Color(colorHex);
  const segs = 36;
  pushSmoothCylinderBand(acc, 0, 0, 1.06, -0.35, 1.045, 0.10, segs, c, uvScale, 0.94);
  pushAnnularRing(acc, 0, 0, 0.96, 1.045, 0.10, segs, true, c, uvScale, 1.02);
  pushSmoothCylinderBand(acc, 0, 0, 1.00, 0.10, 0.905, 0.80, segs, c, uvScale, 1.00);
  pushAnnularRing(acc, 0, 0, 0.88, 0.945, 0.80, segs, false, c, uvScale, 0.78);
  pushSmoothCylinderBand(acc, 0, 0, 0.945, 0.80, 0.94, 0.845, segs, c, uvScale, 1.04);
  pushAnnularRing(acc, 0, 0, 0.88, 0.94, 0.845, segs, true, c, uvScale, 1.05);
  pushSmoothCylinderBand(acc, 0, 0, 0.895, 0.845, 0.888, 1.00, segs, c, uvScale, 1.00);
  pushSmoothCylinderBand(acc, 0, 0, 0.77, 0.87, 0.77, 1.00, segs, c, uvScale, 0.86, false);
  pushAnnularRing(acc, 0, 0, 0.77, 0.888, 1.00, segs, true, c, uvScale, 1.04);

  const floorBase = acc.pos.length / 3;
  acc.pos.push(0, 0.87, 0);
  acc.norm.push(0, 1, 0);
  acc.uv.push(0, 0);
  acc.col.push(c.r * 0.96, c.g * 0.96, c.b * 0.96);
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    acc.pos.push(Math.cos(a) * 0.77, 0.87, Math.sin(a) * 0.77);
    acc.norm.push(0, 1, 0);
    acc.uv.push(Math.cos(a), Math.sin(a));
    acc.col.push(c.r * 0.96, c.g * 0.96, c.b * 0.96);
  }
  for (let i = 0; i < segs; i++) acc.idx.push(floorBase, floorBase + i + 2, floorBase + i + 1);

  const merlons = 14;
  for (let i = 0; i < merlons; i++) {
    const a = ((i + 0.5) / merlons) * Math.PI * 2;
    const nx = Math.cos(a), nz = Math.sin(a);
    pushV4Merlon(acc, null, nx * 0.835, 1.00, nz * 0.835, nx, nz, 0.25, 0.20, 0.11, c, null, uvScale, 6);
  }
  return toBufferGeometry(acc, 'junagarh-v4-bastion-smooth-unit');
}

/** Battered curtain wall run with crisp UV density (0.56) and tall reference-matched merlons. */
export function pushV4CurtainWallRun(
  redAcc: MeshAccumulator,
  recessAcc: MeshAccumulator,
  seg: WallSegmentSpec,
  yBot: number,
  cRed: T.Color,
  cPlinth: T.Color,
  cRecess: T.Color,
  merlonMatrices: T.Matrix4[],
  connectedMasonry = false,
): void {
  const dx = seg.x1 - seg.x0;
  const dz = seg.z1 - seg.z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.08) return;
  const tx = dx / len, tz = dz / len;
  const nx = dz / len, nz = -dx / len;
  const htBase = seg.thickness * 0.5;
  const htTop = Math.max(0.11, htBase - 0.07);
  const yPlinth = 0.14;
  const yBelt0 = seg.height - 0.18;
  const yBelt1 = seg.height - 0.12;
  const yTop = seg.height;
  const uvScale = 0.56;

  // Adjacent runs share the same offset point at each profile level.
  const neighbor = (start: boolean) => V4_CURTAIN_SEGMENTS.find((other) => start
    ? other.x1 === seg.x0 && other.z1 === seg.z0
    : other.x0 === seg.x1 && other.z0 === seg.z1);
  const previous = connectedMasonry ? neighbor(true) : undefined;
  const next = connectedMasonry ? neighbor(false) : undefined;
  const miter = (other: WallSegmentSpec) => {
    const x = other.z1 - other.z0, z = other.x0 - other.x1;
    const length = Math.hypot(x, z);
    const dot = nx * x / length + nz * z / length;
    return [(nx + x / length) / (1 + dot), (nz + z / length) / (1 + dot)];
  };
  const startOffset = previous && miter(previous);
  const endOffset = next && miter(next);
  const pt = (along: number, y: number, outOffset: number): [number, number, number] => {
    const joint = along === 0 ? startOffset : along === len ? endOffset : undefined;
    return [seg.x0 + tx * along + (joint?.[0] ?? nx) * outOffset, y,
      seg.z0 + tz * along + (joint?.[1] ?? nz) * outOffset];
  };

  // Stepped plinth base
  const pOut = htBase + 0.05;
  pushQuad(redAcc, pt(len, yBot, pOut), pt(0, yBot, pOut), pt(0, yPlinth, pOut - 0.01), pt(len, yPlinth, pOut - 0.01), cPlinth, 0.94, uvScale);
  pushQuad(redAcc, pt(len, yPlinth, pOut - 0.01), pt(0, yPlinth, pOut - 0.01), pt(0, yPlinth, htBase), pt(len, yPlinth, htBase), cPlinth, 1.03, uvScale);
  pushQuad(redAcc, pt(0, yBot, -htBase), pt(len, yBot, -htBase), pt(len, yPlinth, -htBase), pt(0, yPlinth, -htBase), cPlinth, 0.88, uvScale);

  // Main battered wall body
  pushQuad(redAcc, pt(len, yPlinth, htBase), pt(0, yPlinth, htBase), pt(0, yBelt0, htTop), pt(len, yBelt0, htTop), cRed, 1.00, uvScale);
  pushQuad(redAcc, pt(0, yPlinth, -htBase), pt(len, yPlinth, -htBase), pt(len, yBelt1, -htTop), pt(0, yBelt1, -htTop), cRed, 0.88, uvScale);

  // Projecting horizontal cornice belt
  const bOut = htTop + 0.04;
  pushQuad(redAcc, pt(0, yBelt0, htTop), pt(len, yBelt0, htTop), pt(len, yBelt0, bOut), pt(0, yBelt0, bOut), cRed, 0.76, uvScale);
  pushQuad(redAcc, pt(len, yBelt0, bOut), pt(0, yBelt0, bOut), pt(0, yBelt1, bOut), pt(len, yBelt1, bOut), cRed, 1.04, uvScale);
  pushQuad(redAcc, pt(len, yBelt1, bOut), pt(0, yBelt1, bOut), pt(0, yBelt1, htTop), pt(len, yBelt1, htTop), cRed, 1.06, uvScale);

  // Parapet collar + inner walkway
  const pThick = 0.12;
  pushQuad(redAcc, pt(len, yBelt1, htTop), pt(0, yBelt1, htTop), pt(0, yTop, htTop), pt(len, yTop, htTop), cRed, 1.00, uvScale);
  pushQuad(redAcc, pt(0, yBelt1, htTop - pThick), pt(len, yBelt1, htTop - pThick), pt(len, yTop, htTop - pThick), pt(0, yTop, htTop - pThick), cRed, 0.86, uvScale);
  pushQuad(redAcc, pt(len, yTop, htTop), pt(0, yTop, htTop), pt(0, yTop, htTop - pThick), pt(len, yTop, htTop - pThick), cRed, 1.05, uvScale);
  pushQuad(redAcc, pt(len, yBelt1, htTop - pThick), pt(0, yBelt1, htTop - pThick), pt(0, yBelt1, -htTop), pt(len, yBelt1, -htTop), cRed, 0.98, uvScale);

  // Wind exposed caps outward and omit caps between identical shared profiles.
  if (connectedMasonry) {
    if (!previous || previous.height !== seg.height || previous.thickness !== seg.thickness) {
      pushQuad(redAcc, pt(0, yBot, pOut), pt(0, yBot, -htBase),
        pt(0, yTop, -htTop), pt(0, yTop, htTop), cRed, .90, uvScale);
    }
    if (!next || next.height !== seg.height || next.thickness !== seg.thickness) {
      pushQuad(redAcc, pt(len, yBot, -htBase), pt(len, yBot, pOut),
        pt(len, yTop, htTop), pt(len, yTop, -htTop), cRed, .90, uvScale);
    }
  } else {
    pushQuad(redAcc, pt(0, yBot, -htBase), pt(0, yBot, htBase), pt(0, yTop, htTop), pt(0, yTop, -htTop), cRed, .90, uvScale);
    pushQuad(redAcc, pt(len, yBot, htBase), pt(len, yBot, -htBase), pt(len, yTop, -htTop), pt(len, yTop, htTop), cRed, .90, uvScale);
  }

  if (seg.embrasureStep && len > 0.65) {
    const eCount = Math.max(2, Math.floor(len / seg.embrasureStep));
    for (let i = 0; i < eCount; i++) {
      const s = ((i + 0.5) / eCount) * len;
      const ew = 0.032;
      pushQuad(
        recessAcc,
        pt(s - ew, yBelt1 + 0.015, htTop + 0.005),
        pt(s + ew, yBelt1 + 0.015, htTop + 0.005),
        pt(s + ew, yTop - 0.02, htTop + 0.005),
        pt(s - ew, yTop - 0.02, htTop + 0.005),
        cRecess,
        0.78,
        0.42,
      );
    }
  }

  if (seg.hasMerlons && len > 0.45) {
    const pitch = 0.29;
    const count = Math.max(2, Math.floor(len / pitch));
    const mw = Math.min(0.21, (len / count) * 0.74);
    const mh = mw * 1.32;
    const mt = 0.11;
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

/** Curved upper palace terrace drum seen behind the left flanking bastion in References A & C (clear of gate corridor). */
export function pushV4CurvedPalaceDrum(
  palaceAcc: MeshAccumulator,
  buffAcc: MeshAccumulator,
  recessAcc: MeshAccumulator,
  cx: number,
  cz: number,
  cPalace: T.Color,
  cBuff: T.Color,
  cRecess: T.Color,
): void {
  const segs = 32;
  const r = 1.12;
  const y0 = 0.0;
  const y1 = 1.62;
  const y2 = 2.18;
  const uv = 0.52;

  pushSmoothCylinderBand(palaceAcc, cx, cz, r, y0, r * 0.98, y1, segs, cPalace, uv, 0.96);
  pushSmoothCylinderBand(palaceAcc, cx, cz, r * 0.98, y1, r * 0.96, y2, segs, cPalace, uv, 1.00);
  // Overhanging chhajja eave & cornice band
  pushSmoothCylinderBand(buffAcc, cx, cz, r * 1.09, y2 - 0.08, r * 0.98, y2, segs, cBuff, 0.36, 1.02);
  pushAnnularRing(buffAcc, cx, cz, r * 0.90, r * 1.09, y2 - 0.08, segs, false, cBuff, 0.36, 0.72);
  pushAnnularRing(palaceAcc, cx, cz, 0, r * 0.98, y2, segs, true, cPalace, uv, 1.04);
  // Parapet collar
  pushSmoothCylinderBand(palaceAcc, cx, cz, r * 0.97, y2, r * 0.96, y2 + 0.14, segs, cPalace, uv, 1.02);
  pushAnnularRing(palaceAcc, cx, cz, r * 0.86, r * 0.96, y2 + 0.14, segs, true, cPalace, uv, 1.04);

  // Recessed arched window openings facing East/NE/SE around curved upper wall
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.34;
    const nx = Math.cos(a), nz = Math.sin(a);
    const tx = -nz, tz = nx;
    const wr = r * 0.975;
    const wx = cx + nx * wr;
    const wz = cz + nz * wr;
    const hw = 0.11;
    const wy0 = 1.72, wy1 = 2.02;
    pushQuad(
      recessAcc,
      [wx - tx * hw, wy0, wz - tz * hw],
      [wx + tx * hw, wy0, wz + tz * hw],
      [wx + tx * hw, wy1, wz + tz * hw],
      [wx - tx * hw, wy1, wz - tz * hw],
      cRecess,
      0.72,
      0.40,
    );
    // Projecting stone sill + lintel
    const sr = wr + 0.025;
    pushQuad(
      buffAcc,
      [cx + nx * sr - tx * (hw + 0.03), wy0 - 0.03, cz + nz * sr - tz * (hw + 0.03)],
      [cx + nx * sr + tx * (hw + 0.03), wy0 - 0.03, cz + nz * sr + tz * (hw + 0.03)],
      [cx + nx * sr + tx * (hw + 0.03), wy0, cz + nz * sr + tz * (hw + 0.03)],
      [cx + nx * sr - tx * (hw + 0.03), wy0, cz + nz * sr - tz * (hw + 0.03)],
      cBuff,
      1.04,
      0.34,
    );
  }
}

/** Articulated palace wing with crisp masonry UV density (0.52) and detailed bays. */
export function pushV4ArticulatedPalaceWing(
  accs: { red: MeshAccumulator; buff: MeshAccumulator; ivory: MeshAccumulator; recess: MeshAccumulator },
  colors: { red: T.Color; buff: T.Color; ivory: T.Color; recess: T.Color },
  wing: PalaceWingSpec,
  merlonMatrices: T.Matrix4[],
): void {
  let curY = wing.baseY === 0 ? 0.0 : wing.baseY;
  if (wing.baseY === 0) {
    pushBox(accs.red, wing.x0 - 0.05, wing.x1 + 0.05, -0.35, 0.14, wing.z0 - 0.05, wing.z1 + 0.05, colors.red, 0.52, 0.02, 0.92);
    curY = 0.14;
  }

  let topX0 = wing.x0, topX1 = wing.x1, topZ0 = wing.z0, topZ1 = wing.z1;
  let topAcc = accs.red;
  let topCol = colors.red;
  let topUv = 0.52;
  const ornamentUv = 0.34;

  for (const st of wing.storeys) {
    const sx0 = wing.x0 + st.inset;
    const sx1 = wing.x1 - st.inset;
    const sz0 = wing.z0 + st.inset;
    const sz1 = wing.z1 - st.inset;
    const sy0 = curY;
    const sy1 = curY + st.height;
    const matAcc = st.material === 'ivory' ? accs.ivory : st.material === 'buff' ? accs.buff : accs.red;
    const matCol = st.material === 'ivory' ? colors.ivory : st.material === 'buff' ? colors.buff : colors.red;
    const uvScale = st.material === 'red' ? 0.52 : 0.44;

    const faces: ('N' | 'S' | 'E' | 'W')[] = [];
    if (st.bays) {
      const s = st.bays.side;
      if (s === 'ALL' || s === 'N' || s === 'NS') faces.push('N');
      if (s === 'ALL' || s === 'S' || s === 'NS') faces.push('S');
      if (s === 'ALL' || s === 'E' || s === 'EW') faces.push('E');
      if (s === 'ALL' || s === 'W' || s === 'EW') faces.push('W');
    }

    const recessD = 0.14;
    const ix0 = faces.includes('W') ? sx0 + recessD : sx0;
    const ix1 = faces.includes('E') ? sx1 - recessD : sx1;
    const iz0 = faces.includes('N') ? sz0 + recessD : sz0;
    const iz1 = faces.includes('S') ? sz1 - recessD : sz1;

    if (ix1 > ix0 + 0.08 && iz1 > iz0 + 0.08) {
      pushBox(matAcc, ix0, ix1, sy0, sy1, iz0, iz1, matCol, uvScale, 0.0, 0.96);
    } else {
      pushBox(matAcc, sx0, sx1, sy0, sy1, sz0, sz1, matCol, uvScale, 0.0, 0.96);
    }

    // Crisp horizontal string-course cornice at floor level
    pushBox(accs.buff, sx0 - 0.03, sx1 + 0.03, sy0, sy0 + 0.05, sz0 - 0.03, sz1 + 0.03, colors.buff, ornamentUv, 0.0, 1.03, true);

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
      const bayH = st.height - 0.10;
      const fX = face === 'E' ? sx1 : face === 'W' ? sx0 : (sx0 + sx1) * 0.5;
      const fZ = face === 'S' ? sz1 : face === 'N' ? sz0 : (sz0 + sz1) * 0.5;

      for (const endSign of [-1, 1]) {
        const uCenter = endSign * (span * 0.5 - cornerW * 0.5);
        const u0 = uCenter - cornerW * 0.5, u1 = uCenter + cornerW * 0.5;
        pushQuad(
          matAcc,
          [fX + tx * u1, sy0 + 0.05, fZ + tz * u1],
          [fX + tx * u0, sy0 + 0.05, fZ + tz * u0],
          [fX + tx * u0, sy1 - 0.05, fZ + tz * u0],
          [fX + tx * u1, sy1 - 0.05, fZ + tz * u1],
          matCol,
          1.01,
          uvScale,
        );
      }

      for (let b = 0; b < count; b++) {
        const u = -span * 0.5 + cornerW + bayW * (b + 0.5);
        pushV4RecessedArchBay(
          matAcc,
          accs.buff,
          accs.recess,
          [fX + tx * u, sy0 + 0.05, fZ + tz * u],
          tx,
          tz,
          nx,
          nz,
          bayW,
          bayH,
          recessD,
          Boolean(st.colonnade),
          matCol,
          colors.buff,
          colors.recess,
          uvScale,
          ornamentUv,
        );
      }
    }

    if (st.chhajja) {
      const eY = sy1 - 0.03;
      const proj = 0.15;
      const drop = 0.07;
      const ox0 = sx0 - proj, ox1 = sx1 + proj, oz0 = sz0 - proj, oz1 = sz1 + proj;
      const ey = eY - drop;
      const eaveAcc = st.material === 'ivory' ? accs.ivory : accs.buff;
      const eaveCol = st.material === 'ivory' ? colors.ivory : colors.buff;
      pushQuad(eaveAcc, [ox0, ey, oz1], [ox1, ey, oz1], [sx1, eY, sz1], [sx0, eY, sz1], eaveCol, 0.98, ornamentUv);
      pushQuad(eaveAcc, [ox1, ey, oz0], [ox0, ey, oz0], [sx0, eY, sz0], [sx1, eY, sz0], eaveCol, 0.94, ornamentUv);
      pushQuad(eaveAcc, [ox1, ey, oz1], [ox1, ey, oz0], [sx1, eY, sz0], [sx1, eY, sz1], eaveCol, 1.02, ornamentUv);
      pushQuad(eaveAcc, [ox0, ey, oz0], [ox0, ey, oz1], [sx0, eY, sz1], [sx0, eY, sz0], eaveCol, 0.92, ornamentUv);
      pushQuad(eaveAcc, [sx0, eY - 0.015, sz1], [sx1, eY - 0.015, sz1], [ox1, ey - 0.012, oz1], [ox0, ey - 0.012, oz1], eaveCol, 0.72, ornamentUv);
      pushQuad(eaveAcc, [sx1, eY - 0.015, sz0], [sx0, eY - 0.015, sz0], [ox0, ey - 0.012, oz0], [ox1, ey - 0.012, oz0], eaveCol, 0.70, ornamentUv);
      pushQuad(eaveAcc, [sx1, eY - 0.015, sz1], [sx1, eY - 0.015, sz0], [ox1, ey - 0.012, oz0], [ox1, ey - 0.012, oz1], eaveCol, 0.74, ornamentUv);
      pushQuad(eaveAcc, [sx0, eY - 0.015, sz0], [sx0, eY - 0.015, sz1], [ox0, ey - 0.012, oz1], [ox0, ey - 0.012, oz0], eaveCol, 0.68, ornamentUv);

      if (st.brackets) {
        const bStep = 0.36;
        const bY0 = eY - 0.13, bY1 = eY - 0.03;
        for (const face of faces) {
          const isNS = face === 'N' || face === 'S';
          const span = isNS ? (sx1 - sx0) : (sz1 - sz0);
          const bc = Math.max(2, Math.floor(span / bStep));
          for (let i = 0; i < bc; i++) {
            const p = (isNS ? sx0 : sz0) + ((i + 0.5) / bc) * span;
            if (face === 'E') pushBox(matAcc, sx1, sx1 + 0.07, bY0, bY1, p - 0.025, p + 0.025, matCol, ornamentUv, 0, 0.85, true);
            else if (face === 'W') pushBox(matAcc, sx0 - 0.07, sx0, bY0, bY1, p - 0.025, p + 0.025, matCol, ornamentUv, 0, 0.85, true);
            else if (face === 'S') pushBox(matAcc, p - 0.025, p + 0.025, bY0, bY1, sz1, sz1 + 0.07, matCol, ornamentUv, 0, 0.85, true);
            else pushBox(matAcc, p - 0.025, p + 0.025, bY0, bY1, sz0 - 0.07, sz0, matCol, ornamentUv, 0, 0.85, true);
          }
        }
      }
    }

    curY = sy1;
    topX0 = sx0; topX1 = sx1; topZ0 = sz0; topZ1 = sz1;
    topAcc = matAcc; topCol = matCol; topUv = uvScale;
  }

  if (wing.roofParapet === 'merlons') {
    const pThick = 0.085;
    const pH = 0.10;
    pushBox(topAcc, topX0, topX1, curY, curY + pH, topZ0, topZ0 + pThick, topCol, topUv, 0, 0.98);
    pushBox(topAcc, topX0, topX1, curY, curY + pH, topZ1 - pThick, topZ1, topCol, topUv, 0, 0.98);
    pushBox(topAcc, topX0, topX0 + pThick, curY, curY + pH, topZ0 + pThick, topZ1 - pThick, topCol, topUv, 0, 0.98);
    pushBox(topAcc, topX1 - pThick, topX1, curY, curY + pH, topZ0 + pThick, topZ1 - pThick, topCol, topUv, 0, 0.98);

    const addMerlonRow = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const count = Math.max(2, Math.floor(len / 0.24));
      const rotY = Math.atan2(nx, nz);
      const quat = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rotY);
      const scl = new T.Vector3(Math.min(0.17, (len / count) * 0.74), 0.17, 0.07);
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

  if (wing.id === 'pale_pavilion_south_1' || wing.id === 'pale_pavilion_south_2') {
    const cx = (topX0 + topX1) * 0.5;
    const cz = (topZ0 + topZ1) * 0.5;
    const rx = (topX1 - topX0) * 0.46;
    const yDrum = curY + 0.06;
    pushSmoothCylinderBand(accs.ivory, cx, cz, rx * 0.88, yDrum, rx * 0.84, yDrum + 0.07, 20, colors.ivory, ornamentUv, 1.02);
    pushAnnularRing(accs.ivory, cx, cz, 0, rx * 0.88, yDrum + 0.07, 20, true, colors.ivory, ornamentUv, 1.04);
    const domeSegs = 20;
    const yD0 = yDrum + 0.07;
    const rings: [number, number][] = [
      [0.84, yD0],
      [0.83, yD0 + 0.06],
      [0.74, yD0 + 0.12],
      [0.56, yD0 + 0.18],
      [0.34, yD0 + 0.23],
      [0.12, yD0 + 0.265],
    ];
    for (let r = 0; r < rings.length - 1; r++) {
      pushSmoothCylinderBand(accs.ivory, cx, cz, rx * rings[r][0], rings[r][1], rx * rings[r + 1][0], rings[r + 1][1], domeSegs, colors.ivory, ornamentUv, 1.04);
    }
    pushSmoothCylinderBand(accs.buff, cx, cz, 0.04, yD0 + 0.265, 0.008, yD0 + 0.37, 12, colors.buff, ornamentUv, 1.05);
  }
}

function pushV4RecessedArchBay(
  wallAcc: MeshAccumulator,
  buffAcc: MeshAccumulator,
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
  cBuff: T.Color,
  cRecess: T.Color,
  uvScale: number,
  ornamentUv: number,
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

  const dBack = depth - 0.018;
  pushQuad(recessAcc, P(openHW, sillH, -dBack), P(-openHW, sillH, -dBack), P(-openHW, apexY + 0.04, -dBack), P(openHW, apexY + 0.04, -dBack), cRecess, 0.72, uvScale);
  pushQuad(wallAcc, P(openHW, sillH, 0), P(-openHW, sillH, 0), P(-openHW, sillH, -depth), P(openHW, sillH, -depth), cWall, 0.96, uvScale);
  pushQuad(wallAcc, P(-openHW, sillH, 0), P(-openHW, sillH, -depth), P(-openHW, springY, -depth), P(-openHW, springY, 0), cWall, 0.80, uvScale);
  pushQuad(wallAcc, P(openHW, sillH, -depth), P(openHW, sillH, 0), P(openHW, springY, 0), P(openHW, springY, -depth), cWall, 0.80, uvScale);

  if (!isColonnade && openHW > 0.10) {
    const mw = 0.022;
    const md = -depth * 0.55;
    pushQuad(buffAcc, P(mw, sillH, md), P(-mw, sillH, md), P(-mw, apexY - 0.02, md), P(mw, apexY - 0.02, md), cBuff, 0.92, ornamentUv);
    // Decorative buff sandstone window surround sill & side pilasters
    const fw = 0.024;
    pushQuad(buffAcc, P(-openHW, sillH, 0.012), P(-openHW - fw, sillH, 0.012), P(-openHW - fw, apexY + 0.04, 0.012), P(-openHW, apexY + 0.04, 0.012), cBuff, 1.02, ornamentUv);
    pushQuad(buffAcc, P(openHW + fw, sillH, 0.012), P(openHW, sillH, 0.012), P(openHW, apexY + 0.04, 0.012), P(openHW + fw, apexY + 0.04, 0.012), cBuff, 1.02, ornamentUv);
  }

  pushQuad(wallAcc, P(hw, 0, 0), P(-hw, 0, 0), P(-hw, sillH, 0), P(hw, sillH, 0), cWall, 0.98, uvScale);
  pushQuad(wallAcc, P(-openHW, sillH, 0), P(-hw, sillH, 0), P(-hw, bayH, 0), P(-openHW, bayH, 0), cWall, 1.00, uvScale);
  pushQuad(wallAcc, P(hw, sillH, 0), P(openHW, sillH, 0), P(openHW, bayH, 0), P(hw, bayH, 0), cWall, 1.00, uvScale);

  const sillProj = 0.03;
  pushQuad(buffAcc, P(openHW + 0.035, sillH - 0.028, sillProj), P(-openHW - 0.035, sillH - 0.028, sillProj), P(-openHW - 0.035, sillH, sillProj), P(openHW + 0.035, sillH, sillProj), cBuff, 1.04, ornamentUv);
  pushQuad(buffAcc, P(openHW + 0.035, sillH, sillProj), P(-openHW - 0.035, sillH, sillProj), P(-openHW - 0.035, sillH, 0), P(openHW + 0.035, sillH, 0), cBuff, 1.06, ornamentUv);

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

/** Refined semi-octagonal projecting Rajput Jharokha with faceted bay, carved brackets & bangla canopy. */
export function createV4JharokhaGeometry(
  variant: 'octagonal' | 'wide',
  colorHex: string,
  recessHex: string,
  uvScale = 0.34,
): T.BufferGeometry {
  const acc = createAcc();
  const c = new T.Color(colorHex);
  const cRec = new T.Color(recessHex);
  const halfW = variant === 'wide' ? 0.28 : 0.20;
  const proj = variant === 'wide' ? 0.21 : 0.23;
  const bracketCount = variant === 'wide' ? 5 : 4;

  // Stepped carved stone corbel brackets
  for (let i = 0; i < bracketCount; i++) {
    const bx = -halfW * 0.78 + (halfW * 1.56 * i) / (bracketCount - 1);
    pushBox(acc, bx - 0.02, bx + 0.02, -0.14, -0.07, 0.0, proj * 0.56, c, uvScale, 0, 0.80, true);
    pushBox(acc, bx - 0.022, bx + 0.022, -0.07, 0.0, 0.0, proj * 0.92, c, uvScale, 0, 0.88, true);
  }

  // Moulded balcony sill & semi-octagonal faceted balustrade apron
  const facetX = halfW * 0.62;
  const facetZ = proj * 0.58;
  pushBox(acc, -halfW - 0.02, halfW + 0.02, 0.0, 0.036, 0.0, facetZ + 0.02, c, uvScale, 0, 0.98, true);
  pushBox(acc, -facetX - 0.02, facetX + 0.02, 0.0, 0.036, facetZ, proj + 0.02, c, uvScale, 0, 1.00, true);
  // Balustrade panels (front + angled facets)
  const bTop = 0.115;
  pushQuad(acc, [-facetX, 0.036, proj], [facetX, 0.036, proj], [facetX, bTop, proj], [-facetX, bTop, proj], c, 1.02, uvScale);
  pushQuad(acc, [-halfW, 0.036, facetZ], [-facetX, 0.036, proj], [-facetX, bTop, proj], [-halfW, bTop, facetZ], c, 0.96, uvScale);
  pushQuad(acc, [facetX, 0.036, proj], [halfW, 0.036, facetZ], [halfW, bTop, facetZ], [facetX, bTop, proj], c, 0.96, uvScale);

  // Recessed shadow chamber & colonnettes
  const wTop = 0.275;
  pushBox(acc, -facetX * 0.85, facetX * 0.85, bTop, wTop, 0.0, proj * 0.72, cRec, uvScale, 0, 0.70);
  for (const sx of [-1, 1]) {
    const fx = sx * facetX;
    const ox = sx * (halfW - 0.02);
    pushBox(acc, fx - 0.02, fx + 0.02, bTop, wTop, proj - 0.04, proj, c, uvScale, 0, 1.02);
    pushBox(acc, ox - 0.02, ox + 0.02, bTop, wTop, facetZ - 0.04, facetZ, c, uvScale, 0, 0.98);
  }
  if (variant === 'wide') {
    for (const mx of [-facetX * 0.34, facetX * 0.34]) {
      pushBox(acc, mx - 0.016, mx + 0.016, bTop, wTop, proj - 0.035, proj, c, uvScale, 0, 1.00);
    }
  }

  // Overhanging sloped eave canopy & curved crown
  const eProj = proj + 0.075;
  const eW = halfW + 0.065;
  pushQuad(acc, [-eW, wTop - 0.04, eProj], [eW, wTop - 0.04, eProj], [halfW, wTop + 0.035, 0], [-halfW, wTop + 0.035, 0], c, 1.04, uvScale);
  pushQuad(acc, [halfW, wTop + 0.035, 0], [eW, wTop - 0.04, eProj], [eW, wTop - 0.04, 0], [halfW, wTop + 0.035, 0], c, 0.96, uvScale);
  pushBox(acc, -halfW * 0.88, halfW * 0.88, wTop + 0.035, wTop + 0.085, 0.0, proj * 0.82, c, uvScale, 0.04, 1.05);

  return toBufferGeometry(acc, `junagarh-v4-jharokha-${variant}`);
}

/** Smooth 20-segment lotus-domed Chhatri pavilion geometry. */
export function createV4ChhatriGeometry(
  variant: 'octagonal' | 'square',
  colorHex: string,
  finialHex: string,
  uvScale = 0.34,
): T.BufferGeometry {
  const acc = createAcc();
  const c = new T.Color(colorHex);
  const cFin = new T.Color(finialHex);
  const r = variant === 'octagonal' ? 0.32 : 0.28;
  const pillars = variant === 'octagonal' ? 8 : 4;

  pushSmoothCylinderBand(acc, 0, 0, r * 1.12, 0.0, r * 1.06, 0.06, pillars, c, uvScale, 0.96);
  pushAnnularRing(acc, 0, 0, 0, r * 1.06, 0.06, pillars, true, c, uvScale, 1.02);

  const pH = 0.26;
  const rP = r * 0.84;
  for (let i = 0; i < pillars; i++) {
    const a = (i / pillars) * Math.PI * 2 + (variant === 'square' ? Math.PI * 0.25 : 0);
    const px = Math.cos(a) * rP, pz = Math.sin(a) * rP;
    pushBox(acc, px - 0.024, px + 0.024, 0.06, 0.06 + pH, pz - 0.024, pz + 0.024, c, uvScale, 0.002, 0.96);
    pushBox(acc, px - 0.036, px + 0.036, 0.06 + pH - 0.04, 0.06 + pH, pz - 0.036, pz + 0.036, c, uvScale, 0, 1.00, true);
  }

  const yE = 0.06 + pH;
  pushSmoothCylinderBand(acc, 0, 0, r * 1.30, yE - 0.05, r * 1.02, yE + 0.03, pillars, c, uvScale, 1.02);
  pushAnnularRing(acc, 0, 0, r * 0.72, r * 1.30, yE - 0.05, pillars, false, c, uvScale, 0.72);
  pushAnnularRing(acc, 0, 0, 0, r * 1.02, yE + 0.03, pillars, true, c, uvScale, 1.04);

  const dSegs = 20;
  const yD = yE + 0.03;
  const domeRings: [number, number][] = [
    [r * 0.88, yD],
    [r * 0.94, yD + 0.055],
    [r * 0.88, yD + 0.115],
    [r * 0.72, yD + 0.175],
    [r * 0.46, yD + 0.225],
    [r * 0.18, yD + 0.265],
    [r * 0.05, yD + 0.285],
  ];
  for (let k = 0; k < domeRings.length - 1; k++) {
    pushSmoothCylinderBand(acc, 0, 0, domeRings[k][0], domeRings[k][1], domeRings[k + 1][0], domeRings[k + 1][1], dSegs, c, uvScale, 1.04);
  }
  pushSmoothCylinderBand(acc, 0, 0, 0.032, yD + 0.285, 0.006, yD + 0.39, 12, cFin, uvScale, 1.08);
  return toBufferGeometry(acc, `junagarh-v4-chhatri-${variant}`);
}

/**
 * Reconstruct the complete Junagarh East Entrance Frontage matching References A, B, and C:
 * - Rectangular buff sandstone surround with carved pilasters, lintel, dentil cornice, rosette medallions & 6 tall merlons.
 * - Multi-ring pointed arch with true 3D radial wedge voussoir blocks & deep unobstructed vaulted passage.
 * - Perpendicular raised stone approach parapets & pair of monumental entrance lantern pillars.
 * - Continuous left & right foreground red sandstone enclosure walls with return corners & ivory panel trim.
 * - Ascending left rampart + lower stepped crenellated terrace wall.
 */
export function buildV4EastGatewayComplex(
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
    wood: T.Color;
    iron: T.Color;
  },
  merlonMatrices: T.Matrix4[],
  connectedMasonry = false,
): void {
  const zN = -6.08;
  const zS = -3.92;
  const zMid = -5.00;
  const xFront = 15.42;
  const xMidWall = 14.55;
  const xTunnelEnd = 13.05;
  const yBot = -0.35;
  const buffUv = 0.48;
  const ornamentUv = 0.34;
  const redUv = 0.56;

  const archOuterHW = 0.64;
  const archMidHW = 0.56;
  const archInnerHW = 0.48;
  const springOuterY = 0.64;
  const apexOuterY = 1.29;
  const springMidY = 0.62;
  const apexMidY = 1.22;
  const springInnerY = 0.59;
  const apexInnerY = 1.15;
  const frameTopY = 1.54;

  // 1. Flanking Buff Sandstone Gateway Piers & Moulded Plinths
  pushBox(accs.buff, xMidWall, xFront + 0.04, yBot, 0.15, zN - 0.03, zMid - archOuterHW, colors.buff, buffUv, 0.01, 0.96);
  pushBox(accs.buff, xMidWall, xFront + 0.04, yBot, 0.15, zMid + archOuterHW, zS + 0.03, colors.buff, buffUv, 0.01, 0.96);
  pushBox(accs.buff, xMidWall, xFront, 0.15, frameTopY, zN, zMid - archOuterHW, colors.buff, buffUv, 0.008, 1.00);
  pushBox(accs.buff, xMidWall, xFront, 0.15, frameTopY, zMid + archOuterHW, zS, colors.buff, buffUv, 0.008, 1.00);
  // Inner arch jamb walls extending back through tunnel
  pushBox(accs.buff, xTunnelEnd, xMidWall, yBot, frameTopY + 0.18, zN - 0.04, zMid - archInnerHW, colors.buff, buffUv, 0, 0.90);
  pushBox(accs.buff, xTunnelEnd, xMidWall, yBot, frameTopY + 0.18, zMid + archInnerHW, zS + 0.04, colors.buff, buffUv, 0, 0.90);

  // Mid-height impost & pier moldings
  pushBox(accs.buff, xMidWall, xFront + 0.045, 0.60, 0.66, zN - 0.02, zMid - archOuterHW + 0.01, colors.buff, ornamentUv, 0, 1.04, true);
  pushBox(accs.buff, xMidWall, xFront + 0.045, 0.60, 0.66, zMid + archOuterHW - 0.01, zS + 0.02, colors.buff, ornamentUv, 0, 1.04, true);

  // Rectangular carved framing pilasters + upper lintel enclosing the arch spandrel (Refs A & B)
  const zPilN0 = -5.82, zPilN1 = -5.70;
  const zPilS0 = -4.30, zPilS1 = -4.18;
  pushBox(accs.buff, xFront - 0.01, xFront + 0.038, 0.15, 1.44, zPilN0, zPilN1, colors.buff, ornamentUv, 0, 1.03, true);
  pushBox(accs.buff, xFront - 0.01, xFront + 0.038, 0.15, 1.44, zPilS0, zPilS1, colors.buff, ornamentUv, 0, 1.03, true);
  pushBox(accs.buff, xFront - 0.01, xFront + 0.042, 1.38, 1.46, zPilN0 - 0.02, zPilS1 + 0.02, colors.buff, ornamentUv, 0, 1.05, true);

  // Carved sandstone plaque frames on lower side piers (Refs A & B)
  for (const pz of [-5.90, -4.10]) {
    pushBox(accs.buff, xFront, xFront + 0.025, 0.34, 0.54, pz - 0.08, pz + 0.08, colors.buff, ornamentUv, 0, 1.04, true);
    pushQuad(
      accs.recess,
      [xFront + 0.027, 0.365, pz + 0.06],
      [xFront + 0.027, 0.365, pz - 0.06],
      [xFront + 0.027, 0.515, pz - 0.06],
      [xFront + 0.027, 0.515, pz + 0.06],
      colors.recess,
      0.86,
      ornamentUv,
    );
  }

  // Crown cornice + 11 dentil brackets + upper gateway parapet band (Refs A & B)
  pushBox(accs.buff, xMidWall - 0.04, xFront + 0.075, frameTopY, frameTopY + 0.075, zN - 0.05, zS + 0.05, colors.buff, ornamentUv, 0, 1.05, true);
  for (let i = 0; i < 11; i++) {
    const dz = zN + 0.09 + ((zS - zN - 0.18) * i) / 10;
    pushBox(accs.buff, xFront, xFront + 0.045, frameTopY - 0.055, frameTopY, dz - 0.024, dz + 0.024, colors.buff, ornamentUv, 0, 0.88, true);
  }
  pushBox(accs.buff, xTunnelEnd, xFront + 0.02, frameTopY + 0.075, frameTopY + 0.24, zN - 0.02, zS + 0.02, colors.buff, buffUv, 0.008, 1.01);
  // Subtle moulded string-course under merlons
  pushBox(accs.buff, xFront - 0.02, xFront + 0.045, frameTopY + 0.20, frameTopY + 0.24, zN - 0.03, zS + 0.03, colors.buff, ornamentUv, 0, 1.04, true);

  // 6 tall reference-matched sandstone merlons crowning the central gateway (Refs A & B)
  const gateMerlonTop = frameTopY + 0.24;
  for (let i = 0; i < 6; i++) {
    const mz = zN + 0.18 + ((zS - zN - 0.36) * i) / 5;
    pushV4Merlon(
      accs.buff,
      accs.recess,
      xFront - 0.04,
      gateMerlonTop,
      mz,
      1,
      0,
      0.24,
      0.30,
      0.13,
      colors.buff,
      colors.recess,
      ornamentUv,
      8,
    );
  }

  // 2. Multi-Ring Pointed Arch with True 3D Radial Wedge Voussoirs & Unobstructed Vaulted Passage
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

  const xRing1 = xFront - 0.085;
  const xRing2 = xFront - 0.17;
  const cVoussoirA = colors.buff.clone().multiplyScalar(1.03);
  const cVoussoirB = colors.buff.clone().multiplyScalar(0.95);

  for (const side of [-1, 1] as const) {
    const zOuterEdge = zMid + side * archOuterHW;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs;
      const [za, ya] = archCurve(archOuterHW, springOuterY, apexOuterY, side, t0);
      const [zb, yb] = archCurve(archOuterHW, springOuterY, apexOuterY, side, t1);
      const [mza, mya] = archCurve(archMidHW, springMidY, apexMidY, side, t0);
      const [mzb, myb] = archCurve(archMidHW, springMidY, apexMidY, side, t1);
      const [iza, iya] = archCurve(archInnerHW, springInnerY, apexInnerY, side, t0);
      const [izb, iyb] = archCurve(archInnerHW, springInnerY, apexInnerY, side, t1);

      // Spandrel masonry wall above outer arch up to frameTopY
      if (side < 0) {
        pushQuad(accs.buff, [xFront, ya, za], [xFront, frameTopY, zOuterEdge], [xFront, frameTopY, zMid], [xFront, yb, zb], colors.buff, 1.00, buffUv);
      } else {
        pushQuad(accs.buff, [xFront, frameTopY, zOuterEdge], [xFront, ya, za], [xFront, yb, zb], [xFront, frameTopY, zMid], colors.buff, 1.00, buffUv);
      }

      // True 3D radial wedge voussoir blocks along the outer arch ring!
      const vCol = i % 2 === 0 ? cVoussoirA : cVoussoirB;
      const vRad = 0.085;
      const rza = za + (za - zMid) * (vRad / archOuterHW);
      const rya = ya + (ya - springOuterY) * (vRad / Math.max(0.2, apexOuterY - springOuterY));
      const rzb = zb + (zb - zMid) * (vRad / archOuterHW);
      const ryb = yb + (yb - springOuterY) * (vRad / Math.max(0.2, apexOuterY - springOuterY));
      const xVFront = xFront + 0.024;
      if (side < 0) {
        pushQuad(accs.buff, [xVFront, ya, za], [xVFront, rya, rza], [xVFront, ryb, rzb], [xVFront, yb, zb], vCol, 1.03, ornamentUv);
        // Radial stone joint seam across outer voussoir block
        pushQuad(accs.recess, [xVFront + 0.003, ya, za], [xVFront + 0.003, rya, rza], [xVFront + 0.003, rya + 0.007, rza - 0.007], [xVFront + 0.003, ya + 0.007, za - 0.007], colors.recess, 0.72, ornamentUv);
        // Arch ring reveal depth xFront -> xRing1
        pushQuad(accs.buff, [xFront, ya, za], [xFront, yb, zb], [xRing1, yb, zb], [xRing1, ya, za], colors.buff, 0.84, ornamentUv);
        // Middle stepped arch ring (xRing1 -> xRing2)
        pushQuad(accs.buff, [xRing1, mya, mza], [xRing1, ya, za], [xRing1, yb, zb], [xRing1, myb, mzb], vCol, 0.96, ornamentUv);
        pushQuad(accs.buff, [xRing1, mya, mza], [xRing1, myb, mzb], [xRing2, myb, mzb], [xRing2, mya, mza], colors.buff, 0.80, ornamentUv);
        // Inner arch spandrel & deep vaulted tunnel ceiling (xRing2 -> xTunnelEnd)
        pushQuad(accs.buff, [xRing2, iya, iza], [xRing2, mya, mza], [xRing2, myb, mzb], [xRing2, iyb, izb], colors.buff, 0.90, ornamentUv);
        pushQuad(accs.recess, [xRing2, iya, iza], [xRing2, iyb, izb], [xTunnelEnd, iyb, izb], [xTunnelEnd, iya, iza], colors.recess, 0.76, redUv);
      } else {
        pushQuad(accs.buff, [xVFront, rya, rza], [xVFront, ya, za], [xVFront, yb, zb], [xVFront, ryb, rzb], vCol, 1.03, ornamentUv);
        pushQuad(accs.recess, [xVFront + 0.003, rya, rza], [xVFront + 0.003, ya, za], [xVFront + 0.003, ya + 0.007, za + 0.007], [xVFront + 0.003, rya + 0.007, rza + 0.007], colors.recess, 0.72, ornamentUv);
        pushQuad(accs.buff, [xFront, yb, zb], [xFront, ya, za], [xRing1, ya, za], [xRing1, yb, zb], colors.buff, 0.84, ornamentUv);
        pushQuad(accs.buff, [xRing1, ya, za], [xRing1, mya, mza], [xRing1, myb, mzb], [xRing1, yb, zb], vCol, 0.96, ornamentUv);
        pushQuad(accs.buff, [xRing1, myb, mzb], [xRing1, mya, mza], [xRing2, mya, mza], [xRing2, myb, mzb], colors.buff, 0.80, ornamentUv);
        pushQuad(accs.buff, [xRing2, mya, mza], [xRing2, iya, iza], [xRing2, iyb, izb], [xRing2, myb, mzb], colors.buff, 0.90, ornamentUv);
        pushQuad(accs.recess, [xRing2, iyb, izb], [xRing2, iya, iza], [xTunnelEnd, iya, iza], [xTunnelEnd, iyb, izb], colors.recess, 0.76, redUv);
      }
    }

    // Inner arch jamb reveals down to ground
    const zMidEdge = zMid + side * archMidHW;
    const zInEdge = zMid + side * archInnerHW;
    if (side < 0) {
      pushQuad(accs.buff, [xFront, yBot, zOuterEdge], [xRing1, yBot, zOuterEdge], [xRing1, springOuterY, zOuterEdge], [xFront, springOuterY, zOuterEdge], colors.buff, 0.85, ornamentUv);
      pushQuad(accs.buff, [xRing1, yBot, zOuterEdge], [xRing1, yBot, zMidEdge], [xRing1, springMidY, zMidEdge], [xRing1, springOuterY, zOuterEdge], colors.buff, 0.95, ornamentUv);
      pushQuad(accs.buff, [xRing1, yBot, zMidEdge], [xRing2, yBot, zMidEdge], [xRing2, springMidY, zMidEdge], [xRing1, springMidY, zMidEdge], colors.buff, 0.82, ornamentUv);
      pushQuad(accs.buff, [xRing2, yBot, zMidEdge], [xRing2, yBot, zInEdge], [xRing2, springInnerY, zInEdge], [xRing2, springMidY, zMidEdge], colors.buff, 0.90, ornamentUv);
      pushQuad(accs.recess, [xRing2, yBot, zInEdge], [xTunnelEnd, yBot, zInEdge], [xTunnelEnd, springInnerY, zInEdge], [xRing2, springInnerY, zInEdge], colors.recess, 0.78, redUv);
    } else {
      pushQuad(accs.buff, [xRing1, yBot, zOuterEdge], [xFront, yBot, zOuterEdge], [xFront, springOuterY, zOuterEdge], [xRing1, springOuterY, zOuterEdge], colors.buff, 0.85, ornamentUv);
      pushQuad(accs.buff, [xRing1, yBot, zMidEdge], [xRing1, yBot, zOuterEdge], [xRing1, springOuterY, zOuterEdge], [xRing1, springMidY, zMidEdge], colors.buff, 0.95, ornamentUv);
      pushQuad(accs.buff, [xRing2, yBot, zMidEdge], [xRing1, yBot, zMidEdge], [xRing1, springMidY, zMidEdge], [xRing2, springMidY, zMidEdge], colors.buff, 0.82, ornamentUv);
      pushQuad(accs.buff, [xRing2, yBot, zInEdge], [xRing2, yBot, zMidEdge], [xRing2, springMidY, zMidEdge], [xRing2, springInnerY, zInEdge], colors.buff, 0.90, ornamentUv);
      pushQuad(accs.recess, [xTunnelEnd, yBot, zInEdge], [xRing2, yBot, zInEdge], [xRing2, springInnerY, zInEdge], [xTunnelEnd, springInnerY, zInEdge], colors.recess, 0.78, redUv);
    }
  }

  // Carved circular rosette medallions in upper spandrels (Refs A & B)
  for (const rz of [zMid - 0.54, zMid + 0.54]) {
    const ry = 1.24;
    const rSegs = 16;
    const ro = 0.088, ri = 0.044;
    for (let k = 0; k < rSegs; k++) {
      const a0 = (k / rSegs) * Math.PI * 2;
      const a1 = ((k + 1) / rSegs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      pushQuad(
        accs.buff,
        [xFront + 0.024, ry + s0 * ro, rz + c0 * ro],
        [xFront + 0.024, ry + s1 * ro, rz + c1 * ro],
        [xFront + 0.024, ry + s1 * ri, rz + c1 * ri],
        [xFront + 0.024, ry + s0 * ri, rz + c0 * ri],
        colors.buff,
        1.05,
        ornamentUv,
      );
      pushTri(
        accs.buff,
        [xFront + 0.042, ry, rz],
        [xFront + 0.024, ry + s0 * ri, rz + c0 * ri],
        [xFront + 0.024, ry + s1 * ri, rz + c1 * ri],
        colors.buff,
        1.08,
        ornamentUv,
      );
    }
  }

  // Recessed hinged double-leaf timber doors folded cleanly open along inner jambs
  for (const side of [-1, 1] as const) {
    const zJamb = zMid + side * (archInnerHW - 0.015);
    const zTip = zJamb - side * 0.14;
    const xOuter = 14.84;
    const xInner = 14.34;
    pushBox(accs.wood, xInner, xOuter, 0.0, springInnerY + 0.16, Math.min(zJamb, zTip), Math.max(zJamb, zTip), colors.wood, 0.25, 0, 0.94, true);
    for (const iy of [0.14, 0.32, 0.50, 0.66]) {
      pushBox(accs.iron, xInner - 0.008, xOuter + 0.008, iy - 0.012, iy + 0.012, Math.min(zJamb, zTip) - 0.008, Math.max(zJamb, zTip) + 0.008, colors.iron, 0.25, 0, 1.0);
    }
  }

  // Flagpole rising cleanly behind the central gateway parapet (Refs A, B, C)
  pushSmoothCylinderBand(accs.iron, 14.10, zMid, 0.020, 1.60, 0.010, 3.45, 8, colors.iron, 0.4, 1.0);
  // Subtle saffron-ochre traditional pennant at flagpole crown
  pushQuad(
    accs.buff,
    [14.10, 3.12, zMid],
    [14.10, 3.18, zMid + 0.32],
    [14.10, 3.36, zMid + 0.26],
    [14.10, 3.42, zMid],
    colors.buff,
    1.08,
    0.4,
  );

  // Continuous paved stone gateway floor running straight from road into sunlit inner forecourt (flush with apron)
  pushBox(accs.paving, 11.55, 20.60, -0.25, 0.008, zMid - archInnerHW - 0.22, zMid + archInnerHW + 0.22, colors.paving, 1.15, 0, 1.0);

  // Higher red sandstone curtain wall directly above/behind gateway parapet (visible behind gate merlons in Ref A & B)
  pushBox(accs.red, xTunnelEnd + 0.15, xMidWall - 0.05, frameTopY, 1.84, zN - 0.25, zS + 0.25, colors.red, redUv, 0.01, 1.00);

  // 3. Ascending Left Rampart Wall & Lower Stepped Crenellated Terrace (Ref C)
  const rampBastion = V4_BASTIONS_37[8];
  // Sink the low ramp into the flanking drum at the narrow shaft radius.
  const rx0 = 15.46, rz0 = connectedMasonry ? rampBastion.z + rampBastion.radius * .69 : -0.60, ry0 = 0.94;
  const rx1 = 15.18, rz1 = 10.10, ry1 = 1.90;
  const rLen = Math.hypot(rx1 - rx0, rz1 - rz0);
  const rtx = (rx1 - rx0) / rLen, rtz = (rz1 - rz0) / rLen;
  const rnx = rtz, rnz = -rtx;
  const rThick = 0.24;
  const rTopThick = 0.17;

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

  pushQuad(accs.red, rBasePt(1, -0.35, rThick + 0.04), rBasePt(0, -0.35, rThick + 0.04), rBasePt(0, 0.14, rThick + 0.03), rBasePt(1, 0.14, rThick + 0.03), colors.plinth, 0.94, redUv);
  if (connectedMasonry) {
    pushQuad(accs.red, rBasePt(1, .14, rThick + .03), rBasePt(0, .14, rThick + .03),
      rBasePt(0, .14, rThick), rBasePt(1, .14, rThick), colors.plinth, 1.03, redUv);
  }
  pushQuad(accs.red, rBasePt(1, 0.14, rThick), rBasePt(0, 0.14, rThick), rPt(0, -0.14, rTopThick), rPt(1, -0.14, rTopThick), colors.red, 1.00, redUv);
  pushQuad(accs.red, rBasePt(0, -0.35, -rThick), rBasePt(1, -0.35, -rThick), rPt(1, 0.0, -rTopThick), rPt(0, 0.0, -rTopThick), colors.red, 0.88, redUv);
  pushQuad(accs.red, rPt(1, -0.14, rTopThick + 0.04), rPt(0, -0.14, rTopThick + 0.04), rPt(0, -0.08, rTopThick + 0.04), rPt(1, -0.08, rTopThick + 0.04), colors.red, 1.05, redUv);
  pushQuad(accs.red, rPt(1, -0.08, rTopThick), rPt(0, -0.08, rTopThick), rPt(0, 0.0, rTopThick), rPt(1, 0.0, rTopThick), colors.red, 1.00, redUv);
  pushQuad(accs.red, rPt(1, 0.0, rTopThick), rPt(0, 0.0, rTopThick), rPt(0, 0.0, -rTopThick), rPt(1, 0.0, -rTopThick), colors.red, 1.04, redUv);

  // Stone roadway ascending behind the rampart wall
  pushQuad(
    accs.paving,
    [rx0 - rnx * 0.17, 0.04, rz0],
    [rx1 - rnx * 0.17, 1.22, rz1],
    [rx1 - rnx * 1.10, 1.22, rz1],
    [rx0 - rnx * 1.10, 0.04, rz0],
    colors.paving,
    0.98,
    1.15,
  );

  // Embrasures & 24 tall merlons climbing the ascending rampart
  const embrasureCount = 20;
  for (let i = 0; i < embrasureCount; i++) {
    const t = (i + 0.5) / embrasureCount;
    pushQuad(
      accs.recess,
      rPt(t - 0.005, -0.34, rTopThick + 0.01),
      rPt(t + 0.005, -0.34, rTopThick + 0.01),
      rPt(t + 0.005, -0.16, rTopThick + 0.01),
      rPt(t - 0.005, -0.16, rTopThick + 0.01),
      colors.recess,
      0.78,
      0.42,
    );
  }
  const rampMerlons = 26;
  const rQuat = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.atan2(rnx, rnz));
  const rScl = new T.Vector3(0.22, 0.28, 0.11);
  const rPos = new T.Vector3();
  const rMat = new T.Matrix4();
  for (let i = 0; i < rampMerlons; i++) {
    const t = (i + 0.5) / rampMerlons;
    const [mx, my, mz] = rPt(t, 0.0, rTopThick - 0.055);
    rPos.set(mx, my, mz);
    rMat.compose(rPos, rQuat, rScl);
    merlonMatrices.push(rMat.clone());
  }

  // Lower stepped outer crenellated terrace wall along foot of ascending ramp (visible in Ref C)
  const lrX = 16.08;
  pushBox(accs.red, lrX - 0.14, lrX + 0.14, -0.25, 0.72, -0.60, 4.90, colors.red, redUv, 0.02, 0.98);
  pushBox(accs.red, lrX - 0.16, lrX + 0.16, 0.72, 0.77, -0.62, 4.92, colors.red, redUv, 0, 1.04, true);
  for (let i = 0; i < 14; i++) {
    const mz = -0.35 + (5.00 * (i + 0.5)) / 14;
    pushV4Merlon(accs.red, accs.recess, lrX + 0.06, 0.77, mz, 1, 0, 0.19, 0.24, 0.095, colors.red, colors.recess, 0.42, 6);
  }

  // 4. Perpendicular Raised Stone Approach Boundary Parapets & Monumental Entrance Lantern Pillars (Refs A, B, C)
  const fgX = 17.85;
  const buildApproachParapet = (z0: number, z1: number, isSouth: boolean) => {
    // Low stone curb edge along approach road
    const zCurb0 = isSouth ? z0 - 0.12 : z1;
    const zCurb1 = isSouth ? z0 : z1 + 0.12;
    pushBox(accs.buff, xFront, fgX + 0.12, -0.15, 0.10, zCurb0, zCurb1, colors.buff, ornamentUv, 0, 0.96);
    // Main raised sandstone approach wall running from gateway pier (xFront) to lantern pillar (fgX)
    pushBox(accs.buff, xFront, fgX, -0.20, 0.56, z0, z1, colors.buff, buffUv, 0.01, 1.00);
    // Sloped stone coping cap
    pushBox(accs.buff, xFront - 0.02, fgX + 0.02, 0.56, 0.63, z0 - 0.03, z1 + 0.03, colors.buff, ornamentUv, 0.02, 1.04, true);
    // Recessed carved architectural panel bays along both sides of the approach parapet
    const zFace = isSouth ? z0 - 0.005 : z1 + 0.005;
    for (let b = 0; b < 4; b++) {
      const bx0 = xFront + 0.18 + b * 0.52;
      const bx1 = bx0 + 0.40;
      pushQuad(
        accs.recess,
        isSouth ? [bx1, 0.18, zFace] : [bx0, 0.18, zFace],
        isSouth ? [bx0, 0.18, zFace] : [bx1, 0.18, zFace],
        isSouth ? [bx0, 0.48, zFace] : [bx1, 0.48, zFace],
        isSouth ? [bx1, 0.48, zFace] : [bx0, 0.48, zFace],
        colors.recess,
        0.86,
        ornamentUv,
      );
    }
  };
  buildApproachParapet(-6.04, -5.74, false); // Right approach boundary wall
  buildApproachParapet(-4.26, -3.96, true);  // Left approach boundary wall

  // Monumental pair of entrance lantern pillars + outer foreground street lantern piers
  const buildLanternPillar = (lx: number, lz: number, isHeroGateLantern: boolean) => {
    const pw = isHeroGateLantern ? 0.18 : 0.14;
    const hBase = isHeroGateLantern ? 0.64 : 0.54;
    const hShaft = isHeroGateLantern ? 0.34 : 0.24;
    const hEave = hBase + hShaft;
    const hLantern = isHeroGateLantern ? 0.20 : 0.16;

    // Stepped stone pedestal base
    pushBox(accs.buff, lx - pw - 0.04, lx + pw + 0.04, -0.20, 0.16, lz - pw - 0.04, lz + pw + 0.04, colors.buff, ornamentUv, 0.01, 0.96);
    pushBox(accs.buff, lx - pw, lx + pw, 0.16, hBase, lz - pw, lz + pw, colors.buff, ornamentUv, 0.01, 1.00);
    pushBox(accs.buff, lx - pw - 0.03, lx + pw + 0.03, hBase, hBase + 0.05, lz - pw - 0.03, lz + pw + 0.03, colors.buff, ornamentUv, 0, 1.04, true);

    // Tapered carved sandstone shaft
    pushSmoothCylinderBand(accs.buff, lx, lz, pw * 0.72, hBase + 0.05, pw * 0.54, hEave, 8, colors.buff, ornamentUv, 1.00);
    // Projecting bracketed lantern shelf
    const sw = pw + 0.04;
    pushBox(accs.buff, lx - sw, lx + sw, hEave, hEave + 0.045, lz - sw, lz + sw, colors.buff, ornamentUv, 0, 1.04, true);

    // Lantern housing: dark screened core + 4 corner sandstone colonnettes
    const ly0 = hEave + 0.045;
    const ly1 = ly0 + hLantern;
    const coreW = pw * 0.68;
    pushBox(accs.recess, lx - coreW, lx + coreW, ly0, ly1, lz - coreW, lz + coreW, colors.recess, 0.3, 0, 0.55);
    const lp = pw * 0.84;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        pushBox(accs.buff, lx + sx * lp - 0.018, lx + sx * lp + 0.018, ly0, ly1, lz + sz * lp - 0.018, lz + sz * lp + 0.018, colors.buff, ornamentUv, 0, 1.02);
      }
    }
    // Overhanging lantern chhajja eave + domed cap
    pushBox(accs.buff, lx - sw - 0.03, lx + sw + 0.03, ly1, ly1 + 0.038, lz - sw - 0.03, lz + sw + 0.03, colors.buff, ornamentUv, 0.025, 1.04, true);
    pushSmoothCylinderBand(accs.buff, lx, lz, pw * 0.76, ly1 + 0.038, 0.012, ly1 + 0.145, 12, colors.buff, ornamentUv, 1.05);
  };

  // Hero pair framing the entrance approach (Refs A, B, C)
  buildLanternPillar(fgX, -5.89, true);
  buildLanternPillar(fgX, -4.11, true);
  // Secondary street-wall lantern piers matching Reference C
  buildLanternPillar(fgX, -10.80, false);
  buildLanternPillar(fgX, 0.80, false);
  buildLanternPillar(fgX, 6.80, false);

  // 5. Continuous Foreground Red Sandstone Enclosure Wall with Return Corners & Thin Ivory Panel Trim
  const buildForegroundWallRun = (za: number, zb: number, returnToX: number, returnAtStart: boolean) => {
    pushBox(accs.red, fgX - 0.12, fgX + 0.12, -0.22, 0.42, za, zb, colors.plinth, redUv, 0.01, 0.98);
    pushBox(accs.red, fgX - 0.15, fgX + 0.15, 0.42, 0.47, za - 0.02, zb + 0.02, colors.red, redUv, 0.01, 1.04, true);

    // Return wall connecting back toward the defensive perimeter so no wall ever terminates in mid-air
    const rz = returnAtStart ? za : zb;
    pushBox(accs.red, returnToX, fgX + 0.12, -0.22, 0.42, rz - 0.12, rz + 0.12, colors.plinth, redUv, 0.01, 0.96);
    pushBox(accs.red, returnToX - 0.02, fgX + 0.15, 0.42, 0.47, rz - 0.15, rz + 0.15, colors.red, redUv, 0.01, 1.03, true);
    // Corner stone pier
    pushBox(accs.buff, fgX - 0.16, fgX + 0.16, -0.22, 0.56, rz - 0.16, rz + 0.16, colors.buff, ornamentUv, 0.01, 1.02);

    // Thin ivory decorative inset panel borders (Refs A, B, C)
    const baySpan = zb - za;
    const bays = Math.max(2, Math.round(baySpan / 3.2));
    for (let b = 0; b < bays; b++) {
      const b0 = za + 0.30 + ((baySpan - 0.60) * b) / bays;
      const b1 = za + 0.30 + ((baySpan - 0.60) * (b + 1)) / bays - 0.24;
      if (b1 - b0 < 0.7) continue;
      const px = fgX + 0.122;
      const py0 = 0.10, py1 = 0.35, lt = 0.018;
      pushQuad(accs.ivory, [px, py1 - lt, b1], [px, py1 - lt, b0], [px, py1, b0], [px, py1, b1], colors.ivory, 0.98, 0.36);
      pushQuad(accs.ivory, [px, py0, b1], [px, py0, b0], [px, py0 + lt, b0], [px, py0 + lt, b1], colors.ivory, 0.98, 0.36);
      pushQuad(accs.ivory, [px, py0, b0 + lt], [px, py0, b0], [px, py1, b0], [px, py1, b0 + lt], colors.ivory, 0.98, 0.36);
      pushQuad(accs.ivory, [px, py0, b1], [px, py0, b1 - lt], [px, py1, b1 - lt], [px, py1, b1], colors.ivory, 0.98, 0.36);
    }
  };

  // Right foreground wall (-14.10 to -6.04) & Left foreground wall (-3.96 to +13.10) connected cleanly to perimeter
  buildForegroundWallRun(-14.10, -6.04, 14.55, true);
  buildForegroundWallRun(-3.96, 13.10, 13.14, false);
}
