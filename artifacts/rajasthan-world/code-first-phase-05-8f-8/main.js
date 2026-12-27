import { inspection } from './inspection'
import { prefetch, clearImages } from './images'
import { generate } from './ground'
import * as T from 'three'
import { local } from './local'
import './style.css'
if (location.search === '?bake')
  window.bake = async (id) => {
    const r = new T.WebGLRenderer({ canvas: document.querySelector('canvas') })
    const a = await local(id, r, new AbortController().signal, {})
    const { derive } = await import('./derive')
    window.extract = (lod) => derive(a, id, lod)
    return [a.eye, a.target, a.fov]
  }
else start().catch(fail)
import { regional, sites } from './map'
import { mesh, views, scales, datum, woodland } from './stream'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { tick, info, measure, release } from './metrics'
function fail(e) {
  document.querySelector('[role=status]').textContent = '3D unavailable · ' + e.message
  console.error(e)
}
async function start() {
  const canvas = document.querySelector('canvas'),
    status = document.querySelector('[role=status]'),
    menu = document.querySelector('footer nav')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
    life = new AbortController(),
    { signal } = life
  const now = () => performance.now(),
    vec = (a) => new T.Vector3(...a),
    mobile = innerWidth < 760
  performance.setResourceTimingBufferSize(3000)
  const [map, models, plants] = await Promise.all([
    regional(canvas, signal, mobile ? 'mobile' : 'desktop'),
    Promise.all(sites.map((_, i) => mesh(i, 2, signal))),
    fetch('/lod/2-3.bin',{signal}).then(r=>r.arrayBuffer()),
  ])
  const { renderer: r, camera: c, scene } = map
  scene.background = new T.Color(0xc9d6dc)
  const controls = new OrbitControls(c, canvas),
    aim = controls.target
  controls.enablePan = false
  controls.maxPolarAngle = 1.32
  const anchors = sites.map((s) => vec(s.foundation_xyz_km)),
    centers = [],
    labels = [],
    buttons = [],
    history = [],
    disposals = []
  let home,
    selected = -1,
    detail,
    medium,
    stage = 'map',
    abort,
    serial = Promise.resolve(),
    level = 2,
    paused = false,
    active = false

  let inspector, lastPose
  // Swap complete opaque batches at the same view, without a second framebuffer.
  function fade(next,s){
    if(s.aborted)return
    level=next
    r.shadowMap.needsUpdate=true
    draw()
  }
  const hint=()=>innerWidth<760?'Pinch · Two fingers to pan · Wall to inspect':'Orbit · Right-drag to pan · Double-click masonry · Esc to reset'
  function focus(x,y,vertical=false){
    if(!detail||active||level!==0)return
    inspector??=inspection(selected,detail)
    const hit=inspector.target(x,y,vertical)
    if(!hit)return
    const world=v=>models[selected].localToWorld(v.clone())
    const next=world(hit.eye),target=world(hit.aim)
    if(!inspector.safe(hit.eye,hit.eye))return
    set({eye:next,aim:target,fov:46})
    lastPose=pose()
    draw()
    return {mesh:hit.mesh,eye:hit.eye.toArray(),aim:hit.aim.toArray(),metres:hit.metres}
  }
  function wall(){
    if(!detail||active)return
    inspect(0)
    for(const [x,y] of [[0,-.16],[0,-.26],[.15,-.25],[-.18,-.17],[.12,0],[0,0],[.09,-.38],[-.14,-.32],[.16,-.37],[.31,-.12],[-.3,-.19],[.33,.05],[.26,.06],[-.15,.08],[.04,-.09],[.19,-.13],[-.03,-.43],[.02,.1]]){
      const hit=focus(x,y,true)
      if(hit)return hit
    }
  }
  canvas.addEventListener('dblclick',e=>{
    const b=canvas.getBoundingClientRect()
    focus(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height)
  },{signal})
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&detail&&!active)inspect(0)},{signal})
  const pose = () => ({ eye: c.position.clone(), aim: aim.clone(), fov: c.fov })
  function set(p) {
    c.position.copy(p.eye)
    aim.copy(p.aim)
    c.fov = p.fov
    c.lookAt(aim)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
  function fit() {
    const prev = pose()
    c.fov = 34
    map.fit()
    aim.copy(map.target)
    home = pose()
    if (selected >= 0) set(prev)
  }
  fit()
  function place(o, i) {
    o.scale.setScalar(scales[i])
    o.position.copy(anchors[i])
    o.position.y -= datum[i] * scales[i]
    if(i===2){
      const p=o.geometry.attributes.position
      o.userData.drape.forEach((v,j)=>{
        if(!v)return
        const z=p.getZ(j),x=p.getX(j)
        const h=map.surface.height(o.position.x+x*scales[i],o.position.z+z*scales[i])
        if(Number.isFinite(h))p.setY(j,T.MathUtils.lerp(p.getY(j),(h-o.position.y)/scales[i]+(v-100)/6,T.MathUtils.smoothstep(Math.hypot(x-50,z-50),335,470)))
      })
      o.geometry.computeVertexNormals()
    }
    scene.add(o)
  }
  function button(label, i, parent) {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = () => select(i)
    parent.append(b)
    return b
  }
  buttons.push(button('Map', -1, document.querySelector('header nav')))
  models.forEach((o, i) => {
    place(o, i)
    centers.push(o.localToWorld(vec(views[i][1])))
    const name = sites[i].fort.replace(' Fort', '')
    buttons.push(button(name, i, document.querySelector('header nav')))
    const b = button(name, i, canvas.parentNode)
    b.className = 'site'
    labels.push(b)
  })
  scene.add(woodland(plants,models[2],map.surface))
  function destination(i, mult = 1) {
    const [eye, target, fov] = views[i],
      center = centers[i]
    const offset = vec(eye)
      .sub(vec(target))
      .multiplyScalar(scales[i] * mult * Math.min(2.25, Math.max(1, 1.04 / c.aspect)))
    return { eye: center.clone().add(offset), aim: center.clone(), fov }
  }
  function sync() {
    const i = selected,
      a = detail
    const native = (v) => models[i].worldToLocal(v.clone())
    a.camera.position.copy(native(c.position))
    a.controls.target.copy(native(aim))
    a.camera.lookAt(a.controls.target)
    a.camera.near=c.position.distanceTo(aim)/scales[i]<12?.026:i===0?.048:.18
    a.camera.aspect = c.aspect
    a.camera.fov = c.fov
    a.camera.updateProjectionMatrix()
    r.toneMapping = a.tone
    r.toneMappingExposure = a.exposure
    r.localClippingEnabled = i === 3
  }
  function regionalDraw() {
    r.toneMapping = T.ACESFilmicToneMapping
    r.toneMappingExposure = 0.98
    r.localClippingEnabled = false
    models.forEach((o, i) => {
      o.visible = i !== selected || level === 2 || !medium
    })
    if (medium) medium.visible = level === 1
    const distance=c.position.distanceTo(aim)
    const localLight=selected>=0?1-T.MathUtils.smoothstep(distance,130,460):0
    const lamp=scene.children.find(o=>o.isHemisphereLight)
    lamp.intensity=.82+localLight*.63
    map.sun.position.set(-660,510,-90).lerp(vec([[530,620,620],[675,540,315],[240,620,720],[440,720,-380]][selected]||[-660,510,-90]),localLight)
    const bucket=Math.round(localLight*6)
    if(map.lightBucket!==bucket){map.lightBucket=bucket;r.shadowMap.needsUpdate=true}
    const near=1-T.MathUtils.smoothstep(distance,185,600)
    scene.fog??=new T.Fog(0xc9d6dc)
    scene.fog.near=Math.max(distance*1.25,110)
    scene.fog.far=Math.max(385,distance*2.4)/Math.max(.001,near)
    map.draw()
    labels.forEach((b, i) => {
      b.hidden = selected !== -1 || active
      if (!b.hidden) {
        const p = centers[i].clone().project(c)
        b.style.left = (1 + p.x) * 50 + '%'
        b.style.top = (1 - p.y) * 50 + '%'
      }
    })
  }
  function draw() {
    if (paused) return
    const h=map.surface.height(c.position.x,c.position.z)
    const close=level===0&&detail&&c.position.distanceTo(aim)<scales[selected]*45
    const floor=close?-Infinity:Math.max(h,selected===3?models[3].position.y+.14:-Infinity)+.28
    if(c.position.y<floor){c.position.y=floor;c.lookAt(aim);c.updateMatrixWorld()}
    const m=history.at(-1)
    if(m&&!close&&Number.isFinite(h)){
      m.minimumClearance=Math.min(m.minimumClearance??Infinity,c.position.y-h)
      if(selected===3)m.waterClearance=Math.min(m.waterClearance??Infinity,(c.position.y-models[3].position.y)/scales[3]-.04)
    }
    if (level === 0 && detail) {
      sync()
      detail.draw()
    } else regionalDraw()
  }
  function limits() {
    const d =
      selected < 0
        ? home.eye.distanceTo(home.aim)
        : destination(selected).eye.distanceTo(centers[selected])
    controls.enablePan=selected>=0&&!!detail
    controls.minDistance = selected<0?d*.65:detail?scales[selected]*(selected===0?.1:1):d*.95
    controls.maxDistance = d * (selected < 0 ? 1.5 : 4.5)
    controls.maxPolarAngle =
      selected < 0
        ? 1.2
        : Math.max(1.552, new T.Spherical().setFromVector3(c.position.clone().sub(aim)).phi)
  }
  controls.addEventListener('start',()=>{if(stage==='approach')history.at(-1).manual=true})
  controls.addEventListener('change', () => {
    if (active) return
    if (selected >= 0 && detail && medium) {
      const native=v=>models[selected].worldToLocal(v.clone())
      const ratio = c.position.distanceTo(aim) / destination(selected).eye.distanceTo(centers[selected])
      if(level===0&&lastPose&&ratio<1.05){
        inspector??=inspection(selected,detail)
        if(!inspector.safe(native(lastPose.eye),native(c.position))){
          set(lastPose)
          draw()
          return
        }
      }
      lastPose=pose()
      const next = ratio > 3.45 ? 2 : ratio < 1.45 ? 0 : ratio > 1.75 && ratio < 3.12 ? 1 : level
      if (level !== next) {
        level = next
        r.shadowMap.needsUpdate = true
      }
    }
    draw()
  })
  function move(to, ms, s, onFrame = () => {}) {
    const from = pose(),
      start = now(),
      a = new T.Spherical().setFromVector3(from.eye.clone().sub(from.aim)),
      b = new T.Spherical().setFromVector3(to.eye.clone().sub(to.aim))
    const delta = Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta))
    return new Promise((resolve) => {
      function step() {
        if (s.aborted) return resolve(false)
        const t = reduced.matches ? 1 : Math.min(1, (now() - start) / ms),
          u = t * t * (3 - 2 * t)
        const target = from.aim.clone().lerp(to.aim, u)
        // Climb over intervening relief instead of dragging a local eye through it.
        const lift=from.aim.distanceTo(to.aim)*Math.sin(Math.PI*u)*.68
        const offset = new T.Vector3().setFromSphericalCoords(
          a.radius * (b.radius / a.radius) ** u + lift,
          T.MathUtils.lerp(a.phi, b.phi, u),
          a.theta + delta * u,
        )
        set({ aim: target, eye: offset.add(target), fov: T.MathUtils.lerp(from.fov, to.fov, u) })
        onFrame(u)
        draw()
        if (t < 1) requestAnimationFrame(step)
        else resolve(true)
      }
      requestAnimationFrame(step)
    })
  }
  function disposeDetail(a) {
    if (!a) return
    const before = { ...r.info.memory }
    // Release decoded non-shared blob images immediately on scene departure.
    a.scene.traverse(o=>{
      if(!o.isMesh)return
      for(const mat of [o.material].flat())for(const t of Object.values(mat)){
        if(t?.isTexture&&t.image?.src?.startsWith('blob:')&&!t.userData.shared)t.image.removeAttribute('src')
      }
    })
    a.dispose()
    r.renderLists.dispose()
    disposals.push({ before, after: { ...r.info.memory } })
    if (disposals.length > 24) disposals.shift()
  }
  function drop() {
    inspector=lastPose=null
    disposeDetail(detail)
    detail = null
    if (medium) {
      scene.remove(medium)
      medium.geometry.dispose()
      medium.material.dispose()
      medium = null
    }
    level = 2
    r.shadowMap.needsUpdate = true
  }
  async function prepare(i, s, m, terrain, reader) {
    s.throwIfAborted()
    const start = now()
    const land = await terrain
    s.throwIfAborted()
    // The isolated page owns Three. Only one serialized builder uses this adapter.
    const original = T.TextureLoader.prototype.loadAsync
    let a
    try {
      T.TextureLoader.prototype.loadAsync = reader
      a = await local(i, r, s, m, land)
    } finally {
      T.TextureLoader.prototype.loadAsync = original
    }
    try {
      m.localBuild = now() - start
      s.throwIfAborted()
      a.renderer = r
      a.controls ??= { target: vec(a.target) }
      a.tone = i === 1 ? T.NeutralToneMapping : T.ACESFilmicToneMapping
      a.exposure = [0.98, 1.07, 0.98, 1.03][i]
      a.camera.position.fromArray(a.eye)
      a.camera.lookAt(vec(a.target))
      const textures = new Set()
      a.scene.traverseVisible((o) => {
        if (o.isMesh)
          for (const mat of [o.material].flat())
            for (const t of Object.values(mat))
              if (t?.isTexture && !t.isRenderTargetTexture) textures.add(t)
      })
      let t = now()
      await Promise.all([...textures].map((x) => x.image?.decode?.()))
      m.decodeWait = now() - t
      m.upload = 0
      for (const x of textures) {
        s.throwIfAborted()
        t = now()
        r.initTexture(x)
        m.upload += now() - t
        if (now() - t > 3) await tick()
      }
      r.toneMapping = a.tone
      r.toneMappingExposure = a.exposure
      r.localClippingEnabled = i === 3
      t = now()
      const compiled = r.compileAsync(a.scene, a.camera)
      m.compileSubmit = now() - t
      await compiled
      m.compile = now() - t
      s.throwIfAborted()
      return a
    } catch (e) {
      disposeDetail(a)
      throw e
    }
  }
  async function select(i) {
    abort?.abort()
    abort = new AbortController()
    const s = abort.signal,
      t0 = now(),
      elapsed = () => now() - t0,
      m = { i, input: t0 }
    history.push(m)
    if (history.length > 32) history.shift()
    s.addEventListener(
      'abort',
      () => {
        if (!m.done) m.cancel = elapsed()
      },
      { once: true },
    )
    active = true
    controls.enabled = false
    menu.hidden = true
    stage = 'travel'
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', j === i + 1))
    status.textContent = i < 0 ? 'Returning to Rajasthan…' : 'Approaching ' + sites[i].fort + '…'
    await tick()
    if (s.aborted) return
    m.response = elapsed()
    tick().then(() => (m.paintBound = elapsed()))
    try {
      if (selected === i && detail && !s.aborted) {
        active = false
        controls.enabled = true
        menu.hidden = false
        stage = 'detail'
        lastPose=pose()
        inspect(0)
        status.textContent = hint()
        m.done = elapsed()
        return
      }
      let incoming
      if(i>=0){
        m.request = elapsed()
        const frameTimes = (m.frameTimes = [])
        let last = now()
        function sample() {
          if (s.aborted || m.done || frameTimes.length >= 3000) return
          const t = now()
          frameTimes.push(t - last)
          last = t
          requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
        const reader = prefetch(i, s, m)
        const terrain = i > 0 ? generate(i, s, m) : null
        terrain?.catch(() => {})
        if (i !== 3) import('./forts').catch(() => {})
        else import('../code-first-phase-05-8f-4/preview').catch(() => {})
        const pending = mesh(i, 1, s)
        pending.catch(() => {})
        incoming={reader,terrain,pending}
        pending.then(o=>{if(s.aborted){o.geometry.dispose();o.material.dispose()}},()=>{})
      }
      if (selected >= 0 && selected !== i) {
        if (level === 0 && detail) await move(destination(selected, 1.48), 270, s)
        if (s.aborted) return
        if (level === 0) await fade(medium ? 1 : 2, s)
        if (s.aborted) return
        if(medium)await move(destination(selected, 2.9), 210, s)
        if (s.aborted) return
      }
      drop()
      selected = i
      if (i < 0) {
        await move(home, 1050, s)
        if (s.aborted) return
        stage = 'map'
        status.textContent = 'Choose a fort · Drag to orbit'
      } else {
        const {reader,terrain,pending}=incoming
        const first = move(destination(i, 2.9), 560, s, (u) => {
          if (!m.motion) m.motion = elapsed()
        })
        const object = await pending
        if (s.aborted) {
          object.geometry.dispose()
          object.material.dispose()
          return
        }
        medium = object
        place(medium, i)
        medium.visible = false
        m.approachParse = medium.userData.parse
        m.approachReady = elapsed()
        await first
        if (s.aborted) return
        await fade(1, s)
        if (s.aborted) return
        stage = 'approach'
        m.approachVisible = elapsed()
        await tick()
        if (s.aborted) return
        status.textContent = 'Loading exterior detail…'
        const glide = move(destination(i, 1.52), 375, s)
        if(i===0)await glide
        if(s.aborted)return
        const loading = serial.then(() => prepare(i, s, m, terrain, reader))
        serial = loading.then(
          () => {},
          () => {},
        )
        loading.catch(()=>{})
        await glide
        if(!s.aborted){
          limits()
          controls.enabled=true
          active=false
          m.interactive=elapsed()
          status.textContent='Drag to orbit · Preparing detail…'
        }
        const result = await loading
        if (s.aborted) {
          disposeDetail(result)
          return
        }
        detail = result
        m.loaded = elapsed()
        controls.enabled=false
        active=true
        if (s.aborted) return
        // Prepare the native lake pass separately with the final projection.
        // Reflector restores the previous target. The approach remains on screen.
        if(i===3&&detail.lake){
          sync()
          detail.scene.updateMatrixWorld(true)
          detail.camera.updateMatrixWorld(true)
          const start=now()
          detail.water.onBeforeRender(r,detail.scene,detail.camera,detail.water.geometry,detail.water.material,null)
          m.reflectionInit=now()-start
          await tick()
          if(s.aborted)return
        }
        const attach=now()
        fade(0,s)
        m.attachDraw=now()-attach
        await tick()
        if (s.aborted) return
        m.detailVisible = elapsed()
        if(!m.manual)await move(destination(i), 315, s)
        if (s.aborted) return
        stage = 'detail'
        lastPose=pose()
        menu.hidden = false
        menu.lastElementChild.hidden = i !== 3
        status.textContent = hint()
      }
      active = false
      limits()
      controls.enabled = true
      draw()
      m.done = elapsed()
    } catch (e) {
      if (!s.aborted) {
        abort.abort()
        stage = 'error'
        active = false
        controls.enabled = true
        fail(e)
      }
    }
  }
  function inspect(lod, angle = 0, ratio = 1) {
    level = lod
    const p = destination(selected, ratio)
    p.eye
      .sub(p.aim)
      .applyAxisAngle(new T.Vector3(0, 1, 0), angle)
      .add(p.aim)
    set(p)
    lastPose=pose()
    r.shadowMap.needsUpdate = true
    draw()
  }
  Array.from(menu.children).forEach(
    (b, j) =>
      (b.onclick = () => {
        if (j < 3) inspect(2 - j, 0, [2.9, 1.55, 1][j])
        else if(j===3)wall()
        else {
          detail.configure({ view: 'kyari' })
          level = 0
          set({
            eye: models[3].localToWorld(detail.camera.position.clone()),
            aim: models[3].localToWorld(detail.controls.target.clone()),
            fov: detail.camera.fov,
          })
          lastPose=pose()
          draw()
        }
      }),
  )
  window.addEventListener(
    'resize',
    () => {
      fit()
      limits()
      draw()
    },
    { signal },
  )
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault()
      paused = true
      status.textContent = 'Restoring 3D…'
    },
    { signal },
  )
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      paused = false
      r.shadowMap.enabled = true
      r.shadowMap.autoUpdate = false
      r.shadowMap.type = T.PCFSoftShadowMap
      r.shadowMap.needsUpdate = true
      detail?.recover?.()
      draw()
      status.textContent = '3D restored'
    },
    { signal },
  )
  window.addEventListener(
    'pagehide',
    (e) => {
      if (!e.persisted) {
        abort?.abort()
        life.abort()
        clearImages()
        controls.dispose()
        drop()
        release(scene, map.extra)
        r.dispose()
      }
    },
    { signal },
  )
  limits()
  draw()
  await tick()
  await tick()
  status.textContent = 'Choose a fort · Drag to orbit'
  window.atlas = {
    select,
    inspect, focus, wall,
    draw,
    history,
    disposals,
    map,
    models,
    controls,
    ready: now(),
    get stage() {
      return stage
    },
    get detail() {
      return detail
    },
    get level() {
      return level
    },
    info: () => info(detail || map),
    measure: (mode, n) => measure(detail || map, mode, n),
    get paused() {
      return paused
    },
  }
}
