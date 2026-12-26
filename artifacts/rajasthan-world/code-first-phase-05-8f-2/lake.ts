import * as T from 'three';
import type {Reflector} from 'three/addons/objects/Reflector.js';
import outlines from '../code-first-phase-05-8d/assets/osm-outlines.json';

const level=.04;
const clamp=T.MathUtils.clamp;
function distance(x:number,y:number,ring:number[][]){
  let inside=false, best=Infinity;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[j], [c,d]=ring[i],dx=c-a,dy=d-b;
    if((b>y)!==(d>y)&&x<a+(y-b)*dx/dy)inside=!inside;
    const u=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);
    best=Math.min(best,(x-a-u*dx)**2+(y-b-u*dy)**2);
  }
  return Math.sqrt(best)*(inside?1:-1);
}
// Cut the waterline from the same terrain triangles used by the rasterizer.
// A short rounded offset follows OSM. Keep the masonry island polygon exact.
export function bank(terrain:T.BufferGeometry,water:T.Mesh){
  const ring:number[][]=[];
  for(let i=0;i<outlines.lake.length;i++){
    const b=outlines.lake[i],a=outlines.lake.at(i-1)!,c=outlines.lake[(i+1)%outlines.lake.length];
    const towards=(v:number[])=>b.map((k,j)=>k+(v[j]-k)*Math.min(.29,10/Math.hypot(v[0]-b[0],v[1]-b[1])));
    const l=towards(a),r=towards(c);
    for(let t=0;t<1;t+=.25)ring.push(b.map((k,j)=>l[j]*(1-t)**2+2*k*t*(1-t)+r[j]*t*t));
  }
  const pos=terrain.getAttribute('position'),color=terrain.getAttribute('color');
  const index=terrain.index!,field=new Float32Array(pos.count).fill(-100);
  let wet=0,changed=0;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=-pos.getZ(i);
    if(x<130||y>145)continue;
    let d=distance(x,y,ring);
    if(d< -16)continue;
    // Correlated metre-scale scallops die away near garden masonry.
    const variation=1.68*Math.sin(.127*x+.173*y)+1.13*Math.sin(.242*x-.103*y)+.44*Math.cos(.45*x+.61*y);
    d+=variation*clamp((-distance(x,y,outlines.island)-3)/9,0,1);
    const original=pos.getY(i);
    const target=level-clamp(d*.232,-3.8,4.2);
    const t=T.MathUtils.smoothstep(-d,2,13);
    const h=d>0?target:T.MathUtils.lerp(target,Math.max(original,.23),t);
    if(d>0)wet++;
    if(d> -13||original<level){
      pos.setY(i,h);changed++;
      const stain=.52+.48*T.MathUtils.smoothstep(-d,0,4.8);
      color.setXYZ(i,color.getX(i)*stain,color.getY(i)*stain,color.getZ(i)*stain*.98);
    }
    field[i]=level-pos.getY(i);
  }
  terrain.computeVertexNormals();terrain.computeBoundingSphere();
  const next=new Map<string,string[]>(), point=new Map<string,T.Vector2>();
  function crossing(i:number,j:number){
    const key=Math.min(i,j)+'/'+Math.max(i,j);
    if(!point.has(key)){
      const t=field[i]/(field[i]-field[j]);
      point.set(key,new T.Vector2(T.MathUtils.lerp(pos.getX(i),pos.getX(j),t),-T.MathUtils.lerp(pos.getZ(i),pos.getZ(j),t)));
    }
    return key;
  }
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
    if(Math.max(field[a],field[b],field[c])<=0||Math.min(field[a],field[b],field[c])>0)continue;
    const e=[a,b,c],pair:string[]=[];
    for(let j=0;j<3;j++){
      const p=e[j],q=e[(j+1)%3];
      if((field[p]>0)!==(field[q]>0))pair.push(crossing(p,q));
    }
    for(const k of [0,1]){const p=pair[k];if(!next.has(p))next.set(p,[]);next.get(p)!.push(pair[1-k]);}
  }
  const rings:T.Vector2[][]=[];
  while(next.size){
    const first=next.keys().next().value!;
    let prev='',current=first;
    const loop=[];
    do{
      const links=next.get(current);
      if(!links||links.length!==2)throw Error('Open bank contour '+current);
      loop.push(point.get(current)!);
      next.delete(current);
      const target=links[0]===prev?links[1]:links[0];
      prev=current;current=target;
    }while(current!==first);
    rings.push(loop);
  }
  rings.sort((a,b)=>b.length-a.length);
  const coast=rings[0],shape=new T.Shape(coast);
  const island=outlines.island.map(([x,y])=>new T.Vector2(x,y));
  shape.holes.push(new T.Path(island));
  water.geometry.dispose();water.geometry=new T.ShapeGeometry(shape);
  const geo=water.geometry, xy=geo.getAttribute('position'),idx=geo.index!;
  let area=0,invalid=0;
  for(let i=0;i<idx.count;i+=3){
    const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);
    const x=(xy.getX(a)+xy.getX(b)+xy.getX(c))/3,y=(xy.getY(a)+xy.getY(b)+xy.getY(c))/3;
    if(distance(x,y,outlines.island)>.001)invalid++;
    area+=Math.abs((xy.getX(b)-xy.getX(a))*(xy.getY(c)-xy.getY(a))-(xy.getX(c)-xy.getX(a))*(xy.getY(b)-xy.getY(a)))/2;
  }
  const expected=Math.abs(T.ShapeUtils.area(coast))-Math.abs(T.ShapeUtils.area(island));
  if(invalid||Math.abs(expected-area)>.15)throw Error('Lake triangulation mismatch '+[invalid,area,expected]);
  // Derive a filtered distance-to-bank field from the final rendered outline.
  const c=document.createElement('canvas');c.width=512;c.height=1024;
  const ctx=c.getContext('2d')!;
  ctx.fillStyle='white';ctx.fillRect(0,0,512,1024);ctx.lineJoin='round';
  ctx.beginPath();
  for(const loop of [coast,island]){
    ctx.moveTo((loop[0].x-120)*4/3,(loop[0].y+600)*4/3);
    for(const {x,y} of loop)ctx.lineTo((x-120)*4/3,(y+600)*4/3);
    ctx.closePath();
  }
  for(let i=64;i>0;i--){
    ctx.lineWidth=i*2;const g=(i-1)*4;
    ctx.strokeStyle='rgb('+g+','+g+','+g+')';ctx.stroke();
  }
  const map=new T.CanvasTexture(c);map.flipY=false;
  return {map,audit:{loops:rings.map(r=>r.length),changed,wet,area,expected,invalid,points:xy.count,triangles:idx.count/3,
    maxDeparture:Math.max(...coast.map(p=>Math.abs(distance(p.x,p.y,outlines.lake)))),islandVertices:island.length}};
}

