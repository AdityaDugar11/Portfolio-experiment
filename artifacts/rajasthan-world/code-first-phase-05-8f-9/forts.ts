import * as T from 'three'
import { buildJunagarhRealism } from '../code-first-phase-05-2/junagarh/junagarh-realism'
import { resolveJunagarhVariant } from '../code-first-phase-05-2/junagarh/junagarh-variant'
import { makeDistrict } from '../code-first-phase-05-3c/district'
import { refineFort } from '../code-first-phase-05-3d/architecture'
import { keepFortMaterialCoordinates } from '../code-first-phase-05-3a/site'
import { makeMaterials as jodhpur } from '../code-first-phase-05-4d/materials'
import { terrain, exposedRock, establishedTrees, scrub } from '../code-first-phase-05-4d/geometry'
import { buildFort } from '../code-first-phase-05-4d/architecture'
import { buildReconstruction } from '../code-first-phase-05-4d/reconstruction'
import {
  terrain as ridge,
  sampleGrid, leafTexture,
  vegetation,
  outcrops,
  sky,
} from '../code-first-phase-05-6b/environment'
import { entrances, fortifications } from '../code-first-phase-05-6b/fortifications'
import { cinematicEntrance, courts } from '../code-first-phase-05-6b/forecourt'
import { buildings } from '../code-first-phase-05-6b/palaces'
import { makeMaterials, materialTextures } from '../code-first-phase-05-6c/materials'
import { mapArchReveals, closeBastionSeams } from '../code-first-phase-05-6c/mapping'
import { repairJunctions } from '../code-first-phase-05-7d/junctions'
import { applyArchitectureMaterials } from '../code-first-phase-05-7c/architecture-materials'

