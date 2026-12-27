// @ts-ignore F.8 runtime mesh adapter
import {integrate,landscapeMaterial} from './integrate.js'
import * as T from 'three'
import { loadTerrain, loadCutawayNormal } from '../code-first-phase-05-1/foundation/terrain'
import { createTerrainMaterial } from '../code-first-phase-05-1/foundation/desert-material'
import { createWaterMesh } from '../code-first-phase-05-1/foundation/water-roads'
import { createVegetation } from '../code-first-phase-05-1/foundation/vegetation'
import { addFoundationStage, fitMap } from '../code-first-phase-05-3a/foundation-stage'
import anchors from '../code-first-phase-05-1/foundation/data/anchors.json'
export const sites = anchors.chapters.slice(0, 4)
export async function regional(canvas: HTMLCanvasElement, signal: AbortSignal, q: string) {
  const resources = new Set<{ dispose(): void }>()
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.1, 10000),
    target = new T.Vector3()
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.98
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const sun = new T.DirectionalLight(0xfff1da, 2.7),
    fill = new T.DirectionalLight(0xe2edfa, 0.95)
  fill.position.set(1, 0.31, 0.12)
  sun.position.set(-660, 510, -90)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(q === 'mobile' ? 512 : 1024)
  Object.assign(sun.shadow.camera, {
    left: -565,
    right: 565,
    top: 565,
    bottom: -565,
    near: 100,
    far: 1700,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.31
  sun.shadow.bias = -0.00018
  scene.add(sun, sun.target, fill, new T.HemisphereLight(0xe4edf7, 0x887461, 0.82))
  const [terrain, normal] = await Promise.all([loadTerrain(signal), loadCutawayNormal(signal)])
  resources.add(normal)
  const material = await createTerrainMaterial(normal, signal, resources, false)
  function add(g: T.BufferGeometry, m: T.Material, cast: boolean) {
    const mesh = new T.Mesh(g, m)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  const surface=await integrate(terrain.tiles,sites,signal)
  landscapeMaterial(material)
  terrain.tiles.forEach((tile) => add(tile, material, true))
  addFoundationStage(terrain, normal, add)
  const water = createWaterMesh(signal, resources)
  const plants = await createVegetation(signal, resources, false)
  // Re-seat the cached regional batches once. Local vegetation replaces oversized map trees.
  const transform=new T.Matrix4()
  for(const mesh of plants.root.children as T.InstancedMesh[]){
    if(!mesh.name.startsWith('Vegetation group'))continue
    let keep=0
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,transform)
      const x=transform.elements[12],z=transform.elements[14]
      const d=sites.map(s=>Math.hypot(x-s.foundation_xyz_km[0],z-s.foundation_xyz_km[2]))
      if(d.some((v,i)=>v<[24,30,29,39][i]))continue
      if(Math.min(...d)<68){
        const ground=surface.height(x,z)
        if(Number.isFinite(ground))transform.elements[13]=ground-.09
      }
      mesh.setMatrixAt(keep,transform)
      mesh.instanceColor!.copyAt(keep++,mesh.instanceColor!,j)
    }
    mesh.count=keep
    mesh.computeBoundingSphere()
  }
  const streams=await water
  const pos=streams.geometry.attributes.position
  for(let j=0;j<pos.count;j++){
    const x=pos.getX(j),z=pos.getZ(j)
    if(!sites.some(s=>Math.hypot(x-s.foundation_xyz_km[0],z-s.foundation_xyz_km[2])<65))continue
    const y=surface.height(x,z)
    if(Number.isFinite(y))pos.setY(j,y+.035)
  }
  streams.geometry.computeVertexNormals()
  scene.add(plants.root,streams)
  function draw() {
    renderer.render(scene, camera)
  }
  function fit(index = -1) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, q === 'laptop' ? 0.8 : q === 'mobile' ? 1 : 1.35))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    fitMap(camera, target, terrain)
    if (index >= 0) {
      target.fromArray(sites[index].foundation_xyz_km)
      camera.position.set(0.3, 0.87, 1).setLength(415).add(target)
    }
    camera.lookAt(target)
    camera.updateMatrixWorld()
    // Keep the re-seated regional batches stable across resizes.
    renderer.shadowMap.needsUpdate = true
    return sites.map((site) =>
      new T.Vector3().fromArray(site.foundation_xyz_km).project(camera).toArray(),
    )
  }
  return { surface, target, scene, camera, renderer, sun, draw, fit, extra: resources }
}
