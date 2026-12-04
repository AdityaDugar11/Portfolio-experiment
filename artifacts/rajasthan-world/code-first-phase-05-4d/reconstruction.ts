import { Group, LatheGeometry, Vector2 } from 'three';
import { bastion, ramp, wall } from './architecture';
import { arch, archCurve, frame, Masonry, placeBox, type Point, type Stone } from './geometry';
import type { Materials, Resource } from './materials';
import { bridge, eastShelf, forecourt, northReturn, rockHeight, southReturn, westShelf } from './site';

const east = Math.PI/2;

function masonryFrame(batch: Masonry, x: number, z: number, angle: number) {
  const local = frame(x,z,angle);
  return {
    local,
    block: (stone: Stone,u: number,y: number,v: number,w: number,h: number,d: number) =>
      placeBox(batch,stone,local,angle,u,y,v,w,h,d),
    span: (stone: Stone, a: number,b: number, bottomA: number,bottomB: number,top: number,v: number) => {
      const points:[Point,Point,Point,Point] = [
        local(a,bottomA,v),local(b,bottomB,v),local(b,top,v),local(a,top,v),
      ];
      batch.face(stone,points,a,b-a);
    },
  };
}

function gallery(batch: Masonry, x: number, z: number, angle: number, y: number, width: number,
  height: number, cells: number, projection: number, band: Stone, pattern: number) {
  const { block }=masonryFrame(batch,x,z,angle);
  const pitch=width/cells;
  const front=projection, depth=projection*.85+.38;
  const archBase=y+.67;
  const openingHeight=height-1.35;
  block('recess',0,y+height*.47,front-depth-.16,width+.10,height*.91,.26);
  block('palace',0,y+.29,front-depth*.49,width+.18,.58,depth+.46);
  block('trim',0,y+.55,front-.13,width+.40,.14,.59);
  block('palace',0,y+height-.18,front-depth*.47,width+.46,.39,depth+.55);
  block('trim',0,y+height+.10,front-depth*.47,width+.71,.24,depth+.88);
  block('carving',0,y+height-.36,front+.03,width+.47,.10,.23);

  for (let j=0;j<cells;j++) {
    const u=-width/2+(j+.5)*pitch;
    const highlighted=(j+pattern)%3===1;
    const w=pitch*(highlighted?.77:.58);
    const t=masonryFrame(batch, ...planAt(x,z,angle,u),angle);
    const stone=highlighted?'trim':band;
    const posts=(pitch-w)/2;
    const pier=y+height*.53;
    block(stone,u-w/2-posts*.49,pier,front-depth*.42,posts+.04,height*.84,depth);
    block(stone,u+w/2+posts*.49,pier,front-depth*.42,posts+.04,height*.84,depth);
    const outline=archCurve(w,openingHeight,10);
    for (let i=1;i<outline.length;i++) {
      const [a,b]=[outline[i-1],outline[i]];
      t.span(stone,a.x,b.x,archBase+a.y,archBase+b.y,y+height-.34,front-.005);
    }
    arch(batch,highlighted?'pale':'trim',t.local,w,openingHeight,archBase,.12,front+.10,.19,10,
      highlighted?5:0,false);
    for (const side of [-1,1]) {
      const pos=u+side*(w/2+.10);
      block('trim',pos,archBase+.76,front+.09,.14,1.39,.23);
      block('pale',pos,archBase+.074,front+.09,.21,.16,.27);
      block('pale',pos,archBase+1.49,front+.09,.24,.15,.33);
      if (highlighted || projection>1) {
        const support=u+side*w*.31;
        block('palace',support,y-.19,front-.27,.22,.47,depth*.72);
        block('carving',support,y-.49,front-.50,.18,.36,depth*.52);
        block('trim',support,y-.72,front-.68,.13,.23,depth*.39);
      }
    }
    if (highlighted) {
      block('carving',u,archBase+.15,front+.18,w+.12,.15,.20);
      for (let k=1;k<5;k++) block('pale',u-w/2+k*w/5,archBase+.38,front+.17,.085,.37,.09);
      block('trim',u,archBase+.59,front+.19,w+.13,.13,.16);
      block('trim',u,y+height-.32,front+.22,pitch-.08,.12,.50);
      if (height>4.7) {
        block('carving',u,y+height-.77,front+.16,w+.13,.22,.23);
        for (const shift of [-.28,0,.28]) block('pale',u+w*shift,y+height-.75,front+.30,.13,.16,.075);
      }
    }
  }
}

