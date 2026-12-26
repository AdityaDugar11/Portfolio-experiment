import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {info,measure,release,tick} from './metrics'
const params=new URLSearchParams(location.search),id=Number(params.get('id')),profile=params.get('q')||'desktop'
const resources=new Set(),lifetime=new AbortController(),{signal}=lifetime
const resolution=Math.min(devicePixelRatio,{desktop:1.35,laptop:.8,mobile:1}[profile])
const reflection={desktop:[640,480],laptop:[480,360],mobile:[320,240]}[profile]
const shadowSize={desktop:2048,laptop:1536,mobile:1024}[profile]
Object.assign(window,{lifetime,resolution,reflection,shadowSize})
let rig,disposed=false,frame,compileMs,firstDraw,level=0,baseDistance,manual=null
function invalidate(){if(!frame&&!document.hidden&&!disposed)frame=requestAnimationFrame(()=>{frame=0;rig.draw()})}
function setTier(next){
 if(level===next)return
 level=next
 if(id===3)rig.config.details=level?'current':'full'
 else rig.extras.forEach(o=>o.visible=!level)
 rig.renderer.shadowMap.needsUpdate=true
}
function updateTier(){
 const {camera,controls}=rig
 const distance=camera.position.distanceTo(controls.target)
 const ratio=distance/baseDistance
 setTier(manual??(level===0?Number(ratio>1.28):Number(ratio>1.10)))
 document.body.dataset.lod=String(level)
}
async function load(){
 const began=performance.now()
 if(id===3){
   await import('../code-first-phase-05-8f-4/preview')
   while(!window.rig&&document.body.dataset.state!=='error'&&performance.now()-began<35000)await tick()
   if(!window.rig)throw Error(document.querySelector('#status').textContent||'Amber timeout')
   rig=window.rig
   window.updateTier=updateTier
 }else{
   const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
   document.body.append(renderer.domElement)
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
   const {build}=await import('./forts')
   const local=await build(id,renderer,signal,resources)
   signal.throwIfAborted()
   const {scene,sun,fov,eye,target,update}=local
   sun.shadow.mapSize.setScalar(shadowSize)
   const camera=new T.PerspectiveCamera(fov,1,id===0?.055:.25,id===0?1800:15000)
   const controls=new OrbitControls(camera,renderer.domElement)
   controls.enablePan=false;controls.maxPolarAngle=Math.PI*.498
   controls.target.fromArray(target)
   camera.position.fromArray(eye).sub(controls.target).multiplyScalar(Math.min(2.2,Math.max(1,1.04*innerHeight/innerWidth))).add(controls.target)
   controls.update()
   function resize(){
     camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
     renderer.setPixelRatio(resolution);renderer.setSize(innerWidth,innerHeight)
   }
   resize()
   rig={...local,renderer,camera,controls,extra:resources,draw(){updateTier();update(camera);renderer.render(scene,camera)},
     dispose(){controls.dispose();release(scene,resources);renderer.dispose()}}
   window.addEventListener('resize',()=>{resize();invalidate()},{signal})
   controls.addEventListener('change',invalidate)
   renderer.shadowMap.needsUpdate=true
 }
 const {camera,controls,renderer,scene}=rig
 const home=camera.position.clone(),focus=controls.target.clone(),fov=camera.fov
 baseDistance=home.distanceTo(focus)
 const canvas=renderer.domElement
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();document.body.dataset.state='lost'},{signal})
 canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;rig.lake?.invalidate();invalidate();document.body.dataset.state='ready'},{signal})
 const start=performance.now()
 await renderer.compileAsync(scene,camera)
 compileMs=performance.now()-start
 const before=performance.now();rig.draw();firstDraw=performance.now()-before
 await tick();await tick()
 function distance(factor){
   controls.target.copy(focus);camera.fov=fov;camera.updateProjectionMatrix()
   camera.position.copy(home).sub(focus).multiplyScalar(factor).add(focus)
   controls.update();rig.draw()
 }
 const ready=performance.now()
 window.study={
  info:()=>({...info(rig),level,profile,baseDistance,target:controls.target.toArray(),compileMs,firstDraw,ready,parseMs:window.parseMs}),
  measure:(mode,n)=>measure(rig,mode,n),
  level(value){manual=value;rig.draw()},
  distance,view(view){rig.configure?.({view});rig.draw()},
  bake:()=>bake(rig),
  lose(){const ext=renderer.getContext().getExtension('WEBGL_lose_context');ext.loseContext();setTimeout(()=>ext.restoreContext(),350)},
  close
 }
 document.body.dataset.state='ready'
}
function close(){
 if(disposed)return
 disposed=true;lifetime.abort();cancelAnimationFrame(frame)
 if(!rig)return
 const r=rig.renderer,before={...r.info.memory}
 rig.dispose()
 const after={...r.info.memory}
 r.forceContextLoss()
 return {id,before,after}
}
// Bake the real meshes in isolation. Orthographic cutouts are for the fixed atlas camera only.
function bake({renderer:r,scene,architecture,sun}){
 const {min,max}=new T.Box3().setFromObject(architecture)
 const center=min.clone().lerp(max,.5),extent=max.clone().sub(min).length()
 const targets=[[0,1,0],[-25,60,-26],[91,114,84],[7,52,1]]
 center.fromArray(targets[id])
 const width=[53,550,510,481][id],angle=[[.92,.78,.75],[1,.72,.25],[.52,.65,1],[1,.62,-.42]][id]
 const c=new T.OrthographicCamera(-width/2,width/2,width/2,-width/2,.01,extent*8+width*4)
 c.position.fromArray(angle).setLength(width*2+extent).add(center);c.lookAt(center)
 for(const obj of scene.children)if(obj!==architecture&&!obj.isLight&&obj!==sun.target)obj.visible=false
 scene.background=null;scene.fog=null;r.setClearColor(0,0);r.shadowMap.needsUpdate=true
 const rt=new T.WebGLRenderTarget(768,768,{samples:4,colorSpace:T.SRGBColorSpace})
 r.setRenderTarget(rt);r.render(scene,c)
 const pixels=new Uint8Array(768*768*4)
 r.readRenderTargetPixels(rt,0,0,768,768,pixels);r.setRenderTarget(null);rt.dispose()
 const canvas=document.createElement('canvas');canvas.width=canvas.height=768
 const ctx=canvas.getContext('2d'),data=ctx.createImageData(768,768)
 for(let y=0;y<768;y++)data.data.set(pixels.subarray(y*3072,(y+1)*3072),(767-y)*3072)
 ctx.putImageData(data,0,0)
 const result=document.createElement('canvas');result.width=384;result.height=300
 result.getContext('2d').drawImage(canvas,0,84,768,600,0,0,384,300)
 return result.toDataURL('image/webp',.95)
}
window.addEventListener('pagehide',e=>{if(!e.persisted)close()})
load().catch(e=>{console.error(e);document.body.dataset.state='error';document.querySelector('#status').textContent=String(e)})
