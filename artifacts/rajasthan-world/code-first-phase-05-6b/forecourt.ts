import { LatheGeometry, Vector2 } from 'three';
import { Batch, portal, type Vertex } from './geometry';
import { merlon } from './fortifications';
import type { Materials, Surface } from './materials';
import { forecourtAngle, gateFloor, height, ram, terraces } from './site';

function profile(b:Batch,surface:Surface,x:number,z:number,sections:number[][],sides=64){
  const g=new LatheGeometry(sections.map(([r,y])=>new Vector2(r,y)),sides);
  const p=g.attributes.position,uv=g.attributes.uv,r=sections[0][0]*.91;
  for(let i=0;i<p.count;i++)uv.setXY(i,uv.getX(i)*Math.PI*2*r/6+x*.18,p.getY(i)/6);
  b.add(surface,g.translate(x,0,z));
}
function archY(u:number,spring:number,crown:number){
  return spring+(crown-spring)*Math.sqrt(Math.max(0,1-u*u))*(1-.2*Math.abs(u));
}
function stoneArch(b:Batch,r:number,spring:number,crown:number,z:number,base=0,ring=.58){
  const count=19;
  for(let i=0;i<count;i++){
    const a=-1+2*(i+.035)/count,x=-1+2*(i+.965)/count;
    const A=archY(a,spring,crown)+base,X=archY(x,spring,crown)+base;
    const pts:Vertex[]=[[r*a,A,z],[r*x,X,z],[(r+ring)*x,X+ring,z],[(r+ring)*a,A+ring,z]];
    b.quad(i%5===2?'dressed':'trim',pts,i*.4,(i+1)*.4);
  }
  for(const s of [-1,1])b.box('trim',s*(r+ring/2),base+spring/2,z-.08,ring,spring,.24);
}
export function gallery(b:Batch,width:number,bays:number,x:number,y:number,z:number,angle=0,stone:Surface='plaster'){
  const assembly=new Batch(),step=width/bays;
  assembly.box(stone,0,.42,0,width,.84,2.55);
  for(let i=0;i<bays;i++){
    const X=(i-(bays-1)/2)*step;
    const arc=new Batch();
    portal(arc,stone,step*.67,1.65,2.47,step,3.23,1.0);
    assembly.place(arc,X,.8,.85);
    assembly.box('interior',X,1.94,-1.04,step*.81,2.87,.27);
    assembly.box('trim',X,.72,1.41,step*.85,.23,.48);
    for(let j=-2;j<=2;j++)assembly.box('trim',X+j*step*.111,.99,1.44,.092,.41,.16);
  }
  for(const s of [-1,1]){
    assembly.box(stone,s*(width/2-.18),2,0,.38,4.03,2.80);
    assembly.box('dressed',s*(width/2-.18),2.6,1.4,.47,2.5,.22);
  }
  for(const [yy,h,d] of [[-.18,.28,3.3],[3.96,.19,2.96],[4.15,.22,3.24],[4.39,.19,3.52]]){
    assembly.box('trim',0,yy,.10,width+.5,h,d);
  }
  for(let i=0;i<=bays*2;i++)assembly.box('dressed',(i/bays/2-.5)*width,-.51,1.32,.26,.61,.48);
  b.place(assembly,x,y,z,angle);
}

function drum(b:Batch,x:number,z:number,foot:number,top:number,r:number,kind:number){
  const h=top-foot;
  profile(b,'rubble',x,z,[[r*1.30,foot],[r*1.25,foot+h*.16],[r*1.14,foot+h*.49],[r*1.035,top-3.2],[r,top-.65]]);
  profile(b,'dressed',x,z,[[r,top-.78],[r*1.024,top-.55],[r*1.024,top-.27],[r*.99,top-.11]]);
  b.cylinder('paving',x,z,top-.28,top-.07,r*.98,r*.98,56);
  profile(b,'dressed',x,z,[[r*.99,top-.11],[r*.99,top+.52],[r*.92,top+.56]]);
  const n=Math.floor(r*Math.PI*2/(kind===0?1.54:1.75));
  for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n,X=x+Math.sin(a)*(r-.33),Z=z+Math.cos(a)*(r-.33);
    const slab=new Batch();
    portal(slab,'dressed',.15,.75,.94,kind===0?1.21:1.29,1.10,.61,false);
    merlon(slab,0,1.04,0,0,kind===0?1.19:1.26,.58);
    b.place(slab,X,top+.35,Z,a);
    if(i%3===0)b.box('rubble',X,top-1.73,Z,.22,.53,.95,a);
  }
}

