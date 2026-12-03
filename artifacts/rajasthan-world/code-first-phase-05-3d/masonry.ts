import { BufferAttribute, Color, Mesh } from 'three';
import { V4_BASTIONS_37 } from '../code-first-phase-05-2/junagarh/junagarh-v4-data';

const originalPlinth = new Color('#d4b8ab');
const adjacentAshlar = new Color('#f7ece6');


export function nearGroundStone(mesh: Mesh) {
  const p = mesh.geometry.getAttribute('position') as BufferAttribute;
  const c = mesh.geometry.getAttribute('color') as BufferAttribute;
  let edits = 0;
  const sameStone = originalPlinth.clone().lerp(adjacentAshlar, .62);
  for (let i = 0; i < p.count; i++) {
    // Rebalance the baked skirt tint where it compounds the retained V5 ground darkening.
    if (p.getY(i) > .141 || p.getX(i) > 16.58) continue;
    const brightness = c.getX(i) / originalPlinth.r;
    if (Math.abs(c.getY(i) - brightness * originalPlinth.g) > 1e-5 ||
      Math.abs(c.getZ(i) - brightness * originalPlinth.b) > 1e-5) continue;
    c.setXYZ(i, sameStone.r * brightness, sameStone.g * brightness, sameStone.b * brightness);
    edits++;
  }
  c.needsUpdate = edits > 0;
  return edits;
}

export function refineBastionCornice(mesh: Mesh, instanced = false) {
  const geometry = mesh.geometry;
  const p = geometry.getAttribute('position') as BufferAttribute;
  const n = geometry.getAttribute('normal') as BufferAttribute;
  const drums = instanced ? [{ x: 0, z: 0, radius: 1, height: 1 }] :
    V4_BASTIONS_37.filter((bastion) => bastion.heroSegments);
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
