import {
  type BastionSpec,
  type ChhatriSpec,
  type JharokhaSpec,
  type PalaceWingSpec,
  type WallSegmentSpec,
} from './junagarh-realism-data';

/**
 * Phase 05.2B.4 — Reference-Matched Entrance Reconstruction & Visible Palace Elevations.
 *
 * Coordinate convention (inherited from 05.2B.1):
 * - 1 scene unit = 10 meters.
 * - +X = East (viewer side when looking straight at entrance), +Y = Up, +Z = South (Left in frontal view), -Z = North (Right in frontal view).
 */

export const V4_OUTER_CURTAIN_POINTS: readonly [number, number][] = [
  // East wall from NE corner bastion southward (continuous right-side defensive frontage)
  [13.08, -18.95], // 0: NE corner approach
  [14.10, -15.90], // 1: NE flank
  [14.88, -13.25], // 2: Right outer bastion shoulder
  [15.05, -10.02], // 3: Right wall into massive right portal bastion
  [15.32, -8.68],  // 4: Massive right portal bastion center
  [15.08, -7.32],  // 5: Right bastion south shoulder -> right connecting wall
  [15.08, -6.08],  // 6: East portal north/right jamb edge
  // Index 6 -> 7: East portal opening spanning z = [-6.08, -3.92]
  [15.10, -3.92],  // 7: East portal south/left jamb edge
  [15.10, -2.68],  // 8: Left connecting wall -> left bastion north shoulder
  [15.32, -1.60],  // 9: Left portal flanking bastion center
  // Index 9 -> 10: Ascending rampart run replaces flat wall so no duplicate horizontal wall pokes behind ramp
  [15.12, 10.10],  // 10: Upper ramp shoulder bastion center
  [14.79, 10.33],  // 11: East wall step-in shoulder
  [13.05, 10.28],  // 12: Step-in inner corner
  [13.14, 17.54],  // 13: SE flank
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

export const V4_CURTAIN_SEGMENTS: readonly WallSegmentSpec[] = (() => {
  const segs: WallSegmentSpec[] = [];
  for (let i = 0; i < V4_OUTER_CURTAIN_POINTS.length; i++) {
    if (i === 6 || i === 9) continue; // 6->7 East portal opening; 9->10 ascending rampart wall
    const [x0, z0] = V4_OUTER_CURTAIN_POINTS[i];
    const [x1, z1] = V4_OUTER_CURTAIN_POINTS[(i + 1) % V4_OUTER_CURTAIN_POINTS.length];
    const isPortalConnector = i === 5 || i === 7;
    const isRightEntranceWall = i === 1 || i === 2 || i === 3;
    segs.push({
      x0,
      z0,
      x1,
      z1,
      height: isPortalConnector ? 1.44 : isRightEntranceWall ? 1.38 : 1.26,
      thickness: isPortalConnector ? 0.54 : 0.48,
      hasMerlons: true,
      embrasureStep: isPortalConnector ? 0.42 : 0.88,
    });
  }
  return segs;
})();

/**
 * 37 Rounded Bastions (preserving historical 37-bastion perimeter count) with reference-matched
 * entrance flanking geometry and right-side continuity.
 */
export const V4_BASTIONS_37: readonly BastionSpec[] = [
  // 4 Major Corner Bastions [VERIFIED-OSM]
  { x: 12.60, z: -19.50, radius: 1.42, height: 1.40, heroSegments: 44, merlonCount: 16, source: 'VERIFIED-OSM' }, // NE
  { x: 12.65, z: 19.10, radius: 1.48, height: 1.42, heroSegments: 44, merlonCount: 16, source: 'VERIFIED-OSM' },  // SE
  { x: -12.70, z: 19.25, radius: 1.50, height: 1.42, heroSegments: 44, merlonCount: 16, source: 'VERIFIED-OSM' }, // SW
  { x: -12.55, z: -19.65, radius: 1.45, height: 1.40, heroSegments: 44, merlonCount: 16, source: 'VERIFIED-OSM' }, // NW

  // East Wall (10 intermediate bastions -> 12 total on E side incl. NE & SE corners)
  { x: 14.12, z: -16.05, radius: 0.78, height: 1.34, heroSegments: 40, merlonCount: 12, source: 'INFERRED-REF' }, // Right far flank
  { x: 14.92, z: -13.15, radius: 0.96, height: 1.44, heroSegments: 44, merlonCount: 14, source: 'INFERRED-REF' }, // Right curtain anchor bastion (Ref C)
  { x: 15.02, z: -10.85, radius: 0.68, height: 1.38, heroSegments: 40, merlonCount: 12, source: 'VERIFIED-OSM' }, // Right curtain intermediate drum
  { x: 15.36, z: -8.68, radius: 1.42, height: 1.54, heroSegments: 56, merlonCount: 18, source: 'VERIFIED-OSM' },  // Massive right flanking bastion (Ref B & C)
  { x: 15.34, z: -1.60, radius: 1.12, height: 1.52, heroSegments: 52, merlonCount: 16, source: 'VERIFIED-OSM' },  // Left flanking bastion (Ref A, B, C)
  { x: 15.30, z: 1.50, radius: 0.76, height: 1.24, heroSegments: 40, merlonCount: 12, source: 'VERIFIED-OSM' },   // Lower-ramp flank drum
  { x: 15.26, z: 5.55, radius: 0.80, height: 1.52, heroSegments: 40, merlonCount: 12, source: 'INFERRED-REF' },   // Upper-ramp flank drum
  { x: 15.12, z: 10.10, radius: 1.16, height: 1.88, heroSegments: 48, merlonCount: 16, source: 'VERIFIED-OSM' },  // Broad shoulder bastion at top of ramp (Ref C)
  { x: 13.12, z: 13.00, radius: 0.70, height: 1.28, source: 'INFERRED-REF' },
  { x: 13.16, z: 16.05, radius: 0.70, height: 1.28, source: 'INFERRED-REF' },

  // South Wall (7 intermediate bastions between SE and SW)
  { x: 9.20, z: 20.08, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 6.10, z: 20.12, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 3.00, z: 20.14, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -0.18, z: 20.32, radius: 0.90, height: 1.32, source: 'VERIFIED-OSM' },
  { x: -3.50, z: 20.12, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -6.60, z: 20.10, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -9.70, z: 20.08, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },

  // West Wall (9 intermediate bastions between SW and NW)
  { x: -16.12, z: 14.30, radius: 0.70, height: 1.28, source: 'INFERRED-REF' },
  { x: -16.32, z: 10.85, radius: 0.78, height: 1.30, source: 'VERIFIED-OSM' },
  { x: -16.32, z: 8.85, radius: 0.78, height: 1.30, source: 'VERIFIED-OSM' },
  { x: -16.35, z: 6.60, radius: 0.80, height: 1.30, source: 'VERIFIED-OSM' },
  { x: -13.62, z: 2.20, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: -13.62, z: -2.60, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: -14.08, z: -7.40, radius: 0.78, height: 1.28, source: 'VERIFIED-OSM' },
  { x: -13.58, z: -11.50, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },
  { x: -13.56, z: -15.20, radius: 0.66, height: 1.26, source: 'INFERRED-REF' },

  // North Wall (7 intermediate bastions between NW and NE)
  { x: -9.50, z: -20.76, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -6.40, z: -20.74, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -3.30, z: -20.72, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: -0.08, z: -20.92, radius: 0.88, height: 1.30, source: 'VERIFIED-OSM' },
  { x: 3.20, z: -20.70, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 6.30, z: -20.68, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
  { x: 9.40, z: -20.66, radius: 0.68, height: 1.26, source: 'INFERRED-REF' },
];

/**
 * Multi-Storey Palace Wings for Phase 05.2B.4:
 * - Inner gatehouse corridor (x = 11.70..15.42, z = -6.08..-3.92) stays 100% open at ground level.
 * - Behind the right bastion (z = -12.8..-6.2) and behind the central court (x = 9.4..11.6),
 *   multi-storey articulated palace elevations match References A, B, and C.
 */
export const V4_PALACE_WINGS: readonly PalaceWingSpec[] = [
  // 1. SW Palace Quadrangle (preserved from OSM way/803857343)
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

  // 2. Southern Palace Range (left skyline in Reference C)
  {
    id: 'south_palace_main',
    x0: -4.94, x1: -0.87, z0: 14.75, z1: 18.28,
    baseY: 0,
    storeys: [
      { height: 1.15, inset: 0.0, material: 'red', bays: { side: 'EW', pitch: 0.88 }, chhajja: true, brackets: true },
      { height: 1.02, inset: 0.04, material: 'red', colonnade: true, bays: { side: 'ALL', pitch: 0.78 }, chhajja: true, brackets: true },
      { height: 0.86, inset: 0.08, material: 'red', bays: { side: 'ALL', pitch: 0.78 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'south_east_wing',
    x0: -0.88, x1: 3.40, z0: 14.75, z1: 15.75,
    baseY: 0,
    storeys: [
      { height: 1.12, inset: 0.0, material: 'red', colonnade: true, bays: { side: 'NS', pitch: 0.85 }, chhajja: true, brackets: true },
      { height: 1.10, inset: 0.04, material: 'red', bays: { side: 'NS', pitch: 0.85 }, chhajja: true, brackets: true },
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
  // Articulated two-storey palace gallery behind upper east rampart (replaces blocky white screen)
  {
    id: 'south_ramp_palace_gallery',
    x0: 12.25, x1: 13.95, z0: 4.85, z1: 9.25,
    baseY: 0,
    storeys: [
      { height: 1.18, inset: 0.0, material: 'red', colonnade: true, bays: { side: 'E', pitch: 0.88 }, chhajja: true, brackets: true },
      { height: 0.92, inset: 0.05, material: 'buff', bays: { side: 'E', pitch: 0.88 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'INFERRED-REF',
  },

  // 3. Eastern Citadel & Right-Side Palace Elevations (visible behind gate, right bastion & rampart in Refs A, B, C)
  // Right-side multi-storey stepped palace ranges behind the massive right bastion (clear of gateway!)
  {
    id: 'east_gatehouse_north_inner',
    x0: 11.75, x1: 13.85, z0: -9.55, z1: -6.20,
    baseY: 0,
    storeys: [
      { height: 1.12, inset: 0.0, material: 'red', colonnade: true, bays: { side: 'EW', pitch: 0.90 }, chhajja: true, brackets: true },
      { height: 0.92, inset: 0.04, material: 'red', bays: { side: 'EW', pitch: 0.88 }, chhajja: true, brackets: true },
      { height: 0.64, inset: 0.10, material: 'buff', bays: { side: 'EW', pitch: 0.90 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'east_gatehouse_north_outer',
    x0: 12.15, x1: 13.65, z0: -12.60, z1: -9.55,
    baseY: 0,
    storeys: [
      { height: 1.08, inset: 0.0, material: 'red', colonnade: true, bays: { side: 'EW', pitch: 0.94 }, chhajja: true, brackets: true },
      { height: 0.86, inset: 0.05, material: 'red', bays: { side: 'EW', pitch: 0.92 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  // Right-side upper setback pavilion block (rising behind right bastion skyline in Ref C)
  {
    id: 'east_right_upper_wing',
    x0: 9.80, x1: 11.75, z0: -11.40, z1: -6.30,
    baseY: 0,
    storeys: [
      { height: 1.16, inset: 0.0, material: 'red', bays: { side: 'EW', pitch: 0.95 }, chhajja: true },
      { height: 0.96, inset: 0.05, material: 'red', bays: { side: 'EW', pitch: 0.90 }, chhajja: true, brackets: true },
      { height: 0.68, inset: 0.10, material: 'red', bays: { side: 'EW', pitch: 0.90 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'INFERRED-REF',
  },
  // Left-of-passage inner gatehouse gallery behind ascending rampart (clear of z = -6.08..-3.92)
  {
    id: 'east_gatehouse_south',
    x0: 13.30, x1: 14.85, z0: -3.82, z1: 4.55,
    baseY: 0,
    storeys: [
      { height: 1.10, inset: 0.0, material: 'red', colonnade: true, bays: { side: 'EW', pitch: 0.90 }, chhajja: true, brackets: true },
      { height: 0.72, inset: 0.06, material: 'red', bays: { side: 'EW', pitch: 0.90 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  // Central citadel elevation behind the open inner courtyard (x = 9.55..11.55, framed through open archway!)
  {
    id: 'east_citadel_core',
    x0: 9.55, x1: 11.55, z0: -6.30, z1: 0.25,
    baseY: 0,
    storeys: [
      { height: 1.18, inset: 0.0, material: 'red', colonnade: true, bays: { side: 'EW', pitch: 0.86 }, chhajja: true, brackets: true },
      { height: 0.98, inset: 0.05, material: 'red', bays: { side: 'EW', pitch: 0.86 }, chhajja: true, brackets: true },
      { height: 0.62, inset: 0.12, material: 'buff', bays: { side: 'EW', pitch: 0.88 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },
  {
    id: 'east_citadel_south_arm',
    x0: 11.55, x1: 13.25, z0: -3.80, z1: -1.10,
    baseY: 0,
    storeys: [
      { height: 1.24, inset: 0.0, material: 'red', bays: { side: 'NS', pitch: 0.88 }, chhajja: true },
      { height: 0.96, inset: 0.05, material: 'red', bays: { side: 'EW', pitch: 0.88 }, chhajja: true, brackets: true },
    ],
    roofParapet: 'merlons',
    source: 'VERIFIED-OSM',
  },

  // 4. Two Distinctive Pale Rooftop Pavilions crowning South Palace
  {
    id: 'pale_pavilion_south_1',
    x0: -4.25, x1: -3.05, z0: 15.55, z1: 16.85,
    baseY: 3.03,
    storeys: [
      { height: 0.44, inset: 0.0, material: 'ivory', bays: { side: 'ALL', pitch: 0.52 }, chhajja: true },
    ],
    roofParapet: 'cornice',
    source: 'INFERRED-REF',
  },
  {
    id: 'pale_pavilion_south_2',
    x0: -2.60, x1: -1.40, z0: 15.55, z1: 16.85,
    baseY: 3.03,
    storeys: [
      { height: 0.44, inset: 0.0, material: 'ivory', bays: { side: 'ALL', pitch: 0.52 }, chhajja: true },
    ],
    roofParapet: 'cornice',
    source: 'INFERRED-REF',
  },

  // 5. Central-North Courtyard Range (preserved OSM footprints)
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

export const V4_JHAROKHAS: readonly JharokhaSpec[] = [
  // South Palace East-facing facade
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
  // SW Quadrangle East Wing & inner court
  { x: -3.42, y: 1.56, z: 8.55, ry: Math.PI * 0.5, variant: 'octagonal', scale: 1.00, material: 'red' },
  { x: -3.42, y: 1.56, z: 9.85, ry: Math.PI * 0.5, variant: 'wide', scale: 1.02, material: 'red' },
  { x: -3.42, y: 1.56, z: 11.15, ry: Math.PI * 0.5, variant: 'octagonal', scale: 1.00, material: 'red' },
  { x: -9.90, y: 1.60, z: 11.87, ry: Math.PI, variant: 'octagonal', scale: 0.96, material: 'red' },
  { x: -7.75, y: 1.60, z: 11.87, ry: Math.PI, variant: 'wide', scale: 1.04, material: 'red' },
  { x: -5.60, y: 1.60, z: 11.87, ry: Math.PI, variant: 'octagonal', scale: 0.96, material: 'red' },
  // Eastern Citadel & Right Palace Range (visible behind entrance & right bastion in Refs A, B, C)
  { x: 11.50, y: 1.62, z: -5.15, ry: Math.PI * 0.5, variant: 'octagonal', scale: 1.04, material: 'red' },
  { x: 11.50, y: 1.62, z: -3.10, ry: Math.PI * 0.5, variant: 'wide', scale: 1.06, material: 'red' },
  { x: 11.50, y: 1.62, z: -1.10, ry: Math.PI * 0.5, variant: 'octagonal', scale: 1.04, material: 'red' },
  { x: 11.40, y: 2.45, z: -4.40, ry: Math.PI * 0.5, variant: 'octagonal', scale: 0.92, material: 'buff' },
  { x: 11.40, y: 2.45, z: -1.85, ry: Math.PI * 0.5, variant: 'octagonal', scale: 0.92, material: 'buff' },
  { x: 13.78, y: 1.72, z: -11.10, ry: Math.PI * 0.5, variant: 'octagonal', scale: 1.00, material: 'red' },
  { x: 13.78, y: 1.72, z: -8.90, ry: Math.PI * 0.5, variant: 'wide', scale: 1.02, material: 'red' },
  { x: 13.78, y: 1.72, z: -6.95, ry: Math.PI * 0.5, variant: 'octagonal', scale: 1.00, material: 'red' },
  // East Gatehouse South upper gallery & Rampart palace gallery
  { x: 14.78, y: 1.44, z: -2.10, ry: Math.PI * 0.5, variant: 'octagonal', scale: 0.90, material: 'red' },
  { x: 14.78, y: 1.44, z: 0.65, ry: Math.PI * 0.5, variant: 'octagonal', scale: 0.90, material: 'red' },
  { x: 13.88, y: 1.65, z: 6.35, ry: Math.PI * 0.5, variant: 'wide', scale: 0.96, material: 'buff' },
  // North-Central Prachina Court
  { x: -3.90, y: 1.32, z: -7.55, ry: 0, variant: 'octagonal', scale: 0.96, material: 'ivory' },
  { x: -2.20, y: 1.32, z: -7.55, ry: 0, variant: 'wide', scale: 0.98, material: 'ivory' },
  { x: -0.60, y: 1.32, z: -7.55, ry: 0, variant: 'octagonal', scale: 0.96, material: 'ivory' },
];

export const V4_CHHATRIS: readonly ChhatriSpec[] = [
  // Southern Palace skyline
  { x: -4.60, y: 3.03, z: 15.10, scale: 1.06, variant: 'octagonal', material: 'red' },
  { x: -1.20, y: 3.03, z: 15.10, scale: 1.08, variant: 'octagonal', material: 'red' },
  { x: -4.60, y: 3.03, z: 17.90, scale: 1.02, variant: 'octagonal', material: 'red' },
  { x: -1.20, y: 3.03, z: 17.90, scale: 1.02, variant: 'octagonal', material: 'red' },
  { x: 2.55, y: 2.22, z: 15.20, scale: 0.92, variant: 'square', material: 'red' },
  // SW Quadrangle
  { x: -11.55, y: 2.20, z: 7.36, scale: 0.96, variant: 'octagonal', material: 'ivory' },
  { x: -11.55, y: 2.85, z: 12.22, scale: 1.02, variant: 'octagonal', material: 'red' },
  { x: -3.78, y: 2.46, z: 7.38, scale: 0.96, variant: 'octagonal', material: 'red' },
  { x: -3.78, y: 2.85, z: 12.22, scale: 1.08, variant: 'octagonal', material: 'red' },
  // Eastern Citadel & Right Palace Skyline (Ref A, B, C)
  { x: 10.10, y: 2.78, z: -5.65, scale: 1.02, variant: 'octagonal', material: 'red' },
  { x: 10.10, y: 2.78, z: -0.55, scale: 1.02, variant: 'octagonal', material: 'red' },
  { x: 13.35, y: 2.08, z: -11.95, scale: 0.94, variant: 'octagonal', material: 'buff' },
  { x: 13.35, y: 2.68, z: -6.85, scale: 0.98, variant: 'octagonal', material: 'buff' },
  { x: 10.45, y: 2.80, z: -10.60, scale: 0.96, variant: 'square', material: 'red' },
  { x: 12.40, y: 2.20, z: -2.25, scale: 0.94, variant: 'square', material: 'red' },
  { x: 13.45, y: 2.10, z: 5.45, scale: 0.92, variant: 'octagonal', material: 'buff' },
  { x: 13.45, y: 2.10, z: 8.65, scale: 0.92, variant: 'octagonal', material: 'buff' },
  // North-Central Court
  { x: -5.20, y: 1.90, z: -8.20, scale: 0.92, variant: 'square', material: 'ivory' },
  { x: -0.15, y: 1.90, z: -8.20, scale: 0.92, variant: 'square', material: 'ivory' },
  { x: 5.85, y: 1.50, z: -14.20, scale: 0.86, variant: 'octagonal', material: 'red' },
];

export const V4_COURTYARD_PAVING: readonly { x0: number; x1: number; z0: number; z1: number }[] = [
  // SW Quadrangle inner court
  { x0: -11.08, x1: -4.22, z0: 7.78, z1: 11.82 },
  // Central Durbar / Anup-Prachina court (continuous up to citadel core & inner gatehouse court)
  { x0: -0.40, x1: 11.55, z0: -5.80, z1: 6.50 },
  // North open parade court
  { x0: -11.50, x1: 10.50, z0: -17.20, z1: -9.50 },
  // East portal inner forecourt (open sky after gateway tunnel, connecting north-south & west into citadel court)
  { x0: 11.55, x1: 15.42, z0: -6.20, z1: -3.80 },
  // Continuous East outer entrance & enclosure apron (extends cleanly across full left/right frontage)
  { x0: 14.80, x1: 20.60, z0: -14.00, z1: 13.10 },
];
