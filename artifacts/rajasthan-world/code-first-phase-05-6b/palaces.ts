import { LatheGeometry, Vector2 } from 'three';
import { Batch, portal } from './geometry';
import { gallery } from './forecourt';
import { merlon } from './fortifications';
import type { Materials, Surface } from './materials';
import { height, neelkanth, vedi } from './site';

function dome(b:Batch,x:number,y:number,z:number,r:number,h:number,surface:Surface='trim'){
  const profile = [[1,0],[1.03,.10],[1,.29],[.85,.52],[.62,.73],[.32,.89],[.18,.91],[.15,1]];
  const geo=new LatheGeometry(profile.map(([u,v])=>new Vector2(u*r,v*h)),48);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const angle=Math.atan2(p.getX(i),p.getZ(i)), flute=1+.035*Math.cos(angle*16);
    p.setX(i,p.getX(i)*flute);p.setZ(i,p.getZ(i)*flute);
  }
  geo.computeVertexNormals();
  b.add(surface,geo.translate(x,y,z));
  b.cylinder(surface,x,z,y+h*.94,y+h*1.14,r*.15,r*.055,12);
}
function column(b:Batch,x:number,y:number,z:number,h:number,r:number,stone:Surface='dressed'){
  b.box(stone,x,y+.14,z,r*2.7,.28,r*2.7);
  b.cylinder(stone,x,z,y+.26,y+h-.25,r,r*.79,8);
  b.box('trim',x,y+h-.18,z,r*2.7,.36,r*2.7);
}
function founded(b:Batch,x:number,y:number,z:number,w:number,d:number){
  const probes=[height(x,z),...[-1,1].flatMap(s=>[-1,1].map(v=>height(x+s*w/2,z+v*d/2)))];
  const bottom=Math.min(y-1,...probes)-1.4;
  b.box('rubble',x,(bottom+y)/2,z,w,y-bottom,d);
  b.box('paving',x,y-.13,z,w+.4,.26,d+.4);
}

// Individually sized openings are cut in each elevation. The deep inner wythe
// gives them a physical sill and jamb without building out interior rooms.
function face(b:Batch,stone:Surface,x:number,y:number,z:number,w:number,h:number,angle:number,
  openings:number[],openWidth:number,openHeight:number,flourish=false){
  const p=new Batch();
  p.box(stone,0,.74,0,w,1.48,1.15);
  let end=-w/2;
  for(const [i,it] of openings.entries()){
    const width=openWidth*(i%3===2?.77:1);
    const start=it-width*.84,right=it+width*.84;
    p.box(stone,(end+start)/2,(1.48+h)/2,0,start-end,h-1.48,1.15);
    const arch=new Batch();
    portal(arch,stone,width,openHeight*.58,openHeight,width*1.68,h-1.48,1.15,flourish);
    p.place(arch,it,1.48,0);
    p.box('interior',it,1.48+openHeight/2,-.8,width+.08,openHeight+.1,.18);
    if(flourish)p.box('trim',it,1.43,.69,width*1.54,.17,.38);
    end=right;
  }
  p.box(stone,(end+w/2)/2,(1.48+h)/2,0,w/2-end,h-1.48,1.15);
  b.place(p,x,y,z,angle);
}
function wing(b:Batch,x:number,y:number,z:number,w:number,d:number,storeys:number,stone:Surface,
  openings:number[], gallery=false){
  founded(b,x,y,z,w,d);
  const level=4.25;
  for(let i=0;i<storeys;i++){
    const base=y+i*level;
    const row=i===storeys-1?openings:openings.filter((_,j)=>j%2===0);
    face(b,stone,x,base,z+d/2,w,level,0,row,gallery?1.32:1.03,gallery?2.02:1.57,gallery);
    face(b,stone,x,base,z-d/2,w,level,Math.PI,row.slice(0,-1),.98,1.62,false);
    const endOpenings=d>25?[-d*.31,-d*.13,d*.09,d*.24]:d>11?[-d*.23,d*.18]:[0];
    face(b,stone,x+w/2,base,z,d,level,Math.PI/2,endOpenings,i?1.18:.86,i?1.87:1.5,i>0&&gallery);
    face(b,stone,x-w/2,base,z,d,level,-Math.PI/2,endOpenings.filter((_,j)=>j!==1),.92,1.55,false);
    b.box('trim',x,base+level-.12,z,w+.43,.31,d+.44);
  }
  const roof=y+storeys*level;
  b.box('paving',x,roof,z,w+.42,.29,d+.4);
  for(const side of [-1,1]){
    b.box(stone,x,roof+.43,z+side*d/2,w,.87,.39);
    b.box(stone,x+side*w/2,roof+.43,z,.39,.87,d);
    b.box('trim',x,roof+.92,z+side*d/2,w+.04,.13,.52);
    b.box('trim',x+side*w/2,roof+.92,z,.52,.13,d);
  }
}