function planAt(x: number,z: number,angle: number,u: number): [number,number] {
  return [x+u*Math.cos(angle),z-u*Math.sin(angle)];
}

function parapet(batch: Masonry, x: number, z: number, angle: number, y: number, width: number, front: number) {
  const {block}=masonryFrame(batch,x,z,angle);
  block('palace',0,y+.32,front,width,.65,.42);
  block('trim',0,y+.68,front,width+.09,.13,.53);
  const count=Math.ceil(width/1.55);
  const step=width/count;
  for (let i=0;i<count;i++) {
    const u=-width/2+(i+.5)*step;
    block('palace',u,y+.89+(i%4===2?.08:0),front,step*.62,.38,.40);
  }
}

function gatehouse(batch: Masonry) {
  const {x,z,floor,wall:wallTop,towerRadius,towerSpacing}=forecourt;
  const {local,block,span}=masonryFrame(batch,x,z,east);
  const opening=9.4, height=17.2, head=wallTop+.42, front=8.5, depth=10.8;
  for (const sign of [-1,1]) {
    const centerZ=z+sign*towerSpacing;
    bastion(batch,x+3.6,centerZ,wallTop+.7,towerRadius,floor-10,true);
    // A darker structural plinth follows the exposed foot of each drum and disappears into rock.
    const bottom=Math.min(rockHeight(x+14,centerZ)-2.6,floor-10.2);
    batch.drum('weathered',x+3.6,centerZ,bottom,bottom+4.9,towerRadius*1.207,1.018,40);
    batch.drum('trim',x+3.6,centerZ,wallTop-4.12,wallTop-3.92,towerRadius*1.037,1,40);
    block('defense',sign*12.25,floor+8.3,-2.60,13.4,30.6,16.7);
    block('weathered',sign*12.7,floor-6.9,-1.80,11.9,13.9,14.25);
    block('palace',sign*7.53,floor+11.1,front-1.83,5.25,24.5,3.35);
    block('palace',sign*4.815,floor+(head-floor)/2,front-.40,.252,head-floor,.64);
    block('trim',sign*7.12,floor+9.74,front+.04,.27,18.86,.34);
    block('trim',sign*8.41,floor+10.22,front-.01,.32,20.0,.47);
    block('palace',sign*7.84,floor+.86,front-.14,2.40,1.65,.86);
    for (let j=0;j<6;j++) {
      const y=floor+2.15+j*2.7;
      block('pale',sign*7.78,y,front+.10,1.17,.12,.21);
      block('carving',sign*7.78,y+.48,front+.11,.32,.32,.27);
      block('trim',sign*7.78,y+.45,front+.29,.11,.81,.10);
    }
  }
  arch(batch,'palace',local,opening,height,floor,.57,front,depth,36);
  arch(batch,'trim',local,opening+.64,height+.55,floor,.29,front+.19,.37,36,9,false);
  arch(batch,'pale',local,opening+1.34,height+1.16,floor,.21,front+.25,.32,30,0,false);
  arch(batch,'carving',local,opening+2.05,height+1.75,floor,.16,front+.21,.28,32,8,false);
  const outline=archCurve(opening,height,36);
  for (let i=1;i<outline.length;i++) {
    const a=outline[i-1], b=outline[i];
    span('palace',a.x,b.x,floor+a.y,floor+b.y,head,front-.047);
    span('weathered',a.x,b.x,floor+a.y,floor+b.y,head,-1.97);
  }

  // The leaves are assembled from solid boards under the curved opening.
  const timberDepth=1.05, doorV=front-4.23, boardCount=24;
  const boardWidth=opening/boardCount;
  for (let i=0;i<boardCount;i++) {
    const u=-opening/2+(i+.5)*boardWidth;
    const profile=outline.findIndex((p)=>p.x>=u);
    const a=outline[Math.max(0,profile-1)],b=outline[Math.max(0,profile)];
    const fraction=(u-a.x)/Math.max(.001,b.x-a.x);
    const top=a.y+(b.y-a.y)*fraction-.075;
    const gap=(i===12 || i===11)?.065:.029;
    block('timber',u,floor+top/2,doorV,boardWidth-gap,top,timberDepth);
    for (const h of [1.12,4.18,7.77,10.55,13.17]) {
      if (h<top-.31 && (i+h*100)%2<1.15) {
        block('iron',u,floor+h,doorV+timberDepth/2+.054,.135,.142,.17);
      }
    }
  }
  for (const u of [-2.05,2.05]) {
    for (const h of [1.23,4.28,7.88,10.64]) block('timber',u,floor+h,doorV+.60,3.93,.19,.20);
  }
  for (const h of [19.32,21.25,23.03]) {
    block('trim',0,floor+h,front+.23,19.0,.24,.55);
    for (let i=-7;i<=7;i++) {
      block('carving',i*1.18,floor+h+.41,front+.13,.56,.36,.22);
      block('pale',i*1.18,floor+h+.50,front+.26,.155,.16,.11);
    }
  }
  for (const sign of [-1,1]) {
    rosette(batch,local,sign*5.64,floor+17.50,front+.37,.53);
    block('pale',sign*9.24,floor+10.16,front+.14,.28,19.64,.41);
  }
  block('weathered',0,wallTop+.59,-1.54,32,2.86,19.9);
  block('trim',0,wallTop+1.49,front+.64,32.3,.37,1.40);
  block('palace',0,wallTop+4.04,-2.1,31.3,4.29,15.8);
  const unit=10.48;
  for (let i=-1;i<=1;i++) {
    const center=i===0;
    gallery(batch,x+front-(center?.75:1.25),z+i*unit,east,wallTop+(center?1.82:1.69),
      unit+.1,center?7.18:6.37,center?5:4,center?2.12:1.71,'trim',center?2:i+3);
    parapet(batch,x+front+(center?1.50:.57),z+i*unit,east,
      wallTop+(center?9.31:8.49),unit+.26,.74);
  }
  block('pavement',0,wallTop+8.10,-.5,32.2,.28,19.5);
  block('palace',0,wallTop+9.07,-1.3,15.2,1.66,9.7);
  block('tile',0,wallTop+9.96,-1.3,15.5,.24,10.05);

}

