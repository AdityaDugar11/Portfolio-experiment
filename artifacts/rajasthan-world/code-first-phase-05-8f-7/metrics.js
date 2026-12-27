import * as T from 'three'
export const tick = () => new Promise((resolve) => requestAnimationFrame(resolve))
export function inventory(root, extra = []) {
  const meshes = [],
    geos = new Set(),
    materials = new Set(),
    arrays = new Set(),
    textures = new Map()
  let unique = 0,
    placed = 0,
    instances = 0,
    batches = 0,
    casters = 0
  function texture(t, slot) {
    if (!t?.isTexture || t.isRenderTargetTexture) return
    const { width: w, height: h } = t.image || {}
    if (!w || !h) return
    const key = [t.source.uuid, t.format, t.type, t.colorSpace, t.generateMipmaps].join('/')
    const entry = textures.get(key) || {
      w,
      h,
      name: t.name || t.image?.src?.split('/').pop() || '',
      format: t.format,
      type: t.type,
      space: t.colorSpace,
      mips: t.generateMipmaps,
      slots: [],
      bytes: Math.ceil(
        w *
          h *
          (t.format === T.RedFormat ? 1 : t.format === T.RGFormat ? 2 : 4) *
          (t.type === T.FloatType ? 4 : t.type === T.HalfFloatType ? 2 : 1) *
          (t.generateMipmaps ? 4 / 3 : 1),
      ),
    }
    if (!entry.slots.includes(slot)) entry.slots.push(slot)
    textures.set(key, entry)
  }
  for (const t of extra) texture(t, 'resource')
  root.traverse((o) => {
    if (!o.isMesh) return
    const g = o.geometry,
      tri = (g.index || g.attributes.position).count / 3,
      n = o.isInstancedMesh ? o.count : 1
    if (!geos.has(g)) unique += tri
    geos.add(g)
    placed += tri * n
    if (o.castShadow) casters++
    if (o.isInstancedMesh) {
      batches++
      instances += n
    }
    for (const a of [...Object.values(g.attributes), g.index, o.instanceMatrix, o.instanceColor])
      if (a) arrays.add(a.array.buffer)
    for (const m of [o.material].flat()) {
      materials.add(m)
      for (const [k, t] of Object.entries(m)) texture(t, k)
      for (const [k, u] of Object.entries(m.uniforms || {})) texture(u.value, k)
    }
    meshes.push(o)
  })
  return {
    meshes: meshes.length,
    geometries: geos.size,
    materials: materials.size,
    casters,
    batches,
    instances,
    unique,
    placed,
    geometryBytes: [...arrays].reduce((a, b) => a + b.byteLength, 0),
    textureBytes: [...textures.values()].reduce((a, t) => a + t.bytes, 0),
    textures: [...textures.values()],
    channels: [
      ...new Set([...materials].flatMap((m) => Object.keys(m).filter((k) => m[k]?.isTexture))),
    ],
  }
}
export function release(scene, resources) {
  scene.traverse((o) => {
    if (o.isInstancedMesh) resources.add(o)
    if (o.shadow) resources.add(o.shadow)
    if (!o.isMesh) return
    resources.add(o.geometry)
    for (const m of [o.material].flat()) {
      resources.add(m)
      for (const t of Object.values(m)) if (t?.isTexture) resources.add(t)
    }
  })
  for (const r of resources) r.dispose()
  resources.clear()
  scene.clear()
}
export function info({ renderer: r, camera: c, sun, scene, architecture, extra, lake, water }) {
  const gl = r.getContext(),
    ext = gl.getExtension('WEBGL_debug_renderer_info'),
    rt = water?.getRenderTarget()
  return {
    renderer: gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL || gl.RENDERER),
    webgl: gl.getParameter(gl.VERSION),
    viewport: [innerWidth, innerHeight, devicePixelRatio, r.domElement.width, r.domElement.height],
    eye: c.position.toArray(),
    fov: c.fov,
    shadow: sun.shadow.mapSize.x,
    exposure: r.toneMappingExposure,
    tone: r.toneMapping,
    water: lake?.info(),
    samples: rt?.samples,
    memory: { ...r.info.memory },
    programs: r.info.programs.length,
    scene: inventory(scene, extra),
    architecture: architecture && inventory(architecture),
  }
}
// One timer per frame, drained after sampling so polling doesn't throttle measured cadence.
export async function measure(rig, mode = 'cached', count = 60) {
  const { renderer: r, sun, lake, camera, draw, water } = rig,
    gl = r.getContext(),
    ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const rows = [],
    queries = [],
    cached = camera.position.clone(),
    start = lake?.info().passes
  const original = r.render,
    shadowRender = r.shadowMap.render
  let passes = [],
    nested = 0
  r.info.autoReset = false
  function track(label, fn, args, self) {
    const { calls, triangles } = r.info.render,
      begin = performance.now()
    const value = fn.apply(self, args)
    passes.push({
      label,
      ms: performance.now() - begin,
      calls: r.info.render.calls - calls,
      triangles: r.info.render.triangles - triangles,
    })
    return value
  }
  r.shadowMap.render = function (...args) {
    return track('shadow', shadowRender, args, this)
  }
  r.render = function (...args) {
    const label = nested++ ? 'reflection' : 'total'
    try {
      return track(label, original, args, this)
    } finally {
      nested--
    }
  }
  let prev,
    disjoint = false
  try {
    for (let i = -8; i < count; i++) {
      const ts = await tick()
      if (mode === 'motion') {
        camera.position
          .copy(cached)
          .sub(rig.controls.target)
          .applyAxisAngle(new T.Vector3(0, 1, 0), 0.0015 * (i + 8))
          .add(rig.controls.target)
        camera.lookAt(rig.controls.target)
      }
      if (mode === 'shadow') r.shadowMap.needsUpdate = true
      if (mode === 'reflection') lake.invalidate()
      if (mode === 'dry') water.visible = false
      r.info.reset()
      passes = []
      const q = i >= 0 && ext ? gl.createQuery() : null
      if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q)
      const begin = performance.now()
      if (mode === 'dry') r.render(rig.scene, camera)
      else draw()
      const cpu = performance.now() - begin
      if (q) {
        gl.endQuery(ext.TIME_ELAPSED_EXT)
        queries.push(q)
      }
      if (i >= 0)
        rows.push({
          dt: ts - prev,
          cpu,
          calls: r.info.render.calls,
          triangles: r.info.render.triangles,
          passes,
        })
      prev = ts
      if (ext && gl.getParameter(ext.GPU_DISJOINT_EXT)) disjoint = true
    }
    for (
      let i = 0;
      i < 25 && queries.some((q) => !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE));
      i++
    )
      await tick()
    if (ext && !disjoint && !gl.getParameter(ext.GPU_DISJOINT_EXT))
      queries.forEach((q, i) => {
        if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE))
          rows[i].gpu = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6
      })
    return { mode, rows, disjoint, reflections: lake ? lake.info().passes - start : 0 }
  } finally {
    for (const q of queries) gl.deleteQuery(q)
    r.render = original
    r.shadowMap.render = shadowRender
    r.info.autoReset = true
    camera.position.copy(cached)
    if (rig.controls) camera.lookAt(rig.controls.target)
    r.shadowMap.needsUpdate = true
    draw()
  }
}
