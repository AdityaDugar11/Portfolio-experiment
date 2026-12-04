import { BufferAttribute, Group, InstancedMesh, Matrix4, Mesh } from 'three';
import { V4_BASTIONS_37 } from '../code-first-phase-05-2/junagarh/junagarh-v4-data';

function refineBastionCornice(mesh: Mesh, instanced = false) {
  const geometry = mesh.geometry;
  const p = geometry.getAttribute('position') as BufferAttribute;
  const n = geometry.getAttribute('normal') as BufferAttribute;
  const drums = instanced ? [{ x: 0, z: 0, radius: 1, height: 1 }] :
    V4_BASTIONS_37.filter((bastion) => bastion.heroSegments && bastion.x < 0);
  let edits = 0;
  const upperRatio = instanced ? .940 : .945 * .995;
  const revisedUpper = instanced ? .912 : .918 * .995;
  for (const { x, z, radius, height } of drums) {
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), atBottom = Math.abs(y - height * .80) < .00002;
      const atTop = Math.abs(y - height * .845) < .00002;
      if (!atBottom && !atTop) continue;
      const dx = p.getX(i) - x, dz = p.getZ(i) - z;
      const len = Math.hypot(dx, dz);
      const old = atBottom ? .945 : upperRatio;
      if (Math.abs(len - radius * old) > .00002) continue;
      const newRadius = radius * (atBottom ? .918 : revisedUpper);
      const nx = dx / len, nz = dz / len;
      p.setXYZ(i, x + nx * newRadius, y, z + nz * newRadius);
      if (Math.abs(n.getY(i)) < .95) {
        const slope = radius * (.918 - revisedUpper) / (.045 * height);
        const normal = Math.hypot(1, slope);
        n.setXYZ(i, nx / normal, slope / normal, nz / normal);
      }
      edits++;
    }
  }
  p.needsUpdate = n.needsUpdate = edits > 0;
  return edits;
}

export function refineRemoteBastions(group: Group, register: (resource: { dispose(): void }) => void) {
  const red = group.getObjectByName('junagarh-realism-red-masonry') as Mesh;
  const flanks = group.getObjectByName('junagarh-realism-flank-bastions') as InstancedMesh;
  const eastern: Matrix4[] = [], remote: Matrix4[] = [];
  for (let i = 0; i < flanks.count; i++) {
    const matrix = new Matrix4();
    flanks.getMatrixAt(i, matrix);
    (matrix.elements[12] > 10 ? eastern : remote).push(matrix);
  }

  // Preserve the entrance-side instances of the original drum geometry and material.
  const remoteGeometry = flanks.geometry.clone();
  register(remoteGeometry);
  const remoteFlanks = new InstancedMesh(remoteGeometry, flanks.material, remote.length);
  register(remoteFlanks);
  remoteFlanks.name = 'junagarh-r1-remote-bastions';
  remoteFlanks.castShadow = flanks.castShadow;
  remoteFlanks.receiveShadow = flanks.receiveShadow;
  remote.forEach((matrix, i) => remoteFlanks.setMatrixAt(i, matrix));
  eastern.forEach((matrix, i) => flanks.setMatrixAt(i, matrix));
  flanks.count = eastern.length;
  flanks.instanceMatrix.needsUpdate = true;
  flanks.computeBoundingSphere();
  group.add(remoteFlanks);
  return refineBastionCornice(red) + refineBastionCornice(remoteFlanks, true);
}