function frontRange(batch: Masonry, spec: Wing) {
  const {x,z,y,width,depth,levels,angle,scheme}=spec;
  const front=depth/2, pitch=3.89, top=y+levels*pitch;
  const {block}=masonryFrame(batch,x,z,angle);
  const bottom=Math.min(rockHeight(x+front,z)-2.4,y-8.3);
  block('weathered',0,(bottom+y)/2,-.27,width-.14,y-bottom,depth+.56);
  block('palace',0,(y+top)/2,-1.05,width,top-y,depth-2.14);
  block('tile',0,top+.09,0,width+.14,.22,depth+.12);
  block('trim',0,top-.12,0,width+.59,.24,depth+.60);
  const [faceX,faceZ]=planAt(x+Math.sin(angle)*(front-.40),z+Math.cos(angle)*(front-.40),angle,0);
  for (let level=0;level<levels;level++) {
    const base=y+pitch*level;
    const mode=scheme[level] ?? 'slits';
    if (mode==='arcade' || mode==='gallery') {
      const bays=Math.max(2,Math.min(9,Math.floor(width/(mode==='arcade'?4.65:3.5))));
      gallery(batch,faceX,faceZ,angle,base,width,pitch-.14,bays,
        mode==='arcade'?.59:1.12,mode==='gallery'?'trim':'palace',level+levels);
    } else {
      block(mode==='slits'?'weathered':'palace',0,base+pitch*.5,front-.16,width,pitch-.09,.65);
      let count=Math.max(2,Math.floor(width/(mode==='slits'?4.0:5.15)));
      for (let j=0;j<count;j++) {
        const u=width*((j+.5)/count-.5)+(j%2===1?.26:-.10);
        const [nx,nz]=planAt(x+Math.sin(angle)*(front+.19),z+Math.cos(angle)*(front+.19),angle,u);
        if (mode==='slits') niche(batch,nx,nz,base+.79,j%3===0?.61:.37,j%3===0?1.42:1.13,angle);
        else oriel(batch,nx,nz,angle,base+.41,Math.min(3.45,width/count*.68),2.66,j+level);
      }
    }
    block('carving',0,base+pitch-.15,front,width+.23,.14,.31);
  }
  parapet(batch,x+Math.sin(angle)*front,z+Math.cos(angle)*front,angle,top+.15,width+.2,.11);
  if (levels>2) {
    const crown=width*(levels%2===0?.51:.35);
    const offset=width*(levels%2===0?.14:-.17);
    const crownHeight=scheme.length>3?3.36:2.17;
    block('palace',offset,top+crownHeight/2,-1.8,crown,crownHeight,depth*.55);
    block('trim',offset,top+crownHeight+.12,-1.8,crown+.62,.25,depth*.59);
    block('tile',offset,top+crownHeight+.32,-1.8,crown+.40,.16,depth*.57);
  }
}

