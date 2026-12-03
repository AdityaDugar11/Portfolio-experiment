import { BufferAttribute, Color, InstancedMesh, Matrix4, Mesh, Raycaster, Vector3 } from 'three';
import type { JunagarhRealismResult, RealismBuildStats } from '../code-first-phase-05-2/junagarh/junagarh-realism';
import { createAcc, pushBox, toBufferGeometry, type MeshAccumulator } from '../code-first-phase-05-2/junagarh/junagarh-realism-parts';
import { V4_PALACE_WINGS } from '../code-first-phase-05-2/junagarh/junagarh-v4-data';
import { buildV4EastGatewayComplex, pushV4ArticulatedPalaceWing } from '../code-first-phase-05-2/junagarh/junagarh-v4-parts';
import { buildStreetGate, gate } from './gate';
import { nearGroundStone, refineBastionCornice } from './masonry';
import { buildRevisedWing, reviseWing, southernReturn } from './ranges';

const batchNames = {
  red: 'junagarh-realism-red-masonry',
  palace: 'junagarh-rich-palace-stone',
  buff: 'junagarh-realism-buff-masonry',
  ivory: 'junagarh-realism-ivory-accents',
  recess: 'junagarh-realism-recesses',
  paving: 'junagarh-realism-paving',
  wood: 'junagarh-realism-timber-doors',
  iron: 'junagarh-realism-iron-studs',
} as const;
type Layer = keyof typeof batchNames;
const layers = Object.keys(batchNames) as Layer[];
const attributes = [
  ['pos', 'position', 3], ['norm', 'normal', 3], ['col', 'color', 3], ['uv', 'uv', 2],
] as const;
const createBatches = () => ({ red: createAcc(), palace: createAcc(), buff: createAcc(), ivory: createAcc(),
  recess: createAcc(), paving: createAcc(), wood: createAcc(), iron: createAcc() });

function findSection(positions: ArrayLike<number>, section: number[]): number {
  for (let i = 0; i <= positions.length - section.length; i += 3) {
    if (positions[i] !== Math.fround(section[0]) || positions[i + 1] !== Math.fround(section[1]) ||
      positions[i + 2] !== Math.fround(section[2])) continue;
    if (section.every((value, j) => positions[i + j] === Math.fround(value))) return i / 3;
  }
  throw new Error('The locked V5 geometry does not match its reference section.');
}

function replaceBatch(mesh: Mesh, removals: MeshAccumulator[], additions: MeshAccumulator[]) {
  const geometry = mesh.geometry;
  const source = geometry.getAttribute('position').array;
  const untouched = new Int32Array(source.length / 3).fill(1);
  for (const section of removals) {
    if (!section.pos.length) continue;
    const start = findSection(source, section.pos);
    const end = start + section.pos.length / 3;
    for (let i = start; i < end; i++) {
      if (untouched[i] === -1) throw new Error(`Overlapping V5 edits in ${mesh.name}.`);
      untouched[i] = -1;
    }
  }

  const result = createAcc();
  const values = attributes.map((attr) => geometry.getAttribute(attr[1]).array);
  let writeIndex = 0;
  for (let readIndex = 0; readIndex < untouched.length; readIndex++) {
    if (untouched[readIndex] < 0) continue;
    untouched[readIndex] = writeIndex++;
    for (const [i, [key, , size]] of attributes.entries()) {
      for (let axis = 0; axis < size; axis++) result[key].push(values[i][readIndex * size + axis]);
    }
  }

  const faces = geometry.index!.array;
  let removed = 0;
  for (let i = 0; i < faces.length; i += 3) {
    const a = untouched[faces[i]], b = untouched[faces[i + 1]], c = untouched[faces[i + 2]];
    if (a >= 0 && b >= 0 && c >= 0) result.idx.push(a, b, c);
    else if (a < 0 && b < 0 && c < 0) removed++;
    else throw new Error(`A V5 edit crossed a welded triangle in ${mesh.name}.`);
  }
  if (removed !== removals.reduce((total, acc) => total + acc.idx.length / 3, 0)) {
    throw new Error(`Unexpected original face count in ${mesh.name}.`);
  }
  for (const addition of additions) {
    const start = result.pos.length / 3;
    for (const [key] of attributes) for (const value of addition[key]) result[key].push(value);
    for (const index of addition.idx) result.idx.push(start + index);
  }

  // Replace the buffers on the already-owned geometry. Material and draw batching remain shared.
  const revised = toBufferGeometry(result, geometry.name);
  for (const [, key] of attributes) geometry.setAttribute(key, revised.getAttribute(key) as BufferAttribute);
  geometry.setIndex(revised.index);
  geometry.boundingBox = revised.boundingBox;
  geometry.boundingSphere = revised.boundingSphere;
}

function lowerStreetWall(acc: MeshAccumulator, first: number, end = acc.pos.length) {
  for (let i = first * 3 + 1; i < end; i += 3) {
    if (acc.pos[i] > 0) acc.pos[i] *= .47;
  }
}

