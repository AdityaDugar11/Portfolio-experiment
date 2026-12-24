import * as T from 'three';
import { Batch, type Vertex } from '../code-first-phase-05-6b/geometry';
import type { Surface } from '../code-first-phase-05-6b/materials';
import { height } from './site';

export function course(b:Batch,x:number,y:number,z:number,w:number,d:number,h=.22,s:Surface='trim'){
  b.box(s,x,y,z,w,h,d);
}

type Arch={x:number;z:number;y:number;width:number;opening:number;spring:number;rise:number;h:number;depth:number;
  surface?:Surface;frame?:number;blind?:boolean;scallops?:number};
export function arch(b:Batch,a:Arch){
  const {x,y,z,width,opening,spring,rise,h,depth}=a;
  const s=a.surface??'dressed', f=a.frame??.24, r=opening/2;
  const front=z+depth/2, back=z-depth/2;
  const voussoir=(u:number)=>{
    const semicircle=Math.sqrt(Math.max(0,1-u*u));
    return y+spring+rise*semicircle*(1-Math.abs(u)*.23)
      -(a.scallops?Math.sin(Math.acos(u)*a.scallops)**2*.14*semicircle:0);
  };
  for(const sign of [-1,1]){
    b.box(s,x+sign*(width+opening)/4,y+h/2,z,(width-opening)/2,h,depth);
    b.box('trim',x+sign*(r+f*.40),y+spring/2,front+.055,f,spring,.18);
  }
  const n=a.scallops?24:16;
  for(let j=0;j<n;j++){
    const u=2*j/n-1,v=2*(j+1)/n-1;
    const X=x+u*r,Q=x+v*r,Y=voussoir(u),H=voussoir(v);
    b.quad(s,[[X,Y,front],[Q,H,front],[Q,y+h,front],[X,y+h,front]],X,Q);
    b.quad(s,[[Q,H,back],[X,Y,back],[X,y+h,back],[Q,y+h,back]],Q,X);
    const reveal:Vertex[]=[[Q,H,front],[X,Y,front],[X,Y,back],[Q,H,back]];
    b.quad(s,reveal,0,0,false,[-Q/6,front/6,-X/6,front/6,-X/6,back/6,-Q/6,back/6]);
    const edge=front+.075;
    b.quad(j%6===1?'dressed':'trim',[[X,Y,edge],[Q,H,edge],[x+v*(r+f),H+f,edge],[x+u*(r+f),Y+f,edge]],X,Q);
  }
  if(a.blind)b.box('interior',x,y+h*.43,back-.12,opening+.14,h*.84,.17);
}

export function column(b:Batch,x:number,y:number,z:number,height:number,radius:number){
  b.box('dressed',x,y+.18,z,radius*2.9,.36,radius*2.8);
  b.cylinder('trim',x,z,y+.29,y+.50,radius*1.22,radius,12);
  b.cylinder('dressed',x,z,y+.48,y+height-.42,radius,radius*.82,12);
  b.cylinder('trim',x,z,y+height-.46,y+height-.23,radius*.90,radius*1.34,12);
  b.box('trim',x,y+height-.12,z,radius*2.92,.24,radius*2.63);
}
function brackets(b:Batch,x:number,y:number,z:number,w:number){
  for(const u of [-.40,-.20,0,.20,.40]){
    b.box('dressed',x+w*u,y-.39,z+.28,.28,.88,.82);
    b.box('trim',x+w*u,y-.12,z+.58,.40,.23,1.08);
    b.box('dressed',x+w*u,y-.64,z+.07,.34,.23,.36);
  }
}
export function jharokha(b:Batch,x:number,y:number,z:number,w:number,count=3){
  brackets(b,x,y,z,w);
  course(b,x,y,z+.67,w+.66,1.75,.25,'dressed');
  course(b,x,y+.16,z+.71,w+.76,1.88,.15);
  for(let j=0;j<count;j++){
    const bay=w/count;
    arch(b,{x:x+(j+.5-count/2)*bay,y:y+.70,z:z+1.17,width:bay,opening:bay*.70,
      spring:1.05,rise:.51,h:1.70,depth:.46,frame:.105,blind:true,scallops:5});
  }
  for(let i=0;i<11;i++)b.box('trim',x+(i-5)*w/11,y+.48,z+1.42,.085,.49,.16);
  course(b,x,y+.73,z+1.37,w+.16,.22,.10);
  course(b,x,y+2.49,z+.82,w+.94,2.02,.20);
  course(b,x,y+2.65,z+.70,w+.55,1.68,.16,'dressed');
}

