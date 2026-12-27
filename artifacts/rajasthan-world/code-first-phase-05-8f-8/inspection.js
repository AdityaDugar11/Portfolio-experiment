import * as T from 'three'

// Distances in native units. Junagarh uses one unit per ten metres.
const metres=[10,1,1,1]
export function inspection(id,rig){
  const ray=new T.Raycaster(), up=new T.Vector3(0,1,0)
  const scale=metres[id], walls=[], terrain=[]
  for(const [root,list] of [[rig.architecture,walls],[rig.ground,terrain]]){
    root.updateWorldMatrix(true,true)
    root.traverseVisible(o=>{if(o.isMesh)list.push(o)})
  }
  function cast(origin,direction,far,list=walls){
    ray.set(origin,direction)
    ray.near=.001/scale
    ray.far=far
    return ray.intersectObjects(list,false)[0]
  }
  function pick(x,y){
    rig.camera.updateMatrixWorld()
    ray.setFromCamera(new T.Vector2(x,y),rig.camera)
    return cast(ray.ray.origin,ray.ray.direction,Infinity)
  }
  function target(x,y,vertical=false){
    const hit=pick(x,y)
    if(!hit)return
    if(vertical&&Math.abs(hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y)>.38)return
    const back=rig.camera.position.clone().sub(hit.point).normalize()
    const eye=hit.point.clone().addScaledVector(back,2.4/scale)
    return {eye,aim:hit.point,mesh:hit.object.name,metres:eye.distanceTo(hit.point)*scale}
  }
  function safe(previous,next){
    const delta=next.clone().sub(previous),distance=delta.length()
    if(distance>0&&cast(previous,delta.normalize(),distance+.26/scale))return false
    const start=next.clone().addScaledVector(up,500/scale)
    const ground=cast(start,up.clone().negate(),Infinity,terrain)
    return (!ground||next.y>ground.point.y+.38/scale)&&(id!==3||next.y>.64)
  }
  return {target,safe,pick,scale}
}
