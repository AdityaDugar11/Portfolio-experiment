import { Color } from 'three';
import {
  pushBox, pushQuad, pushSmoothCylinderBand, pushTri, type MeshAccumulator,
} from '../code-first-phase-05-2/junagarh/junagarh-realism-parts';
import { pushV4Merlon } from '../code-first-phase-05-2/junagarh/junagarh-v4-parts';

export const gate = {
  centre: -5, front: 15.42, back: 14.53, spring: .367, apex: .690, halfWidth: .246, floor: .014,
};

type Accumulators = Record<'ivory' | 'red' | 'recess' | 'paving' | 'wood' | 'iron', MeshAccumulator>;
type Point = [number, number, number];
type Profile = [number, number];
const stone = new Color('#d0b397');
const band = new Color('#c2a286');
const shade = new Color('#ad886d');
const bronze = new Color('#baa98a');
const darkWood = new Color('#d7c4b2');
const sandstone = new Color('#f7ece6');
const brickUv = .43;

function face(acc: MeshAccumulator, x: number, y0: number, y1: number, z0: number, z1: number,
  color: Color, lighting = 1) {
  pushQuad(acc, [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], color, lighting, brickUv);
}

function arch(width: number, spring: number, apex: number): Profile[] {
  const { centre } = gate;
  const offset = width * .48;
  const angle = Math.acos(offset / (width + offset));
  const quarter: Profile[] = Array.from({ length: 14 }, (_, i) => {
    const theta = i / 13 * angle;
    return [(width + offset) * Math.cos(theta) - offset, spring + (apex - spring) * Math.sin(theta) / Math.sin(angle)];
  });
  return [
    [centre - width, -.16],
    ...quarter.map(([z, y]): Profile => [centre - z, y]),
    ...quarter.slice(0, -1).reverse().map(([z, y]): Profile => [centre + z, y]),
    [centre + width, -.16],
  ];
}

const project = (x: number, [z, y]: Profile): Point => [x, y, z];

function roundel(acc: MeshAccumulator, x: number, y: number, z: number) {
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n, b = (i + 1) * Math.PI * 2 / n;
    const p = (r: number, direction: number, depth = 0): Point =>
      [x + depth, y + Math.cos(direction) * r, z + Math.sin(direction) * r];
    pushQuad(acc, p(.029, a), p(.029, b), p(.021, b, .002), p(.021, a, .002), band, 1.02, brickUv);
    pushQuad(acc, p(.017, a, .002), p(.017, b, .002), p(.010, b, .004), p(.010, a, .004), stone, 1.03, brickUv);
    pushTri(acc, p(.010, a, .004), p(.010, b, .004), [x + .005, y, z], band, .94, brickUv);
  }
}

