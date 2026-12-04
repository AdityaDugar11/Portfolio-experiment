import { BoxGeometry, Color, Group, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import { bastion, ramp, wall } from './architecture';
import { arch, archCurve, frame, Masonry, placeBox, type Point, type Stone } from './geometry';
import type { Materials, Resource } from './materials';
import { bridge, field, forecourt, innerTerrace, noise, northReturn, rockHeight, southReturn } from './site';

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
  const opening=8.2, height=15.1, head=wallTop+.1, front=7.6, depth=9.9;
  for (const sign of [-1,1]) {
    const centerZ=z+sign*towerSpacing;
    bastion(batch,x+3.6,centerZ,wallTop+.7,towerRadius,floor-10,true);
    // A darker structural plinth follows the exposed foot of each drum and disappears into rock.
    const bottom=Math.min(rockHeight(x+14,centerZ)-2.6,floor-10.2);
    batch.drum('weathered',x+3.6,centerZ,bottom,bottom+4.9,towerRadius*1.207,1.018,40);
    batch.drum('trim',x+3.6,centerZ,wallTop-4.12,wallTop-3.92,towerRadius*1.037,1,40);
    block('defense',sign*10.55,floor+8.3,-2.60,13.4,30.6,16.7);
    block('weathered',sign*11.3,floor-6.9,-1.80,11.9,13.9,14.25);
    block('palace',sign*6.95,floor+11.1,front-1.83,5.25,24.5,3.35);
    block('palace',sign*4.22,floor+(head-floor)/2,front-.40,.232,head-floor,.64);
    block('trim',sign*6.53,floor+9.74,front+.04,.27,18.86,.34);
    block('trim',sign*7.67,floor+10.22,front-.01,.32,20.0,.47);
    block('palace',sign*7.06,floor+.86,front-.14,2.40,1.65,.86);
    for (let j=0;j<6;j++) {
      const y=floor+2.15+j*2.7;
      block('pale',sign*7.03,y,front+.10,1.17,.12,.21);
      block('carving',sign*7.03,y+.48,front+.11,.32,.32,.27);
      block('trim',sign*7.03,y+.45,front+.29,.11,.81,.10);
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
  const timberDepth=1.05, doorV=front-5.12, boardCount=24;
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
  for (const height of [18.5,20.25,22.10]) {
    block('trim',0,floor+height,front+.11,16.6,.25,.54);
    for (let i=-6;i<=6;i++) {
      block('carving',i*1.21,floor+height+.39,front+.10,.52,.33,.19);
      block('pale',i*1.21,floor+height+.48,front+.22,.18,.18,.11);
    }
  }
  block('defense',0,wallTop+.72,-1.4,29,2.55,19.6);
  block('trim',0,wallTop+1.38,front+.45,26.6,.34,.98);
  block('palace',0,wallTop+3.09,-2.1,26.8,3.5,15);
  gallery(batch,x+front-.73,z-.18,east,wallTop+1.67,25.6,6.22,11,1.96,'trim',1);
  block('pavement',0,wallTop+8,0,28.2,.32,19.6);
  parapet(batch,x+front+.27,z,east,wallTop+8.13,26.7,1.59);
  block('palace',0,wallTop+8.64,-1.3,13.1,.88,9.6);
  block('pavement',0,wallTop+9.14,-1.3,13.5,.34,9.9);
}

function frontRange(batch: Masonry, x: number,z: number,y: number,width: number,depth: number,
  levels: number,variant: number) {
  const pitch=3.93;
  const {block}=masonryFrame(batch,x,z,east);
  const front=depth/2;
  const top=y+levels*pitch;
  block('weathered',0,y-3.0,-.25,width+.12,8.40,depth+.2);
  block('palace',0,(y+top)/2,-.93,width,top-y,depth-1.93);
  block('trim',0,top-.17,0,width+.58,.36,depth+.58);
  block('pavement',0,top+.14,0,width,.24,depth);
  for (let level=0;level<levels;level++) {
    const cells=Math.max(3,Math.round(width/(level===0?4.12:level===2?3.01:3.58)));
    const base=y+pitch*level;
    const projected=level===1 || (level===2 && variant%3===1);
    if (level===0 && variant%3===1) {
      block('palace',0,base+pitch*.5,front-.10,width,pitch-.09,.69);
      const trimX=x+front+.31;
      for (let j=1;j<=cells;j++) {
        const u=width*(j/(cells+1)-.5);
        const [slotX,slotZ]=planAt(trimX,z,east,u);
        niche(batch,slotX,slotZ,base+1.18,.71,1.34,east);
      }
      block('trim',0,base+pitch-.19,front+.03,width+.12,.27,.49);
    } else {
      gallery(batch,x+front-.50,z,east,base,width,pitch-.12,cells,
        (projected?1.12:.43)+(variant%3)*.24,projected?'trim':'palace',level+variant);
    }
  }
  parapet(batch,x+front,z,east,top+.11,width+.22,.13);
  const crown=width*(variant%2?.40:.63);
  const crownOffset=variant%3===0?-width*.14:width*.12;
  const crownHeight=variant%4===0 ? 3.9 : variant%3===0 ? 1.45 : 2.63;
  block('palace',crownOffset,top+crownHeight/2,-1.3,crown,crownHeight,depth*.60);
  block('trim',crownOffset,top+crownHeight+.13,-1.3,crown+.69,.25,depth*.64);
  block('pavement',crownOffset,top+crownHeight+.28,-1.3,crown+.41,.16,depth*.61);
  if (variant===2 || variant===4 || variant===7) {
    const [roofX,roofZ]=planAt(x,z,east,crownOffset);
    gallery(batch,roofX+depth*.30-1.45,roofZ,east,top+.20,crown,
      Math.max(2.5,crownHeight),Math.max(3,Math.round(crown/2.4)),.61,'trim',variant);
  }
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

function upperComplex(batch: Masonry) {
  // Connected cliff-facing volumes. The principal terrace void is behind this range.
  frontRange(batch,62,-126,113.9,26.7,16.1,3,1);
  frontRange(batch,63,-103,114.3,20.6,17.6,4,2);
  frontRange(batch,60,-82,113.8,22.6,17.2,4,3);
  frontRange(batch,59,-57,113.0,28.0,20.8,4,4);
  frontRange(batch,55,-31,112.0,23.7,19.9,3,5);
  frontRange(batch,49,-9,111.6,22.2,18.0,3,6);
  frontRange(batch,40,10,111.0,16.8,13.0,2,7);
  projectingWing(batch,76,-107,106.8,9.6,1);
  projectingWing(batch,75,-82,107.2,10.6,2);
  projectingWing(batch,72,-53,106.6,12.3,3);
  projectingWing(batch,69,-36,105.6,9.7,4);
  projectingWing(batch,63,-13,105.7,8.9,5);
  projectingWing(batch,111,-69,94.4,9.8,6);
  projectingWing(batch,112,-28,91.8,10.2,7);
  batch.box('palace',52,119.1,-114,12,12.2,8);
  batch.box('palace',51,120.7,-92,10,12.9,6);
  batch.box('palace',48,119.0,-41,10.5,12.2,9);
  batch.box('palace',43,118.1,-17,11.2,13.9,7);
  batch.box('pavement',30,112.55,-36,36.7,.28,51.2);
  // Gate-facing middle range provides a second layer of depth below the principal court.
  frontRange(batch,91,-47,98.6,31.0,10.9,2,8);
  frontRange(batch,87,-73,100.1,22.8,11.4,2,9);
  frontRange(batch,86,-23,96.4,19.5,12.5,2,10);
  batch.box('weathered',94,95.8,-48,18.5,5.8,72.3,0);
  batch.box('pavement',97,98.85,-51,13.0,.24,67);
  batch.box('pavement',117,79.98,-48,20.6,.27,23.5);
  batch.box('palace',117.4,75.45,-48,20.7,9.17,23.7);
  gallery(batch,127.82,-48,east,76.42,23.7,4.51,7,1.28,'palace',3);
  parapet(batch,128.1,-48,east,81.04,23.9,1.11);
}

export function buildReconstruction(materials: Materials, own: <T extends Resource>(item:T)=>T) {
  const group=new Group();
  const frontage=new Masonry();
  // Curving curtains are open runs that physically terminate inside the gateway drums.
  wall(frontage,northReturn,26,false,true);
  wall(frontage,southReturn,26,false,true);
  wall(frontage,innerTerrace,18.5,false,true);
  bastion(frontage,131,-102,83,6.0,54);
  bastion(frontage,143,-9,82,5.5,51);
  bastion(frontage,104,38,80.5,6.25,48);
  bastion(frontage,110,-77,100.5,5.3,74);
  bastion(frontage,106,-22,96.9,5.0,73);
  ramp(frontage,bridge,11.6);
  for (const side of [-1,1]) {
    wall(frontage,bridge.map(([x,z,y])=>[x,z+side*5.84,y-.54]),6.1,false,false);
  }
  gatehouse(frontage);
  upperComplex(frontage);
  group.add(...frontage.finish(materials,own));
  return group;
}

export function buildContext(own: <T extends Resource>(item:T)=>T) {
  const parcels:{x:number;z:number;w:number;d:number;h:number;hue:number;angle:number}[]=[];
  const colors=[0x8c9c9d,0x647f92,0x8d938d,0xa5937d,0xa28d7c,0x7593ac,0x5d839e,0x91969d];
  for (let j=0;j<80;j++) {
    for (let i=0;i<63;i++) {
      const seed=j*63+i;
      const x=-936+i*14+noise(seed,19)*12;
      const z=-653+j*16+noise(seed,21)*14;
      const edge=Math.hypot((x+53)/1.10,(z+33)/.81);
      const district=field(x+60,z-29,77)*.61+field(x,z,32)*.39;
      const ridgeSafety= x<-263 || z>235 || z<-285;
      const townEdge = Math.hypot((x+322)/745,(z+20)/710);
      if (!ridgeSafety || edge<227 || district<.33 || townEdge>.82+field(x,z,92)*.23 ||
          noise(seed,26)<.18) continue;
      const w=4.8+noise(seed,28)*9.9,d=4.4+noise(seed,29)*10.1;
      parcels.push({x,z,w,d,h:3.7+noise(seed,51)**1.4*8.2,
        hue:colors[Math.floor(noise(seed,85)*colors.length)],angle:(noise(i,j)-.5)*.46});
    }
  }
  const material=own(new MeshStandardMaterial({color:0xffffff,roughness:.88}));
  const boxes=own(new InstancedMesh(own(new BoxGeometry(1,1,1)),material,parcels.length*2));
  const dummy=new Object3D(), color=new Color(), roofTone=new Color(0x9a8777);
  parcels.forEach(({x,z,w,d,h,hue,angle},i)=>{
    const base=Math.max(-.43,rockHeight(x,z)-.35);
    dummy.position.set(x,base+h/2,z);
    dummy.scale.set(w,h,d);
    dummy.rotation.y=angle;
    dummy.updateMatrix();
    boxes.setMatrixAt(i*2,dummy.matrix);
    boxes.setColorAt(i*2,color.setHex(hue));
    dummy.position.set(x-.5,base+h+.76,z-.37);
    dummy.scale.set(w*.61,1.46,d*.59);
    dummy.updateMatrix();
    boxes.setMatrixAt(i*2+1,dummy.matrix);
    boxes.setColorAt(i*2+1,color.lerp(roofTone,.43));
  });
  boxes.name='schematic-distant-settlement';
  return boxes;
}
