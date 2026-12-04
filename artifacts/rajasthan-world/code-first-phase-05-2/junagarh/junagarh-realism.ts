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
import {
  V4_BASTIONS_37,
  V4_CHHATRIS,
  V4_COURTYARD_PAVING,
  V4_CURTAIN_SEGMENTS,
  V4_JHAROKHAS,
  V4_PALACE_WINGS,
} from './junagarh-v4-data';
import {
  buildV4EastGatewayComplex,
  createV4ChhatriGeometry,
  createV4InstancedBastionGeometry,
  createV4JharokhaGeometry,
  createV4MerlonUnitGeometry,
  pushV4ArticulatedPalaceWing,
  pushV4CurvedPalaceDrum,
  pushV4CurtainWallRun,
  pushV4HeroBastion,
} from './junagarh-v4-parts';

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
  connectedMasonry = false,
  restoreMasonry = false,
): Promise<JunagarhRealismResult> {
  const group = new T.Group();
  group.name = variant.isV5
    ? 'JunagarhFortRealism_05_2B_5'
    : variant.isV4
      ? 'JunagarhFortRealism_05_2B_4'
      : variant.isV3
        ? 'JunagarhFortRealism_05_2B_3'
        : 'JunagarhFortRealism_05_2B_1';
  const mats = await loadRealismMaterials(renderer, variant, restoreMasonry);
  const isRich = variant.isRich;
  const isV3 = variant.isV3;
  const isV4 = variant.isV4;
  const resources: { dispose(): void }[] = [...mats.resources];

  const redAcc = createAcc();
  const palaceAcc = isRich ? createAcc() : redAcc;
  const buffAcc = createAcc();
  const ivoryAcc = createAcc();
  const recessAcc = createAcc();
  const woodAcc = createAcc();
  const ironAcc = createAcc();
  const pavingAcc = createAcc();

  const redColorHex = isV4 ? '#f7ece6' : isV3 ? '#f2e7e1' : isRich ? '#e4cec7' : REALISM_PALETTE.redSandstone;
  const palaceColorHex = isV4 ? '#f8efe8' : isV3 ? '#f5ece6' : isRich ? '#ebd9ce' : REALISM_PALETTE.redSandstone;
  const buffColorHex = isV4 ? '#faf2e6' : isV3 ? '#f6efe4' : isRich ? '#efe4d4' : REALISM_PALETTE.buffSandstone;
  const ivoryColorHex = isV4 ? '#faf4ea' : isV3 ? '#f7f1e6' : isRich ? '#f3eadb' : REALISM_PALETTE.warmIvory;
  const recessColorHex = isV4 ? '#bfa294' : isV3 ? '#cbb2a6' : isRich ? '#b3988c' : REALISM_PALETTE.umberRecess;

  const cRed = new T.Color(redColorHex);
  const cPlinth = new T.Color(isV4 ? '#d4b8ab' : isV3 ? '#cdb5aa' : isRich ? '#bc9c90' : REALISM_PALETTE.redSandstoneDark);
  const cPalace = new T.Color(palaceColorHex);
  const cBuff = new T.Color(buffColorHex);
  const cIvory = new T.Color(ivoryColorHex);
  const cRecess = new T.Color(recessColorHex);
  const cPaving = new T.Color(isV4 ? '#f7efe4' : isV3 ? '#f5ede2' : isRich ? '#ece4d7' : REALISM_PALETTE.earthPaving);
  const cWood = isV3 ? new T.Color('#f8efe4') : isRich ? new T.Color('#f5ebe0') : undefined;
  const cIron = isV3 ? new T.Color('#dfd6cf') : isRich ? new T.Color('#cfc6be') : undefined;

  const merlonMatrices: T.Matrix4[] = [];
  const curtainSegs = isV4 ? V4_CURTAIN_SEGMENTS : CURTAIN_SEGMENTS;
  const bastions = isV4 ? V4_BASTIONS_37 : BASTIONS_37;
  const palaceWings = isV4 ? V4_PALACE_WINGS : PALACE_WINGS;
  const jharokhas = isV4 ? V4_JHAROKHAS : JHAROKHAS;
  const chhatris = isV4 ? V4_CHHATRIS : CHHATRIS;
  const pavingPads = isV4 ? V4_COURTYARD_PAVING : COURTYARD_PAVING;

  // 1. Outer Battered Curtain Walls with Stepped Plinths, Cornice Belts & Embrasures
  for (const seg of curtainSegs) {
    if (isV4) {
      pushV4CurtainWallRun(redAcc, recessAcc, seg, -0.35, cRed, cPlinth, cRecess, merlonMatrices, connectedMasonry);
    } else {
      pushCurtainWallRun(redAcc, recessAcc, seg, -0.35, cRed, cPlinth, cRecess, merlonMatrices);
    }
  }

  // 2. 37 Bastions
  const instancedBastions = [];
  for (const b of bastions) {
    if (b.heroSegments) {
      if (isV4) {
        const isLeftGateBastion = Math.abs(b.z + 1.60) < 0.05 && b.x > 15;
        pushV4HeroBastion(redAcc, recessAcc, b, cRed, cPlinth, cRecess, isLeftGateBastion);
      } else {
        pushHeroBastion(redAcc, recessAcc, b, cRed, cPlinth, cRecess);
      }
    } else {
      instancedBastions.push(b);
    }
  }

  // 3. Eastern Citadel Curved Upper Palace Projection
  if (isV4) {
    // Positioned behind the left flanking bastion (clear of z = -6.08..-3.92 gateway passage!)
    pushV4CurvedPalaceDrum(palaceAcc, buffAcc, recessAcc, 12.40, -2.25, cPalace, cBuff, cRecess);
  } else {
    pushHeroBastion(
      redAcc,
      recessAcc,
      { x: 12.60, z: -4.45, radius: 1.00, height: 2.38, heroSegments: 40, merlonCount: 14, source: 'INFERRED-REF' },
      cRed,
      cPlinth,
      cRecess,
    );
  }

  // 4. East Gateway Complex, Deep Vaulted Passage, Ascending Rampart & Foreground Enclosure
  const pavingUvScale = isV4 ? 1.15 : isV3 ? 1.60 : isRich ? 1.45 : 0.36;
  const ornamentUvScale = isV3 ? 0.22 : 0.36;
  if (isV4) {
    buildV4EastGatewayComplex(
      { red: redAcc, buff: buffAcc, ivory: ivoryAcc, recess: recessAcc, wood: woodAcc, iron: ironAcc, paving: pavingAcc },
      {
        red: cRed,
        plinth: cPlinth,
        buff: cBuff,
        ivory: cIvory,
        recess: cRecess,
        paving: cPaving,
        wood: cWood ?? new T.Color('#f8efe4'),
        iron: cIron ?? new T.Color('#dfd6cf'),
      },
      merlonMatrices,
      connectedMasonry,
    );
  } else {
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
  }

  // 5. Articulated Multi-Storey Palace Wings & Twin Pale Rooftop Pavilions
  for (const wing of palaceWings) {
    if (isV4) {
      pushV4ArticulatedPalaceWing(
        { red: palaceAcc, buff: buffAcc, ivory: ivoryAcc, recess: recessAcc },
        { red: cPalace, buff: cBuff, ivory: cIvory, recess: cRecess },
        wing,
        merlonMatrices,
      );
    } else {
      pushArticulatedPalaceWing(
        { red: palaceAcc, buff: buffAcc, ivory: ivoryAcc, recess: recessAcc },
        { red: cPalace, buff: cBuff, ivory: cIvory, recess: cRecess },
        wing,
        merlonMatrices,
        ornamentUvScale,
      );
    }
  }

  // 6. Courtyard & Forecourt Sandstone Paving Pads
  for (const pad of pavingPads) {
    pushBox(pavingAcc, pad.x0, pad.x1, -0.20, isV4 ? 0.004 : 0.02, pad.z0, pad.z1, cPaving, pavingUvScale, 0, 1.0);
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
    const bGeom = isV4
      ? createV4InstancedBastionGeometry(redColorHex, 0.56)
      : createInstancedBastionGeometry(redColorHex, isV3 ? 0.68 : 0.50);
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

  // 8. Instanced Rajput Merlons along Curtain Walls & Palace Parapets (1 draw call)
  if (merlonMatrices.length > 0) {
    const mGeom = isV4 ? createV4MerlonUnitGeometry(redColorHex) : createRoundedMerlonUnitGeometry(redColorHex);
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
  const jharokhaGroups = new Map<string, { variant: 'octagonal' | 'wide'; matKey: 'red' | 'buff' | 'ivory'; items: typeof jharokhas[number][] }>();
  for (const j of jharokhas) {
    const key = `${j.variant}-${j.material}`;
    let entry = jharokhaGroups.get(key);
    if (!entry) {
      entry = { variant: j.variant, matKey: j.material, items: [] };
      jharokhaGroups.set(key, entry);
    }
    entry.items.push(j);
  }
  const smallOrnamentUv = isV4 ? 0.34 : isV3 ? 0.20 : 0.36;
  for (const [key, entry] of jharokhaGroups) {
    const colorHex = entry.matKey === 'ivory' ? ivoryColorHex : entry.matKey === 'buff' ? buffColorHex : palaceColorHex;
    const mat = entry.matKey === 'ivory' ? mats.ivory : entry.matKey === 'buff' ? mats.buff : mats.palace;
    const jGeom = isV4
      ? createV4JharokhaGeometry(entry.variant, colorHex, recessColorHex, smallOrnamentUv)
      : createJharokhaGeometry(entry.variant, colorHex, recessColorHex, smallOrnamentUv);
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
  const chhatriGroups = new Map<string, { variant: 'octagonal' | 'square'; matKey: 'red' | 'buff' | 'ivory'; items: typeof chhatris[number][] }>();
  for (const ch of chhatris) {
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
    const cGeom = isV4
      ? createV4ChhatriGeometry(entry.variant, colorHex, buffColorHex, smallOrnamentUv)
      : createChhatriGeometry(entry.variant, colorHex, buffColorHex, smallOrnamentUv);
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
    const portalBounce = new T.PointLight('#ecc08c', isV4 ? 0.55 : 0.38, 3.2, 1.4);
    portalBounce.name = 'junagarh-portal-indirect-bounce';
    portalBounce.position.set(14.70, 0.72, -5.00);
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
      bastions: bastions.length,
      chhatris: chhatris.length,
      jharokhas: jharokhas.length,
    },
    resources,
  };
}
