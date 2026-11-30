/**
 * Spatial scaffold for Junagarh Fort, Bikaner (Phase 05.2B).
 *
 * Coordinate convention:
 * - 1 scene unit = 10 meters (isolated architectural review scale).
 * - Origin (0, 0, 0) = centroid of OSM way/126998139 (73.318045 E, 28.022202 N).
 * - Axes: +X east, +Y up, +Z south.
 *
 * Epistemic tagging:
 * - [VERIFIED-OSM]   Footprint vertices/bounds extracted from OSM way/126998139 and interior building ways.
 * - [VERIFIED-HIST]  37-bastion count, plains-fort typology, eastern main entrance orientation, Dulmera red & pale buff stone.
 * - [INFERRED-REF]   Wall heights, batter, ascending ramp slope, palace storey heights, rooftop pavilion profiles, and 24 intermediate flank bastion locations.
 */

export type ConfidenceTag = 'VERIFIED-OSM' | 'VERIFIED-HIST' | 'INFERRED-REF';

export interface WallSegment {
  readonly x0: number;
  readonly z0: number;
  readonly x1: number;
  readonly z1: number;
  readonly height: number;
  readonly thickness: number;
  readonly hasMerlons: boolean;
}

export interface BastionSpec {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly height: number;
  readonly source: ConfidenceTag;
}

export interface PalaceVolume {
  readonly id: string;
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly baseY: number;
  readonly height: number;
  readonly tier: 'lower' | 'upper' | 'ivory';
  readonly recessedBays?: { side: 'N' | 'S' | 'E' | 'W'; count: number; rows: number };
  readonly eave?: boolean;
  readonly source: ConfidenceTag;
}

