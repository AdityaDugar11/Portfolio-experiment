import { rockMargin, apron, detailBudget, handoff } from '../code-first-phase-05-8f-9/continuity'
import { woodland } from '../code-first-phase-05-8f-9/vegetation.js'
import { installLake, installChannel } from '../code-first-phase-05-8f-9/water.js'
import { inspection } from '../code-first-phase-05-8f-9/inspection'
import { prefetch, clearImages } from '../code-first-phase-05-8f-9/images'
import { generate } from '../code-first-phase-05-8f-9/ground'
import * as T from 'three'
import { local } from '../code-first-phase-05-8f-9/local'
import '../code-first-phase-05-8f-9/style.css'
import { regional, sites as frozen } from '../code-first-phase-05-8f-9/map'
import { mesh as approvedMesh, views as cameras, scales as sizes, datum as offsets } from '../code-first-phase-05-8f-9/stream'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { tick, info, measure, release } from '../code-first-phase-05-8f-9/metrics'
import anchors from '../code-first-phase-05-1/foundation/data/anchors.json'
import {miniature,scale,datum as crest,view,approach,panorama} from './regional.js'
const sites=[...frozen,anchors.chapters[4]], views=[...cameras,view], scales=[...sizes,scale], datum=[...offsets,crest]
const mesh=async(i,l,s)=>i===4?miniature(l):approvedMesh(i,l,s)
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
    fetch('/lod/2-3.bin?rev=9d',{signal}).then(r=>r.arrayBuffer()),
  ])
  const { renderer: r, camera: c, scene } = map
  const blend=handoff(r)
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
    active = false,
    measuring = false,
    windRaf = 0,
    lastWindMs = 0

  const canWind = () => selected === 4 && level === 0 && detail && !paused && !active && !measuring && !reduced.matches && !document.hidden && detail.windActive?.()
  function stopWind() {
    if (windRaf) {
      cancelAnimationFrame(windRaf)
      windRaf = 0
    }
  }
  function stepWind(ts) {
    windRaf = 0
    if (!canWind()) return
    const interval = mobile ? 48 : 28
    if (ts - lastWindMs >= interval) {
      lastWindMs = ts
      detail.windTick?.(ts * 0.001, reduced.matches)
      draw()
    }
    if (canWind()) windRaf = requestAnimationFrame(stepWind)
  }
  function scheduleWind() {
    if (canWind()) {
      detail?.windTick?.(now() * 0.001, reduced.matches)
      if (!windRaf) windRaf = requestAnimationFrame(stepWind)
    } else {
      stopWind()
      if (detail && reduced.matches) detail.windTick?.(0, true)
    }
  }

  let inspector, lastPose, visualTier=2
  async function fade(next,s){
    if(s.aborted||level===next)return
    const transition=!!detail&&!reduced.matches&&!paused&&(level===0||next===0)
    if(transition){
      draw()
      blend.capture()
    }
    level=next
    r.shadowMap.needsUpdate=true
    draw()
    if(!transition)return
    const start=now()
    try{
      for(let t=0;t<1&&!s.aborted&&!paused;){
        blend.over(1-t*t*(3-2*t))
        await tick()
        if(s.aborted||paused)break
        t=Math.min(1,(now()-start)/155)
        draw()
      }
    }finally{blend.clear()}
  }
  function mark(index){
    for(const [j,b] of [...menu.children].entries())b.setAttribute('aria-pressed',j===index)
  }
  const hint=()=>innerWidth<760?'Pinch · Two fingers to pan · Wall to inspect':'Orbit · Right-drag to pan · Double-click masonry · Esc to reset'
  function focus(x,y,vertical=false){
    if(!detail||active||level!==0)return
    inspector??=inspection(selected===4?1:selected,detail)
    const hit=inspector.target(x,y,vertical)
    if(!hit)return
    const world=v=>models[selected].localToWorld(v.clone())
    const next=world(hit.eye),target=world(hit.aim)
    if(!inspector.safe(hit.eye,hit.eye))return
    mark(3)
    set({eye:next,aim:target,fov:46})
    lastPose=pose()
    draw()
    return {mesh:hit.mesh,eye:hit.eye.toArray(),aim:hit.aim.toArray(),metres:hit.metres}
  }
  const landmarks=document.querySelector('#landmarks')
  function landmark(name){
    if(selected!==4||!detail||active)return
    travel=null
    const [eye,target,fov]=detail.poses[name]
    const center=vec(target)
    const from=vec(eye)
    set({eye:models[4].localToWorld(from),aim:models[4].localToWorld(center),fov:Math.min(78,fov*Math.max(1,1.02/c.aspect))})
    landmarks.value=name
    lastPose=pose()
    mark(name==='Ramparts'?3:-1)
    r.shadowMap.needsUpdate=true
    draw()
    scheduleWind()
  }
  landmarks.onchange=()=>{if(landmarks.value)landmark(landmarks.value)}
  function wall(){
    if(selected===4)return landmark('Ramparts')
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
      if(location.search==='?structure')o.userData.undraped=p.array.slice()
      o.userData.drape.forEach((v,j)=>{
        if(!v)return
        const z=p.getZ(j),x=p.getX(j)
        const h=map.surface.height(o.position.x+x*scales[i],o.position.z+z*scales[i])
        if(!Number.isFinite(h))return
        const delta=(v-128)/5, d=Math.hypot(x-50,z-50)
        const extra=delta<-.9?4+8*T.MathUtils.smoothstep(d,445,710):0
        const y=(h-o.position.y)/scales[i]+delta-extra+(delta>0&&delta<1?.08:0)
        p.setY(j,T.MathUtils.lerp(p.getY(j),y,T.MathUtils.smoothstep(d,168,257)))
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
  // Move the point of interest from the whole plateau to the ascent and temple precinct.
  let travel=null
  function routePose(t){
    const [a,b]=t<=1?[view,approach]:[approach,panorama]
    const u=T.MathUtils.smoothstep(t,t<=1?0:1,t<=1?1:2)
    const center=vec(a[1]).lerp(vec(b[1]),u)
    const offset=vec(a[0]).sub(vec(a[1])).lerp(vec(b[0]).sub(vec(b[1])),u)
    offset.multiplyScalar(Math.min(2.45,Math.max(1,(1.04+.62*Math.max(0,t-1))/c.aspect)))
    return {eye:models[4].localToWorld(offset.add(center)),aim:models[4].localToWorld(center),fov:T.MathUtils.lerp(a[2],b[2],u)}
  }
  canvas.addEventListener('pointerdown',()=>{travel=null},{capture:true,signal})
  canvas.addEventListener('wheel',e=>{
    if(selected!==4||active||!detail||travel===null||level!==0)return
    const delta=e.deltaY*[1,16,innerHeight][e.deltaMode]/1100
    if((travel<=0&&delta<0)||(travel>=2&&delta>0)){travel=null;return}
    e.preventDefault();e.stopImmediatePropagation()
    travel=T.MathUtils.clamp(travel+delta,0,2)
    set(routePose(travel));lastPose=pose()
    visualTier=travel>1.55?2:travel<.48?0:1
    mark(2-visualTier);draw()
  },{capture:true,passive:false,signal})
  function destination(i, mult = 1) {
    if(i===4&&mult===2.9)return routePose(2)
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
    const distance=c.position.distanceTo(aim)/scales[i]
    a.camera.near=distance<12?.026:Math.min(2,Math.max(i===0?.048:.18,distance*.002))
    if(i===1)a.scene.fog.density=.00078*(1-.53*T.MathUtils.smoothstep(distance,330,810))
    if(i===3&&a.scene.fog){a.scene.fog.near=Math.max(720,distance*1.07);a.scene.fog.far=Math.max(3350,distance*2.6)}
    a.camera.aspect = c.aspect
    a.camera.fov = c.fov
    a.camera.updateProjectionMatrix()
    a.budgetState=a.budget(r.domElement.height)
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
    c.near=Math.max(.05,Math.min(4,distance*.007))
    c.updateProjectionMatrix()
    const localLight=selected>=0?1-T.MathUtils.smoothstep(distance,130,460):0
    const lamp=scene.children.find(o=>o.isHemisphereLight)
    lamp.intensity=T.MathUtils.lerp(.82,[1.23,1.16,1.38,2.05][selected]??.82,localLight)
    const fill=scene.children.find(o=>o.isDirectionalLight&&o!==map.sun)
    fill.intensity=T.MathUtils.lerp(.95,[.46,0,.95,0][selected]??.95,localLight)
    map.sun.intensity=T.MathUtils.lerp(2.7,[2.48,3.23,3.38,2.85][selected]??2.7,localLight)
    map.sun.color.setHex(0xfff1da).lerp(new T.Color([0xfff1da,0xffe5c9,0xffe2b0,0xffdfae][selected]??0xfff1da),localLight)
    if(selected===1&&localLight>.9)r.toneMapping=T.NeutralToneMapping
    r.toneMappingExposure=T.MathUtils.lerp(.98,[.98,1.07,.98,1.03][selected]??.98,localLight)
    map.sun.position.set(-660,510,-90).lerp(vec([[530,620,620],[675,540,315],[240,620,720],[440,720,-380]][selected]||[-660,510,-90]),localLight)
    const focus=selected<0?new T.Vector3():centers[selected].clone().multiplyScalar(localLight)
    map.sun.target.position.copy(focus)
    map.sun.position.add(focus)
    const span=T.MathUtils.lerp(565,46,localLight)
    Object.assign(map.sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span})
    map.sun.shadow.normalBias=T.MathUtils.lerp(.31,.029,localLight)
    map.sun.shadow.camera.updateProjectionMatrix()
    const bucket=selected*11+Math.round(localLight*8)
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
        if(i===4){
          // Keep the south end visible. Use projected crest bounds as the map orbits.
          const toe=models[4].localToWorld(new T.Vector3(208,0,3230)).project(c)
          const dy=(p.y-toe.y)*canvas.clientHeight/2
          b.style.transform='translate(-50%, '+Math.max(12,dy+9)+'px)'
        }
      }
    })
  }
  function draw() {
    if (paused) return
    let h=map.surface.height(c.position.x,c.position.z)
    if(level===0&&detail&&(selected===2||selected===4)){
      const pos=models[selected].worldToLocal(c.position.clone())
      h=models[selected].position.y+detail.ground.userData.surface(pos.x,pos.z)*scales[selected]
    }
    const close=level===0&&detail&&c.position.distanceTo(aim)<scales[selected]*45
    const floor=selected===4&&level===0?h+.012:close?-Infinity:Math.max(h,selected===3?models[3].position.y+.14:-Infinity)+.28
    if(c.position.y<floor){c.position.y=floor;c.lookAt(aim);c.updateMatrixWorld()}
    const m=history.at(-1)
    if(m&&!close&&Number.isFinite(h)){
      m.minimumClearance=Math.min(m.minimumClearance??Infinity,c.position.y-h)
      if(selected===3)m.waterClearance=Math.min(m.waterClearance??Infinity,(c.position.y-models[3].position.y)/scales[3]-.04)
    }
    if (level === 0 && detail) {
      sync()
      detail.draw()
      if (!measuring) scheduleWind()
    } else {
      stopWind()
      regionalDraw()
    }
  }
  function limits() {
    const d =
      selected < 0
        ? home.eye.distanceTo(home.aim)
        : destination(selected).eye.distanceTo(centers[selected])
    controls.enablePan=selected>=0&&!!detail
    controls.minDistance = selected<0?d*.65:detail?scales[selected]*(selected===0?.1:1):d*.95
    controls.maxDistance = d * (selected < 0 ? 1.5 : selected===4?65:4.5)
    controls.maxPolarAngle =
      selected < 0
        ? 1.2
        : Math.max(1.552, new T.Spherical().setFromVector3(c.position.clone().sub(aim)).phi)
  }
  controls.addEventListener('start',()=>{if(stage==='approach')history.at(-1).manual=true})
  controls.addEventListener('change', () => {
    if (active) return
    if (selected >= 0 && detail) {
      const native=v=>models[selected].worldToLocal(v.clone())
      const ratio = c.position.distanceTo(aim) / destination(selected).eye.distanceTo(centers[selected])
      if(level===0&&lastPose&&ratio<1.05){
        inspector??=inspection(selected===4?1:selected,detail)
        if(!inspector.safe(native(lastPose.eye),native(c.position))){
          set(lastPose)
          draw()
          return
        }
      }
      lastPose=pose()
      const projected=ratio*Math.tan(c.fov*Math.PI/360)/Math.tan(views[selected][2]*Math.PI/360)
      const next=projected>2.48?2:projected<1.30?0:projected>1.43&&projected<2.24?1:visualTier
      if(visualTier!==next){visualTier=next;mark(2-next)}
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
    a.reader?.dispose()
    a.dispose()
    r.renderLists.dispose()
    disposals.push({ before, after: { ...r.info.memory } })
    if (disposals.length > 24) disposals.shift()
  }
  function drop() {
    stopWind()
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
      if(i===4){
        const builder=await import('./chittor.js')
        s.throwIfAborted()
        a=builder.build(r,m,land)
      }
      else {
      T.TextureLoader.prototype.loadAsync = reader
      a = await local(i, r, s, m, land)
      }
    } finally {
      T.TextureLoader.prototype.loadAsync = original
    }
    try {
      m.localBuild = now() - start
      s.throwIfAborted()
      a.renderer = r
      a.reader=reader
      if(i===1)rockMargin(a)
      if(i===2)installChannel(map,models[i],a)
      if(i===3){apron(a,models[i],map.surface);installLake(a)}
      a.budget??=detailBudget(a,i)
      a.controls ??= { target: vec(a.target) }
      a.tone = i === 1 ? T.NeutralToneMapping : T.ACESFilmicToneMapping
      a.exposure = [0.98, 1.07, 0.98, 1.03, 1.04][i]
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
    landmarks.hidden=true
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
        landmarks.hidden=i!==4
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
        const reader = i===4?{dispose(){}}:prefetch(i, s, m)
        s.addEventListener('abort',()=>{if(detail?.reader!==reader)reader.dispose()},{once:true})
        const terrain = i===4 ? import('./chittor.js').then(a=>a.prepare(s,m)) : i > 0 ? generate(i, s, m) : null
        terrain?.catch(() => {})
        if (i < 3) import('../code-first-phase-05-8f-9/forts').catch(() => {})
        else if(i===3) import('../code-first-phase-05-8f-4/preview').catch(() => {})
        const pending = mesh(i, 1, s)
        pending.catch(() => {})
        incoming={reader,terrain,pending}
        pending.then(o=>{if(s.aborted){o.geometry.dispose();o.material.dispose()}},()=>{})
      }
      if (selected >= 0 && selected !== i) {
        if(level===0&&detail){
          await move(destination(selected,2.9),330,s)
          if(s.aborted)return
          await fade(medium?1:2,s)
        }
        if(s.aborted)return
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
        const first = move(destination(i, 2.9), 515, s, (u) => {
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
        const loading=serial.then(()=>prepare(i,s,m,terrain,reader))
        serial=loading.then(()=>{},()=>{})
        let prepared
        loading.then(result=>{
          if(s.aborted)disposeDetail(result)
          else prepared=result
        },()=>{})
        s.addEventListener('abort',()=>{if(prepared&&detail!==prepared)disposeDetail(prepared);prepared=null},{once:true})
        await first
        if (s.aborted) return
        await fade(1, s)
        if (s.aborted) return
        stage = 'approach'
        m.approachVisible = elapsed()
        await tick()
        if (s.aborted) return
        status.textContent = 'Loading exterior detail…'
        // Remain at the regional view during asset preparation. The medium
        // representation stays operable. Never substitute it on a settled zoom.
        limits()
        controls.enabled=true
        active=false
        m.interactive=elapsed()
        status.textContent='Drag to orbit · Preparing detail…'
        const result = await loading
        if (s.aborted) return
        detail = result
        prepared=null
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
        await fade(0,s)
        m.attachDraw=now()-attach
        await tick()
        if (s.aborted) return
        m.detailVisible = elapsed()
        if(!m.manual)await move(destination(i), 465, s)
        if (s.aborted) return
        stage = 'detail'
        travel=i===4&&!m.manual?0:null
        visualTier=m.manual?2:0
        mark(2-visualTier)
        lastPose=pose()
        landmarks.hidden=i!==4
        menu.hidden = false
        if(i===4){
          landmarks.replaceChildren(new Option('Inspect a landmark…',''),...Object.keys(detail.poses).map(k=>new Option(k,k)))
        }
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
  function inspect(lod, angle = 0, ratio = 1, streamed=false) {
    level = !streamed && detail ? 0 : lod
    landmarks.value=""
    visualTier=lod
    mark(2-lod)
    travel=selected===4&&!streamed?lod:null
    const p = travel!==null?routePose(lod):destination(selected, ratio)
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
          mark(4)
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
  reduced.addEventListener('change', () => { scheduleWind(); draw() }, { signal })
  document.addEventListener('visibilitychange', () => { scheduleWind() }, { signal })
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault()
      paused = true
      stopWind()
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
      scheduleWind()
      status.textContent = '3D restored'
    },
    { signal },
  )
  window.addEventListener(
    'pagehide',
    (e) => {
      if (!e.persisted) {
        stopWind()
        abort?.abort()
        life.abort()
        clearImages()
        blend.dispose()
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
    inspect, focus, wall, landmark,
    proxy:(lod,angle,ratio)=>inspect(lod,angle,ratio,true),
    get medium(){return medium},
    get tier(){return visualTier},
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
    measure: async (mode, n) => {
      measuring = true
      stopWind()
      try { return await measure(detail || map, mode, n) }
      finally { measuring = false; scheduleWind() }
    },
    wind: (t, motion = !reduced.matches) => { detail?.setWind?.(t, !motion); draw() },
    get paused() {
      return paused
    },
  }
}
start().catch(fail)