function preserveForeground(oldGate: ReturnType<typeof createBatches>, newGate: ReturnType<typeof createBatches>, colors: GateColors) {
  const frontWall = createAcc();
  pushBox(frontWall, 17.85 - .12, 17.85 + .12, -.22, .42, -14.10, -6.04, colors.plinth, .56, .01, .98);
  for (const [key] of attributes) newGate.red[key] = oldGate.red[key].slice(0).concat(newGate.red[key]);
  const first = findSection(new Float32Array(oldGate.red.pos), frontWall.pos);
  lowerStreetWall(newGate.red, first, oldGate.red.pos.length);
  const roof = createAcc();
  pushBox(roof, 13.05 + .15, 14.55 - .05, 1.54, 1.84, -6.08 - .25, -3.92 + .25, colors.red, .56, .01, 1);
  const roofLength = roof.pos.length / 3;
  if (findSection(new Float32Array(oldGate.red.pos), roof.pos) !== 0) throw new Error('Unexpected V5 gateway roof order.');
  for (const [key, , size] of attributes) newGate.red[key].splice(0, roofLength * size);
  newGate.red.idx = oldGate.red.idx.slice(roof.idx.length).map((i) => i - roofLength)
    .concat(newGate.red.idx.map((i) => i + oldGate.red.pos.length / 3 - roofLength));

  const ivoryTrim = { ...oldGate.ivory, pos: oldGate.ivory.pos.slice() };
  lowerStreetWall(ivoryTrim, 0);
  return ivoryTrim;
}

const gateColors = {
  red: new Color('#f7ece6'), plinth: new Color('#d4b8ab'), buff: new Color('#faf2e6'),
  ivory: new Color('#faf4ea'), recess: new Color('#bfa294'), paving: new Color('#f7efe4'),
  wood: new Color('#f8efe4'), iron: new Color('#dfd6cf'),
};
type GateColors = typeof gateColors;

function removeRoofMerlons(mesh: InstancedMesh, removals: Matrix4[]) {
  const keys = new Set(removals.map(matrixKey));
  const m = new Matrix4();
  let out = 0;
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m);
    if (!keys.delete(matrixKey(m))) mesh.setMatrixAt(out++, m);
  }
  if (keys.size || mesh.count - out !== removals.length) throw new Error('V5 palace roof instances did not match.');
  mesh.count = out;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

const matrixKey = (matrix: Matrix4) => matrix.elements.map(Math.fround).join(',');

export function refineFort(fort: JunagarhRealismResult, params: URLSearchParams): {
  stats: RealismBuildStats;
  evidence: Record<string, string | number>;
} {
  if (params.get('model') === 'baseline') return { stats: fort.stats, evidence: { model: 'baseline' } };
  const oldGate = createBatches();
  const newGate = createBatches();
  buildV4EastGatewayComplex(oldGate, gateColors, [], true);
  buildStreetGate(newGate);
  const retainedTrim = preserveForeground(oldGate, newGate, gateColors);
  // The old paved strip and district are retained. Add only the threshold slab.
  oldGate.paving = createAcc();
  const oldPalace: ReturnType<typeof createBatches>[] = [];
  const newPalace = createBatches();
  const roofMerlons: Matrix4[] = [];
  let wings = 0;
  const palaceColors = { ...gateColors, red: new Color('#f8efe8') };
  for (const old of V4_PALACE_WINGS) {
    const revised = reviseWing(old);
    if (!revised) continue;
    const prior = createBatches();
    pushV4ArticulatedPalaceWing({ ...prior, red: prior.palace }, palaceColors, old, roofMerlons);
    buildRevisedWing({ ...newPalace, red: newPalace.palace }, palaceColors, revised, []);
    oldPalace.push(prior);
    wings++;
  }
  buildRevisedWing({ ...newPalace, red: newPalace.palace }, palaceColors, southernReturn, []);

  const batch = (key: Layer): Mesh => {
    const mesh = fort.group.getObjectByName(batchNames[key]);
    if (!(mesh instanceof Mesh)) throw new Error(`Missing original geometry ${batchNames[key]}.`);
    return mesh;
  };
  for (const key of layers) {
    const cuts = [oldGate[key], ...oldPalace.map((group) => group[key])];
    const additions = [newGate[key], newPalace[key]];
    if (key === 'ivory') additions.push(retainedTrim);
    replaceBatch(batch(key), cuts, additions);
  }

  const merlons = fort.group.getObjectByName('junagarh-realism-rounded-merlons') as InstancedMesh;
  removeRoofMerlons(merlons, roofMerlons);
  const red = batch('red');
  const flanks = fort.group.getObjectByName('junagarh-realism-flank-bastions') as InstancedMesh;
  const beltEdits = params.get('belt') === 'baseline' ? 0 : refineBastionCornice(red) + refineBastionCornice(flanks, true);
  const plinthEdits = nearGroundStone(red);

  const ray = new Raycaster();
  const west = new Vector3(-1, 0, 0);
  const solids = [batch('ivory'), red, batch('wood'), batch('iron')];
  for (const [y, dz, blocked] of [[.17, 0, false], [.32, -.158, false], [.32, .158, false],
    [.56, 0, false], [.30, .30, true], [.77, 0, true]] as const) {
    ray.set(new Vector3(17.2, y, gate.centre + dz), west);
    ray.far = 2.58;
    if (Boolean(ray.intersectObjects(solids, false).length) !== blocked) {
      throw new Error(`Unexpected threshold clearance at ${y} / ${dz}.`);
    }
  }
  let triangles = 0;
  fort.group.traverse((object) => {
    if (object instanceof Mesh) {
      triangles += object.geometry.index!.count / 3 * (object instanceof InstancedMesh ? object.count : 1);
    }
  });

  return { stats: { ...fort.stats, triangles }, evidence: {
    model: 'refined', wings, mappedReturns: 1, beltEdits, plinthEdits, gateWidthM: gate.halfWidth * 20,
    gateHeightM: (gate.apex - gate.floor) * 10, vaultDepthM: (gate.front - gate.back) * 10, gateClearance: 'pass',
  } };
}
