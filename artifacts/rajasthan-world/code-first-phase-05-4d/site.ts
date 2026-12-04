import anchors from '../code-first-phase-05-1/foundation/data/anchors.json';

export const anchor = anchors.chapters.find(({ chapter }) => chapter === 2)!;

export type Level = readonly [x: number, z: number, y: number];

// North-up interpretation of roof-edge positions. One unit is one metre.
export const crest: Level[] = [
  [62,-169,113], [81,-155,113], [78,-124,114], [75,-91,114], [72,-51,113],
  [63,-12,112], [50,25,110], [40,49,108], [22,77,106], [5,96,104],
  [-35,111,102], [-65,133,101], [-95,149,103], [-112,161,105],
  [-143,164,105], [-173,160,104], [-207,163,104], [-210,149,103],
  [-202,136,103], [-175,121,103], [-155,112,103], [-143,97,105],
  [-124,88,106], [-103,81,108], [-88,64,109], [-72,53,110],
  [-57,38,112], [-50,18,112], [-36,-3,114], [-27,-27,115],
  [-23,-58,117], [-12,-80,119], [0,-102,120], [13,-117,121],
  [23,-137,121], [44,-151,119], [43,-163,116],
];

export const garden: Level[] = [
  [-175,-139,62], [-135,-123,64], [-96,-107,65], [-47,-104,69],
  [-62,-76,66], [-92,-48,60], [-124,-17,55], [-166,27,49],
  [-187,-12,47], [-212,-30,48], [-246,-49,49], [-257,-55,50],
  [-253,-68,54], [-229,-76,55], [-208,-95,58], [-193,-117,60],
];

export const lowerApproach: Level[] = [
  [122,-188,84], [101,-190,84.4], [75,-192,85.4], [57,-188,86.4],
  [29,-175,87.5], [2,-154,89.5], [-23,-130,92], [-45,-101,94.5],
  [-44,-91,96], [-34,-94,97], [-21,-110,98.5], [1,-122,101.5],
  [26,-134,105], [49,-146,108.5], [65,-147,110.6], [72,-133,113.5],
  [72,-107,114.8], [68,-81,115.4], [64,-63,115], [61,-40,114],
];

export const gardenApproach: Level[] = [
  [-266,137,18], [-240,103,28], [-219,83,33], [-201,57,39],
  [-174,34,47], [-148,8,52], [-122,-17,57], [-99,-43,63],
  [-83,-62,68], [-70,-81,72], [-71,-89,77], [-59,-103,82],
  [-54,-114,87], [-45,-101,94.5],
];

// Inspected native-metre composition derived from the owner image.
export const forecourt = { x: 129, z: -48, floor: 57.3, wall: 82.4, towerSpacing: 22.1, towerRadius: 11.9 };
export const bridge: Level[] = [
  [221,-48,33.1],[206,-48,37.3],[187,-48,43.4],[169,-48,51.9],[149,-48,56.1],[117,-48,57.3],
];
export const northReturn: Level[] = [
  [82,-125,84],[96,-128,78.6],[113,-119,79.8],[132,-105,83.0],[139,-86,82.7],[134,-70,82.4],
];
export const southReturn: Level[] = [
  [134,-26,82.4],[140,-11,82.7],[135,10,83.3],[122,27,84.5],[105,35,86.5],
  [91,46,89.6],[67,51,94.2],
];
export const westShelf: Level[] = [[73,-132,100],[87,-117,97],[97,-102,95.6],[108,-93,91.7],[112,-74,91.4]];
export const eastShelf: Level[] = [[108,-28,93.4],[108,-11,93.7],[99,4,97.0],[85,13,99.3],[67,33,104]];

export const gates = [
  { name: 'Jai Pol', index: 2, width: 5.4, height: 10.8, depth: 5, color: 'trim' },
  { name: 'Dedh Kangra Pol', index: 5, width: 4.2, height: 8.5, depth: 4.4, color: 'defense' },
  { name: 'Amriti Pol', index: 10, width: 3.8, height: 7.1, depth: 4, color: 'defense' },
  { name: 'Loha Pol', index: 13, width: 4.1, height: 10.2, depth: 5.2, color: 'trim' },
] as const;

export function nearest(points: Level[], x: number, z: number, closed = false) {
  let distance = Infinity, y = 0, inside = false;
  for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
    const [ax, az, ay] = points[i], [bx, bz, by] = points[(i + 1) % points.length];
    const dx = bx - ax, dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const squared = (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2;
    if (squared < distance) {
      distance = squared;
      y = ay + t * (by - ay);
    }
    if (closed && (az > z) !== (bz > z) && x < ax + (z - az) * dx / dz) inside = !inside;
  }
  return { distance: Math.sqrt(distance), y, inside };
}

export const noise = (x: number, z: number) => {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return value - Math.floor(value);
};