export function cinematicEntrance(materials:Materials){
  const entrance=new Batch(),stairs=new Batch();
  portal(entrance,'dressed',6.8,5.55,9.9,22.8,13.9,10.8);
  stoneArch(entrance,3.54,5.55,10.07,5.64,0,.72);
  stoneArch(entrance,4.34,5.59,10.91,5.49,0,.48);
  for(const s of [-1,1]){
    entrance.box('rubble',s*8,-11,0,8.5,22,11);
    entrance.box('plaster',s*10.5,8.1,5.72,2.62,13.6,1.12);
    for(const y of [3.3,8.7,12.35]){
      const recess=new Batch();
      portal(recess,'dressed',.33,.61,.84,1.2,1.12,.42,false);
      recess.box('interior',0,.52,-.25,.42,1.0,.14);
      entrance.place(recess,s*8.14,y,5.6);
    }
    entrance.box('trim',s*5.25,6.5,5.78,.43,12.24,.64);
  }
  for(const [y,w,h,d] of [[12.86,23.4,.25,1.0],[13.37,24,.34,1.42],[13.88,24.6,.28,1.65]]){
    entrance.box('trim',0,y,5.35,w,h,d);
  }
  for(let i=-8;i<=8;i++)entrance.box('dressed',i*1.25,12.51,5.69,.23,.56,.87);
  gallery(entrance,17.6,5,0,14,4.16);
  entrance.box('paving',0,18.65,-.35,23.2,.41,12.1);
  for(const side of [-1,1]){
    const x=side*10.3;
    entrance.cylinder('plaster',x,4.45,14.05,18.85,2.03,1.94,8);
    entrance.cylinder('trim',x,4.45,18.73,19.3,2.03,2.29,8);
    profile(entrance,'plaster',x,4.45,[[2.13,19.29],[2.09,19.63],[1.74,20.31],[1.05,20.98],[.44,21.44],[.21,21.47]],40);
    entrance.cylinder('trim',x,4.45,21.38,22.13,.28,.048,10);
  }
  for(const z of [-5.9,5.75])for(let i=-6;i<=6;i++)merlon(entrance,i*1.32,18.92,z,0,1.0,1.04);
  for(const s of [-1,1]){
    drum(entrance,s*15.15,6.8,-35,6.3,8.05,0);
    drum(entrance,s*38.6,-5.2,-33,10.25,6.55,1);
    for(const [x,w,z,head] of [[26,22,-1,6.7],[46,13,-8,10.1]]){
      entrance.box('rubble',s*x,head/2-11,z,w,head+22,5.8,s*.29);
      entrance.box('dressed',s*x,head-.08,z,w+.32,.66,6.1,s*.29);
      entrance.box('paving',s*x,head+.29,z,w+.44,.20,6.22,s*.29);
      for(let i=0;i<Math.floor(w/1.55);i++){
        const u=(i-(Math.floor(w/1.55)-1)/2)*1.55;
        merlon(entrance,s*x+Math.cos(.29)*u,head+.4,z+2.7-Math.sin(s*.29)*u,s*.29,1.08,1.14);
      }
    }
  }
  for(let i=0;i<64;i++){
    const z=5.4+i*.69,y=-i*.292;
    stairs.box('paving',0,y-.16,z,7.92,.32,.718);
    stairs.box('dressed',0,y-.073,z+.349,7.94,.13,.087);
    const bottom=-28;
    stairs.box('rubble',0,(y+bottom)/2-.32,z,7.86,y-bottom,.703);
    for(const side of [-1,1]){
      stairs.box('dressed',side*4.18,y+.36,z,.58,.95,.72);
      stairs.box('trim',side*4.18,y+.88,z,.72,.16,.73);
    }
  }
  const gate=entrance.finish(materials,'Cinematic entrance | interpreted gallery and talus');
  gate.add(stairs.finish(materials,'Interpreted stone stair and retaining beds'));
  for(const side of [-1,1]){
    const b=new Batch(),span=3.38;
    for(let i=0;i<11;i++){
      const u=(i+.5)/11, x=side*(span*(1-u)), top=archY(x/3.43,5.55,9.69);
      b.box('timber',-side*u*span,top/2,0,span/11-.018,top,.22);
      for(let j=0;j<6;j++)b.box('iron',-side*u*span,.65+j*.87,.16,.102,.095,.085);
    }
    for(const y of [1.23,3.19,5.09])b.box('iron',-side*span/2,y,.139,span*.98,.104,.075);
    const leaf=b.finish(materials,'Static timber leaf '+side);
    leaf.position.set(side*span,.06,2.58);
    gate.add(leaf);
  }
  gate.rotation.y=forecourtAngle;
  gate.position.set(ram[0],gateFloor,ram[1]);
  return gate;
}