type Resource = { dispose(): void }
export async function build(
  id: number,
  renderer: T.WebGLRenderer,
  signal: AbortSignal,
  resources: Set<Resource>,
  marks: any,
  landscape?: T.Mesh[],
) {
  const own = <R extends Resource>(r: R) => {
    resources.add(r)
    return r
  }
  const scene = new T.Scene(),
    architecture = new T.Group(),
    sun = new T.DirectionalLight(0xfff1da, 2.7)
  scene.add(sun, sun.target, architecture)
  const fill = new T.DirectionalLight(0xe2edfa, 0.95)
  fill.position.set(1, 0.31, 0.12)
  const ambient = new T.HemisphereLight(0xe4edf7, 0x887461, 0.82)
  const extras: T.Object3D[] = []
  let update: (camera: T.PerspectiveCamera) => void = () => {}
  let groundMesh: T.Object3D
  let eye: number[], target: number[], fov: number, span: number
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.98
  sun.castShadow = true
  if (id === 0) {
    marks.geometryStart = performance.now()
    const fort = await buildJunagarhRealism(
      renderer,
      resolveJunagarhVariant('?materials=05-2b-5'),
      true,
      true,
    )
    fort.resources.forEach(own)
    refineFort(fort, new URLSearchParams(), own)
    keepFortMaterialCoordinates(fort.group, new T.Vector3(), resources, 1, { value: 1 })
    architecture.add(fort.group)
    marks.architecture = performance.now() - marks.geometryStart
    const district = await makeDistrict(signal, own)
    groundMesh = district.root.children[0]
    scene.add(district.root, fill, ambient)
    extras.push(...district.root.children[1].children.slice(-2))
    update = district.update
    scene.background = district.horizon
    scene.fog = new T.Fog(district.horizon, 115, 680)
    sun.intensity = 2.48
    fill.intensity = 0.46
    ambient.intensity = 1.23
    sun.position.set(68, 76, 82).setLength(130)
    span = 42
    Object.assign(sun.shadow, { bias: -0.00011, normalBias: 0.026, intensity: 0.79 })
    Object.assign(sun.shadow.camera, { near: 55, far: 205 })
    eye = [41.5, 26.5, 33]
    target = [0, 0.8, 0]
    fov = 34
  } else if (id === 1) {
    const m = await jodhpur(renderer, own)
    marks.geometryStart = performance.now()
    let land:T.Mesh[]
    if(landscape){
      for(const o of landscape)o.material=m[o.userData.slot as keyof typeof m]
      for(const key of ['defense','palace','trim','pavement','recess','pale','carving','tile','weathered','timber','iron','plant','terrain'] as const)m[key].side=T.DoubleSide
      m.plant.vertexColors=true
      land=landscape.slice(0,5)
      architecture.add(...landscape.slice(5))
    }else{
      land=[...terrain(m,own),exposedRock(m,own),scrub(m,own),establishedTrees(m,own)]
      architecture.add(buildFort(m,own),buildReconstruction(m,own))
    }
    extras.push(land[3])
    groundMesh=land[1]
    scene.add(...land,
      new T.HemisphereLight(0xd2e1f3, 0xa38b76, 1.16),
    )
    scene.fog = new T.FogExp2(0xaeb2b8, 0.00078)
    scene.background = new T.Color(0xb1b6bd)
    renderer.toneMapping = T.NeutralToneMapping
    renderer.toneMappingExposure = 1.07
    sun.color.set(0xffe5c9)
    sun.intensity = 3.23
    sun.position.set(349, 277, 158)
    sun.target.position.set(-42, 40, -13)
    span = 307
    Object.assign(sun.shadow, { bias: -0.00028, normalBias: 0.26 })
    Object.assign(sun.shadow.camera, { near: 10, far: 880 })
    eye = [319, 205, -65]
    target = [59, 87, -50]
    fov = 38
  } else {
    const { materials: m } = await makeMaterials('refined', renderer.capabilities.getMaxAnisotropy())
    Object.values(m).forEach(own)
    materialTextures(m).forEach(own)
    marks.geometryStart = performance.now()
    const ground = landscape ? fromGrid(landscape[0], m.terrain) : ridge(m)
    marks.wallStart = performance.now()
    let trees:{group:T.Group},rocks:{mesh:T.Mesh}
    if(landscape){
      const leaves=own(new T.MeshStandardMaterial({map:own(leafTexture()),color:0xd3d9c0,vertexColors:true,alphaTest:.42,
        alphaToCoverage:true,side:T.DoubleSide,roughness:1,emissive:0x44511c,emissiveIntensity:.04}))
      for(const o of landscape.slice(1))o.material=o.userData.slot==='leaves'?leaves:m[o.userData.slot as keyof typeof m]
      trees={group:new T.Group().add(...landscape.slice(1,7))}
      rocks={mesh:landscape[7]}
      architecture.add(...landscape.slice(8))
    }else{
      trees=vegetation(m,ground.surface)
      rocks=outcrops(m,ground.surface)
    }
    groundMesh = ground.mesh
    ground.mesh.userData.surface=ground.surface
    const origin = new T.Vector3()
    if(!landscape){
    const defense = fortifications(m, ground.surface),
      { g, documented } = entrances(m),
      gate = cinematicEntrance(m)
    marks.footings = defense.metrics
    documented.visible = false
    architecture.add(...defense.objects, g, gate, courts(m), ...buildings(m))
    ;[gate, documented, ...defense.objects].forEach(closeBastionSeams)
    mapArchReveals(architecture.children)
    marks.junctions = repairJunctions(
      architecture,
      m,
      { origin, sample: ground.surface },
      1,
      false,
      own,
    ).metrics
    }
    applyArchitectureMaterials(architecture, m, undefined, origin, 1, own)
    const dome = sky()
    update = (c) => dome.position.copy(c.position)
    trees.group.children.forEach((o) => (o.castShadow = false))
    rocks.mesh.castShadow = false
    extras.push(trees.group.children.at(-2)!, trees.group.children.at(-1)!, rocks.mesh)
    scene.add(ground.mesh, trees.group, rocks.mesh, dome, fill, ambient)
    scene.fog = new T.Fog(0xaeb2b8, 500, 4100)
    sun.target.position.set(121, 93, 89)
    sun.position.set(-660, 510, -90).setLength(550).add(sun.target.position)
    span = 540
    Object.assign(sun.shadow, { bias: -0.0002, normalBias: 0.27 })
    Object.assign(sun.shadow.camera, { near: 8, far: 1600 })
    eye = [260, 139.4, 320]
    target = [118, 88.4, 131]
    fov = 36.4
  }
  Object.assign(sun.shadow.camera, {
    left: -span,
    right: span,
    bottom: id === 1 ? -285 : -span,
    top: id === 1 ? 287 : span,
  })
  sun.shadow.camera.updateProjectionMatrix()
  marks.geometry = performance.now() - marks.geometryStart
  return { ground: groundMesh, scene, sun, architecture, extras, update, eye, target, fov }
}

function fromGrid(mesh: T.Mesh, material: T.Material) {
  mesh.material = material
  const coords = mesh.geometry.attributes.position.array
  const x: number[] = [],
    z: number[] = []
  for (let j = 0; j < coords.length && coords[j + 2] === coords[2]; j += 3) x.push(coords[j])
  for (let j = 2; j < coords.length; j += 3 * x.length) z.push(coords[j])
  return { mesh, surface: sampleGrid(x, z, coords) }
}
