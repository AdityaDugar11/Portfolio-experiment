import * as T from 'three';
import { exteriorPoint } from './cameras';
import { rectangle, slab, strip } from './geometry';
import type { Arch, Point } from './geometry';
import { masonry } from './masonry';
import type { Palette } from './materials';

export function buildExterior(palette: Palette) {
  const group = new T.Group();
  const m = masonry(group, palette, 181);
  const { add, ashlar, box, merlon, opening, profile, ring, rosette, teeth, turn } = m;
  const openingArch: Arch = { half: 2.39, spring: 3.77, rise: 3.05, point: 1.02 };
  const frameArch: Arch = { half: 3.55, spring: 3.77, rise: 4.05, point: 1.32 };
  const gateLeft = -5.42, gateRight = 5.44, gateTop = 9.5;
  opening('mortar', openingArch, gateLeft, gateRight, gateTop, -3.5, .06);
  ashlar('dressed', gateLeft, gateRight, .07, 9.45, .11, .48, 1.05, frameArch);
  opening('dressed', frameArch, -3.93, 3.93, 8.4, -.31, .145);
  ring('detailRed', { ...openingArch, half: 2.97, rise: 3.44 }, frameArch, .25, .21, 19);
  ring('dressed', openingArch, { ...openingArch, half: 2.93, rise: 3.43 }, .095, .64, 19);
  for (const sign of [-1, 1]) {
    rosette('dressed', sign * 2.77, 7.91, .18, .29);
    box('dressed', sign * 4.46, 4.06, .33, 1.7, .14, .45);
    box('rampartDark', sign * 2.9, .35, .3, .8, .38, .51);
    box('rampartDark', sign * 2.6, 1.97, .09, .44, .2, .15);
    // Visible folded door edge on the right and timber in the rear reveal.
    box('wood', sign * 2.31, 2.18, -1.65, .16, 4.35, 2.5);
    for (let j = 0; j < 22; j++) {
      box('iron', sign * 2.2, .31 + j * .19, -1.2, .1, .045, 1.58, .002);
    }
  }
  box('dressed', 0, 8.67, .27, 8.1, .14, .36);
  box('rampartDark', 0, gateTop, .23, 11.05, .18, .58);
  teeth('dressed', -5.53, 5.53, gateTop + .06, .53, .15, .12);
  for (let i = 0; i < 7; i++) merlon('dressed', 1.41, 1.95, .3, -4.64 + i * 1.55, gateTop + .16, true);

  // The long ramp rises along the outside of the curtain. The rounded bastions sit at grade breaks.
  const [wallStart, wallEnd] = [exteriorPoint(17, 460)[0], gateLeft];
  const upper: Point[] = [[wallStart, 4.7], ...[[111, 439], [208, 411], [302, 381], [387, 351], [455, 344]]
    .map(([u, v]) => exteriorPoint(u, v, 1.7)), [wallEnd, 10.0]];
  profile('rampart', [[wallStart, -6.5], [wallEnd, -6.5], ...[...upper].reverse()], -5.6, 1.7, .03);
  const parapet: Point[] = [[wallStart + 1, 2.4], ...[[117, 446], [208, 417], [302, 388], [387, 359], [455, 351]]
    .map(([u, v]) => exteriorPoint(u, v, 3.35)), [wallEnd - 5.15, 8.92]];
  profile('rampart', [[wallStart + 1, -6.5], [wallEnd - 5.15, -6.5], ...[...parapet].reverse()], 1.55, 3.35, .025);
  for (let segment = 1; segment < parapet.length; segment++) {
    const [a, y] = parapet[segment - 1], [b, h] = parapet[segment];
    const count = Math.ceil((b - a) / 1.51);
    for (let j = 0; j < count; j++) {
      const t = (j + .5) / count;
      merlon('rampart', (b - a) / count * .91, 1.08, 3.45, T.MathUtils.lerp(a, b, t), T.MathUtils.lerp(y, h, t), j % 2 === 0);
    }
  }
  add('dressed', strip(parapet, .19, 3.35, 3.54, .008), .95);
  const bastions = [
    { x: -13.2, z: .87, r: 5.65, y: 9.67, bottom: -6.5, first: -.88, span: 2.55, count: 10 },
    { x: 20, z: 1.18, r: 7.9, y: 9.48, bottom: -7.2, first: -1.48, span: 3.63, count: 18 },
    { x: 33.9, z: -14.2, r: 7.1, y: 10.05, bottom: -7.2, first: -1, span: 2.8, count: 16 },
  ];
  for (const { x, z, r, y, bottom, first, span, count } of bastions) {
    turn('rampart', x, z, [[r + .46, bottom], [r + .40, y - 6.6], [r, y - .12], [r + .14, y], [r - .52, y], [r - .52, y - .34]]);
    for (let i = 0; i < count; i++) {
      const a = first + span * (i + .5) / count;
      merlon('rampart', r * span / count * .96, 1.47 + (i % 3) * .05,
        z + Math.cos(a) * r, x + Math.sin(a) * r, y, i % 4 !== 0, a);
    }
  }
  box('rampart', 8.2, 2.65, -1.6, 5.8, 13.75, 3.65);
  ashlar('dressed', 5.43, 11.02, .05, 8.84, .255, .56, 1.13);
  box('dressed', 8.16, 8.88, .23, 5.47, .14, .36, .013, .94);
  for (let i = 0; i < 4; i++) merlon('dressed', 1.23, 1.62, .35, 6.02 + i * 1.46, 8.84, true);
  ashlar('dressed', -9.18, -5.44, .03, 8.85, .296, .54, 1.08);
  for (let i = 0; i < 2; i++) merlon('dressed', 1.43, 1.72, .36, -7.85 + i * 1.53, 8.86, true);
  box('rampartDark', 27.5, 2.1, -4.65, 14.2, 13.25, 6.2);
  for (let i = 0; i < 11; i++) {
    const x = 22 + i * 1.27;
    const z = -2.72 - i * .43;
    merlon('rampart', 1.1, 1.28, z, x, 8.8, i % 2 === 0, .34);
  }

  // Structural plinths connect the observed galleries to the high ground behind the curtain.
  for (const [u1, u2, z, height, tint] of [[39,215,-10.8,14.5,.91], [199,403,-11.0,13.4,.95],
    [439,650,-12.2,14.4,.88], [643,931,-15.9,15.1,.91]]) {
    const [left] = exteriorPoint(u1, 385, z), [right] = exteriorPoint(u2, 385, z);
    box('rampart', (left + right) / 2, (height - 1) / 2, z - 5.05, right - left, height + 1, 10.1, .023, tint);
    box('dressed', (left + right) / 2, height - .65, z, right - left, .17, .39, .02, tint);
  }
  // The palace skyline was traced as separate overlapping ranges. Each opening row is a separate photo pick.
  function range(label: { pixels: [number, number, number, number]; z: number; depth: number; bays: number[]; lower?: number[]; shade: number; balcony?: number[]; square?: boolean }) {
    const { pixels: [u1, u2, v, base], z, depth, bays, lower, shade, balcony = [], square = false } = label;
    const [a, top] = exteriorPoint(u1, v, z), [b] = exteriorPoint(u2, v, z);
    const [, bottom] = exteriorPoint((u1 + u2) / 2, base, z);
    const h = top - bottom;
    if (a >= b || h <= 0) throw new Error('Invalid reference range');
    const row = (centers: number[], y: number, height: number, shelves: boolean) =>
      centers.map((u, i) => {
        const [x] = exteriorPoint(u, base, z);
        const near = Math.min(x - a, b - x);
        const w = Math.min(near * 1.45, (b - a) / (centers.length + 2) * (i % 3 === 1 ? .69 : .48));
        return { u, x, y, height, w, shelves };
      }).filter(({ w }) => w > .24);
    const openings = [...row(bays, bottom + h * .42, h * .35, true),
      ...row(lower ?? [], bottom + h * .10, h * .20, false)];
    const outline = rectangle(a, bottom, b, top);
    const holes: Point[][] = openings.map(({ x, y, w, height }) => square
      ? rectangle(x - w / 2, y, x + w / 2, y + height * .86)
      : [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + height * .71], [x + w * .26, y + height * .90],
        [x, y + height], [x - w * .26, y + height * .90], [x - w / 2, y + height * .71]]);
    add('detailRed', slab(outline, z - .54, z, .013, 1.85, 1.85, holes), shade);
    box('rampartDark', (a + b) / 2, (top + bottom) / 2, z - depth / 2 - .55, b - a, h, depth, .03, shade);
    box('dressed', (a + b) / 2, top + .07, z - .03, b - a + .71, .23, 1.45, .02, shade);
    box('dressed', (a + b) / 2, bottom + .3, z + .07, b - a + .45, .165, .8, .013, shade);
    teeth('detailRed', a, b, top - .21, z + .46, .28, .13);
    if (balcony.length) {
      box('detailRed', (a + b) / 2, top + .3, z - .19, b - a, .31, .37, .011, shade);
      for (let x = a + .31; x < b - .2; x += .52) box('dressed', x, top + .60, z - .16, .13, .37, .2, .011, shade);
    }
    for (const { u, x, y, w, height, shelves } of openings) {
      for (const s of [-1, 1]) box('dressed', x + s * w * .52, y + height * .38, z + .07,
        .12, height * .82, .22, .008, shade);
      if (shelves) {
        box('dressed', x, y - .06, z + .3, w + .36, .14, .87, .014, shade);
        if (balcony.includes(u)) {
          const sw = w + .74, front = z + .97;
          box('dressed', x, y + height + .12, z + .48, sw + .35, .16, 1.43, .018, shade);
          box('detailRed', x, y - .1, z + .52, sw, .27, 1.3, .019, shade);
          box('dressed', x, y + .24, front, sw, .34, .13, .014, shade);
          for (const side of [-1, 1]) {
            box('dressed', x + side * sw * .44, y + height * .56, front, .13, height, .16, .013, shade);
            box('dressed', x + side * sw * .40, y - .32, z + .42, .16, .26, .65, .013, shade);
          }
          for (let j = -2; j <= 2; j++) box('detailRed', x + j * sw * .15, y + .25, front + .073, .064, .28, .047, .006, .78);
        }
        for (const s of [-1, 1]) {
          add('dressed', slab([[x + s * w * .34 - .07, y - .34], [x + s * w * .34 + .07, y - .34],
            [x + s * w * .34 + .15, y - .14], [x + s * w * .34 - .15, y - .14]], z - .02, z + .44, .015), shade);
        }
      }
    }
    return { a, b, top, z };
  }
  function kiosk(x: number, y: number, z: number, size: number) {
    box('dressed', x, y + .16, z, size, .31, size, .021, .92);
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      box('detailRed', x + i * size * .32, y + size * .44, z + j * size * .32, .15, size * .73, .15, .018);
    }
    box('dressed', x, y + size * .86, z, size * 1.23, .17, size * 1.23, .018, .93);
    turn('detailRed', x, z, [[.46 * size, y + size * .92], [.39 * size, y + size * 1.07],
      [.29 * size, y + size * 1.21], [.09 * size, y + size * 1.31], [.035, y + size * 1.43], [0, y + size * 1.50]]);
  }

  const leftBase = range({ pixels: [40, 321, 343, 395], z: -10, depth: 6, bays: [48,61,71,81,94,113,130,149,163,173,190,203,216,231,250,271,289,311], shade: .83 });
  range({ pixels: [42, 193, 330, 375], z: -11.3, depth: 8, bays: [48,60,74,85,97,117,136,152,169,183], shade: .91 });
  range({ pixels: [75, 196, 305, 348], z: -14.6, depth: 11, bays: [84,96,117,142,159,177,190], shade: 1.01 });
  const leftHigh = range({ pixels: [194, 281, 290, 358], z: -11.2, depth: 10, bays: [201,215,228,241,254,267,277], lower: [207,222,239,252,267], shade: .90, balcony: [201, 215, 228, 241, 254, 267, 277] });
  range({ pixels: [282, 401, 314, 368], z: -14.3, depth: 10, bays: [297,315,329,341,361,378,394], lower: [292,320,358,389], shade: 1.04, balcony: [297, 329, 361, 394] });
  range({ pixels: [44, 73, 334, 378], z: -8.4, depth: 4, bays: [51,63], shade: .88 });
  range({ pixels: [448, 578, 279, 342], z: -13, depth: 8, bays: [458,476,489,502,517,530,546,560,574], lower: [483,508,532,554], shade: .92, balcony: [476, 489, 502, 517, 530, 546, 560] });
  const mid = range({ pixels: [579, 704, 268, 327], z: -12, depth: 13, bays: [597,613,627,651,674,692], lower: [605,633,672], shade: .95 });
  const far = range({ pixels: [714, 926, 258, 327], z: -15.5, depth: 16, bays: [730,756,780,807,833,861,882,902,920],
    lower: [730,771,810,863,911], shade: 1.03, square: true, balcony: [756, 807, 861, 920] });
  for (const [u, y, z, size] of [
    [43, leftBase.top, -10, .83], [74, 22.08, -12, 1.21], [98, 23.27, -13, 1.35],
    [144, 24.55, -14, 1.45], [196, leftHigh.top, -11, 1.55], [279, leftHigh.top - .36, -11, 1.22],
    [330, 19.0, -13, 1.19], [502, 20.12, -13, .9], [597, mid.top, -12, 1.03],
    [836, far.top + .1, -15, .9], [854, far.top - .25, -15, .80], [882, far.top + .7, -15, 1.35],
    [906, far.top + .34, -15, 1.08], [923, far.top - .48, -15, .93],
  ]) kiosk(exteriorPoint(u, 270, z)[0], y, z, size);

  // The bridge parapets and their two lamp piers are present in the plaque photograph.
  const bridgeEnd = 8.8;
  box('paving', 0, -.22, 3.8, 9.7, .43, 16, .025);
  for (const s of [-1, 1]) {
    const x = s * 4.46;
    box('dressed', x, .62, bridgeEnd / 2, .53, 1.24, bridgeEnd, .022, .87);
    box('detailRed', x, 1.27, bridgeEnd / 2, .75, .17, bridgeEnd, .025, .87);
    box('paving', x * .85, .13, bridgeEnd / 2, 1.11, .25, bridgeEnd, .023);
    for (let i = 1; i < 8; i++) {
      const z = i * 1.18;
      box('dressed', x - s * .29, .63, z, .15, .86, .12, .012, .93);
      box('mortar', x - s * .274, .58, z + .48, .04, .54, .79, .01, .84);
    }
    box('dressed', x, .88, bridgeEnd, .93, 1.76, .91, .025);
    turn('dressed', x, bridgeEnd, [[.39, 1.75], [.35, 1.9], [.21, 2.08], [.16, 2.22],
      [.145, 3.27], [.23, 3.34], [.32, 3.45], [.37, 3.61]]);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      add('dressed', new T.SphereGeometry(.064, 8, 6).scale(.67, 7.8, .67)
        .translate(x + Math.sin(angle) * .151, 2.73, bridgeEnd + Math.cos(angle) * .151), .92);
    }
    box('dressed', x, 3.69, bridgeEnd, .87, .16, .87, .029);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      add('dressed', new T.SphereGeometry(.17, 8, 8).scale(1, .50, .72)
        .rotateY(a).translate(x + Math.sin(a) * .27, 3.54, bridgeEnd + Math.cos(a) * .27), .89);
    }
    box('shutter', x, 4.02, bridgeEnd, .64, .58, .64, .018);
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      box('dressed', x + i * .35, 4.03, bridgeEnd + j * .35, .13, .7, .13, .014);
    }
    box('dressed', x, 4.44, bridgeEnd, .96, .16, .96, .025);
    turn('dressed', x, bridgeEnd, [[.37, 4.52], [.35, 4.64], [.27, 4.72], [.08, 4.78], [.052, 4.86], [0, 5.04]]);
  }
  // Offset street enclosure, stone curb and the first wall visible beyond the arch.
  for (const [x1, x2] of [[-89, -5.29], [5.21, 42]]) {
    box('rampart', (x1 + x2) / 2, .32, 11, x2 - x1, 1.17, .59, .025);
    box('dressed', (x1 + x2) / 2, .96, 11, x2 - x1, .13, .76, .04);
    box('paving', (x1 + x2) / 2, .005, 11.95, x2 - x1, .19, 1.45, .02);
    const n = Math.round((x2 - x1) / 6);
    for (let i = 0; i < n; i++) {
      const w = (x2 - x1) / n, left = x1 + i * w + .32, right = left + w - .64;
      add('lime', strip([[left,.14],[right,.14],[right,.71],[right-.15,.82],[left+.15,.82],[left,.71],[left,.14]],
        .035, 11.294, 11.317, 0), .85);
    }
  }
  box('paving', 0, -6.3, 2.5, 260, .8, 70, 0);
  box('asphalt', 0, -.26, 44, 280, .42, 63, .002);
  box('rampart', .2, 3.8, -14.5, 12.3, 7.6, .68, .016);
  box('dressed', .2, 4.72, -14.1, 12.45, .23, .57, .015);
  for (const x of [-3.2, .1, 3.7]) {
    box('recess', x, 2.03, -14.05, 1.63, 2.59, .3);
    box('shadow', x, 1.91, -13.86, 1.38, 2.36, .10);
  }
  box('paving', 0, -.27, -12.3, 11.6, .49, 22, .015);
  // The plaque photo shows a small tree in the entry yard. Placement behind the gate is approximate.
  box('wood', -1.0, 1.25, -8.9, .16, 2.50, .15, .017);
  for (let i = 0; i < 31; i++) {
    const a = i * 2.399, r = Math.sqrt((i + .5) / 31) * .93;
    const foliage = new T.IcosahedronGeometry(.34 + m.random() * .24, 2).scale(1.03, .82, .91);
    add('foliage', foliage.translate(-1 + r * Math.cos(a), 2.38 + (1 - r) * 1.05, -8.9 + r * Math.sin(a)),
      .70 + m.random() * .46);
  }
  box('iron', 4.6, 18.6, -1.7, .071, 18.0, .071, 0);
  profile('flag', [[4.57, 27.1], [3.12, 26.55], [2.35, 25.74], [3.14, 25.92], [4.57, 26.36]], -1.72, -1.67, .002);
  m.finish();
  return group;
}