export function dome(b:Batch,x:number,y:number,z:number,r:number,width=1,profileHeight=1){
  const profile=[[1,0],[1.03,.09],[1.01,.20],[.96,.30],[.91,.44],[.79,.58],[.63,.73],
    [.45,.84],[.25,.91],[.11,.95],[.09,1.12],[.16,1.16],[.12,1.20],[.022,1.38]];
  const g=new T.LatheGeometry(profile.map(([a,h])=>new T.Vector2(a*r,h*r)),32);
  const pos=g.attributes.position, uv=g.attributes.uv;
  for(let i=0;i<pos.count;i++){
    const X=pos.getX(i),Z=pos.getZ(i),angle=Math.atan2(X,Z),H=pos.getY(i)/r;
    const ridge=1+.021*Math.cos(angle*16)*Math.sin(Math.PI*Math.min(1,H));
    pos.setX(i,X*ridge); pos.setZ(i,Z*ridge);
    uv.setXY(i,uv.getX(i)*r*Math.PI/3,pos.getY(i)/6);
  }
  b.add('dressed',g.scale(width,profileHeight,1).translate(x,y,z));
}

export function chhatri(b:Batch,x:number,y:number,z:number,w:number,octagonal=false){
  const h=w*.58;
  if(octagonal)b.cylinder('dressed',x,z,y-.20,y+.23,w*.61,w*.58,8);
  else course(b,x,y,z,w*1.14,w*1.13,.45,'dressed');
  const n=octagonal?8:4;
  for(let i=0;i<n;i++){
    const angle=(i+.5)*Math.PI*2/n;
    column(b,x+Math.cos(angle)*w*.51,y+.16,z+Math.sin(angle)*w*.51,h,.20+w*.020);
  }
  if(octagonal)b.cylinder('trim',x,z,y+h+.05,y+h+.35,w*.66,w*.59,8);
  else course(b,x,y+h+.25,z,w*1.19,w*1.18,.32);
  b.cylinder('dressed',x,z,y+h+.34,y+h+.77,w*.45,w*.44,16);
  dome(b,x,y+h+.74,z,w*.46);
}
export function crenels(b:Batch,x:number,y:number,z:number,w:number,pitch=1.57){
  course(b,x,y+.25,z,w,.63,.66,'dressed');
  const n=Math.floor(w/pitch);
  for(let i=0;i<n;i++){
    const X=x+(i+.5-n/2)*w/n;
    b.box('dressed',X,y+.78,z,.79,.53,.63);
    b.cylinder('trim',X,z,y+1.02,y+1.24,.33,.18,7);
  }
}
export function stair(b:Batch,path:number[][],width:number,edge=true){
  for(let i=1;i<path.length;i++){
    const [x,z,y]=path[i-1],[X,Z,Y]=path[i];
    const distance=Math.hypot(X-x,Z-z),rotation=Math.atan2(X-x,Z-z);
    const n=Math.ceil(Math.max(distance/1.08,Math.abs(Y-y)/.26));
    const local=new Batch();
    for(let j=0;j<n;j++){
      const yy=T.MathUtils.lerp(y,Y,(j+1)/n), along=(j+.5)*distance/n;
      const d=distance/n;
      const atGround=(u:number,v:number)=>height(
        x+Math.cos(rotation)*u+Math.sin(rotation)*v,
        z-Math.sin(rotation)*u+Math.cos(rotation)*v);
      const foot=Math.min(yy-1.58,...[-width*.52,width*.52].flatMap(u=>
        [along-d*.51,along+d*.51].map(v=>atGround(u,v)-.52)));
      local.box('rubble',0,(foot+yy-.14)*.5,along,width,yy-.14-foot,d+.018);
      local.box('paving',0,yy-.12,along,width+.04,.24,d+.024);
      if(edge)for(const s of [-1,1]){
        local.box('dressed',s*(width/2+.13),yy+.20,along,.42,.70,d+.028);
        local.box('trim',s*(width/2+.13),yy+.58,along,.51,.14,d+.029);
      }
    }
    b.place(local,x,0,z,rotation);
    if(edge&&i<path.length-1){
      const radius=width*.54;
      const feet=Array.from({length:8},(_,j)=>{
        const a=j*Math.PI/4;
        return height(X+Math.sin(a)*radius,Z+Math.cos(a)*radius)-.67;
      });
      const foot=Math.min(Y-.5,...feet);
      b.cylinder('rubble',X,Z,foot,Y-.19,radius,radius-.11,16);
      b.cylinder('paving',X,Z,Y-.21,Y+.029,radius-.11,radius,16);
    }
  }
}
