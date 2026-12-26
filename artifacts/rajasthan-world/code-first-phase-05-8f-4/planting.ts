import * as T from 'three';
import beds from './assets/beds.json';

function canvas(w:number,h:number){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  return el.getContext('2d')!;
}
// A cutout sprig is shared by all orientations. No camera-facing billboards.
function spray(random:()=>number,flower:boolean){
  const ctx=canvas(512,512);
  for(let i=0;i<78;i++){
    const phase=random()*Math.PI*2;
    const extent=Math.sqrt(random());
    const x=256+211*extent*Math.cos(phase), y=259+201*extent*Math.sin(phase);
    const bx=x+(256-x)*.64,by=y+(503-y)*.43;
    ctx.lineWidth=2.4;ctx.strokeStyle='#817256';
    ctx.beginPath();ctx.moveTo(bx,by);ctx.quadraticCurveTo(x,by,x,y);ctx.stroke();
    for(let j=0;j<24;j++){
      const t=j/24;
      const u=bx+(x-bx)*(2*t-t*t),v=by+(y-by)*t*t;
      const a=(j%2?1:-1)*(.53+random()*1.18)-.7;
      const c=Math.floor(123+random()*132);
      ctx.fillStyle='rgb('+c+','+c+','+Math.floor(c*.9)+')';
      ctx.beginPath();ctx.ellipse(u+Math.cos(a)*12,v+Math.sin(a)*12,8+random()*10,3+random()*4,a,0,Math.PI*2);ctx.fill();
    }
    if(flower&&random()<.68){
      ctx.fillStyle=random()<.6?'#ff2725':'#ec4138';
      for(let j=0;j<6;j++){
        ctx.beginPath();ctx.arc(x+random()*19-10,y+random()*15-9,5+random()*5,0,Math.PI*2);ctx.fill();
      }
    }
  }
  const tex=new T.CanvasTexture(ctx.canvas);tex.colorSpace=T.SRGBColorSpace;
  return tex;
}
function sprays(count:number){
  const geo=new T.BufferGeometry(),pos:number[]=[],uv:number[]=[],indices:number[]=[],normals:number[]=[];
  for(let i=0;i<count;i++){
    const angle=i*2.4, c=Math.cos(angle),s=Math.sin(angle), tilt=i===0?.08:.86+.18*(i%3);
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const k=b*Math.cos(tilt);
      pos.push(a*c-k*s,b*Math.sin(tilt),a*s+k*c);
      normals.push(.44*(a*c-k*s),.85+.2*b,.44*(a*s+k*c));
      uv.push(.5+.5*a,.5+.5*b);
    }
    const j=i*4;indices.push(j,j+2,j+1,j,j+3,j+2);
  }
  geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.normalizeNormals();
  return geo;
}
export function planting(env:T.Group,photo:boolean){
  env.traverse(o=>{
    if(!(o instanceof T.InstancedMesh))return;
    const m=new T.Matrix4();
    while(o.count>0){
      o.getMatrixAt(o.count-1,m);
      const p=new T.Vector3().setFromMatrixPosition(m);
      if(Math.hypot(p.x-246,p.z+15)>3)break;
      o.count--;
    }
  });
  let seed=15397;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const group=new T.Group(),dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
  const leaves=spray(rand,false),roses=spray(rand,true);
  const cover=canvas(1024,1536);
  cover.fillStyle='black';cover.fillRect(0,0,1024,1536);
  function shade(x:number,y:number,size:number){
    const a=(x-190)*12.8,b=1536-(30-y)*12.8,r=size*12.8;
    const grad=cover.createRadialGradient(a,b,0,a,b,r);
    grad.addColorStop(0,'#fff');grad.addColorStop(.49,'#ffffffb0');grad.addColorStop(1,'#ffffff00');
    cover.fillStyle=grad;cover.fillRect(a-r,b-r,r*2,r*2);
  }
  type Sample=[T.Matrix4,T.Color];
  const wood:Sample[]=[],crowns:Sample[]=[],shrubs:Sample[]=[],flowers:Sample[]=[];
  function add(arr:Sample[],tint:number,brightness:number){
    dummy.updateMatrix();arr.push([dummy.matrix.clone(),new T.Color(tint).multiplyScalar(brightness)]);
  }
  const palette:Record<string,number[]>={
    red:[0x806e37,0x796439,0x7b7736],dark:[0x677e39,0x708743,0x536e32,0x566934],
    sage:[0x7e9466,0x687f55,0x628761],gold:[0xadb345,0xafac48,0x94a43a,0x9da645]};
  for(const {x,y,z,sx,sy,n,m,kind} of beds){
    const red=kind==='red',star=red||kind==='dark',tone=palette[kind],vigor=.84+.29*rand();
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const a=x+sx*(i+.5),b=y+sy*(j+.5),size=Math.min(sx,sy);
      function clump(u:number,v:number,r:number){
        const px=a+u*sx,py=b+v*sy;
        const h=(.19+.24*rand())*vigor*(red?.79:1);
        const width=r*size;
        dummy.position.set(px,z+h*.54,-py);
        dummy.rotation.set((rand()-.5)*.36,rand()*6.28,(rand()-.5)*.34,'YXZ');
        dummy.scale.set(width,h,width*(.69+rand()*.42));
        add(red&&rand()<.83?flowers:shrubs,tone[Math.floor(rand()*tone.length)],vigor*(1.39+rand()*.87));
        shade(px,py,width*1.24);
      }
      // Stratify by area and clip to each octagon / eight-pointed cell.
      const density=rand()*.16+.83;
      for(let u=0;u<6;u++)for(let v=0;v<6;v++){
        const p=((u+rand()*.89)-2.95)*.14,q=((v+rand()*.89)-2.95)*.14;
        const big=Math.max(Math.abs(p),Math.abs(q)),small=Math.min(Math.abs(p),Math.abs(q));
        if(rand()>density||big+small>.59||(star&&big+.85*Math.min(small,big-small)>.377))continue;
        clump(p,q,(.126+.078*rand())*(red?.87:kind==='dark'?1.23:1.06));
      }
      if(star)for(const du of [-1,1])for(const dv of [-1,1]){
        if(rand()>.17)clump((.35+.06*rand())*du,(.35+.06*rand())*dv,.105);
      }
      if(i&&j)clump(-.5,-.5,star?.191:.13);
    }
  }
  function branch(a:T.Vector3,b:T.Vector3,r:number){
    dummy.position.lerpVectors(a,b,.5);
    dummy.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());
    dummy.scale.set(r,b.distanceTo(a)*1.075,r);
    add(wood,0x78563b,.65+.39*rand());
  }
  for(const [x,y,z,r] of [[258.6,-26,4.98,4.45],[207.4,-14,4.98,1.7],[207.5,-24,4.98,1.32],
                           [207.6,-44,4.98,1.68],[214,-6.9,4.98,1.86],[239,-6.8,4.98,1.65],
                           [215,-55.84,7.22,1.9],[221,-55.84,7.22,1.68],[235,-55.84,7.22,1.64]]){
    const origin=new T.Vector3(x,z-.06,-y);
    shade(x,y,r*.36);
    const reach=(p:T.Vector3,angle:number,run:number,rise:number)=>p.clone().addScaledVector(
      new T.Vector3(run*Math.cos(angle),rise,run*Math.sin(angle)),r);
    const az=rand()*6.28, base=reach(origin,az,.056,.49+rand()*.11);
    branch(origin,base,.076*r);
    const forks=[base];
    for(let f=1;f<5;f++){
      const next=reach(forks[f-1],az+f*1.87,.064,.155);
      branch(forks[f-1],next,(.065-.008*f)*r);
      forks.push(next);
    }
    for(let i=0;i<8;i++){
      const angle=i*2.4+az+rand()*.35, fork=forks[i%5];
      const length=.26+.37*rand();
      const elbow=reach(fork,angle,length*.69,.19+rand()*.21);
      branch(fork,elbow,.033*r);
      for(let j=0;j<3;j++){
        const bearing=angle+(j-1)*.84;
        const end=reach(elbow,bearing,length*(.54+rand()*.61),.12+rand()*.39);
        branch(elbow,end,.016*r);
        const k=r>3?36:13;
        for(let h=0;h<k;h++){
          const t=rand()*6.28,offset=Math.sqrt(rand())*.38;
          dummy.position.copy(reach(end,t,offset,rand()*.37-offset*.54));
          dummy.rotation.set(rand()*1.43,rand()*6.28,rand()*.83,'YXZ');
          const w=Math.min(.59,r*(.124+rand()*.15));
          dummy.scale.set(w,w*(.61+rand()*.55),w);
          const layer=(dummy.position.y-z)/r;
          add(crowns,[0x637a33,0x799347,0x486535,0x71853a][h%4],.47+layer*.63+rand()*.51);
        }
      }
    }
  }
  const contact=new T.CanvasTexture(cover.canvas);
  const tiers:T.InstancedMesh[][]=[[],[],[]];
  function batch(arr:Sample[],texture:T.Texture|null,label:string){
    const material=new T.MeshStandardMaterial({roughness:.91,map:texture,alphaTest:texture?.32:0,side:texture?T.DoubleSide:T.FrontSide});
    if(!texture&&photo)material.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 bark;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbark=(instanceMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader='varying vec3 bark;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float grain=sin(176.*bark.x+105.*bark.z+sin(bark.y*5.))*cos(88.*bark.z+sin(bark.y*12.));
        diffuseColor.rgb*=1.17+.39*grain+.14*sin(33.*bark.z+29.*bark.x+bark.y*6.);`);
    };
    if(texture)material.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
        .replace('#include <color_fragment>',`#include <color_fragment>
           if(sampledDiffuseColor.r>sampledDiffuseColor.g*2.5) diffuseColor.rgb=vec3(.52,.031,.021);
           ${photo?'':'diffuseColor.rgb=vec3(.495,.445,.35);'}`);
    };
    const tiles=new Map<number,Sample[]>();
    for(const item of arr){
      const m=item[0].elements, key=texture?Math.floor((m[12]-190)/36)*10+Math.floor((m[14]+29)/48):0;
      if(!tiles.has(key))tiles.set(key,[]);
      tiles.get(key)!.push(item);
    }
    for(const [level,geo] of (texture?[sprays(4),sprays(3),sprays(2)]:[new T.CylinderGeometry(.54,1,1,8)]).entries()){
      for(const [tile,items] of tiles){
        const mesh=new T.InstancedMesh(geo,material,items.length);
        items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,photo?c:new T.Color(0xbab29f))});
        mesh.castShadow=mesh.receiveShadow=true;mesh.name=label+' '+tile;group.add(mesh);
        if(texture)tiers[level].push(mesh);
      }
    }
  }
  batch(wood,null,'forks');batch(crowns,leaves,'crown');batch(shrubs,leaves,'leaf');batch(flowers,roses,'bloom');
  const centre=new T.Vector3(228,5,17);let tier=-1;
  return {group,count:shrubs.length+flowers.length,contact,textures:[contact,leaves,roses],
    update(camera:T.Camera){
      const d=camera.position.distanceTo(centre),index=d<90?0:d>195?2:1;
      if(index===tier)return false;
      tier=index;tiers.forEach((meshes,i)=>meshes.forEach(m=>m.visible=i===tier));return true;
    }};
}
