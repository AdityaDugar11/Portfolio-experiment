import * as T from 'three';
import { archOpening, crown, rectangle, slab } from './geometry';
import type { Arch, Point } from './geometry';
import { masonry } from './masonry';
import type { Palette } from './materials';

export function buildSuraj(palette: Palette) {
  const group = new T.Group();
  const m = masonry(group, palette, 739);
  const { add, ashlar, box, molding, opening, profile, ring, rosette, teeth } = m;
  const outer: Arch = { half: 2.96, spring: 4.78, rise: 4.87, point: .28 };
  const inner: Arch = { half: 2.04, spring: 4.68, rise: 2.37, point: .36 };
  opening('pale', outer, -5, 5, 11.43, -.48, 0);
  opening('recess', inner, -3.17, 3.17, 10.14, -.94, -.48);
  opening('vault', inner, -5.1, 5.1, 12.4, -6.12, -.95);
  ashlar('pale', -5, 5, .25, 11.43, .007, .47, 1.25, outer);
  ring('pale', outer, { ...outer, half: 3.21, rise: 5.06 }, .047, .16, 23);
  ring('pale', inner, { ...inner, half: 2.14, rise: 2.53 }, -.432, .15, 23);
  molding('recess', { ...inner, half: 2.19, rise: 2.61 }, -.418, .018);
  // Wide recessed rectangular panel and the four separate spandrel rosettes.
  for (const s of [-1, 1]) {
    rosette('pale', s * 2.29, 9.92, .024, .283);
    rosette('pale', s * 1.34, 7.24, -.401, .201);
    box('pale', s * 3.26, 7.51, .019, .075, 5.55, .07);
    box('recess', s * 2.21, 6.11, -.442, .033, 3.18, .069, .003);
    box('recess', s * 4.16, .20, .039, 1.66, .34, .23, .015, .72);
    box('pale', s * 4.12, 4.84, .08, 1.82, .128, .23, .01);
    box('pale', s * 4.12, 4.93, .13, 1.82, .065, .23, .01);
    box('recess', s * 2.54, 4.78, -.37, .88, .16, .28);
    box('detailRed', s * 2.63, 2.65, -.42, .49, .22, .07, .014);
    box('pale', s * 2.59, 3.30, -.41, .047, 1.07, .075);
    const leaf: Point[] = [[.61,.05],[3.19,.05],[3.19,5.61],[2.92,5.54],[2.48,5.42],
      [1.94,5.21],[1.53,4.98],[1.05,4.68],[.61,4.37]];
    add('wood', slab(leaf, s * 2.02 - .065, s * 2.02 + .065, .014, 1.9, .75)
      .rotateY(Math.PI / 2), .78);
    for (let row = 0; row < 40; row++) {
      for (let col = 0; col < 14; col++) {
        const y = .18 + row * .132;
        const z = -.67 - col * .18 - row % 2 * .05;
        if (y > 4.1 - z * .47) continue;
        const stud = new T.SphereGeometry(.033, 6, 4).scale(y > 3.2 ? 2.4 : 1.18, .8, .82);
        add('iron', stud.translate(s * 1.925, y, z), .7 + m.random() * .30);
      }
    }
  }
  box('pale', 0, 10.27, .035, 6.63, .085, .155, .006);
  box('recess', 0, 7.73, -.439, 4.44, .043, .088, .004);
  const niche: Arch = { half: .24, spring: .49, rise: .19, point: .09 };
  const nichePath = [[-.24, 0], ...crown(niche, 28), [.24, 0]] as Point[];
  profile('shadow', nichePath.map(([x, y]) => [x, y + 8.45]), -.48, -.408, .003);
  add('pale', slab(archOpening(niche, -.332, .332, .86), -.424, -.318, .013)
    .translate(0, 8.45, 0), .94);
  for (let i = -4; i <= 4; i++) for (let j = 0; j < 10; j++) {
    const y = .035 + j * .059;
    const x = (i + j % 2 * .38) * .047;
    if (y > .49 && Math.abs(x) > (.69 - y) * 1.3) continue;
    add('iron', new T.SphereGeometry(.017, 5, 4).scale(1.24, 1.2, .55).translate(x, 8.45 + y, -.393), .72);
  }
  for (const x of [-.17, .17]) rosette('pale', x, 9.19, -.314, .072);

  const blank: Arch = { half: .648, spring: 1.13, rise: .51, point: .24 };
  const panel: Point[] = [[-blank.half, 0], ...crown(blank, 22), [blank.half, 0]];
  const panelCenters = [-4.31, -2.875, -1.44, 0, 1.44, 2.875, 4.31];
  const holes = panelCenters.map((x) => panel.map(([u, y]): Point => [u + x, y + 11.64]));
  add('pale', slab(rectangle(-5, 11.41, 5, 14.21), -.24, .035, .014, 1.8, 1.8, holes));
  box('pale', 0, 12.79, -.37, 10, 2.82, .44, .006, .88);
  for (const x of [panelCenters[0], panelCenters[1], panelCenters[5], panelCenters[6]]) {
    rosette('pale', x, 12.50, -.145, .18);
  }
  for (const [y, h, d] of [[11.45, .16, .42], [11.59, .08, .49], [14.03, .13, .35], [14.16, .059, .44]]) {
    box('pale', 0, y, -.012, 10.15, h, d, .011);
  }
  teeth('pale', -5.06, 5.06, 11.42, .235, .148, .12);
  teeth('pale', -5.03, 5.03, 14.04, .228, .145, .085);
  for (let i = 0; i < 25; i++) m.merlon('pale', .351, .37, .17, -4.8 + i * .4, 14.25, true);

  // Receding vault ribs, with an open silhouette at the documented rear arch.
  for (const z of [-1.21, -2.91, -4.63, -6.13]) {
    ring('vault', { ...inner, half: 1.96, rise: 2.28 }, { ...inner, half: 2.08, rise: 2.42 }, z, .28, 19);
  }

  // West-facing gateway apron. The two adjoining facades are separate masonry runs.
  box('pale', 4.953, 7.08, -.788, .114, 14.13, 1.49, .014, .94);
  box('pale', 7.75, 6.19, -2.52, 5.50, 12.38, 2.02, .018, .88);
  ashlar('pale', 4.99, 10.51, 0, 12.26, -1.49, .50, 1.28);
  box('pale', 7.69, 4.84, -1.42, 5.36, .14, .31, .012, .92);
  box('pale', 7.69, 8.42, -1.42, 5.36, .14, .31, .012, .94);
  box('pale', 4.995, 4.84, -.72, .16, .14, 1.45, .01);
  teeth('pale', 5.06, 10.46, 8.32, -1.25, .15, .10);
  for (const x of [5.88, 7.54, 9.22]) {
    add('recess', slab([[-.73, 0], ...crown({ half: .73, spring: .70, rise: .62, point: .27 }, 24),
      [.73, 0]], -1.478, -1.456, .015).translate(x, 8.56, 0), .98);
  }
  for (let i = 0; i < 13; i++) m.merlon('pale', .36, .46, -1.43, 5.17 + i * .407, 12.32, true);
  box('detailRed', -5.26, 8.43, 2.1, .63, 16.86, 11.9, .02, .94);
  for (const [y, d] of [[5.45, .13], [8.65, .19], [12.58, .72], [15.03, .56]]) {
    box('detailRed', -4.92, y, 2.1, d, .15, 11.9, .023, .81);
  }
  for (const [y, z, w, h] of [[3.87, 2.45, .9, 1.65], [6.73, .5, .85, 1.22], [6.81, 3.1, .99, 1.3],
    [10.06, .45, .92, 1.16], [10.24, 3.32, .99, 1.6], [13.5, 2.13, .96, 1.62], [13.5, 3.5, .91, 1.6]]) {
    const wArch = { half: w / 2, spring: h * .76, rise: h * .24, point: .2 };
    const face = [[-w / 2,0], ...crown(wArch, 24), [w / 2,0]] as Point[];
    add('shadow', slab(face, 0, .012, 0).rotateY(Math.PI / 2).translate(-4.92, y, z), .86);
    for (let row = 0; row * .091 < h * .76; row++) {
      for (let col = 0; col * .081 < w * .89; col++) {
        box('detailRed', -4.898, y + .04 + row * .091, z - w * .40 + col * .081, .03, .038, .032, .004, .86);
      }
    }
    box('detailRed', -4.82, y - .075, z, .25, .12, w + .22, .01);
    box('detailRed', -4.78, y + h + .06, z, .30, .10, w + .26, .015);
  }

  // This gallery sits on the photographed pink apron wall, above its two lower window levels.
  for (const [z, span] of [[1.58, 3.04], [4.22, 1.73]]) {
    box('detailRed', -4.63, 12.23, z, 1.45, .24, span, .024, .74);
    box('detailRed', -4.58, 14.01, z, 1.64, .20, span + .12, .02, .75);
    const count = Math.round(span / .58);
    for (let i = 0; i <= count; i++) {
      const a = z - span / 2 + i * span / count;
      box('detailRed', -3.96, 13.10, a, .15, 1.62, .105, .014, .86);
      box('detailRed', -4.49, 12.10, a, 1.08, .28, .13, .012, .79);
    }
    box('detailRed', -3.97, 12.43, z, .15, .18, span, .012, .83);
  }

  box('paving', 1, -.17, 2.7, 63, .30, 58, .001);
  // Staggered paving and the worn central way continue only to the end of the observed passage.
  for (let row = -15; row < 23; row++) for (let col = -12; col < 15; col++) {
    const x = (col + row % 2 * .5) * .51;
    const z = row * .44;
    box('paving', x, -.025 + m.random() * .012, z, .49, .08, .42, .009, .71 + m.random() * .31);
  }
  box('rampart', .3, 1.45, -16.3, 12.2, 2.94, .57, .015, .9);
  box('dressed', .3, 3.02, -16.3, 12.4, .19, .70, .013);
  box('shadow', -.7, 1.18, -15.99, 1.5, 2.36, .08);

  function oval(name: keyof Palette, i: number, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
    const mesh = new T.SphereGeometry(1, 34, 20).scale(w, h, d).rotateZ(angle).translate(x, y, z);
    add(name, mesh, i);
  }

  function sweep(name: keyof Palette, path: [number, number, number, number, number][], shade = 1) {
    const curve = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z)), false, 'centripetal');
    const segments = 28, sides = 24;
    const frames = curve.computeFrenetFrames(segments, false);
    const vertices: number[] = [], uvs: number[] = [], indices: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments, sample = curve.getPointAt(t);
      const s = t * (path.length - 1), k = Math.min(path.length - 2, Math.floor(s));
      const a = T.MathUtils.lerp(path[k][3], path[k + 1][3], s - k);
      const b = T.MathUtils.lerp(path[k][4], path[k + 1][4], s - k);
      for (let j = 0; j <= sides; j++) {
        const az = j / sides * 2 * Math.PI;
        const p = sample.clone().addScaledVector(frames.normals[i], a * Math.cos(az))
          .addScaledVector(frames.binormals[i], b * Math.sin(az));
        vertices.push(p.x, p.y, p.z);
        uvs.push(j / sides, t);
        if (i && j) {
          const l = i * (sides + 1) + j;
          indices.push(l - sides - 2, l - sides - 1, l - 1, l - 1, l - sides - 1, l);
        }
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    add(name, geometry, shade);
  }

  function wire(name: keyof Palette, a: T.Vector3, b: T.Vector3, radius: number, shade = 1) {
    const dir = b.clone().sub(a);
    const geometry = new T.CylinderGeometry(radius, radius, dir.length(), 6, 1);
    add(name, geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()))
      .translate(...a.clone().lerp(b, .5).toArray()), shade);
  }

  for (const side of [-1, 1]) {
    const cx = side * 5.30, cz = 2.02;
    function local(x: number, y: number, z: number): T.Vector3 {
      return new T.Vector3(cx + side * x, y, cz + z);
    }
    function form(name: keyof Palette, shade: number, x: number, y: number, z: number, w: number, h: number, d: number, a = 0) {
      oval(name, shade, cx + side * x, y, cz + z, w, h, d, a * side);
    }
    function anatomy(name: keyof Palette, path: [number, number, number, number, number][], shade: number) {
      sweep(name, path.map(([x,y,z,a,b]) => [cx + side * x,y,cz + z,a,b]), shade);
    }
    box('detailRed', cx, .27, cz, 4.30, .59, 2.31, .027, .69);
    box('dressed', cx, .58, cz, 4.38, .12, 2.40, .018, .72);
    teeth('detailRed', cx - 2.15, cx + 2.15, .52, cz + 1.24, .18, .077);
    for (let i = -2; i <= 2; i++) {
      box('detailRed', cx + i * .86, .28, cz + 1.16, .072, .43, .042, .006, .69);
    }
    form('elephant', 1, .27, 2.54, 0, 1.67, 1.05, .75);
    form('elephant', .97, -.97, 2.83, -.01, .72, .78, .58, -.35);
    form('elephant', 1.01, -1.48, 3.02, -.01, .52, .59, .51, -.25);
    for (const z of [-.61, .61]) {
      form('elephant', .86, -1.01, 2.83, z * .79, .52, .52, .153, -.18);
      for (const x of [-.69, 1.02]) {
        anatomy('elephant', [[x, 2.72, z * .64, .39, .33], [x - .035, 1.99, z * .82, .33, .30],
          [x + .08, 1.40, z * .85, .245, .22], [x - .022, .83, z * .88, .255, .24],
          [x - .077, .655, z * .88, .254, .244], [x - .077, .632, z * .88, .015, .015]], .91);
        for (let i = -1; i <= 1; i++) form('ivory', .55, x - .256, .70, z * .88 + .11 * i, .041, .059, .046);
      }
      anatomy('ivory', [[-1.59, 2.55, z * .66, .103, .097], [-1.93, 2.47, z * .78, .081, .074],
        [-2.17, 2.46, z * .84, .052, .049], [-2.36, 2.56, z * .87, .005, .006]], .86);
      form('shadow', 1, -1.52, 3.07, z * .79, .070, .041, .027);
    }
    anatomy('elephant', [[-1.58, 2.84, 0,.29,.29],[-1.81,2.40,.01,.23,.23],[-1.97,1.90,.02,.17,.16],
      [-2.00,1.37,.015,.13,.13],[-1.92,1.16,.012,.092,.093],[-1.77,1.24,.041,.050,.055]], 1.03);
    anatomy('elephant', [[1.56,2.8,0,.13,.11],[1.91,2.40,.035,.10,.085],[1.95,1.77,.13,.065,.061],
      [1.80,1.5,.15,.080,.041]], .84);

    // A curved drape over the elephant's back, with the photographed cream/red panels.
    const vertices: number[] = [], uvs: number[] = [], indices: number[] = [];
    for (let j = 0; j <= 32; j++) {
      const a = -.5 + j / 32 * 4.15;
      for (let i = 0; i <= 28; i++) {
        const x = -.77 + i / 28 * 2.29;
        const cross = Math.sqrt(1 - ((x - .28) / 1.74) ** 2);
        const p = local(x, 2.55 + Math.sin(a) * cross * 1.095, Math.cos(a) * cross * .821);
        vertices.push(...p.toArray());
        uvs.push(i / 28, j / 32);
        const k = j * 29 + i;
        if (i && j) indices.push(...(side > 0 ? [k - 30, k - 29, k - 1, k - 1, k - 29, k] :
          [k - 30, k - 1, k - 29, k - 1, k, k - 29]));
      }
    }
    const cloth = new T.BufferGeometry();
    cloth.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    cloth.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    cloth.setIndex(indices);
    cloth.computeVertexNormals();
    add(side > 0 ? 'rider' : 'cloth', cloth, .91);

    form('rider', .96, -.62, 3.55, -.075, .24, .17, .22);
    form('rider', 1.0, -.68, 3.91, -.1, .18, .39, .22, .25);
    form('head', .89, -.80, 4.35, -.11, .131, .172, .13, .17);
    form('cloth', .81, -.78, 4.48, -.11, .164, .124, .145, .06);
    form('head', .90, -.929, 4.36, -.103, .043, .048, .041);
    for (const z of [-.29, .13]) {
      anatomy('rider', [[-.66,4.07,z,.098,.086],[-.77,3.89,z * 1.18,.083,.087],
        [-.91,3.83,z * 1.22,.064,.071],[-1.063,3.80,z,.050,.055]], .97);
      anatomy('rider', [[-.65,3.58,z,.126,.117],[-.86,3.34,z * 1.42,.106,.105],
        [-.89,3.11,z * 1.55,.067,.071]], .89);
      form('head', .93, -1.083, 3.798, z, .079, .058, .058);
    }
    if (side < 0) {
      const cover = new T.CylinderGeometry(.98,.98,2.18,42,1,true,0,Math.PI);
      cover.rotateY(Math.PI / 2).rotateZ(Math.PI / 2).translate(cx,3.87,cz);
      add('canopy', cover, .86);
    }
    // Apparent preservation cages. Wire spacing and exact frames vary by side.
    for (const [x1, z1, x2, z2] of [[-2.23,1.13,2.17,1.13],[2.17,1.13,2.17,-.96],[-2.23,1.13,-2.23,-.96]]) {
      const h = 2.18, base = .65;
      const along = (t: number, y: number) => local(T.MathUtils.lerp(x1,x2,t),base+y,T.MathUtils.lerp(z1,z2,t));
      for (const y of [0, 1.03, h]) wire('iron', along(0,y), along(1,y), .027, .73);
      for (const t of [0,.5,1]) wire('iron', along(t,0), along(t,h), .034, .67);
      const steps = Math.round(Math.hypot(x2-x1,z2-z1) / .085);
      const run = Math.round(h / .085) / steps;
      for (const sign of [-1,1]) for (let n = -Math.ceil(run * steps); n <= steps; n++) {
        const offset = n / steps;
        const t0 = Math.max(0,-offset), t1 = Math.min(run,1-offset);
        if (t1 <= t0) continue;
        const u = (t: number) => sign > 0 ? offset + t : 1 - offset - t;
        wire('iron',along(u(t0), h*t0/run),along(u(t1), h*t1/run),.0045,.91);
      }
    }
  }
  m.finish();
  return group;
}