export function field(x: number, z: number, scale: number) {
  const u = x / scale, v = z / scale, i = Math.floor(u), j = Math.floor(v);
  const a = u - i, b = v - j;
  const s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
  return (noise(i,j) * (1-s) + noise(i+1,j) * s) * (1-t)
    + (noise(i,j+1) * (1-s) + noise(i+1,j+1) * s) * t;
}

const smooth = (low: number, high: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
};

export function rockHeight(x: number, z: number) {
  const rim = nearest(crest, x, z, true);
  const apron = nearest(garden, x, z, true);
  const warp = (field(x,z,28)-.5)*13;
  const faultAxis = x*.60 + z*.74 + warp;
  const downSlope = z*.63-x*.30;
  const ribs = field(faultAxis,downSlope*.34,8);
  const cuts = 1 - Math.abs(2*field(faultAxis+8,downSlope*.39,4.3)-1);
  const broadJoint = Math.abs(2*field(faultAxis*.74+6,downSlope*.22,12)-1);
  const wedge = field(faultAxis+16,downSlope*.43,15);
  const rough = (field(x,z,31)-.48)*12 + (ribs-.46)*11 + (wedge-.44)*11
              + (field(x,z,4.2)-.5)*6.6 - cuts**6*7.5 - broadJoint**4*5.6;

  const toe = 4 + field(x,z,85)*6 + field(x,z,37)*3;
  const slopeWidth = 90 + 22*field(x,z,66) - (x < -110 && z < 25 ? 16 : 0);
  const drop = rim.distance / slopeWidth;
  const exposure = (1-smooth(.63,1.16,drop)) * smooth(0,9,rim.distance);
  const fall = (1 - smooth(-.17,1.07,drop ** .57));
  const escarpment = toe + (rim.y - 23 - toe) * fall;
  const ledge = (escarpment + x*.135-z*.096 + field(x,z,17)*3.0) / 3.45;
  const octave = ledge - Math.floor(ledge);
  const stepped = smooth(.26,.49,octave) - octave;
  const strata = stepped * (4.8 + field(x,z,24)*2.2);
  const upper = rim.inside
    ? rim.y - 26 + smooth(3.4,12,rim.distance) * 22.8
    : escarpment + exposure * (rough + strata);
  const lower = apron.inside
    ? apron.y - 10 + smooth(0,9,apron.distance) * 8.5
    : toe + (apron.y - 10 - toe) * (1 - smooth(0,66,apron.distance)) + rough * (1 - smooth(0,66,apron.distance));
  const northButtress = Math.max(0, 1 - Math.hypot((x - 110) / 120, (z + 215) / 103));
  let height = Math.max(upper, lower, toe + northButtress ** .82 * 74);
  for (const chain of [lowerApproach, gardenApproach]) {
    const path = nearest(chain, x, z);
    const blend = 1 - smooth(4.7,21,path.distance);
    const shoulder = path.y - .52 - Math.max(0,path.distance-3)*1.06;
    const fillsCut = rim.inside || path.y < 104 || z < -157;
    height += ((fillsCut ? shoulder : Math.min(shoulder,height)) - height) * blend;
  }
  if (!rim.inside && x>64 && z>-146 && z<75) {
    const shoulderWeight = smooth(64,91,x)*(1-smooth(169,222,x))
                         * smooth(-145,-101,z)*(1-smooth(28,76,z));
    const rockSpur = Math.max(0,1-Math.hypot((x-92)/109,(z+48)/128));
    const flank = toe + rockSpur**.61*67 + rough*1.04 + strata*.94;
    height += (Math.max(height,flank)-height)*shoulderWeight;
    const sheltered = Math.max(
      Math.max(0,1-Math.hypot((x-121)/26,(z-5)/30))**.83,
      Math.max(0,1-Math.hypot((x-115)/26,(z+91)/27))**.83,
    );
    height += Math.max(0,76-height)*sheltered*.92;
    const cut = nearest(bridge,x,z);
    const deck = cut.y-1.9;
    height += (Math.min(height,deck)-height)*(1-smooth(6,12.5,cut.distance));
  }
  // Keep the rhyolite below the lower stone courses on the outside of the summit.
  if (!rim.inside && rim.distance < 29) {
    const seating = rim.y - 24.4 - rim.distance * .21 + field(x,z,11)*1.9;
    height += (Math.min(height,seating)-height)*(1-smooth(15,29,rim.distance))*smooth(-173,-149,z);
  }
  if (rim.inside && x > -35 && x < 57 && z > -61 && z < 3 && rim.distance > 9) {
    height = Math.min(height,111.2);
  }
  const margin = Math.max(Math.abs(x+95)/332,Math.abs(z-10)/337);
  return height * (1-smooth(.83,1.02,margin)) + .35;
}

export function distance(a: Level, b: Level) {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}
