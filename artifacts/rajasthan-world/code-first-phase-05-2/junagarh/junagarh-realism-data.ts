/**
 * Architectural data scaffold for Junagarh Fort Realism Master Model (Phase 05.2B.1).
 *
 * Coordinate convention:
 * - 1 scene unit = 10 meters (isolated architectural master scale).
 * - Origin (0, 0, 0) = centroid of OSM way/126998139 (73.318045 E, 28.022202 N).
 * - Axes: +X east, +Y up, +Z south.
 *
 * Epistemic tagging:
 * - [VERIFIED-OSM]   Footprint coordinates/bounds from OSM way/126998139 and interior building ways.
 * - [VERIFIED-HIST]  37-bastion count, plains-fort typology, eastern approach, Dulmera red & pale buff stone.
 * - [INFERRED-REF]   Wall batter, heights, storey cadence, jharokha/chhatri density, and passage depth inferred from R01, R03-R08.
 */

export type ConfidenceTag = 'VERIFIED-OSM' | 'VERIFIED-HIST' | 'INFERRED-REF';

export interface WallSegmentSpec {
  readonly x0: number;
  readonly z0: number;
  readonly x1: number;
  readonly z1: number;
  readonly height: number;
  readonly thickness: number;
  readonly hasMerlons: boolean;
  readonly embrasureStep?: number;
}

export interface BastionSpec {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly height: number;
  readonly heroSegments?: number;
  readonly merlonCount?: number;
  readonly source: ConfidenceTag;
}

export interface PalaceWingSpec {
  readonly id: string;
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly baseY: number;
  readonly storeys: readonly {
    readonly height: number;
    readonly inset: number;
    readonly material: 'red' | 'buff' | 'ivory';
    readonly colonnade?: boolean;
    readonly bays?: { readonly side: 'N' | 'S' | 'E' | 'W' | 'NS' | 'EW' | 'ALL'; readonly pitch: number };
    readonly chhajja?: boolean;
    readonly brackets?: boolean;
  }[];
  readonly roofParapet?: 'merlons' | 'balustrade' | 'cornice';
  readonly source: ConfidenceTag;
}

export interface JharokhaSpec {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly ry: number;
  readonly variant: 'octagonal' | 'wide';
  readonly scale: number;
  readonly material: 'red' | 'buff' | 'ivory';
}

export interface ChhatriSpec {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
  readonly variant: 'octagonal' | 'square';
  readonly material: 'red' | 'buff' | 'ivory';
}

/**
 * [VERIFIED-OSM] Outer curtain perimeter (clockwise in XZ: +X east, +Z south).
 * East portal opening spans z = [-5.82, -4.18] aligned with OSM way/803781218 & R01.
 */
export const OUTER_CURTAIN_POINTS: readonly [number, number][] = [
  // East wall from NE corner bastion southward
  [13.08, -18.95],
  [13.06, -10.66],
  [14.15, -10.12],
  [14.14, -7.20],
  [15.05, -6.92], // Right (north) portal bastion shoulder (OSM z=-6.58..-7.17)
  [15.08, -5.82], // East portal north jamb
  // Index 5 -> 6: East portal opening spanning z = [-5.82, -4.18]
  [15.25, -4.18], // East portal south jamb
  [15.30, -3.55], // Left (south) portal flanking bastion shoulder
  [15.28, 0.30],
  [15.32, 3.30],
  [15.48, 9.41],  // East wall step-in shoulder
  [14.79, 10.33],
  [13.05, 10.28],
  [13.14, 17.54],
  // South wall (SE corner to SW corner)
  [12.40, 19.60],
  [10.67, 20.02],
  [-11.40, 20.04],
  [-12.90, 19.30],
  // West wall (SW corner northward, including Chand Pol outer salient)
  [-13.63, 18.06],
  [-13.64, 15.47],
  [-15.90, 15.20],
  [-16.18, 11.17],
  [-16.18, 6.80],
  [-13.56, 6.74],
  [-13.58, -6.42],
  [-14.00, -7.40],
  [-13.53, -18.43],
  // North wall (NW corner to NE corner)
  [-12.50, -20.10],
  [-11.29, -20.78],
  [11.26, -20.65],
  [12.70, -19.80],
];