// Periodic height spectrum differentiated analytically, stored as signed slopes in RG.
// Different rotations, wavelengths and drift break phase locking between samples.
function slopeMap(){
  const n=256,data=new Uint8Array(n*n*2),wave=new Float32Array(n*n*2);
  for(let k=1;k<=37;k++){
    const x=2+(k*7)%23,y=Math.round(Math.sin(k*16.39)*8),a=2*Math.PI/n;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const v=Math.cos((i*x+j*y)*a+k*3.17)/Math.hypot(x,y);
      wave[2*(j*n+i)]+=v*x;wave[2*(j*n+i)+1]+=v*y;
    }
  }
  for(let i=0;i<data.length;i++)data[i]=clamp(Math.round(128+wave[i]*10),0,255);
  const tex=new T.DataTexture(data,n,n,T.RGFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}
export function optics(water:Reflector,shore:T.Texture,mobile:boolean){
  const material=water.material as T.ShaderMaterial;
  const target=water.getRenderTarget(), slopes=slopeMap();
  target.setSize(mobile?320:640,mobile?240:480);
  const u=material.uniforms;
  Object.assign(u,{bankField:{value:shore},slopeField:{value:slopes},seconds:{value:0},mode:{value:0},
    sunlight:{value:new T.Vector3()},solarColor:{value:new T.Color()},skyRGB:{value:new T.Color()}});
  const old=material.fragmentShader,start=old.indexOf('vec4 ripple'),end=old.indexOf(';',old.indexOf('gl_FragColor',start));
  if(start<0||end<0)throw Error('Unexpected Reflector source');
  material.fragmentShader=`
    uniform sampler2D bankField,slopeField;
    uniform float seconds;
    uniform vec3 sunlight,solarColor,skyRGB;
    uniform int mode;
    vec2 slopes(vec2 p){return texture2D(slopeField,p).rg*2.-1.;}
    `+old.slice(0,start)+`
    vec2 p=vWater;
    float fringe=texture2D(bankField,(p+vec2(-120.,600.))/vec2(384.,768.)).r;
    float shoreM=48.*fringe;
    float sheltered=smoothstep(.0,8.,shoreM);
    vec2 q=mat2(.84,.542,-.542,.84)*p;
    vec2 ripples=slopes(q/21.+seconds*vec2(.022,-.003));
    ripples+=.58*slopes(mat2(.74,-.673,.673,.74)*q/7.73+vec2(-.032,.013)*seconds);
    ripples+=.28*slopes(p/2.57+vec2(.045,.028)*seconds);
    float wind=.85+.24*slopes(p/380.+seconds*.0008).x+.12*slopes(q/153.+seconds*.001).y;
    vec2 slope=ripples*vec2(.093,.136)*wind*mix(.37,1.,sheltered);
    vec3 N=normalize(vec3(slope.x,1.,-slope.y));
    vec3 ray=cameraPosition-vec3(p.x,.04,-p.y);
    vec3 V=ray*inversesqrt(max(1.e-6,dot(ray,ray)));
    float nv=clamp(dot(N,V),0.,1.);
    float F=.0204+.9796*pow(1.-nv,5.)*(.69+.20*nv);
    float depth=.16+4.6*(1.-exp(-shoreM*.062))*(.97+.16*slopes(p/621.).x);
    vec3 trans=exp(-vec3(1.04,.70,.87)*depth*1.65/max(.66,sqrt(max(0.,1.-.56*(1.-nv*nv)))));
    vec3 bed=mix(vec3(.215,.153,.079),vec3(.133,.108,.058),smoothstep(0.,3.,shoreM));
    vec3 volume=mix(vec3(.029,.053,.031),vec3(.059,.085,.044),.42+.32*slopes(q/776.).x+.15*wind);
    vec3 body=mix(volume,bed,trans)*(.94+.065*wind+.18*slope.y);
    vec2 uv=vUv.xy/max(.0001,vUv.w);
    vec2 offset=vec2(slope.x,slope.y)*mix(.061,.19,1.-nv);
    vec2 refUV=clamp(uv+offset,.002,.998);
    vec3 reflected=texture2D(tDiffuse,refUV).rgb;
    vec3 sky=skyRGB*(.63+.24*(1.-nv));
    reflected=mix(sky,reflected,.88);
    float gleam=pow(max(0.,dot(reflect(-V,N),sunlight)),320.);
    vec3 result=mix(body,reflected,clamp(F+.024*wind,0.,.96))+solarColor*gleam*.26;
    if(mode==1)result=vec3(fringe);
    if(mode==2)result=vec3(.04,depth*.16,depth*.11);
    if(mode==3)result=reflected*F;
    if(any(isnan(result))||any(isinf(result)))result=vec3(1.,0.,1.);
    gl_FragColor=vec4(result,1.);
    `+old.slice(end+1);
  const original=water.onBeforeRender;
  let dirty=true,passes=0;
  const matrix=new T.Matrix4(),projection=new T.Matrix4();
  water.onBeforeRender=function(...args){
    const camera=args[2];
    if(!dirty&&matrix.equals(camera.matrixWorld)&&projection.equals(camera.projectionMatrix))return;
    original.apply(this,args);passes++;dirty=false;
    matrix.copy(camera.matrixWorld);projection.copy(camera.projectionMatrix);
  };
  return {
    invalidate(){dirty=true;},
    time(t:number){u.seconds.value=t;},
    configure(mode:string,sun:T.DirectionalLight,sky:T.Color){
      u.mode.value=Math.max(0,['fresnel','shore','depth','reflected'].indexOf(mode));
      u.sunlight.value.subVectors(sun.position,sun.target.position).normalize();
      u.solarColor.value.copy(sun.color).multiplyScalar(sun.intensity);
      u.skyRGB.value.copy(sky);dirty=true;
    },
    info(){return {passes,width:target.width,height:target.height,time:u.seconds.value};},
    dispose(){slopes.dispose();}
  };
}