type Bay = 'slits' | 'arcade' | 'gallery' | 'oriels';
type Wing = { x:number; z:number; y:number; width:number; depth:number; levels:number; angle:number; scheme:Bay[] };

function rosette(batch:Masonry,local:ReturnType<typeof frame>,u:number,y:number,front:number,r:number) {
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4,b=a+Math.PI/4;
    batch.face('carving',[
      local(u,y,front+.12),
      local(u+Math.cos(a)*r,y+Math.sin(a)*r,front),
      local(u+Math.cos((a+b)/2)*r*.64,y+Math.sin((a+b)/2)*r*.64,front+.04),
      local(u+Math.cos(b)*r,y+Math.sin(b)*r,front),
    ],0,r);
  }
}

function oriel(batch:Masonry,x:number,z:number,angle:number,y:number,width:number,height:number,variant:number) {
  const {block,local}=masonryFrame(batch,x,z,angle);
  block('weathered',0,y-.19,.26,width,.36,.94);
  block('carving',0,y+.05,.62,width+.36,.25,1.43);
  block('trim',0,y+.16,.71,width+.29,.14,1.41);
  gallery(batch,x,z,angle,y+.27,width,height-.28,variant%3===1?2:3,1.13,'trim',variant);
  block('carving',0,y+height+.05,.69,width+.52,.19,1.76);
  arch(batch,'trim',local,width*.88,height*.72,y+.92,.089,1.26,.22,14,5,false);
  for (const sign of [-1,1]) {
    block('trim',sign*width*.31,y-.37,.34,.21,.45,.68);
    block('carving',sign*width*.31,y-.57,.19,.14,.22,.39);
  }
  for (let j=1;j<6;j++) block('pale',width*(j/6-.5),y+.61,1.28,.077,.27,.081);
  block('trim',0,y+.76,1.31,width+.13,.125,.14);
}

function niche(batch: Masonry,x: number,z: number,y: number,width: number,height: number,angle: number) {
  const {local,block}=masonryFrame(batch,x,z,angle);
  const a = archCurve(width,height,7);
  for (let i=1;i<a.length;i++) {
    const [p,q]=[a[i-1],a[i]];
    batch.face('recess',[local(p.x,y,0),local(q.x,y,0),local(q.x,y+q.y,0),local(p.x,y+p.y,0)],p.x,q.x-p.x);
  }
  arch(batch,'trim',local,width,height,y,.085,.14,.13,7,0,false);
  block('trim',0,y-.11,.12,width+.29,.12,.33);
}