/** [VERIFIED-OSM] Simplified outer curtain loop (clockwise in XZ: +X east, +Z south), 1 unit = 10 m. */
export const OUTER_CURTAIN_POINTS: readonly [number, number][] = [
  // East wall from NE bastion southward
  [13.10, -18.92],
  [13.09, -10.63],
  [14.18, -10.10],
  [14.17, -7.17],
  [15.20, -6.85], // East portal right bastion shoulder
  [15.32, -5.17], // East portal north jamb
  // Gap from z=-5.17 to z=-3.10 bridged by East Portal structure
  [15.32, -3.10], // East portal south jamb
  [15.31, 0.29],
  [15.34, 3.28],
  [15.51, 9.38],  // East wall step-in shoulder
  [14.82, 10.29],
  [13.08, 10.25],
  [13.17, 17.49],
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

/** Curtain wall specs along OUTER_CURTAIN_POINTS (skipping portal gap index 5 -> 6). */
export const CURTAIN_SEGMENTS: readonly WallSegment[] = (() => {
  const segs: WallSegment[] = [];
  for (let i = 0; i < OUTER_CURTAIN_POINTS.length; i++) {
    if (i === 5) continue; // East portal opening occupies z = [-5.17, -3.10]
    const [x0, z0] = OUTER_CURTAIN_POINTS[i];
    const [x1, z1] = OUTER_CURTAIN_POINTS[(i + 1) % OUTER_CURTAIN_POINTS.length];
    segs.push({ x0, z0, x1, z1, height: 1.22, thickness: 0.44, hasMerlons: true });
  }
  return segs;
})();

/**
 * 37 Rounded Bastions (Burjs) around the perimeter:
 * - 13 positions grounded directly in OSM way/126998139 projections/corners [VERIFIED-OSM]
 * - 24 intermediate flank bastions placed along curtain runs to honor the documented 37-bastion count [INFERRED-REF]
 */
export const BASTIONS_37: readonly BastionSpec[] = [
  // 4 Major Corner Bastions [VERIFIED-OSM]
  { x: 12.60, z: -19.50, radius: 1.38, height: 1.36, source: 'VERIFIED-OSM' }, // NE
  { x: 12.65, z: 19.10, radius: 1.48, height: 1.38, source: 'VERIFIED-OSM' },  // SE
  { x: -12.70, z: 19.25, radius: 1.50, height: 1.40, source: 'VERIFIED-OSM' }, // SW
  { x: -12.55, z: -19.65, radius: 1.45, height: 1.36, source: 'VERIFIED-OSM' }, // NW

  // East Wall (10 bastions between NE and SE; total on E side incl. corners = 12)
  { x: 13.15, z: -16.10, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: 13.15, z: -12.90, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: 14.22, z: -9.60, radius: 0.72, height: 1.28, source: 'VERIFIED-OSM' },  // East step-out shoulder
  { x: 15.35, z: -6.85, radius: 1.16, height: 1.36, source: 'VERIFIED-OSM' },  // Large bastion right of East Portal (R01)
  { x: 15.42, z: -2.05, radius: 0.84, height: 1.30, source: 'VERIFIED-OSM' },  // Left flanking bastion of East Portal (R01)
  { x: 15.45, z: 1.05, radius: 0.74, height: 1.28, source: 'VERIFIED-OSM' },   // Ramp flank bastion
  { x: 15.42, z: 4.55, radius: 0.70, height: 1.28, source: 'INFERRED-REF' },
  { x: 15.45, z: 8.40, radius: 0.74, height: 1.28, source: 'VERIFIED-OSM' },   // East step-in salient bastion
  { x: 13.15, z: 12.50, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: 13.18, z: 15.80, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },

  // South Wall (7 intermediate bastions between SE and SW)
  { x: 9.20, z: 20.08, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 6.10, z: 20.12, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 3.00, z: 20.14, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -0.18, z: 20.32, radius: 0.88, height: 1.30, source: 'VERIFIED-OSM' },  // South central axial bastion
  { x: -3.50, z: 20.12, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -6.60, z: 20.10, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -9.70, z: 20.08, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },

  // West Wall (8 intermediate bastions between SW and NW, incl. 3 Chand Pol cluster drums)
  { x: -16.12, z: 14.30, radius: 0.70, height: 1.28, source: 'INFERRED-REF' },
  { x: -16.32, z: 10.85, radius: 0.76, height: 1.30, source: 'VERIFIED-OSM' }, // Chand Pol S
  { x: -16.32, z: 8.85, radius: 0.76, height: 1.30, source: 'VERIFIED-OSM' },  // Chand Pol mid
  { x: -16.35, z: 6.60, radius: 0.78, height: 1.30, source: 'VERIFIED-OSM' },  // Chand Pol N
  { x: -13.62, z: 2.20, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: -13.62, z: -2.60, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: -14.08, z: -7.40, radius: 0.76, height: 1.28, source: 'VERIFIED-OSM' }, // West mid salient
  { x: -13.58, z: -11.50, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: -13.56, z: -15.20, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },

  // North Wall (7 intermediate bastions between NW and NE)
  { x: -9.50, z: -20.76, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -6.40, z: -20.74, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -3.30, z: -20.72, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -0.08, z: -20.92, radius: 0.86, height: 1.30, source: 'VERIFIED-OSM' }, // North central axial bastion
  { x: 3.20, z: -20.70, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 6.30, z: -20.68, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 9.40, z: -20.66, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
];

/**
 * Multi-level Palace Masses around the 3 Open Courtyard Voids.
 * Footprints follow OSM interior ways; vertical heights & setbacks are [INFERRED-REF] from R01 & R06–R08.
 */
export const PALACE_VOLUMES: readonly PalaceVolume[] = [
  // 1. SW Palace Quadrangle (way/803857343 — 4 wings surrounding open SW courtyard)
  {
    id: 'sw_quad_west',
    x0: -11.96, x1: -11.15, z0: 7.00, z1: 12.62,
    baseY: 0, height: 2.18, tier: 'lower', eave: true,
    recessedBays: { side: 'E', count: 5, rows: 2 },
    source: 'VERIFIED-OSM',
  },
  {
    id: 'sw_quad_north',
    x0: -11.15, x1: -3.38, z0: 7.00, z1: 7.72,
    baseY: 0, height: 2.10, tier: 'lower', eave: true,
    recessedBays: { side: 'S', count: 6, rows: 2 },
    source: 'VERIFIED-OSM',
  },
  {
    id: 'sw_quad_south',
    x0: -11.96, x1: -3.38, z0: 11.82, z1: 12.62,
    baseY: 0, height: 2.38, tier: 'upper', eave: true,
    recessedBays: { side: 'N', count: 6, rows: 2 },
    source: 'VERIFIED-OSM',
  },
  {
    id: 'sw_quad_east',
    x0: -4.15, x1: -3.38, z0: 7.72, z1: 11.82,
    baseY: 0, height: 2.48, tier: 'upper', eave: true,
    recessedBays: { side: 'E', count: 4, rows: 2 },
    source: 'VERIFIED-OSM',
  },
  // Stepped upper clerestory / terrace gallery on SW Quadrangle South-East corner (visible skyline in R01)
  {
    id: 'sw_quad_upper_gallery',
    x0: -9.80, x1: -3.65, z0: 11.75, z1: 12.55,
    baseY: 2.38, height: 0.42, tier: 'upper', eave: true,
    source: 'INFERRED-REF',
  },

  // 2. Southern Palace & Rampart Range (way/803857338–803857341 & way/803857334–803857335)
  // Prominent multi-storey palace range rising behind the left side of the east approach (R01)
  {
    id: 'south_palace_main',
    x0: -4.94, x1: -0.87, z0: 14.73, z1: 18.24,
    baseY: 0, height: 2.32, tier: 'lower', eave: true,
    recessedBays: { side: 'E', count: 3, rows: 2 },
    source: 'VERIFIED-OSM',
  },
  {
    id: 'south_palace_upper',
    x0: -4.55, x1: -1.15, z0: 15.05, z1: 17.85,
    baseY: 2.32, height: 0.56, tier: 'upper', eave: true,
    recessedBays: { side: 'E', count: 3, rows: 1 },
    source: 'INFERRED-REF',
  },
  {
    id: 'south_east_wing',
    x0: -0.88, x1: 3.03, z0: 14.73, z1: 15.60,
    baseY: 0, height: 2.05, tier: 'upper', eave: true,
    recessedBays: { side: 'N', count: 3, rows: 2 },
    source: 'VERIFIED-OSM',
  },
  {
    id: 'south_east_terrace',
    x0: 3.73, x1: 7.45, z0: 17.05, z1: 18.16,
    baseY: 0, height: 1.85, tier: 'lower', eave: true,
    source: 'VERIFIED-OSM',
  },
  {
    id: 'south_west_link',
    x0: -12.02, x1: -8.86, z0: 13.76, z1: 15.64,
    baseY: 0, height: 1.75, tier: 'lower',
    source: 'VERIFIED-OSM',
  },

  // 3. Eastern Citadel & Entrance Palace Precinct (way/803781217, 803857383, 803781228)
  {
    id: 'east_gatehouse_wing',
    x0: 13.75, x1: 15.10, z0: -4.90, z1: 3.30,
    baseY: 0, height: 1.66, tier: 'lower', eave: true,
    recessedBays: { side: 'W', count: 5, rows: 1 },
    source: 'VERIFIED-OSM',
  },
  {
    id: 'east_citadel_core',
    x0: 10.57, x1: 12.12, z0: -5.83, z1: -0.05,
    baseY: 0, height: 2.35, tier: 'lower', eave: true,
    recessedBays: { side: 'E', count: 5, rows: 2 },
    source: 'VERIFIED-OSM',
  },
  {
    id: 'east_citadel_north_arm',
    x0: 12.12, x1: 13.57, z0: -5.10, z1: -3.68,
    baseY: 0, height: 2.15, tier: 'upper', eave: true,
    source: 'VERIFIED-OSM',
  },
  {
    id: 'east_citadel_upper',
    x0: 10.75, x1: 12.05, z0: -5.45, z1: -0.85,
    baseY: 2.35, height: 0.58, tier: 'upper', eave: true,
    recessedBays: { side: 'E', count: 4, rows: 1 },
    source: 'INFERRED-REF',
  },
  {
    id: 'east_citadel_tower',
    x0: 10.85, x1: 12.00, z0: -3.20, z1: -1.60,
    baseY: 2.93, height: 0.48, tier: 'ivory', eave: true,
    source: 'INFERRED-REF',
  },
  {
    id: 'ne_bastion_range',
    x0: 12.55, x1: 14.35, z0: -10.50, z1: -6.30,
    baseY: 0, height: 1.72, tier: 'lower', eave: true,
    source: 'VERIFIED-OSM',
  },

  // 4. Two Distinctive Pale Rooftop Pavilions crowning the Southern/SW skyline (R01 benchmark)
  {
    id: 'pale_pavilion_south_1',
    x0: -4.15, x1: -2.95, z0: 15.65, z1: 16.95,
    baseY: 2.88, height: 0.52, tier: 'ivory', eave: true,
    source: 'INFERRED-REF',
  },
  {
    id: 'pale_pavilion_south_2',
    x0: -2.50, x1: -1.35, z0: 15.65, z1: 16.95,
    baseY: 2.88, height: 0.52, tier: 'ivory', eave: true,
    source: 'INFERRED-REF',
  },

  // 5. Central-North Courtyard Range (way/803857357 Prachina Museum, 803857351, 803857376)
  {
    id: 'north_central_prachina',
    x0: -4.62, x1: 0.02, z0: -6.99, z1: -5.25,
    baseY: 0, height: 1.62, tier: 'lower', eave: true,
    recessedBays: { side: 'S', count: 4, rows: 1 },
    source: 'VERIFIED-OSM',
  },
  {
    id: 'north_central_upper',
    x0: -5.73, x1: 0.30, z0: -8.90, z1: -7.50,
    baseY: 0, height: 1.88, tier: 'upper', eave: true,
    recessedBays: { side: 'S', count: 5, rows: 2 },
    source: 'VERIFIED-OSM',
  },
  {
    id: 'north_pavilion_wing',
    x0: 4.05, x1: 7.66, z0: -14.91, z1: -13.42,
    baseY: 0, height: 1.48, tier: 'lower', eave: true,
    recessedBays: { side: 'S', count: 3, rows: 1 },
    source: 'VERIFIED-OSM',
  },
  {
    id: 'north_gate_lodge',
    x0: -2.31, x1: -0.96, z0: -18.10, z1: -17.41,
    baseY: 0, height: 1.38, tier: 'lower',
    source: 'VERIFIED-OSM',
  },
];

/** Open-sky Courtyard Paving Pads (leaving central voids genuinely open above). */
export const COURTYARD_PAVING: readonly { x0: number; x1: number; z0: number; z1: number }[] = [
  // SW Quadrangle inner court
  { x0: -11.15, x1: -4.15, z0: 7.72, z1: 11.82 },
  // Central Durbar / Anup-Prachina court
  { x0: 0.40, x1: 10.55, z0: -5.80, z1: 6.50 },
  // North open parade court
  { x0: -11.50, x1: 10.50, z0: -17.20, z1: -9.50 },
  // East entrance approach forecourt
  { x0: 15.20, x1: 17.75, z0: -7.20, z1: 9.80 },
];

/**
 * Restrained architectural palette sampled from R01, R03–R08, and Phase 05.1 palette.json.
 * Matte, warm, physically plausible sandstone tones — no neon, orange, or plastic highlights.
 */
export const JUNAGARH_PALETTE = {
  redSandstone: '#9c523f',      // Dulmera weathered terracotta-red walls & bastions
  redSandstoneDeep: '#844232',  // Subtle vertical plinth / joint tone
  buffSandstone: '#cbb08a',     // Muted warm buff portal surround & upper palace storeys
  umberRecess: '#472b21',       // Dark umber recessed portal vault & arcade bays
  warmIvory: '#ded1ba',         // Restrained warm ivory rooftop pavilions, chhatri domes, wall insets
  earthPaving: '#ae8762',       // Warm compacted courtyard & forecourt paving
  inspectionGround: '#7a5943',  // Neutral warm-earth standalone inspection floor
} as const;
