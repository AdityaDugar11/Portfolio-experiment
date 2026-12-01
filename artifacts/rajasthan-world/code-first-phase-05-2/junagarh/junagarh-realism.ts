import * as T from 'three';
import {
  BASTIONS_37,
  CHHATRIS,
  COURTYARD_PAVING,
  CURTAIN_SEGMENTS,
  JHAROKHAS,
  PALACE_WINGS,
  REALISM_PALETTE,
} from './junagarh-realism-data';
import { loadRealismMaterials } from './junagarh-realism-materials';
import { type JunagarhResolvedVariant, resolveJunagarhVariant } from './junagarh-variant';
import {
  buildEastGatewayComplex,
  createAcc,
  createChhatriGeometry,
  createInstancedBastionGeometry,
  createJharokhaGeometry,
  createRoundedMerlonUnitGeometry,
  pushArticulatedPalaceWing,
  pushBox,
  pushCurtainWallRun,
  pushHeroBastion,
  toBufferGeometry,
  type MeshAccumulator,
} from './junagarh-realism-parts';

export interface RealismBuildStats {
  readonly triangles: number;
  readonly drawCalls: number;
  readonly textures: number;
  readonly decodedTextureMiB?: number;
  readonly bastions: number;
  readonly chhatris: number;
  readonly jharokhas: number;
}

export interface JunagarhRealismResult {
  readonly group: T.Group;
  readonly stats: RealismBuildStats;
  readonly resources: { dispose(): void }[];
}