function projectingWing(batch: Masonry, x: number,z: number,y: number,width: number,variant: number) {
  const angle=east + (variant%2 ? .045:-.052);
  const span=masonryFrame(batch,x,z,angle);
  const {block}=span;
  const foot = y-5.2;
  block('weathered',0,foot-3.8,-3.6,width*.94,11.1,7.9);
  block('defense',0,y-1.25,-2.1,width,7.6,10.2);
  block('palace',0,y+.72,2.48,width+.36,.37,1.78);
  for (let i=0;i<3;i++) {
    const [nx,nz]=planAt(x+3.07,z,angle,(i-1)*width*.27);
    niche(batch,nx,nz,y-3.37+(i%2)*.24,.63,1.63,angle);
  }
  gallery(batch,x+2.98,z,angle,y+1.36,width+.20,4.03,
    variant%2?3:4,1.15+(variant%3)*.20,variant===2?'palace':'trim',variant);
  parapet(batch,x+3.12,z,angle,y+5.50,width+.32,1.08);
  if (variant%2===0) {
    block('palace',-.20,y+7.14,-.68,width*.74,3.43,5.4);
    block('trim',-.20,y+8.93,-.68,width*.79,.36,5.85);
    for (let i=0;i<2;i++) {
      const [nx,nz]=planAt(x+2.04,z,angle,(i-.5)*width*.31);
      niche(batch,nx,nz,y+6.20,1.16,1.52,angle);
    }
  }
}

function chhatri(batch:Masonry,x:number,z:number,y:number,r:number) {
  const points=[
    new Vector2(r*.99,0),new Vector2(r*1.07,.20),new Vector2(r*.97,.40),
    new Vector2(r*.82,.59),new Vector2(r*.58,.96),new Vector2(r*.31,1.24),
    new Vector2(r*.11,1.42),new Vector2(.03,1.51),
  ];
  batch.drum('trim',x,z,y-.16,y+.29,r*1.02,1.04,16);
  for (let i=0;i<6;i++) {
    const a=i*Math.PI/3, px=x+Math.cos(a)*r*.68,pz=z+Math.sin(a)*r*.68;
    batch.drum('pale',px,pz,y+.28,y+2.52,.112,1.13,9);
    batch.drum('trim',px,pz,y+2.42,y+2.56,.21,1.08,9);
  }
  batch.add('trim',new LatheGeometry(points,24).translate(x,y+2.49,z));
  batch.drum('carving',x,z,y+3.89,y+4.29,.081,2.5,9);
}

function bridgeParapets(batch:Masonry) {
  const width=6.94;
  for (let k=1;k<bridge.length;k++) {
    const [ax,z,ay]=bridge[k-1], [bx,,by]=bridge[k];
    const span=Math.abs(ax-bx);
    for (const sign of [-1,1]) {
      const az=z+sign*width;
      const bz=z+sign*(width+.51);
      const lowA=ay-.35,lowB=by-.35,topA=ay+1.33,topB=by+1.33;
      batch.face('defense',[[ax,lowA,az],[bx,lowB,az],[bx,topB,az],[ax,topA,az]],ax,span);
      batch.face('defense',[[bx,lowB,bz],[ax,lowA,bz],[ax,topA,bz],[bx,topB,bz]],ax,span);
      batch.face('trim',[[ax,topA,az],[bx,topB,az],[bx,topB,bz],[ax,topA,bz]],0,0,true);
      if (k===1) batch.face('trim',[[ax,lowA,bz],[ax,lowA,az],[ax,topA,az],[ax,topA,bz]],az,.51);
    }
  }
}