export function courts(materials:Materials){
  const all=new Batch();
  for(const [i,p] of terraces.entries()){
    const b=new Batch();
    const top=p.y;
    b.box('rubble',0,top-4.1,0,p.w,8.5,p.d);
    b.box('paving',0,top-.19,0,p.w+.3,.32,p.d+.49);
    // Crossings and shaded galleries define the court but keep the central void.
    for(const side of [-1,1])b.box('garden',side*p.w*.24,top-.009,p.d*.19,p.w*.34,.19,p.d*.42);
    b.box('trim',0,top+.09,p.d*.22,p.w*.84,.12,2.72);
    b.box('paving',-p.w*.10,top+.09,0,5.4,.12,p.d);
    for(const side of [-1,1]){
      b.box('rubble',side*p.w*.39,top+.45,-p.d/2,p.w*.21,1.17,.86);
      b.box('trim',side*p.w*.39,top+1.10,-p.d/2,p.w*.21,.18,1.04);
      b.box('dressed',side*p.w*.49,top+.6,0,.68,1.27,p.d);
      b.box('trim',side*p.w*.49,top+1.31,0,.89,.18,p.d);
    }
    const width=[22,27,19,18][i];
    const x=(i%2?1:-1)*(p.w-width)*.35;
    const z=-p.d*.29;
    b.box('rubble',x,top+1.87,z-2.3,width,4.1,6.9);
    if(i<3)gallery(b,width,i===1?6:5,x,top+.48,z+1.05,0,i===0?'dressed':'plaster');
    for(const s of [-1,1]){
      b.box('dressed',x+s*(width/2-.82),top+2.95,z-2.18,1.62,5.9,7.4);
      b.box('trim',x+s*(width/2-.82),top+6.25,z-2.18,1.96,.33,7.86);
    }
    b.box('paving',x,top+5.23,z-2.28,width+.52,.29,7.98);
    b.box('plaster',x,top+5.61,z-5.99,width,.62,.48);
    b.box('trim',x,top+6.01,z-5.99,width+.13,.15,.64);
    if(i>0){
      const prev=terraces[i-1], difference=p.y-prev.y;
      for(let j=0;j<28;j++){
        const y=p.y-j*difference/28;
        const z=p.d*.49+j*.67;
        b.box('paving',prev.u-p.u,y-1.1,z,5.5,2.2,.70);
      }
    }
    all.place(b,p.u,0,p.v);
  }
  const group=all.finish(materials,'Interpretive stepped courts and occupied terraces');
  group.position.set(ram[0],0,ram[1]);
  group.rotation.y=forecourtAngle;
  return group;
}