export async function buildJunagarhRealism(
  renderer: T.WebGLRenderer,
  variant: JunagarhResolvedVariant = resolveJunagarhVariant(),
): Promise<JunagarhRealismResult> {
  const group = new T.Group();
  group.name = variant.isV3 ? 'JunagarhFortRealism_05_2B_3' : 'JunagarhFortRealism_05_2B_1';
  const mats = await loadRealismMaterials(renderer, variant);
  const isRich = variant.isRich;
  const isV3 = variant.isV3;
  const resources: { dispose(): void }[] = [...mats.resources];

  const redAcc = createAcc();
  const palaceAcc = isRich ? createAcc() : redAcc;
  const buffAcc = createAcc();
  const ivoryAcc = createAcc();
  const recessAcc = createAcc();
  const woodAcc = createAcc();
  const ironAcc = createAcc();
  const pavingAcc = createAcc();

  const redColorHex = isV3 ? '#f2e7e1' : isRich ? '#e4cec7' : REALISM_PALETTE.redSandstone;
  const palaceColorHex = isV3 ? '#f5ece6' : isRich ? '#ebd9ce' : REALISM_PALETTE.redSandstone;
  const buffColorHex = isV3 ? '#f6efe4' : isRich ? '#efe4d4' : REALISM_PALETTE.buffSandstone;
  const ivoryColorHex = isV3 ? '#f7f1e6' : isRich ? '#f3eadb' : REALISM_PALETTE.warmIvory;
  const recessColorHex = isV3 ? '#cbb2a6' : isRich ? '#b3988c' : REALISM_PALETTE.umberRecess;

  const cRed = new T.Color(redColorHex);
  const cPlinth = new T.Color(isV3 ? '#cdb5aa' : isRich ? '#bc9c90' : REALISM_PALETTE.redSandstoneDark);
  const cPalace = new T.Color(palaceColorHex);
  const cBuff = new T.Color(buffColorHex);
  const cIvory = new T.Color(ivoryColorHex);
  const cRecess = new T.Color(recessColorHex);
  const cPaving = new T.Color(isV3 ? '#f5ede2' : isRich ? '#ece4d7' : REALISM_PALETTE.earthPaving);
  const cWood = isV3 ? new T.Color('#f8efe4') : isRich ? new T.Color('#f5ebe0') : undefined;
  const cIron = isV3 ? new T.Color('#dfd6cf') : isRich ? new T.Color('#cfc6be') : undefined;

  const merlonMatrices: T.Matrix4[] = [];

  // 1. Outer Battered Curtain Walls with Stepped Plinths, Cornice Belts & Embrasures
  for (const seg of CURTAIN_SEGMENTS) {
    pushCurtainWallRun(redAcc, recessAcc, seg, -0.35, cRed, cPlinth, cRecess, merlonMatrices);
  }

  // 2. 37 Bastions (11 hero 40-48-seg bastions directly articulated + 26 smooth 36-seg instanced bastions)
  const instancedBastions = [];
  for (const b of BASTIONS_37) {
    if (b.heroSegments) {
      pushHeroBastion(redAcc, recessAcc, b, cRed, cPlinth, cRecess);
    } else {
      instancedBastions.push(b);
    }
  }

  // 3. Eastern Citadel Curved Upper Pavilion Drum (seen behind East Portal in R01)
  pushHeroBastion(
    redAcc,
    recessAcc,
    { x: 12.60, z: -4.45, radius: 1.00, height: 2.38, heroSegments: 40, merlonCount: 14, source: 'INFERRED-REF' },
    cRed,
    cPlinth,
    cRecess,
  );

  // 4. R01 East Gateway Complex, Deep Vaulted Passage, Ascending Rampart & Foreground Wall
  const pavingUvScale = isV3 ? 1.60 : isRich ? 1.45 : 0.36;
  const ornamentUvScale = isV3 ? 0.22 : 0.36;
  buildEastGatewayComplex(
    { red: redAcc, buff: buffAcc, ivory: ivoryAcc, recess: recessAcc, wood: woodAcc, iron: ironAcc, paving: pavingAcc },
    {
      red: cRed,
      plinth: cPlinth,
      buff: cBuff,
      ivory: cIvory,
      recess: cRecess,
      paving: cPaving,
      wood: cWood,
      iron: cIron,
      pavingUvScale,
    },
    merlonMatrices,
  );

  // 5. Articulated Multi-Storey Palace Wings & Twin Pale Rooftop Pavilions
  for (const wing of PALACE_WINGS) {
    pushArticulatedPalaceWing(
      { red: palaceAcc, buff: buffAcc, ivory: ivoryAcc, recess: recessAcc },
      { red: cPalace, buff: cBuff, ivory: cIvory, recess: cRecess },
      wing,
      merlonMatrices,
      ornamentUvScale,
    );
  }

  // 6. Courtyard & Forecourt Sandstone Paving Pads
  for (const pad of COURTYARD_PAVING) {
    pushBox(pavingAcc, pad.x0, pad.x1, -0.20, 0.02, pad.z0, pad.z1, cPaving, pavingUvScale, 0, 1.0);
  }

  let totalTris = 0;
  let drawCalls = 0;

  const addStaticMesh = (acc: MeshAccumulator, mat: T.MeshStandardMaterial, name: string, castShadow = true) => {
    if (acc.idx.length === 0) return;
    const geom = toBufferGeometry(acc, name);
    resources.push(geom);
    const mesh = new T.Mesh(geom, mat);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    totalTris += acc.idx.length / 3;
    drawCalls += 1;
  };

  addStaticMesh(redAcc, mats.red, 'junagarh-realism-red-masonry');
  if (palaceAcc !== redAcc) addStaticMesh(palaceAcc, mats.palace, 'junagarh-rich-palace-stone');
  addStaticMesh(buffAcc, mats.buff, 'junagarh-realism-buff-masonry');
  addStaticMesh(ivoryAcc, mats.ivory, 'junagarh-realism-ivory-accents');
  addStaticMesh(recessAcc, mats.recess, 'junagarh-realism-recesses', false);
  addStaticMesh(woodAcc, mats.wood, 'junagarh-realism-timber-doors');
  addStaticMesh(ironAcc, mats.iron, 'junagarh-realism-iron-studs', false);
  addStaticMesh(pavingAcc, mats.paving, 'junagarh-realism-paving', false);

  // 7. Instanced Smooth 36-Segment Flank Bastions (1 draw call)
  if (instancedBastions.length > 0) {
    const bGeom = createInstancedBastionGeometry(redColorHex, isV3 ? 0.68 : 0.50);
    resources.push(bGeom);
    const bMesh = new T.InstancedMesh(bGeom, mats.red, instancedBastions.length);
    bMesh.name = 'junagarh-realism-flank-bastions';
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    const dummy = new T.Object3D();
    instancedBastions.forEach((b, i) => {
      dummy.position.set(b.x, 0, b.z);
      dummy.rotation.set(0, (i * 0.41) % (Math.PI * 2), 0);
      dummy.scale.set(b.radius, b.height, b.radius);
      dummy.updateMatrix();
      bMesh.setMatrixAt(i, dummy.matrix);
    });
    bMesh.instanceMatrix.needsUpdate = true;
    group.add(bMesh);
    totalTris += ((bGeom.index?.count ?? 0) / 3) * instancedBastions.length;
    drawCalls += 1;
  }

  // 8. Instanced True Rounded Rajput Merlons along Curtain Walls & Palace Parapets (1 draw call)
  if (merlonMatrices.length > 0) {
    const mGeom = createRoundedMerlonUnitGeometry(redColorHex);
    resources.push(mGeom);
    const mMesh = new T.InstancedMesh(mGeom, mats.red, merlonMatrices.length);
    mMesh.name = 'junagarh-realism-rounded-merlons';
    mMesh.castShadow = true;
    mMesh.receiveShadow = true;
    merlonMatrices.forEach((mat4, i) => mMesh.setMatrixAt(i, mat4));
    mMesh.instanceMatrix.needsUpdate = true;
    group.add(mMesh);
    totalTris += ((mGeom.index?.count ?? 0) / 3) * merlonMatrices.length;
    drawCalls += 1;
  }

  // 9. Instanced Jharokhas (grouped by variant + material)
  const dummy = new T.Object3D();
  const jharokhaGroups = new Map<string, { variant: 'octagonal' | 'wide'; matKey: 'red' | 'buff' | 'ivory'; items: typeof JHAROKHAS[number][] }>();
  for (const j of JHAROKHAS) {
    const key = `${j.variant}-${j.material}`;
    let entry = jharokhaGroups.get(key);
    if (!entry) {
      entry = { variant: j.variant, matKey: j.material, items: [] };
      jharokhaGroups.set(key, entry);
    }
    entry.items.push(j);
  }
  const smallOrnamentUv = isV3 ? 0.20 : 0.36;
  for (const [key, entry] of jharokhaGroups) {
    const colorHex = entry.matKey === 'ivory' ? ivoryColorHex : entry.matKey === 'buff' ? buffColorHex : palaceColorHex;
    const mat = entry.matKey === 'ivory' ? mats.ivory : entry.matKey === 'buff' ? mats.buff : mats.palace;
    const jGeom = createJharokhaGeometry(entry.variant, colorHex, recessColorHex, smallOrnamentUv);
    resources.push(jGeom);
    const jMesh = new T.InstancedMesh(jGeom, mat, entry.items.length);
    jMesh.name = `junagarh-realism-jharokhas-${key}`;
    jMesh.castShadow = true;
    jMesh.receiveShadow = true;
    entry.items.forEach((item, idx) => {
      dummy.position.set(item.x, item.y, item.z);
      dummy.rotation.set(0, item.ry, 0);
      dummy.scale.setScalar(item.scale);
      dummy.updateMatrix();
      jMesh.setMatrixAt(idx, dummy.matrix);
    });
    jMesh.instanceMatrix.needsUpdate = true;
    group.add(jMesh);
    totalTris += ((jGeom.index?.count ?? 0) / 3) * entry.items.length;
    drawCalls += 1;
  }

  // 10. Instanced Rooftop Chhatris (grouped by variant + material)
  const chhatriGroups = new Map<string, { variant: 'octagonal' | 'square'; matKey: 'red' | 'buff' | 'ivory'; items: typeof CHHATRIS[number][] }>();
  for (const ch of CHHATRIS) {
    const key = `${ch.variant}-${ch.material}`;
    let entry = chhatriGroups.get(key);
    if (!entry) {
      entry = { variant: ch.variant, matKey: ch.material, items: [] };
      chhatriGroups.set(key, entry);
    }
    entry.items.push(ch);
  }
  for (const [key, entry] of chhatriGroups) {
    const colorHex = entry.matKey === 'ivory' ? ivoryColorHex : entry.matKey === 'buff' ? buffColorHex : palaceColorHex;
    const mat = entry.matKey === 'ivory' ? mats.ivory : entry.matKey === 'buff' ? mats.buff : mats.palace;
    const cGeom = createChhatriGeometry(entry.variant, colorHex, buffColorHex, smallOrnamentUv);
    resources.push(cGeom);
    const cMesh = new T.InstancedMesh(cGeom, mat, entry.items.length);
    cMesh.name = `junagarh-realism-chhatris-${key}`;
    cMesh.castShadow = true;
    cMesh.receiveShadow = true;
    entry.items.forEach((item, idx) => {
      dummy.position.set(item.x, item.y, item.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(item.scale);
      dummy.updateMatrix();
      cMesh.setMatrixAt(idx, dummy.matrix);
    });
    cMesh.instanceMatrix.needsUpdate = true;
    group.add(cMesh);
    totalTris += ((cGeom.index?.count ?? 0) / 3) * entry.items.length;
    drawCalls += 1;
  }

  // Localized warm sandstone courtyard-bounce fill inside the deep East Portal reveal (non-emissive)
  if (isV3) {
    const portalBounce = new T.PointLight('#ecc08c', 0.38, 2.6, 1.4);
    portalBounce.name = 'junagarh-portal-indirect-bounce';
    portalBounce.position.set(14.78, 0.68, -4.98);
    group.add(portalBounce);
    resources.push(portalBounce);
  }

  return {
    group,
    stats: {
      triangles: Math.round(totalTris),
      drawCalls,
      textures: mats.textureCount,
      decodedTextureMiB: mats.decodedTextureMiB,
      bastions: BASTIONS_37.length,
      chhatris: CHHATRIS.length,
      jharokhas: JHAROKHAS.length,
    },
    resources,
  };
}