import { BufferAttribute, Color, InstancedMesh, Matrix4, Mesh } from 'three';
import type { JunagarhRealismResult, RealismBuildStats } from '../code-first-phase-05-2/junagarh/junagarh-realism';
import { createAcc, toBufferGeometry, type MeshAccumulator } from '../code-first-phase-05-2/junagarh/junagarh-realism-parts';
import { V4_PALACE_WINGS } from '../code-first-phase-05-2/junagarh/junagarh-v4-data';
import { pushV4ArticulatedPalaceWing } from '../code-first-phase-05-2/junagarh/junagarh-v4-parts';
import { refineRemoteBastions } from './masonry';
import { buildRevisedWing, reviseWing, southernReturn } from './ranges';

const batchNames = {
  palace: 'junagarh-rich-palace-stone',
  buff: 'junagarh-realism-buff-masonry',
  ivory: 'junagarh-realism-ivory-accents',
  recess: 'junagarh-realism-recesses',
} as const;
type Layer = keyof typeof batchNames;
const layers = Object.keys(batchNames) as Layer[];
const attributes = [
  ['pos', 'position', 3], ['norm', 'normal', 3], ['col', 'color', 3], ['uv', 'uv', 2],
] as const;
const createBatches = () => ({ palace: createAcc(), buff: createAcc(), ivory: createAcc(), recess: createAcc() });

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

const palaceColors = {
  red: new Color('#f8efe8'), buff: new Color('#faf2e6'),
  ivory: new Color('#faf4ea'), recess: new Color('#bfa294'),
};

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

export function refineFort(fort: JunagarhRealismResult, params: URLSearchParams,
  register: (resource: { dispose(): void }) => void): {
  stats: RealismBuildStats;
  evidence: Record<string, string | number>;
} {
  if (params.get('model') === 'baseline') return { stats: fort.stats, evidence: { model: 'baseline' } };
  // The shared V5 builder already provides the exact 05.3C gateway, ramp and forecourt.
  // Only independently scoped palace components are removed from its material batches.
  const oldPalace: ReturnType<typeof createBatches>[] = [];
  const newPalace = createBatches();
  const roofMerlons: Matrix4[] = [];
  let wings = 0;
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
    const cuts = oldPalace.map((group) => group[key]);
    if (cuts.some((cut) => cut.idx.length) || newPalace[key].idx.length) {
      replaceBatch(batch(key), cuts, [newPalace[key]]);
    }
  }

  const merlons = fort.group.getObjectByName('junagarh-realism-rounded-merlons') as InstancedMesh;
  removeRoofMerlons(merlons, roofMerlons);
  const beltEdits = params.get('belt') === 'baseline' ? 0 : refineRemoteBastions(fort.group, register);

  let triangles = 0, drawCalls = 0;
  fort.group.traverse((object) => {
    if (object instanceof Mesh) {
      triangles += object.geometry.index!.count / 3 * (object instanceof InstancedMesh ? object.count : 1);
      drawCalls++;
    }
  });

  return { stats: { ...fort.stats, triangles, drawCalls }, evidence: {
    model: 'r1', entranceSource: 'c282ad8', wings, mappedReturns: 1, beltEdits,
  } };
}