export const CURTAIN_SEGMENTS: readonly WallSegmentSpec[] = (() => {
  const segs: WallSegmentSpec[] = [];
  for (let i = 0; i < OUTER_CURTAIN_POINTS.length; i++) {
    if (i === 5) continue; // East portal opening
    const [x0, z0] = OUTER_CURTAIN_POINTS[i];
    const [x1, z1] = OUTER_CURTAIN_POINTS[(i + 1) % OUTER_CURTAIN_POINTS.length];
    segs.push({
      x0,
      z0,
      x1,
      z1,
      height: 1.24,
      thickness: 0.48,
      hasMerlons: true,
      embrasureStep: 0.96,
    });
  }
  return segs;
})();

/**
 * 37 Rounded Bastions (Burjs) around the perimeter.
 * Hero East-facing and corner bastions receive 44-segment smooth curvature and custom merlon rings.
 */
export const BASTIONS_37: readonly BastionSpec[] = [
  // 4 Major Corner Bastions [VERIFIED-OSM]
  { x: 12.60, z: -19.50, radius: 1.42, height: 1.38, heroSegments: 44, merlonCount: 16, source: 'VERIFIED-OSM' }, // NE
  { x: 12.65, z: 19.10, radius: 1.48, height: 1.40, heroSegments: 44, merlonCount: 16, source: 'VERIFIED-OSM' },  // SE
  { x: -12.70, z: 19.25, radius: 1.50, height: 1.42, heroSegments: 44, merlonCount: 16, source: 'VERIFIED-OSM' }, // SW
  { x: -12.55, z: -19.65, radius: 1.45, height: 1.38, heroSegments: 44, merlonCount: 16, source: 'VERIFIED-OSM' }, // NW

  // East Wall (10 bastions between NE and SE; total on E side incl. corners = 12)
  { x: 13.12, z: -16.10, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: 13.12, z: -12.90, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: 14.20, z: -9.65, radius: 0.76, height: 1.30, heroSegments: 40, merlonCount: 12, source: 'VERIFIED-OSM' },  // East step-out shoulder
  { x: 15.05, z: -6.92, radius: 1.24, height: 1.42, heroSegments: 48, merlonCount: 16, source: 'VERIFIED-OSM' },  // Massive right bastion of East Portal (R01)
  { x: 15.32, z: -3.55, radius: 0.90, height: 1.34, heroSegments: 44, merlonCount: 14, source: 'VERIFIED-OSM' },  // Left flanking bastion of East Portal (R01)
  { x: 15.42, z: 0.95, radius: 0.72, height: 1.28, heroSegments: 40, merlonCount: 12, source: 'VERIFIED-OSM' },   // Mid-ramp flank drum
  { x: 15.44, z: 4.75, radius: 0.72, height: 1.34, heroSegments: 40, merlonCount: 12, source: 'INFERRED-REF' },   // Upper-ramp flank drum
  { x: 15.10, z: 9.48, radius: 1.06, height: 1.56, heroSegments: 48, merlonCount: 16, source: 'VERIFIED-OSM' },   // Broad shoulder bastion at top of ascending ramp (R01)
  { x: 13.12, z: 12.60, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 13.16, z: 15.90, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },

  // South Wall (7 intermediate bastions between SE and SW)
  { x: 9.20, z: 20.08, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 6.10, z: 20.12, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 3.00, z: 20.14, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -0.18, z: 20.32, radius: 0.90, height: 1.32, source: 'VERIFIED-OSM' }, // South central axial bastion
  { x: -3.50, z: 20.12, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -6.60, z: 20.10, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -9.70, z: 20.08, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },

  // West Wall (9 intermediate bastions between SW and NW, incl. 3 Chand Pol cluster drums)
  { x: -16.12, z: 14.30, radius: 0.70, height: 1.28, source: 'INFERRED-REF' },
  { x: -16.32, z: 10.85, radius: 0.78, height: 1.30, source: 'VERIFIED-OSM' }, // Chand Pol S
  { x: -16.32, z: 8.85, radius: 0.78, height: 1.30, source: 'VERIFIED-OSM' },  // Chand Pol mid
  { x: -16.35, z: 6.60, radius: 0.80, height: 1.30, source: 'VERIFIED-OSM' },  // Chand Pol N
  { x: -13.62, z: 2.20, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: -13.62, z: -2.60, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: -14.08, z: -7.40, radius: 0.78, height: 1.28, source: 'VERIFIED-OSM' }, // West mid salient
  { x: -13.58, z: -11.50, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: -13.56, z: -15.20, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },

  // North Wall (7 intermediate bastions between NW and NE)
  { x: -9.50, z: -20.76, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -6.40, z: -20.74, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -3.30, z: -20.72, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -0.08, z: -20.92, radius: 0.88, height: 1.30, source: 'VERIFIED-OSM' }, // North central axial bastion
  { x: 3.20, z: -20.70, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 6.30, z: -20.68, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 9.40, z: -20.66, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
];

/**
 * Articulated Multi-Storey Palace Wings grounded in OSM footprints and R01/R06-R08.
 * Notice:
 * - East gatehouse wings leave a clear passage corridor along z = [-5.85, -4.15] so the portal is NOT blocked.
 * - Southern Palace & SW Quadrangle form the multi-tiered Dulmera red sandstone skyline with lower colonnade,
 *   chhajja eaves, upper red sandstone arcade, and twin pale rooftop pavilions seen in R01.
 */
export const PALACE_WINGS: readonly PalaceWingSpec[] = [
  // 1. SW Palace Quadrangle (way/803857343 — open central SW courtyard void)
  {
    id: 'sw_quad_west',
    x0: -11.96, x1: -11.08, z0: 7.00, z1: 12.66,
    baseY: 0,
    storeys: [
      { height: 1.05, inset: 0.0, material: 'red', bays: { side: 'E', pitch: 0.92 }, chhajja: true, brackets: true },
      { height: 1.15, inset: 0.04, material: 'ivory', bays: { side: 'E', pitch: 0.92 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'sw_quad_north',
    x0: -11.08, x1: -3.37, z0: 7.00, z1: 7.78,
    baseY: 0,
    storeys: [
      { height: 1.05, inset: 0.0, material: 'red', bays: { side: 'S', pitch: 0.96 }, chhajja: true, brackets: true },
      { height: 1.10, inset: 0.04, material: 'ivory', bays: { side: 'S', pitch: 0.96 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'balustrade',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'sw_quad_south',
    x0: -11.96, x1: -3.37, z0: 11.82, z1: 12.66,
    baseY: 0,
    storeys: [
      { height: 1.15, inset: 0.0, material: 'red', colonnade: true, bays: { side: 'NS', pitch: 0.98 }, chhajja: true, brackets: true },
      { height: 1.25, inset: 0.05, material: 'red', bays: { side: 'NS', pitch: 0.98 }, chhajja: true, brackets: true },
      { height: 0.45, inset: 0.14, material: 'ivory', bays: { side: 'N', pitch: 1.1 }, chhajja: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'sw_quad_east',
    x0: -4.22, x1: -3.37, z0: 7.78, z1: 11.82,
    baseY: 0,
    storeys: [
      { height: 1.18, inset: 0.0, material: 'red', colonnade: true, bays: { side: 'EW', pitch: 0.88 }, chhajja: true, brackets: true },
      { height: 1.28, inset: 0.05, material: 'red', bays: { side: 'EW', pitch: 0.88 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },

  // 2. Southern Palace Range (way/803857338-803857341 — hero left skyline in R01)
  {
    id: 'south_palace_main',
    x0: -4.94, x1: -0.87, z0: 14.75, z1: 18.28,
    baseY: 0,
    storeys: [
      { height: 1.15, inset: 0.0, material: 'red', bays: { side: 'EW', pitch: 0.88 }, chhajja: true, brackets: true },
      { height: 1.02, inset: 0.04, material: 'red', colonnade: true, bays: { side: 'ALL', pitch: 0.78 }, chhajja: true, brackets: true },
      { height: 0.84, inset: 0.08, material: 'red', bays: { side: 'ALL', pitch: 0.78 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'south_east_wing',
    x0: -0.88, x1: 3.02, z0: 14.75, z1: 15.65,
    baseY: 0,
    storeys: [
      { height: 1.10, inset: 0.0, material: 'red', colonnade: true, bays: { side: 'NS', pitch: 0.85 }, chhajja: true, brackets: true },
      { height: 1.08, inset: 0.04, material: 'red', bays: { side: 'NS', pitch: 0.85 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'balustrade',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'south_east_terrace',
    x0: 3.73, x1: 7.45, z0: 17.18, z1: 18.22,
    baseY: 0,
    storeys: [
      { height: 1.00, inset: 0.0, material: 'red', bays: { side: 'N', pitch: 0.90 }, chhajja: true, brackets: true },
      { height: 0.85, inset: 0.05, material: 'buff', bays: { side: 'N', pitch: 0.90 }, chhajja: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'south_west_link',
    x0: -12.02, x1: -8.86, z0: 13.76, z1: 15.64,
    baseY: 0,
    storeys: [
      { height: 0.95, inset: 0.0, material: 'red', bays: { side: 'E', pitch: 0.90 }, chhajja: true },
      { height: 0.78, inset: 0.04, material: 'red', bays: { side: 'E', pitch: 0.90 }, chhajja: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  // Pale courtyard screen wall peeking subtly behind upper east ramp in R01
  {
    id: 'south_ramp_pale_screen',
    x0: 13.05, x1: 14.15, z0: 5.80, z1: 8.80,
    baseY: 0,
    storeys: [
      { height: 1.54, inset: 0.0, material: 'ivory', bays: { side: 'E', pitch: 1.15 }, chhajja: true },
    ],
    roofParapet: 'cornice',
    source: 'INFERRED-REF',
  },

  // 3. Eastern Citadel & Gatehouse Precinct (way/803857383, 803781217, 803781228)
  // Note: North and South gatehouse wings flank the open portal tunnel (z = -5.85 to -4.15) cleanly!
  {
    id: 'east_gatehouse_north',
    x0: 12.10, x1: 13.85, z0: -10.50, z1: -5.95,
    baseY: 0,
    storeys: [
      { height: 1.46, inset: 0.0, material: 'red', bays: { side: 'EW', pitch: 0.95 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'east_gatehouse_south',
    x0: 13.55, x1: 15.05, z0: -4.05, z1: 3.30,
    baseY: 0,
    storeys: [
      { height: 1.10, inset: 0.0, material: 'red', bays: { side: 'W', pitch: 0.92 }, chhajja: true },
      { height: 0.58, inset: 0.06, material: 'red', bays: { side: 'EW', pitch: 0.92 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'east_citadel_core',
    x0: 10.55, x1: 12.22, z0: -5.84, z1: -0.04,
    baseY: 0,
    storeys: [
      { height: 1.15, inset: 0.0, material: 'red', colonnade: true, bays: { side: 'EW', pitch: 0.88 }, chhajja: true, brackets: true },
      { height: 0.95, inset: 0.05, material: 'red', bays: { side: 'EW', pitch: 0.88 }, chhajja: true, brackets: true },
      { height: 0.42, inset: 0.14, material: 'buff', bays: { side: 'EW', pitch: 0.95 }, chhajja: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'east_citadel_north_arm',
    x0: 12.22, x1: 13.54, z0: -5.20, z1: -3.60,
    baseY: 0,
    storeys: [
      { height: 1.20, inset: 0.0, material: 'red', bays: { side: 'NS', pitch: 0.90 }, chhajja: true },
      { height: 0.92, inset: 0.05, material: 'red', bays: { side: 'EW', pitch: 0.90 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },

  // 4. Two Distinctive Pale Rooftop Pavilions crowning South Palace (R01 skyline)
  {
    id: 'pale_pavilion_south_1',
    x0: -4.25, x1: -3.05, z0: 15.55, z1: 16.85,
    baseY: 3.01,
    storeys: [
      { height: 0.44, inset: 0.0, material: 'ivory', bays: { side: 'ALL', pitch: 0.52 }, chhajja: true },
    ],
    roofParapet: 'cornice',
    source: 'INFERRED-REF',
  },
  {
    id: 'pale_pavilion_south_2',
    x0: -2.60, x1: -1.40, z0: 15.55, z1: 16.85,
    baseY: 3.01,
    storeys: [
      { height: 0.44, inset: 0.0, material: 'ivory', bays: { side: 'ALL', pitch: 0.52 }, chhajja: true },
    ],
    roofParapet: 'cornice',
    source: 'INFERRED-REF',
  },

  // 5. Central-North Courtyard Range (way/803857357 Prachina Museum, 803857351, 803857376)
  {
    id: 'north_central_prachina',
    x0: -4.62, x1: 0.02, z0: -7.00, z1: -5.20,
    baseY: 0,
    storeys: [
      { height: 0.92, inset: 0.0, material: 'red', colonnade: true, bays: { side: 'NS', pitch: 0.94 }, chhajja: true, brackets: true },
      { height: 0.72, inset: 0.04, material: 'buff', bays: { side: 'NS', pitch: 0.94 }, chhajja: true },
    ],
    roofParapet: 'balustrade',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'north_central_upper',
    x0: -5.73, x1: 0.30, z0: -8.92, z1: -7.50,
    baseY: 0,
    storeys: [
      { height: 1.00, inset: 0.0, material: 'red', bays: { side: 'S', pitch: 0.96 }, chhajja: true, brackets: true },
      { height: 0.90, inset: 0.05, material: 'ivory', bays: { side: 'S', pitch: 0.96 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'north_pavilion_wing',
    x0: 4.04, x1: 7.65, z0: -14.94, z1: -13.45,
    baseY: 0,
    storeys: [
      { height: 0.84, inset: 0.0, material: 'red', colonnade: true, bays: { side: 'S', pitch: 0.92 }, chhajja: true },
      { height: 0.66, inset: 0.04, material: 'red', bays: { side: 'S', pitch: 0.92 }, chhajja: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'north_gate_lodge',
    x0: -2.31, x1: -0.96, z0: -18.10, z1: -17.41,
    baseY: 0,
    storeys: [
      { height: 1.25, inset: 0.0, material: 'red', bays: { side: 'S', pitch: 0.70 }, chhajja: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
];

/** Articulated cantilevered Jharokha balcony placements (varying style, scale & material). */
export const JHAROKHAS: readonly JharokhaSpec[] = [
  // South Palace East-facing facade (hero R01 skyline)
  { x: -0.95, y: 2.38, z: 15.40, ry: Math.PI * 0.5, variant: 'octagonal', scale: 1.08, material: 'red' },
  { x: -0.95, y: 2.38, z: 16.52, ry: Math.PI * 0.5, variant: 'wide', scale: 1.05, material: 'red' },
  { x: -0.95, y: 2.38, z: 17.64, ry: Math.PI * 0.5, variant: 'octagonal', scale: 1.08, material: 'red' },
  // South Palace North-facing facade
  { x: -1.90, y: 2.38, z: 14.83, ry: Math.PI, variant: 'octagonal', scale: 1.02, material: 'red' },
  { x: -3.10, y: 2.38, z: 14.83, ry: Math.PI, variant: 'wide', scale: 1.00, material: 'red' },
  { x: -4.20, y: 2.38, z: 14.83, ry: Math.PI, variant: 'octagonal', scale: 1.02, material: 'red' },
  // South-East Wing
  { x: 0.35, y: 1.48, z: 14.79, ry: Math.PI, variant: 'octagonal', scale: 0.95, material: 'red' },
  { x: 1.85, y: 1.48, z: 14.79, ry: Math.PI, variant: 'octagonal', scale: 0.95, material: 'red' },
  // SW Quadrangle East Wing (x = -3.42) & inner court (R07)
  { x: -3.42, y: 1.56, z: 8.55, ry: Math.PI * 0.5, variant: 'octagonal', scale: 1.00, material: 'red' },
  { x: -3.42, y: 1.56, z: 9.85, ry: Math.PI * 0.5, variant: 'wide', scale: 1.02, material: 'red' },
  { x: -3.42, y: 1.56, z: 11.15, ry: Math.PI * 0.5, variant: 'octagonal', scale: 1.00, material: 'red' },
  { x: -9.90, y: 1.60, z: 11.87, ry: Math.PI, variant: 'octagonal', scale: 0.96, material: 'red' },
  { x: -7.75, y: 1.60, z: 11.87, ry: Math.PI, variant: 'wide', scale: 1.04, material: 'red' },
  { x: -5.60, y: 1.60, z: 11.87, ry: Math.PI, variant: 'octagonal', scale: 0.96, material: 'red' },
  // Eastern Citadel (visible behind East Portal in R01)
  { x: 12.17, y: 1.58, z: -4.75, ry: Math.PI * 0.5, variant: 'octagonal', scale: 1.04, material: 'red' },
  { x: 12.17, y: 1.58, z: -2.95, ry: Math.PI * 0.5, variant: 'wide', scale: 1.06, material: 'red' },
  { x: 12.17, y: 1.58, z: -1.15, ry: Math.PI * 0.5, variant: 'octagonal', scale: 1.04, material: 'red' },
  { x: 12.08, y: 2.42, z: -3.90, ry: Math.PI * 0.5, variant: 'octagonal', scale: 0.92, material: 'buff' },
  { x: 12.08, y: 2.42, z: -1.80, ry: Math.PI * 0.5, variant: 'octagonal', scale: 0.92, material: 'buff' },
  // East Gatehouse South upper gallery
  { x: 14.99, y: 1.28, z: -2.30, ry: Math.PI * 0.5, variant: 'octagonal', scale: 0.90, material: 'red' },
  { x: 14.99, y: 1.28, z: -0.25, ry: Math.PI * 0.5, variant: 'octagonal', scale: 0.90, material: 'red' },
  // North-Central Prachina Court
  { x: -3.90, y: 1.32, z: -7.55, ry: 0, variant: 'octagonal', scale: 0.96, material: 'ivory' },
  { x: -2.20, y: 1.32, z: -7.55, ry: 0, variant: 'wide', scale: 0.98, material: 'ivory' },
  { x: -0.60, y: 1.32, z: -7.55, ry: 0, variant: 'octagonal', scale: 0.96, material: 'ivory' },
];

/** Rooftop Chhatri pavilion placements (varied scale, style, and stone family). */
export const CHHATRIS: readonly ChhatriSpec[] = [
  // Southern Palace skyline (R01 left)
  { x: -4.60, y: 3.01, z: 15.10, scale: 1.06, variant: 'octagonal', material: 'red' },
  { x: -1.20, y: 3.01, z: 15.10, scale: 1.08, variant: 'octagonal', material: 'red' },
  { x: -4.60, y: 3.01, z: 17.90, scale: 1.02, variant: 'octagonal', material: 'red' },
  { x: -1.20, y: 3.01, z: 17.90, scale: 1.02, variant: 'octagonal', material: 'red' },
  { x: 2.55, y: 2.18, z: 15.20, scale: 0.92, variant: 'square', material: 'red' },
  // SW Quadrangle
  { x: -11.55, y: 2.20, z: 7.36, scale: 0.96, variant: 'octagonal', material: 'ivory' },
  { x: -11.55, y: 2.85, z: 12.22, scale: 1.02, variant: 'octagonal', material: 'red' },
  { x: -3.78, y: 2.46, z: 7.38, scale: 0.96, variant: 'octagonal', material: 'red' },
  { x: -3.78, y: 2.85, z: 12.22, scale: 1.08, variant: 'octagonal', material: 'red' },
  // Eastern Citadel & Gatehouse (R01 right-center behind portal)
  { x: 10.90, y: 2.52, z: -5.35, scale: 0.98, variant: 'octagonal', material: 'red' },
  { x: 10.90, y: 2.52, z: -0.65, scale: 0.98, variant: 'octagonal', material: 'red' },
  { x: 13.15, y: 2.12, z: -4.85, scale: 0.94, variant: 'square', material: 'red' },
  { x: 14.35, y: 1.68, z: 2.75, scale: 0.88, variant: 'octagonal', material: 'red' },
  { x: 14.40, y: 1.46, z: -9.85, scale: 0.90, variant: 'octagonal', material: 'red' },
  // North-Central Court
  { x: -5.20, y: 1.90, z: -8.20, scale: 0.92, variant: 'square', material: 'ivory' },
  { x: -0.15, y: 1.90, z: -8.20, scale: 0.92, variant: 'square', material: 'ivory' },
  { x: 5.85, y: 1.50, z: -14.20, scale: 0.86, variant: 'octagonal', material: 'red' },
];

export const COURTYARD_PAVING: readonly { x0: number; x1: number; z0: number; z1: number }[] = [
  // SW Quadrangle inner court
  { x0: -11.08, x1: -4.22, z0: 7.78, z1: 11.82 },
  // Central Durbar / Anup-Prachina court
  { x0: -0.40, x1: 10.55, z0: -5.80, z1: 6.50 },
  // North open parade court
  { x0: -11.50, x1: 10.50, z0: -17.20, z1: -9.50 },
  // East portal inner forecourt (open sky after gateway tunnel, connecting north-south)
  { x0: 12.22, x1: 15.20, z0: -5.95, z1: -4.05 },
  // East outer approach forecourt apron
  { x0: 14.95, x1: 18.60, z0: -10.50, z1: 11.60 },
];

/** Physically plausible Dulmera red, buff, darkened recess, and lime-ivory tints (multiplied with CC0 textures). */
export const REALISM_PALETTE = {
  redSandstone: '#e5997f',      // Sunlit weathered Dulmera terracotta-red sandstone
  redSandstoneDark: '#c87b63',  // Plinth / lower weathering tint
  buffSandstone: '#f2e0c4',     // Warm mottled cream-buff ashlar portal & upper trim
  umberRecess: '#7f5748',       // Readable shaded stone inside arches, colonnades, window reveals
  warmIvory: '#efe6d5',         // Restrained lime-plaster rooftop pavilions & trim
  earthPaving: '#ebd8be',       // Compacted sunlit sandstone courtyard & approach forecourt
  daylightGround: '#c4ae94',    // Warm Rajasthan dusty plain ground helper
} as const;