function jharokha(b:Batch,x:number,y:number,z:number,angle:number){
  const p=new Batch();
  p.box('trim',0,.14,.42,3.05,.31,1.12);
  for(const x of [-1.1,0,1.1]){
    p.box('dressed',x,-.23,.3,.28,.62,.66);
    column(p,x,.29,.87,1.68,.135);
  }
  p.box('dressed',0,2.0,.51,3.15,.23,1.51);
  p.box('trim',0,2.24,.51,2.7,.24,1.33);
  b.place(p,x,y,z,angle);
}
function terrace(b:Batch,x:number,y:number,z:number,w:number,d:number){
  founded(b,x,y,z,w,d);
  for(const side of [-1,1]){
    b.box('dressed',x,y+.30,z+side*d/2,w,.60,.55);
    b.box('trim',x,y+.65,z+side*d/2,w,.15,.67);
  }
}

export function buildings(materials:Materials){
  const palace=new Batch(), trim=new Batch(), precinct=new Batch();
  // Badal Mahal, a long east-facing, two-court summit plan. Three octagonal
  // pavilions mark the taller range. The southwest corner sits a storey lower.
  terrace(palace,5,158,-11,40,76);
  wing(palace,-10,158,-12,10,67,2,'plaster',[-2.1,.1,2.15],false);
  wing(palace,18,158,-34,9.5,24,2,'plaster',[-2.55,0,2.6],true);
  wing(palace,18,158,4,9.5,33,1,'plaster',[-2.6,0,2.6],true);
  wing(palace,4,158,-43,21,8,2,'plaster',[-7.2,-3.1,1.5,6.5],true);
  wing(palace,4,158,-15,21,6.3,2,'plaster',[-7,-2.3,2.3,7],false);
  wing(palace,4,158,21,21,7.8,1,'plaster',[-6.7,-2.1,2.2,6.4],false);
  for(const [x,z,top] of [[-14,-43,167.6],[22,-43,167.6],[-14,21,167.6],[22,21,163.3]]){
    palace.cylinder('plaster',x,z,156,top,4.1,3.65,8);
    trim.cylinder('trim',x,z,top-.72,top,3.95,4.26,8);
    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
      const p=new Batch();
      p.box('interior',0,0,.07,.57,1.08,.12);
      p.box('trim',0,-.59,.14,.79,.14,.33);
      trim.place(p,x+Math.sin(a)*3.42,top-2.5,z+Math.cos(a)*3.42,a);
    }
    dome(trim,x,top+.03,z,3.57,3.1,'plaster');
  }
  for(const z of [-32,-22,-6,13])jharokha(trim,22.83,z<-15?164.0:160.2,z,Math.PI/2);
  for(const x of [-7,2,10])jharokha(trim,x,163.5,-47.1,Math.PI);

  // The dressed eaves and shallow projecting galleries follow the east summit range.
  gallery(trim,30,7,23.15,162.18,-28.8,Math.PI/2);
  gallery(trim,15.4,4,22.96,160.13,7.7,Math.PI/2);
  gallery(trim,15.7,4,5.1,161.1,-47.42,Math.PI);
  for(const [x,z,w,d,y] of [[18,-34,9.5,24,166.9],[-10,-12,10,67,166.9],[18,4,9.5,33,162.64],[4,-43,21,8,166.9]]){
    for(const s of [-1,1]){
      trim.box('trim',x,y-.42,z+s*d/2,w+.64,.26,.7);
      trim.box('trim',x+s*w/2,y-.42,z,.7,.26,d+.74);
      trim.box('plaster',x,y+.4,z+s*d/2,w+.43,.74,.32);
      for(let j=0;j<Math.floor(w/1.53);j++){
        const X=x-w/2+.77+j*1.53;
        trim.box('trim',X,y+.89,z+s*d/2,.53,.35,.48);
      }
    }
  }

  // Kumbha Mahal and a connecting intermediate range are lower and darker.
  terrace(palace,9,145,47,54,30);
  wing(palace,-8,145,43,18,22,2,'dressed',[-6.3,-2,2.1,6.4],false);
  wing(palace,21,145,55,21,10,2,'dressed',[-6.4,-2.3,2.2,7.2],false);
  wing(palace,30,145,43,6.5,18,1,'dressed',[-1.6,1.55],false);
  wing(palace,-4,145,29,12,7,2,'plaster',[-3.7,.1,3.5],false);
  gallery(trim,13.4,4,19,149.8,60.1,0,'dressed');
  gallery(trim,12.6,3,-13.6,148.8,48.5,-Math.PI/2,'dressed');
  for(const x of [13.7,20.6,28])jharokha(trim,x,150.2,60.1,0);
  for(const [x,y,z,w,d] of [[35,130,73,43,22],[103,107,115,36,29],[79,94,154,26,24]]){
    terrace(precinct,x,y,z,w,d);
    for(let i=0;i<Math.floor(w/1.45);i++)merlon(precinct,x-w/2+.7+i*1.45,y+.65,z+d/2,0,.91,.65);
  }

  const [vx,vz]=vedi;
  terrace(precinct,vx,88,vz,24,23);
  for(let level=0;level<3;level++){
    const y=88+level*3.1;
    const radius=level===2?4.7:5.3;
    precinct.cylinder('dressed',vx-4,vz,y,y+.28,radius+1.15,radius+1.15,8);
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4;
      column(precinct,vx-4+Math.cos(a)*radius,y+.25,vz+Math.sin(a)*radius,2.82,.28);
    }
    precinct.cylinder('trim',vx-4,vz,y+2.98,y+3.25,radius+.7,radius+.85,8);
  }
  dome(precinct,vx-4,97.55,vz,5.4,3.08);
  for(const z of [vz-5.5,vz,vz+5.5]){
    founded(precinct,vx+6,88,z,4.4,4.4);
    precinct.box('dressed',vx+6,89.9,z,4.25,3.8,4.25);
    precinct.cylinder('trim',vx+6,z,91.75,95.9,2.75,.46,8);
  }
  for(let i=0;i<5;i++)precinct.box('paving',vx-12-i*.48,87.62-i*.16,vz,1,.76,5.6);
  const [nx,nz]=neelkanth;
  terrace(precinct,nx,86,nz,31,24);
  for(const side of [-1,1]){
    for(let i=0;i<9;i++)column(precinct,nx-10.8+i*2.7,86,nz+side*7,4.15,.42);
    for(let i=0;i<4;i++)column(precinct,nx+side*10.8,86,nz-4.2+i*2.8,4.15,.41);
  }
  precinct.box('dressed',nx,87.6,nz,6.8,3.2,6.8);
  precinct.box('trim',nx,90.16,nz,23.2,.55,15.8);
  for(const x of [-7,0,7])for(const z of [-4,4])dome(precinct,nx+x,90.45,nz+z,2,1.13);
  dome(precinct,nx,90.45,nz,3,2.04);
  for(let i=0;i<6;i++)precinct.box('paving',nx-15-i*.48,85.68-i*.16,nz,1,.74,7.2);

  // Square masonry catchment in the lower precinct near the W6 marker.
  const bx=161,bz=-21,by=height(bx,bz)+.6;
  founded(precinct,bx,by-.12,bz,18,13);
  precinct.box('water',bx,by-.016,bz,14.8,.15,9.8);
  for(const s of [-1,1]){
    precinct.box('rubble',bx,by+.5,bz+s*5.5,17.5,1.2,1.1);
    precinct.box('rubble',bx+s*8.25,by+.5,bz,1.1,1.2,11.2);
  }
  return [palace.finish(materials,'Palace ranges and open courtyards'),trim.finish(materials,'Palace roof pavilions and projections'),
    precinct.finish(materials,'Vedi, Neelkanth, terraces and catchment')];
}