export function buildStreetGate(acc: Accumulators) {
  const { centre, front, back, spring, apex, halfWidth, floor } = gate;
  const edge = .80, wallTop = 1.14;
  const opening = arch(halfWidth, spring, apex);
  const openingOuter = arch(.293, spring + .012, apex + .052);
  const outerBand = arch(.334, spring + .019, apex + .091);

  for (const side of [-1, 1]) {
    const z0 = centre + (side < 0 ? -edge : .334), z1 = centre + (side < 0 ? -.334 : edge);
    pushBox(acc.ivory, back, front, -.16, wallTop, z0, z1, stone, brickUv);
    const shoulderInner = centre + side * .79, shoulderOuter = centre + side * 1.222;
    const lo = Math.min(shoulderInner, shoulderOuter), hi = Math.max(shoulderInner, shoulderOuter);
    const toe = 15.364, head = 15.276, rear = 14.70, base = -.28, top = 1.21;
    pushQuad(acc.red, [toe, base, hi], [toe, base, lo], [head, top, lo], [head, top, hi], sandstone, 1.00, .56);
    pushQuad(acc.red, [rear, base, lo], [rear, base, hi], [rear, top, hi], [rear, top, lo], sandstone, .88, .56);
    pushQuad(acc.red, [rear, top, hi], [head, top, hi], [head, top, lo], [rear, top, lo], sandstone, 1.03, .56);
    pushQuad(acc.red, [rear, base, hi], [toe, base, hi], [head, top, hi], [rear, top, hi], sandstone, .95, .56);
    pushQuad(acc.red, [toe, base, lo], [rear, base, lo], [rear, top, lo], [head, top, lo], sandstone, .95, .56);
    // Flush course breaks on dressed ashlar. No deep mortar trenches around the opening.
    for (let row = 1; row < 12; row++) {
      const y = row * .086 + .008;
      face(acc.ivory, front + .0008, y, y + .002, z0 + .006, z1 - .006, shade, .86);
      const middle = z0 + (z1 - z0) * (row % 2 ? .42 : .63);
      face(acc.ivory, front + .0008, y - .083, y, middle, middle + .002, shade, .87);
    }
    const jamb = centre + side * .354;
    pushBox(acc.ivory, front - .012, front + .009, -.03, .897, jamb - .015, jamb + .015, band, brickUv);
    pushBox(acc.ivory, front - .012, front + .032, .026, .075, jamb - .034, jamb + .034, band, brickUv);
    pushBox(acc.ivory, front - .01, front + .019, spring - .014, spring + .005,
      centre + (side < 0 ? -.419 : .287), centre + (side < 0 ? -.287 : .419), band, brickUv);
    roundel(acc.ivory, front + .008, .733, centre + side * .281);
    const plaque = centre + side * .455;
    const x = front + .0016;
    face(acc.ivory, x, .191, .292, plaque - .045, plaque + .045, band, .91);
    pushTri(acc.ivory, [x, .154, plaque], [x, .191, plaque - .045],
      [x, .191, plaque + .045], band, .91, brickUv);
  }

  for (let i = 0; i < opening.length - 1; i++) {
    const a = opening[i], b = opening[i + 1];
    const c = openingOuter[i], d = openingOuter[i + 1];
    const e = outerBand[i], f = outerBand[i + 1];
    const recessX = front - .050, mouldX = front + .012;
    const tone = i % 5 === 2 ? shade : band;
    // The grooves follow the intrados and the cut voussoirs share clean edges.
    pushQuad(acc.ivory, project(mouldX, d), project(mouldX, c), project(mouldX, e), project(mouldX, f), band, 1.00, brickUv);
    pushQuad(acc.ivory, project(recessX, b), project(recessX, a), project(mouldX, c), project(mouldX, d), tone, .94, brickUv);
    pushQuad(acc.ivory, project(recessX, a), project(recessX, b), project(back, b), project(back, a), band, .91, brickUv);
    pushQuad(acc.ivory, project(front, e), project(front, f), project(mouldX, f), project(mouldX, e),
      band, .94, brickUv);
    if (i === 0 || i === opening.length - 2) continue;

    pushQuad(acc.ivory, project(front, f), project(front, e), [front, wallTop, e[0]], [front, wallTop, f[0]],
      stone, .99, brickUv);
    pushQuad(acc.ivory, project(back, a), project(back, b), [back, wallTop, b[0]], [back, wallTop, a[0]],
      stone, .92, brickUv);
    // Bridge the narrower rear arch to the spring-level side blocks.
    if (i === 1 || i === opening.length - 3) {
      const z = i === 1 ? centre - .334 : centre + .334;
      const p = i === 1 ? a : b;
      const left = Math.min(z, p[0]), right = Math.max(z, p[0]);
      pushBox(acc.ivory, back, recessX, -.16, p[1], left, right, band, brickUv);
      pushQuad(acc.ivory, [back, p[1], left], [back, p[1], right], [back, wallTop, right],
        [back, wallTop, left], stone, .91, brickUv);
    }
    const fraction = .065;
    const lerp = (p: Profile, q: Profile): Profile => [p[0] + (q[0] - p[0]) * fraction, p[1] + (q[1] - p[1]) * fraction];
    pushQuad(acc.ivory, project(mouldX + .0008, lerp(c, d)), project(mouldX + .0008, c),
      project(mouldX + .0008, e), project(mouldX + .0008, lerp(e, f)), shade, .87, brickUv);
  }

  // Keep the merlons below the adjoining bastions. Crown recesses and string courses stay shallow.
  pushBox(acc.ivory, back + .008, front - .008, .95, wallTop, centre - .334, centre + .334, stone, brickUv);
  pushBox(acc.ivory, front - .014, front + .02, .89, .908, centre - .54, centre + .54, band, brickUv);
  pushBox(acc.ivory, front - .03, front + .045, 1.029, 1.063, centre - edge - .025, centre + edge + .025, band, brickUv);
  pushBox(acc.ivory, front - .038, front + .027, 1.014, 1.031, centre - edge - .018, centre + edge + .018, stone, brickUv);
  for (let i = 0; i < 12; i++) {
    const z = centre - .74 + i * .1315;
    pushV4Merlon(acc.ivory, null, front - .051, wallTop, z, 1, 0, .115, .226, .147, stone, shade, brickUv, 8);
    for (const [dy, dz] of [[-.015, 0], [.015, 0], [0, -.014], [0, .014]]) {
      face(acc.ivory, front + .024, wallTop + .16 + dy - .008, wallTop + .16 + dy + .008,
        z + dz - .007, z + dz + .007, shade, .57);
    }
  }

  // Static open leaves are kept at a distinct jamb seat clear of the passage axis.
  for (const side of [-1, 1]) {
    const stop = centre + side * .235;
    const inner = centre + side * .202;
    const low = Math.min(stop, inner), high = Math.max(stop, inner);
    pushBox(acc.wood, 14.66, 14.904, floor, .421, low, high, darkWood, .30, 0, .88);
    for (let row = 1; row < 5; row++) {
      const y = .072 * row + .034;
      pushBox(acc.iron, 14.675, 14.90, y - .006, y + .006, low - .003, high + .003, bronze, .20, 0, .80);
      for (let col = 0; col < 4; col++) {
        const x = 14.70 + col * .051;
        const z = centre + side * .199;
        pushBox(acc.iron, x - .005, x + .005, y - .005, y + .005, z - .005, z + .005, bronze, .20, 0, .96);
      }
    }
  }
  pushBox(acc.paving, front - .14, front + .096, -.03, floor, centre - .264, centre + .264, stone, .34);

  for (const side of [-1, 1]) {
    const outer = centre + side * .657, inner = centre + side * .386;
    const z0 = Math.min(outer, inner), z1 = Math.max(outer, inner);
    const postX = 17.85, postZ = centre + side * .60;
    pushBox(acc.ivory, front + .012, postX, -.10, .094, z0, z1, band, .45, 0, .97);
    pushBox(acc.ivory, front + .01, postX + .018, .093, .120, z0 - .013, z1 + .013, stone, .37, .007);
    const insideZ = inner - side * .001;
    const along = (x: number, y: number): Point => [x, y, insideZ];
    for (let bay = 0; bay < 6; bay++) {
      const left = front + .095 + bay * .36, right = left + .285, mid = (left + right) / 2;
      const leftBottom = along(left, .022), rightBottom = along(right, .022);
      const leftTop = along(left, .067), rightTop = along(right, .067), peak = along(mid, .083);
      if (side < 0) {
        pushQuad(acc.ivory, leftBottom, rightBottom, rightTop, leftTop, band, .88, brickUv);
        pushTri(acc.ivory, leftTop, rightTop, peak, band, .89, brickUv);
      } else {
        pushQuad(acc.ivory, rightBottom, leftBottom, leftTop, rightTop, band, .88, brickUv);
        pushTri(acc.ivory, rightTop, leftTop, peak, band, .89, brickUv);
      }
    }
    pushBox(acc.ivory, front + .01, postX + .046, -.07, .035,
      z0 - (side > 0 ? .073 : 0), z1 + (side < 0 ? .073 : 0), stone, .36, .008);
    pushBox(acc.ivory, postX - .13, postX + .106, -.115, .154, postZ - .101, postZ + .101, band, .36, .008);
    pushSmoothCylinderBand(acc.ivory, postX, postZ, .047, .152, .030, .397, 12, stone, .32);
    pushBox(acc.ivory, postX - .063, postX + .063, .392, .426, postZ - .063, postZ + .063, band, .33, 0, 1.02, true);
    pushBox(acc.recess, postX - .042, postX + .042, .425, .530, postZ - .042, postZ + .042, shade, .25, 0, .62);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const x = postX + sx * .043, z = postZ + sz * .043;
        pushBox(acc.ivory, x - .008, x + .008, .426, .532, z - .008, z + .008, band, .28);
      }
    }
    pushBox(acc.ivory, postX - .068, postX + .068, .530, .550, postZ - .068, postZ + .068, stone, .28, .006, 1.02, true);
    pushSmoothCylinderBand(acc.ivory, postX, postZ, .044, .55, .007, .583, 12, band, .27);
  }
  pushSmoothCylinderBand(acc.iron, 14.10, centre, .009, 1.12, .006, 2.72, 8, bronze, .44);
}
