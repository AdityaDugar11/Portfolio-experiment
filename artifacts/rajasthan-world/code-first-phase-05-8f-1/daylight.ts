import * as T from 'three';
import outlines from '../code-first-phase-05-8d/assets/osm-outlines.json';

// Static overhead visibility for indirect daylight. Only regenerate after context recovery.
export function shelter(renderer:T.WebGLRenderer, fort:T.Group, mobile:boolean){
  const n=mobile?1024:2048;
  const atlas=new T.WebGLRenderTarget(n,n,{depthTexture:new T.DepthTexture(n,n),format:T.RedFormat});
  const camera=new T.OrthographicCamera(-188,188,188,-188,1,129);
  camera.position.set(0,129,0);
  camera.up.set(0,0,-1);
  camera.lookAt(0,0,0);
  const depth=new T.MeshDepthMaterial({colorWrite:false,side:T.DoubleSide});
  function refresh(){
    const previous=renderer.getRenderTarget(), original=new Map<T.Mesh,T.Material|T.Material[]>();
    fort.traverse(obj=>{if(obj instanceof T.Mesh){original.set(obj,obj.material);obj.material=depth;}});
    const visible=fort.visible;
    try{
      fort.visible=true;
      renderer.setRenderTarget(atlas);
      renderer.clear();
      renderer.render(fort,camera);
    }finally{
      fort.visible=visible;
      for(const [mesh,mat] of original)mesh.material=mat;
      renderer.setRenderTarget(previous);
    }
  }
  return {refresh,texture:atlas.depthTexture!,dispose(){atlas.dispose();depth.dispose();}};
}

// Rasterise distance bands on the existing shoreline and garden outline. No additional reflection.
export function shoreline(){
  const c=document.createElement('canvas');c.width=c.height=512;
  const ctx=c.getContext('2d')!;
  ctx.fillStyle='white';ctx.fillRect(0,0,512,512);
  ctx.lineJoin='round';
  for(const points of [outlines.lake,outlines.island]){
    ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x*.5,(y+768)*.5);
    ctx.closePath();
    for(let width=18;width>=1;width--){
      ctx.lineWidth=width;
      const g=Math.round(255*(width-1)/18);
      ctx.strokeStyle='rgb('+g+','+g+','+g+')';ctx.stroke();
    }
  }
  const map=new T.CanvasTexture(c);map.flipY=false;
  return map;
}
export const waterLight=`
  vec2 fetchUV=vec2(vWater.x,vWater.y+768.)/1024.;
  float offshore=texture2D(shoreBand,fetchUV).r;
  float damp=smoothstep(0.,.7,offshore);
  vec2 slope=vec2(cos(dot(vWater,vec2(1.18,.42)))+.41*sin(vWater.y*2.34),
                  sin(dot(vWater,vec2(.35,1.81)))+.32*cos(vWater.x*3.46));
  vec3 nLake=normalize(vec3(.028*slope.x,1.,.028*slope.y));
  vec3 eyeLake=normalize(cameraPosition-vec3(vWater.x,.04,-vWater.y));
  float grazing=pow(1.-clamp(dot(nLake,eyeLake),0.,1.),4.);
  vec4 ripple=vUv;
  ripple.xy+=slope*(.00021+.00115*damp)*ripple.w;
  vec4 base=texture2DProj(tDiffuse,ripple);
  vec3 bed=mix(vec3(.135,.111,.061),vec3(.034,.063,.046),damp);
  vec3 lakeRGB=mix(bed,base.rgb,(.10+.57*grazing)*(.6+.4*damp));
`;

// Reject the planar reflection only when every triangle is outside a frustum plane.
// The lake's bounding sphere also contains most of the fort, so sphere culling is too loose.
export function visibleLake(water:T.Mesh){
  const g=water.geometry, indices=g.index!, pos=g.getAttribute('position');
  water.updateWorldMatrix(true,false);
  const pts=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(water.matrixWorld));
  const planes=new T.Frustum(), matrix=new T.Matrix4();
  return (camera:T.Camera)=>{
    camera.updateMatrixWorld();
    planes.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(let i=0;i<indices.count;i+=3){
      const a=pts[indices.getX(i)],b=pts[indices.getX(i+1)],c=pts[indices.getX(i+2)];
      if(!planes.planes.some(p=>p.distanceToPoint(a)<-.02&&p.distanceToPoint(b)<-.02&&p.distanceToPoint(c)<-.02))return true;
    }
    return false;
  };
}
