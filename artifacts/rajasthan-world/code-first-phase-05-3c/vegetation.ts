import * as T from 'three';
import { heightAt, noise, protectedSite } from './ground';

type Register = (resource: { dispose(): void }) => void;
type Plant = { x: number; z: number; size: number; turn: number; tint: number };
const vertical = new T.Vector3(0, 1, 0);

export function makeVegetation(register: Register) {
  let seed = 47263;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const root = new T.Group();
  const trees: Plant[] = [], shrubs: Plant[] = [], grass: Plant[] = [];
  function plant(list: Plant[], x: number, z: number, size: number, clearance: number) {
    if (protectedSite(x, z, clearance) || list.some((p) => Math.hypot(p.x - x, p.z - z) < clearance)) return;
    list.push({ x, z, size, turn: random() * 2 * Math.PI, tint: random() });
  }
  // Keep the gateway axis open and place irregular loose groups outside the frontage.
  for (const [x, z, h] of [[23.4, -8.9, .57], [24.5, -11.3, .37], [22.6, -.8, .53], [24, 3.2, .45],
    [-20, 17.8, .61], [-20.9, 20.2, .38], [-25, -16, .48], [22.8, 15.4, .52], [33, -11.8, .53]]) {
    plant(trees, x, z, h, h * .7 + .52);
  }
  for (const [x, z, size] of [[33.4, -8.8, .075], [32.9, -8.55, .045], [29.8, -9.4, .11], [29.95, -8.9, .07],
    [25.8, -8.5, .08], [25.55, -8.25, .055], [24.9, -2.0, .11], [-20.5, 17.0, .09], [-19.8, 16.7, .10]]) {
    plant(shrubs, x, z, size, size * 1.3 + .18);
  }
  for (let i = 0; i < 126; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 25 + Math.pow(random(), 1.28) * 92;
    const size = .31 + random() * .36;
    plant(trees, Math.cos(angle) * radius, Math.sin(angle) * radius, size, size * .72 + .46);
  }
  for (let i = 0; i < 220; i++) {
    const x = (random() - .5) * 172, z = (random() - .5) * 172;
    const size = .04 + random() * .11;
    plant(shrubs, x, z, size, size * 1.3 + .18);
  }
  for (let i = 0; i < 530; i++) {
    const x = (random() - .5) * 112, z = (random() - .5) * 112;
    if (Math.sin(x * .62 + Math.cos(z * .38) * 2.5) < .15) continue;
    plant(grass, x, z, .016 + random() * .041, .16);
  }
  for (const list of [trees, shrubs, grass]) {
    const clearance = list === trees ? (s: number) => s * .72 + .46 :
      list === shrubs ? (s: number) => s * 1.3 + .18 : () => .16;
    if (list.some(({ x, z, size }) => protectedSite(x, z, clearance(size)))) {
      throw new Error('Local vegetation crosses protected ground.');
    }
  }

  function crown(detail: number) {
    const geometry = new T.IcosahedronGeometry(1, detail);
    const positions = geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      const scale = 1 + .085 * Math.sin(8.3 * x + 3 * y) * Math.cos(7.1 * z - 1.8 * x)
        + .065 * Math.cos(13 * y + 7 * z);
      positions.setXYZ(i, x * scale, y * scale, z * scale);
    }
    geometry.computeBoundingBox();
    // The silhouette carries the bumps, while the canopy retains smooth round lighting.
    return geometry;
  }
  const twig = new T.CylinderGeometry(.46, 1, 1, 7, 1, true);
  const bladePositions: number[] = [];
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.39996;
    const x = Math.cos(angle), z = Math.sin(angle);
    bladePositions.push(x * .22 - z * .10, 0, z * .22 + x * .10, x * .22 + z * .10, 0, z * .22 - x * .10,
      x * (.48 + random() * .31), .45 + random() * .55, z * (.48 + random() * .31));
  }
  const blades = new T.BufferGeometry();
  blades.setAttribute('position', new T.Float32BufferAttribute(bladePositions, 3));
  blades.computeVertexNormals();

  const bark = new T.MeshStandardMaterial({ color: '#726052', roughness: .94 });
  const foliage = new T.MeshStandardMaterial({ roughness: .93 });
  foliage.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vCrown;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvCrown = position;');
    shader.fragmentShader = `varying vec3 vCrown; ${noise}` + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      float clusters = noiseAt(vCrown.xz * 9.0 + vCrown.y * 12.0);
      float leaves = noiseAt(vCrown.xy * 36.0 + vCrown.z * 42.0);
      float detail = 1.0 - smoothstep(.08, .58, length(fwidth(vCrown)) * 18.0);
      diffuseColor.rgb *= (.66 + .31 * smoothstep(-.9, .7, vCrown.y)) *
        (1.0 + (clusters - .5) * .33 + (leaves - .5) * .31 * detail);
      `);
  };
  const straw = new T.MeshStandardMaterial({ color: '#a29964', roughness: .95, side: T.DoubleSide });
  const smallCrown = crown(1), fullCrown = crown(3);
  for (const asset of [twig, blades, bark, foliage, straw, smallCrown, fullCrown]) register(asset);
  const instanced = (geometry: T.BufferGeometry, material: T.Material, count: number, casts: boolean) => {
    const mesh = new T.InstancedMesh(geometry, material, count);
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    root.add(mesh);
    register(mesh);
    return mesh;
  };

  const dummy = new T.Object3D();
  const shadeA = new T.Color('#7a8140'), shadeB = new T.Color('#4c6339');
  const tint = new T.Color();
  function tuft(mesh: T.InstancedMesh, i: number, centre: T.Vector3, width: number, height: number,
    depth: number, turn: number, grade: number) {
    dummy.position.copy(centre);
    dummy.rotation.set(0, turn, 0);
    dummy.scale.set(width, height, depth);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, tint.copy(shadeA).lerp(shadeB, grade));
    return centre.y + mesh.geometry.boundingBox!.max.y * height;
  }
  function branch(mesh: T.InstancedMesh, i: number, a: T.Vector3, b: T.Vector3, radius: number) {
    const stem = b.clone().sub(a);
    dummy.position.copy(a).lerp(b, .5);
    dummy.quaternion.setFromUnitVectors(vertical, stem.clone().normalize());
    dummy.scale.set(radius, stem.length(), radius);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  // The near group carries open branching silhouettes; distant groups use single crowns.
  const near = trees.filter(({ x, z }) => Math.hypot(x, z) < 46);
  const far = trees.filter(({ x, z }) => Math.hypot(x, z) >= 46);
  const treeHeights: number[] = [];
  const stems = instanced(twig, bark, near.length * 6, true);
  const crowns = instanced(fullCrown, foliage, near.length * 8, true);
  const fringes = instanced(smallCrown, foliage, near.length * 4, false);
  near.forEach(({ x, z, size, turn, tint: grade }, i) => {
    const foot = new T.Vector3(x, heightAt(x, z) - .023, z);
    let top = foot.y;
    const fork = foot.clone().add(new T.Vector3(Math.cos(turn) * size * .07, size * .48, Math.sin(turn) * size * .07));
    branch(stems, i * 6, foot, fork, size * .064);
    for (let k = 0; k < 5; k++) {
      const phi = turn + k * 2.39996;
      const spread = size * (.29 + random() * .19);
      const end = fork.clone().add(new T.Vector3(Math.cos(phi) * spread, size * (.16 + random() * .19), Math.sin(phi) * spread));
      branch(stems, i * 6 + k + 1, fork, end, size * .029);
      top = Math.max(top, tuft(crowns, i * 8 + k, end, size * (.18 + random() * .05),
        size * (.13 + random() * .04), size * .20, phi, grade));
      if (k < 4) {
        const fringe = end.clone().add(new T.Vector3(Math.cos(phi) * size * .19, size * .017, Math.sin(phi) * size * .19));
        top = Math.max(top, tuft(fringes, i * 4 + k, fringe, size * .10, size * .065, size * .09, phi, grade * .9));
      }
    }
    for (let k = 5; k < 8; k++) {
      const phi = turn + k * 2.39996;
      const end = fork.clone().add(new T.Vector3(Math.cos(phi) * size * .22, size * (.32 + random() * .04), Math.sin(phi) * size * .22));
      top = Math.max(top, tuft(crowns, i * 8 + k, end, size * .23, size * .16, size * .22, phi, grade));
    }
    treeHeights.push((top - heightAt(x, z)) * 10);
  });
  const distantStems = instanced(twig, bark, far.length, false);
  const distantCrowns = instanced(smallCrown, foliage, far.length * 2, false);
  far.forEach(({ x, z, size, turn, tint: grade }, i) => {
    const foot = new T.Vector3(x, heightAt(x, z) - .02, z);
    const end = foot.clone().add(new T.Vector3(.055 * Math.cos(turn), size * .73, .055 * Math.sin(turn)));
    branch(distantStems, i, foot, end, size * .059);
    const top = tuft(distantCrowns, i * 2, end, size * .47, size * .24, size * .30, turn, grade);
    tuft(distantCrowns, i * 2 + 1, end.clone().add(new T.Vector3(-size * .15, -size * .08, 0)),
      size * .38, size * .20, size * .28, turn + 2, grade);
    treeHeights.push((top - heightAt(x, z)) * 10);
  });
  const scrubMesh = instanced(smallCrown, foliage, shrubs.length, false);
  shrubs.forEach(({ x, z, size, turn, tint: grade }, i) => tuft(scrubMesh, i,
    new T.Vector3(x, heightAt(x, z) + size * .26, z), size * .86, size * .57, size * .69, turn, grade * .67));
  const tufts = instanced(blades, straw, grass.length, false);
  grass.forEach(({ x, z, size, turn }, i) => {
    dummy.position.set(x, heightAt(x, z) - .01, z);
    dummy.rotation.set(0, turn, 0);
    dummy.scale.setScalar(size);
    dummy.updateMatrix();
    tufts.setMatrixAt(i, dummy.matrix);
  });
  for (const mesh of [stems, crowns, fringes, distantStems, distantCrowns, scrubMesh, tufts]) mesh.computeBoundingSphere();
  return { root, stats: { localTrees: trees.length, detailedTrees: near.length, localShrubs: shrubs.length,
    localGrass: grass.length, treeHeightMinM: Math.min(...treeHeights).toFixed(2),
    treeHeightMaxM: Math.max(...treeHeights).toFixed(2), vegetationExclusions: 'pass' } };
}
