import * as T from 'three';
import { archBand, archOpening, archSpan, batch, block, crown, randomSource, rectangle, slab, strip, trimPath } from './geometry';
import type { Arch, Point } from './geometry';
import type { Palette } from './materials';

export function masonry(group: T.Group, palette: Palette, seed: number) {
  const batcher = batch(group, palette);
  const random = randomSource(seed);
  type Stone = keyof Palette;
  function add(name: Stone, shape: T.BufferGeometry, shade = 1) {
    batcher.add(name, shape, shade);
  }
  function box(name: Stone, x: number, y: number, z: number, w: number, h: number, d: number, bevel = .008, shade = 1) {
    add(name, block(x, y, z, w, h, d, bevel), shade);
  }
  function profile(name: Stone, face: Point[], back: number, front: number, bevel = .009, shade = 1) {
    add(name, slab(face, back, front, bevel), shade);
  }
  function opening(name: Stone, arch: Arch, left: number, right: number, top: number, back: number, front: number) {
    profile(name, archOpening(arch, left, right, top), back, front, 0);
  }
  function ashlar(name: Stone, left: number, right: number, bottom: number, top: number, front: number, course: number, stone: number, cut?: Arch) {
    for (let y = bottom, row = 0; y < top - .04; row++) {
      const next = Math.min(top, y + course * (.78 + random() * .36));
      const intervals = cut && y < cut.spring + cut.rise
        ? [[left, -archSpan(cut, y)], [archSpan(cut, y), right]] : [[left, right]];
      for (const [start, end] of intervals) {
        const align = start < 0 ? -1 : 1;
        let x = start;
        while (x < end - .06) {
          const nx = Math.min(end, x + stone * (.69 + random() * .59) * (x === start && row % 2 ? .63 : 1));
          if (nx - x > .07) {
            const shade = .79 + random() * .32;
            const joint = .009 + random() * .011;
            const face = rectangle(x + joint, y + .012, nx - joint, next - .012);
            if (cut && y > cut.spring && y < cut.spring + cut.rise) {
              const slope = Math.min((nx - x) * .65, Math.max(0, archSpan(cut, y) - archSpan(cut, next))) * align;
              if (align < 0 && nx === end) face[2][0] -= slope;
              if (align > 0 && x === start) face[3][0] -= slope;
            }
            profile(name, face, front - .04, front + random() * .028, .008, shade);
          }
          x = nx;
        }
      }
      y = next;
    }
  }
  function ring(name: Stone, inner: Arch, outer: Arch, front: number, depth: number, count: number, base = 0) {
    for (let i = 0; i < count; i++) {
      profile(name, archBand(inner, outer, -1 + (i * 2 + .033) / count, -1 + (i * 2 + 1.967) / count, 5),
        front - depth, front + random() * .021, .008, .85 + random() * .26);
    }
    for (const sign of [-1, 1]) {
      const w = outer.half - inner.half;
      const x = sign * (outer.half + inner.half) / 2;
      const n = Math.ceil((inner.spring - base) / .61);
      for (let i = 0; i < n; i++) {
        const h = (inner.spring - base) / n;
        box(name, x, base + (i + .5) * h, front - depth / 2, w, h - .014, depth, .013, .89 + random() * .2);
      }
    }
  }
  function molding(name: Stone, arch: Arch, front: number, width: number, base = 0) {
    add(name, strip(trimPath(arch, base), width, front - width * .65, front, .006));
  }
  function rosette(name: Stone, x: number, y: number, z: number, radius: number) {
    const sections = [[0, .046], [.26, .048], [.32, .04], [.37, .022], [.43, .018], [.48, .039],
      [.53, .044], [.61, .017], [.67, .016], [.75, .038], [.8, .036], [.86, .013], [1, .002]];
    const lathe = new T.LatheGeometry([...sections].reverse().map(([r, d]) => new T.Vector2(radius * r, d)), 50);
    add(name, lathe.rotateX(Math.PI / 2).translate(x, y, z - .011));
    for (let i = 0; i < 18; i++) {
      const a = i * Math.PI / 9;
      const petal = new T.SphereGeometry(radius * .092, 7, 5);
      petal.scale(1.5, .58, .47).rotateZ(a)
        .translate(x + Math.cos(a) * radius * .66, y + Math.sin(a) * radius * .66, z + .036);
      add(name, petal, .84 + random() * .18);
    }
  }
  function teeth(name: Stone, left: number, right: number, y: number, z: number, interval: number, high: number) {
    const n = Math.round((right - left) / interval);
    const step = (right - left) / n;
    for (let i = 0; i < n; i++) {
      const x = left + (i + .5) * step;
      profile(name, [[x - step * .42, y], [x + step * .42, y], [x + step * .35, y + high],
        [x - step * .37, y + high * .87]], z - .13, z, .005, .88 + random() * .22);
    }
  }
  function merlon(name: Stone, width: number, height: number, z: number, x: number, y: number, pierce: boolean, rotation = 0) {
    const arch = { half: width / 2, spring: height * .77, rise: height * .23, point: width * .19 };
    const face: Point[] = [[-width / 2, -.24], [width / 2, -.24], ...crown(arch, 16).reverse()];
    const o = width * .07, v = height * .68;
    const holes = pierce ? [[[-o, v + o * 3], [o, v + o * 3], [o, v + o], [o * 3, v + o], [o * 3, v - o],
      [o, v - o], [o, v - o * 3], [-o, v - o * 3], [-o, v - o], [-o * 3, v - o], [-o * 3, v + o],
      [-o, v + o]] as Point[]] : [];
    const stone = slab(face, -.44, 0, .012, 1.8, 1.8, holes);
    add(name, stone.rotateY(rotation).translate(x, y, z), .81 + random() * .29);
  }
  function turn(name: Stone, x: number, z: number, points: Point[], shade = 1) {
    const geometry = new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), 80);
    const uv = geometry.attributes.uv;
    const pos = geometry.attributes.position;
    const max = Math.max(...points.map(([r]) => r));
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * max / .85, pos.getY(i) / 1.8);
    add(name, geometry.translate(x, 0, z), shade);
  }
  return { add, box, profile, opening, ashlar, ring, molding, rosette, teeth, merlon, turn, random, finish: batcher.finish };
}
