import * as T from 'three'
import { landscape, makeSurface } from './landscape.js'
import { materials } from './materials.js'
import { view } from './regional.js'
import { release } from '../code-first-phase-05-8f-9/metrics.js'
import { gateFrame } from './defenses.js'
import { sites } from './layout.js'

function buffers(signal){
  const worker=new Worker(new URL('./prepare.worker.js',import.meta.url),{type:'module'})
  return new Promise((resolve,reject)=>{
    const stop=()=>{worker.terminate();signal.removeEventListener('abort',cancel)}
    const cancel=()=>{stop();reject(signal.reason)}
    signal.addEventListener('abort',cancel,{once:true})
    worker.onerror=e=>{stop();reject(Error(e.message))}
    worker.onmessage=e=>{stop();resolve(e.data)}
    worker.postMessage(location.search==='?structure')
  })
}
export async function prepare(signal,marks){
  signal.throwIfAborted()
  const task=materials(signal,marks)
  try{
    const [data,stone]=await Promise.all([buffers(signal),task])
    Object.assign(marks,{relief:data.relief,curtain:data.curtain,workerMs:data.workerMs})
    const cancel=()=>stone.dispose()
    signal.throwIfAborted()
    signal.addEventListener('abort',cancel,{once:true})
    return {data,stone,take:()=>signal.removeEventListener('abort',cancel)}
  }catch(e){task.then(o=>o.dispose(),()=>{});throw e}
}
const ram=gateFrame(6)
const portal=(d,h)=>[ram[0]+ram[4]*d,ram[2]+h,ram[1]-ram[3]*d]
export const poses={
  'Stone courses':[[-303,4,73],[-287,3,74],37],
  'Vijay carving':[[-187,22,-59],[-183,22,-68],34],
  'Summit trail':[[-179,3,-41],[-174,0,-52],55],
  'Temple court':[[-164,4,-377],[-182,1,-384],52],
  'Dry woodland':[[-155,7,-133],[-134,3,-154],48],
  'Scarp strata':[[-378,-20,81],[-305,-30,71],47],
  'Plateau':[[-3525,3330,1580],[0,-30,625],43],
  'Western ascent':[[-690,210,-634],[-414,-45,-734],52],
  'Ram Pol approach':[[-384,12,-930],[-361,4,-975],39],
  'Ram Pol':[portal(24,4.4),portal(0,5.6),42],
  'Ramparts':[[-352,13,174],[-285,3,76],39],
  'Vijay Stambha':[[-156,11,-9],[-183,18,-68],40],
  'Vijay balconies':[[-191,27,-50],[-183,30.4,-68],44],
  'Vijay west':[[-221,23,-43],[-183,20,-68],51],
  'Kirti Stambha':[[314,7,-508],[297,11,-543],43],
  'Rana Kumbha':[[-281,38,-417],[-334,6,-510],44],
  'Fateh Prakash':[[49,36,-422],[-9,6,-524],48],
  'Kumbha Shyam':[[-158,12,-351],[-189,8,-385],41],
  'Meera':[[-171,8,-337],[-202,5,-352],39],
  'Kalika Mata':[[-234,15,708],[-272,6,676],39],
  'Samadhishvara':[[-211,13,15],[-249,7,-9],39],
  'Gaumukh Kund':[[-274,26,158],[-235,-3,54],48],
  'At the spring':[[-248,-10,115],[-240,-6,48],54],
  'Padmini Palace':[[-135,6,984],[-117,1.2,944],39],
  'Water court':[[-44,45,1032],[-136,0,922],46],
  'Escarpment':[[-459,22,264],[-290,-7,52],39],
  'Eastern flank':[[665,227,-185],[155,0,-521],48],
}
function sky(){
  const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;
      void main(){
        vec3 d=normalize(v);
        float sun=max(0.,dot(d,normalize(vec3(-.72,.42,.56))));
        vec3 haze=vec3(.77,.8,.81)+vec3(.36,.19,.068)*pow(sun,7.);
        vec3 blue=mix(haze,vec3(.108,.34,.67),smoothstep(-.055,.33,d.y));
        gl_FragColor=vec4(blue+vec3(.82,.57,.24)*pow(sun,85.),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})
  return new T.Mesh(new T.SphereGeometry(11500,36,16),mat)
}
export function build(r,marks,{data,stone,take}){
  take()
  const start=performance.now(),scene=new T.Scene(),architecture=new T.Group()
  const [eye,target,fov]=view,camera=new T.PerspectiveCamera(fov,1,.1,16000)
  let land
  function dispose(){land?.dispose();release(scene,new Set());stone.dispose()}
  try{
    function read(o){
      let item
      if(o.mesh){
        const g=new T.BufferGeometry()
        for(const [k,a] of o.mesh.attributes)g.setAttribute(k,new T.BufferAttribute(...a))
        g.setIndex(new T.BufferAttribute(...o.mesh.index))
        item=new T.Mesh(g,stone.m[o.mesh.key])
        item.castShadow=item.receiveShadow=true
      }else item=new T.Group()
      item.position.fromArray(o.position);item.name=o.name;item.userData.range=o.range
      for(const child of o.children)item.add(read(child))
      return item
    }
    const ground=read(data.ground)
    ground.castShadow=false
    ground.userData.surface=makeSurface(ground.geometry,data.tree)
    const sun=new T.DirectionalLight(0xffe4bd,3.95), dome=sky()
    const env=new T.Group()
    scene.background=new T.Color(0xdacbb7)
    scene.fog=new T.FogExp2(0xdacbb7,.00054)
    scene.add(sun,sun.target,new T.HemisphereLight(0xe0efff,0xb29177,1.33),architecture,env,dome)
    sun.castShadow=true
    sun.shadow.mapSize.setScalar(innerWidth<760?1024:2048)
    const walls=read(data.walls)
    architecture.add(walls)
    const lods=data.precincts.map(read)
    architecture.add(...lods)
    const ranges=walls.children.filter(o=>o.userData.range).map(o=>[o,new T.Box3().setFromObject(o)])
    land=landscape(env,stone.m,2,ground,Object.values(poses))
    const controls={target:new T.Vector3().fromArray(target)}
    marks.geometry=performance.now()-start
    let previous='',near=true
    function budget(h){
      const d=camera.position.distanceTo(controls.target)
      const units=2*Math.tan(camera.fov*Math.PI/360)/h
      const px=.25/(d*units)
      near=px>(near?.26:.36)
      for(const [i,group] of lods.entries())for(const site of group.children){
        const size=.25/(camera.position.distanceTo(site.position)*units)
        if(i===1)site.visible=size>(site.visible?.26:.36)
      }
      lods[0].children.forEach((o,i)=>o.visible=!lods[1].children[i].visible)
      for(const [o,b] of ranges)o.visible=b.distanceToPoint(camera.position)*units<o.userData.range*.0014*(o.visible?1.1:1)
      const span=d<24?19:d<80?49:d<230?119:d<900?385:2400
      const center=controls.target.clone().divideScalar(span/5).round().multiplyScalar(span/5)
      const key=[span,...center.toArray(),near].join('/')
      if(key!==previous){
        previous=key
        sun.target.position.copy(center)
        sun.position.set(-.79,.82,.48).setLength(span*2+480).add(center)
        Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:2,far:span*4+1200})
        sun.shadow.camera.updateProjectionMatrix()
        sun.shadow.bias=-.00009;sun.shadow.normalBias=span*.00036
        r.shadowMap.needsUpdate=true
      }
      scene.fog.density=Math.min(.00064,.278/Math.max(1,d))
      return {near,px}
    }
    let windTime=0, windFixed=null, windMotion=1
    const flagFrustum=new T.Frustum(), flagMatrix=new T.Matrix4()
    const flagSpheres=['kalika','shyam','samadhishvara','meera'].map(k=>new T.Sphere(new T.Vector3(sites[k][0],14,sites[k][2]),32))
    function windActive(){
      camera.updateMatrixWorld()
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
      flagMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      flagFrustum.setFromProjectionMatrix(flagMatrix)
      return flagSpheres.some(s=>s.center.distanceTo(camera.position)<850&&flagFrustum.intersectsSphere(s))
    }
    function setWind(seconds,reduced=false){
      windFixed=seconds
      windMotion=reduced?0:1
      if(seconds!==null)windTime=seconds
    }
    function windTick(seconds,reduced=false){
      windMotion=reduced?0:1
      if(windFixed===null)windTime=seconds
    }
    function draw(){
      const w=stone.m.dhwaja?.userData?.wind
      if(w){
        w.uWindMotion.value=windMotion
        w.uWindTime.value=windFixed??windTime
      }
      dome.position.copy(camera.position)
      land.update(camera)
      r.render(scene,camera)
    }
    return {scene,sun,ground,architecture,camera,controls,eye,target,fov,budget,draw,dispose,poses,
      windActive,setWind,windTick,
      waters:land.waters,audit:data.audit,vegetation:land.vegetation,recover(){for(const w of land.waters)w.lake.invalidate()}}
  }catch(e){dispose();throw e}
}
