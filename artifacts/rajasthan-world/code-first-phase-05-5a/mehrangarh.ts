import * as T from 'three';
import { buildFort } from '../code-first-phase-05-4d/architecture';
import { establishedTrees, exposedRock, scrub } from '../code-first-phase-05-4d/geometry';
import type { Materials, Resource } from '../code-first-phase-05-4d/materials';
import { buildReconstruction } from '../code-first-phase-05-4d/reconstruction';
import type { integrateGround } from './ground';

export function buildMehrangarh(materials: Materials, own: <Item extends Resource>(item: Item) => Item,
  origin: T.Vector3, scale: number) {
  for (const material of [materials.defense, materials.weathered]) {
    const original = material.onBeforeCompile;
    material.customProgramCacheKey = () => '055a-mehrangarh-native-ashlar';
    material.onBeforeCompile = (shader, gpu) => {
      original(shader, gpu);
      // The merged stone positions and all baked map UVs are already in site metres.
      shader.vertexShader = shader.vertexShader.replace(
        'vFortStone=(modelMatrix*vec4(transformed,1.0)).xyz;', 'vFortStone=transformed;');
    };
  }
  const root = new T.Group();
  root.name = 'Mehrangarh exterior';
  const architecture = new T.Group();
  architecture.add(buildFort(materials, own), buildReconstruction(materials, own));
  const ledges = exposedRock(materials, own);
  const treeCover = establishedTrees(materials, own);
  const groundCover = scrub(materials, own);
  root.add(architecture, ledges, treeCover, groundCover);
  root.position.copy(origin);
  root.scale.setScalar(scale);
  root.updateMatrixWorld(true);
  return { root, groundCover, bounds: new T.Box3().setFromObject(architecture), nativeUV: true };
}

export function prepareJodhpurVegetation(root: T.Group, ground: ReturnType<typeof integrateGround>, scale: number) {
  const restore: (() => void)[] = [];
  let cleared = 0;
  for (const item of root.children) {
    if (!(item instanceof T.InstancedMesh) || !item.visible || !item.count) continue;
    const count = item.count;
    const matrix = item.instanceMatrix;
    const tints = item.instanceColor!;
    let saved: [typeof matrix.array, typeof tints.array] | undefined;
    let next = 0;
    for (let i = 0; i < count; i++) {
      const x = matrix.array[i * 16 + 12], y = matrix.array[i * 16 + 13], z = matrix.array[i * 16 + 14];
      const inRange = Math.abs(x - ground.origin.x) < 103 && Math.abs(z - ground.origin.z) < 95;
      const shape = inRange ? ground.shape(x, y, z) : [y, 0, 0];
      const [height, influence, road] = shape;
      // Keep the outer dry scrub but defer to the native cover on the ridge.
      const threshold = .15 + (Math.sin(x * 55.0 + z * 21.0) + 1) * .32;
      const remove = influence > threshold || road > .17;
      if ((remove || height !== y) && !saved) saved = [matrix.array.slice(), tints.array.slice()];
      if (remove) { cleared++; continue; }
      if (saved) {
        matrix.array.copyWithin(next * 16, i * 16, i * 16 + 16);
        tints.array.copyWithin(next * 3, i * 3, i * 3 + 3);
        matrix.array[next * 16 + 13] = height;
        if (influence > 0) {
          const reduce = T.MathUtils.lerp(1, Math.min(1, scale * 4.4), influence);
          for (const start of [0, 4, 8]) {
            for (let axis = 0; axis < 3; axis++) matrix.array[next * 16 + start + axis] *= reduce;
          }
        }
      }
      next++;
    }
    if (!saved) continue;
    item.count = next;
    matrix.needsUpdate = tints.needsUpdate = true;
    const originals = saved;
    restore.push(() => {
      item.count = count;
      matrix.array.set(originals[0]);
      tints.array.set(originals[1]);
      matrix.needsUpdate = tints.needsUpdate = true;
    });
  }
  return { cleared, restore: () => restore.forEach((undo) => undo()) };
}
