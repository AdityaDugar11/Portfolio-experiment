import { Color, type Matrix4 } from 'three';
import type { PalaceWingSpec } from '../code-first-phase-05-2/junagarh/junagarh-realism-data';
import { pushBox, pushQuad, type MeshAccumulator } from '../code-first-phase-05-2/junagarh/junagarh-realism-parts';
import { pushV4ArticulatedPalaceWing } from '../code-first-phase-05-2/junagarh/junagarh-v4-parts';

type Parts = Record<'red' | 'buff' | 'ivory' | 'recess', MeshAccumulator>;
type Pigments = Record<keyof Parts, Color>;
const pink = new Color('#ead6c4');
const stone = new Color('#f4e3d1');
const recess = new Color('#c1aa90');

// A separately mapped narrow return between the southern ranges (OSM way 803857340).
// The plan determines the footprint. The upper profile is a proportional study.
export const southernReturn: PalaceWingSpec = {
  id: 'southern_return',
  x0: 2.38, x1: 3.43, z0: 15.98, z1: 18.38, baseY: 0,
  storeys: [{ height: 1.18, inset: 0, material: 'red', bays: { side: 'N', pitch: .75 }, chhajja: true }],
  roofParapet: 'cornice',
  source: 'INFERRED-REF',
};

export function reviseWing(wing: PalaceWingSpec): PalaceWingSpec | undefined {
  switch (wing.id) {
    case 'south_east_wing':
      return { ...wing, x1: 2.55, roofParapet: 'cornice' };
    case 'south_east_terrace':
      return { ...wing, x0: 4.10, roofParapet: 'cornice' };
    case 'south_ramp_palace_gallery':
      return { ...wing, z0: 4.48, roofParapet: 'cornice', storeys: [
        wing.storeys[0],
        { ...wing.storeys[1], height: .91, material: 'red', bays: { side: 'E', pitch: .72 } },
        { height: .62, inset: .16, material: 'buff', bays: { side: 'E', pitch: .66 }, chhajja: true, brackets: true },
      ] };
    case 'east_gatehouse_south':
      return { ...wing, x0: 13.225, roofParapet: 'cornice' };
    case 'east_gatehouse_north_inner':
    case 'east_right_upper_wing':
    case 'south_palace_main':
      return { ...wing, roofParapet: 'cornice' };
    default:
      return undefined;
  }
}

export function buildRevisedWing(parts: Parts, colors: Pigments, wing: PalaceWingSpec, merlons: Matrix4[]) {
  pushV4ArticulatedPalaceWing(parts, colors, wing, merlons);
  let top = wing.baseY || .14;
  for (const storey of wing.storeys) {
    top += storey.height;
    if (!storey.chhajja) continue;
    const left = wing.x0 + storey.inset - .15, right = wing.x1 - storey.inset + .15;
    const near = wing.z0 + storey.inset - .15, far = wing.z1 - storey.inset + .15;
    const high = top - .10, low = high - .012;
    const target = storey.material === 'ivory' ? parts.ivory : parts.buff;
    // Close the exposed fascia between the reused sloped soffit and roof surfaces.
    pushQuad(target, [right, low, far], [right, low, near], [right, high, near], [right, high, far], stone, .97, .45);
    pushQuad(target, [left, low, near], [left, low, far], [left, high, far], [left, high, near], stone, .92, .45);
    pushQuad(target, [left, low, far], [right, low, far], [right, high, far], [left, high, far], stone, 1, .45);
    pushQuad(target, [right, low, near], [left, low, near], [left, high, near], [right, high, near], stone, .91, .45);
  }

  const roof = wing.storeys.at(-1)!;
  const x0 = wing.x0 + roof.inset + .015, x1 = wing.x1 - roof.inset - .015;
  const z0 = wing.z0 + roof.inset + .015, z1 = wing.z1 - roof.inset - .015;
  const bottom = top + .045;
  const panel = parts.red;
  const rail = (alongX: boolean, lo: number, hi: number, fixed: number, outward: number) => {
    const span = hi - lo;
    const n = Math.max(1, Math.round(span / .325));
    const pitch = span / n;
    const slab = (a: number, b: number, low: number, high: number, offset: number, thickness: number, color: Color) => {
      const start = fixed + outward * offset;
      const end = start - outward * thickness;
      const w0 = Math.min(start, end), w1 = Math.max(start, end);
      if (alongX) pushBox(panel, a, b, low, high, w0, w1, color, .43);
      else pushBox(panel, w0, w1, low, high, a, b, color, .43);
    };
    slab(lo, hi, bottom, bottom + .032, .006, .052, stone);
    slab(lo, hi, bottom + .132, bottom + .156, .012, .060, stone);
    for (let i = 0; i < n; i++) {
      const a = lo + pitch * i;
      slab(a, a + .033, bottom + .028, bottom + .137, .003, .046, pink);
      slab(a + .032, a + pitch, bottom + .043, bottom + .125, -.012, .025, recess);
      slab(a + pitch * .48, a + pitch * .52, bottom + .054, bottom + .115, -.004, .014, pink);
    }
    slab(hi - .022, hi, bottom + .028, bottom + .137, .003, .046, pink);
  };
  rail(false, z0, z1, x1, 1);
  rail(false, z0, z1, x0, -1);
  rail(true, x0, x1, z1, 1);
  rail(true, x0, x1, z0, -1);
}