function upperComplex(batch: Masonry) {
  // These unequal, cliff-rooted wings replace the continuous C arcade bar.
  const wings:Wing[]=[
    {x:62,z:-122,y:108.7,width:24.1,depth:15.9,levels:4,angle:1.76,scheme:['slits','oriels','arcade','slits']},
    {x:70,z:-101,y:103.4,width:19.5,depth:16.5,levels:4,angle:1.51,scheme:['slits','slits','oriels','gallery']},
    {x:70,z:-82,y:105.0,width:21.9,depth:17.1,levels:4,angle:1.68,scheme:['slits','oriels','slits','oriels']},
    {x:77,z:-58,y:99.3,width:26.4,depth:20.9,levels:5,angle:1.54,scheme:['arcade','slits','oriels','gallery','oriels']},
    {x:68,z:-37,y:102.8,width:18.7,depth:15.2,levels:4,angle:1.44,scheme:['slits','oriels','arcade','slits']},
    {x:59,z:-18,y:105.1,width:20.9,depth:16.6,levels:4,angle:1.69,scheme:['slits','gallery','slits','oriels']},
    {x:50,z:2,y:107.1,width:18.8,depth:14.4,levels:3,angle:1.78,scheme:['oriels','slits','gallery']},
    {x:41,z:22,y:108.3,width:20.7,depth:14.7,levels:2,angle:1.83,scheme:['arcade','slits']},
  ];
  for (const wing of wings) frontRange(batch,wing);
  for (const [x,z,y,w,d] of [
    [59,-111,112,13.1,9.6],[63,-94,112,13.6,7.3],[64,-71,115,12.3,8.8],
    [62,-46,111,13.4,10.0],[55,-25,112,14.6,8.7],[45,-8,113,14.1,10.3],
  ]) {
    batch.box('palace',x,y,z,w,12.4,d,.16);
    batch.box('tile',x,y+6.24,z,w+.30,.21,d+.33,.16);
  }
  // Courtyard void behind the east range and a taller, south-returned hall at its back.
  batch.box('pavement',30,115.03,-49,47,1.1,45.1,.12);
  for (const [z,width,y,base] of [[-71,16,115.62,10],[-54,17,115.70,12],[-35,21,115.63,9]]) {
    frontRange(batch,{x:6,z,y,width,depth:11.3,levels:3,angle:1.55,
      scheme:base===12?['arcade','gallery','oriels']:['arcade','oriels','gallery']});
  }
  batch.box('tile',53,115.55,-49,7.1,.25,41.5,.14);
  chhatri(batch,9.9,-70,127.52,1.79);
  chhatri(batch,50.0,-17.3,121.8,1.58);
  batch.box('pavement',114.4,82.34,-48,23.4,.33,42.6,.045);
  // Low stepped guard rooms leave open rock and planted pockets between the frontage and the bridge.
  frontRange(batch,{x:106,z:-52,y:84.0,width:21.7,depth:10.3,levels:2,angle:1.53,scheme:['slits','oriels']});
  frontRange(batch,{x:104,z:-74,y:85.6,width:17.4,depth:11.1,levels:2,angle:1.71,scheme:['arcade','slits']});
  frontRange(batch,{x:102,z:-27,y:83.0,width:16.4,depth:11.1,levels:1,angle:1.31,scheme:['oriels']});
  projectingWing(batch,94,-89,94.8,8.7,2);
  projectingWing(batch,93,-9,95.5,9.4,3);
}
export function buildReconstruction(materials: Materials, own: <T extends Resource>(item:T)=>T) {
  const group=new Group();
  const frontage=new Masonry();
  // Curving curtains are open runs that physically terminate inside the gateway drums.
  wall(frontage,northReturn,26,false,true);
  wall(frontage,southReturn,26,false,true);
  wall(frontage,westShelf,13.5,false,true);
  wall(frontage,eastShelf,12.7,false,true);
  bastion(frontage,131,-102,83,6.0,54);
  bastion(frontage,143,-9,82,5.5,51);
  bastion(frontage,104,38,80.5,6.25,48);
  bastion(frontage,103,-95,93.3,4.55,71);
  bastion(frontage,103,-13,94.9,4.85,74);
  ramp(frontage,bridge,13.6);
  bridgeParapets(frontage);
  gatehouse(frontage);
  upperComplex(frontage);
  group.add(...frontage.finish(materials,own));
  return group;
}
