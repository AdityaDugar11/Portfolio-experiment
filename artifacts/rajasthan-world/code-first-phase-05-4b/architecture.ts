import { DoubleSide, Group, Vector2 } from 'three';
import { arch, archCurve, frame, Masonry, opening, placeBox, pointAbove, type Point, type Stone } from './geometry';
import type { Materials, Resource } from './materials';
import { crest, distance, garden, gardenApproach, gates, lowerApproach, rockHeight, type Level } from './site';

function wall(batch: Masonry, line: Level[], height: number, closed: boolean, defense: boolean) {
  let offset = 0;
  const amount = closed ? line.length : line.length-1;
  const normal = (a: Level,b: Level) => new Vector2(a[1]-b[1],b[0]-a[0]).normalize();
  const corners = line.map((point,i) => {
    const previous=normal(line[(i+line.length-1)%line.length],point);
    const next=normal(point,line[(i+1)%line.length]);
    if (!closed && i===0) return next;
    if (!closed && i===line.length-1) return previous;
    const joint=previous.clone().add(next).normalize();
    return joint.multiplyScalar(1/Math.max(.55,joint.dot(next)));
  });
  for (let i=0;i<amount;i++) {
    const a=line[i], b=line[(i+1)%line.length];
    const length=distance(a,b), dx=(b[0]-a[0])/length, dz=(b[1]-a[1])/length;
    const direction = new Vector2(-dz,dx);
    const sample = (t: number, width: number, y: number): Point => {
      const miter = t === 0 ? corners[i] : t === 1 ? corners[(i+1)%line.length] : direction;
      return [a[0]+(b[0]-a[0])*t+miter.x*width,y,a[1]+(b[1]-a[1])*t+miter.y*width];
    };
    const foot=(t:number,y:number) => {
      const [x,,z]=sample(t,-2.9,0);
      return Math.min(y-height,rockHeight(x,z)-3.2);
    };
    const bottomA=foot(0,a[2]), bottomB=foot(1,b[2]);
    const depth=defense ? 5.8 : 3.2;
    const batter=defense ? 2.1 : .85;
    const a0=sample(0,-batter,bottomA), b0=sample(1,-batter,bottomB);
    const a1=sample(0,0,a[2]), b1=sample(1,0,b[2]);
    const a2=sample(0,depth,a[2]), b2=sample(1,depth,b[2]);
    batch.face('defense',[b0,a0,a1,b1],offset,length);
    batch.face('defense',[a2,b2,pointAbove(b2,bottomB),pointAbove(a2,bottomA)],offset,length);
    batch.face('pavement',[a1,b1,b2,a2],0,0,true);
    batch.face('defense',[a0,a1,a2,pointAbove(a2,bottomA)],offset,depth);
    batch.face('defense',[b1,b0,pointAbove(b2,bottomB),b2],offset,depth);

    const angle=-Math.atan2(dz,dx);
    const rail=(stone: Stone, outward: number, y: number, w: number, h: number, d: number) => {
      const [x,,z]=sample(.5,outward,0);
      batch.box(stone,x,(a[2]+b[2])/2+y,z,w,h,d,angle);
    };
    rail('trim',.32,.21,length+.34,.42,.88);
    rail('defense',.38,.9,length+.4,1.10,.86);
    rail('trim',.36,1.5,length+.35,.24,1.02);
    if (defense) {
      const pitch = i>22 ? 2.45 : 2.98;
      for (let j=1;j<length/pitch;j++) {
        const t=j*pitch/length;
        const y=a[2]+(b[2]-a[2])*t;
        const [x,,z]=sample(t,.37,0);
        batch.box('defense',x,y+1.83,z,pitch*.48,.63,.83,angle);
      }
      const waist=.67;
      const [ax,,az]=sample(0,-batter*(1-waist)-.10,0);
      const [bx,,bz]=sample(1,-batter*(1-waist)-.10,0);
      const ay=a[2]-height*(1-waist), by=b[2]-height*(1-waist);
      batch.face('trim',[[bx,by-.17,bz],[ax,ay-.17,az],[ax,ay+.17,az],[bx,by+.17,bz]],offset,length);
    }
    offset += length;
  }
}

function bastion(batch: Masonry, x: number, z: number, y: number, radius: number, base: number, round = true) {
  const sides=round ? 36 : 12;
  let embeddedBase=base;
  for (let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    embeddedBase=Math.min(embeddedBase,rockHeight(x+Math.cos(a)*radius*1.13,z+Math.sin(a)*radius*1.13)-2.8);
  }
  batch.drum('defense',x,z,embeddedBase,y-.52,radius,1.19,sides);
  batch.drum('trim',x,z,y-.62,y-.25,radius+.19,1,sides);
  batch.drum('defense',x,z,y-.28,y+.86,radius+.04,1,sides);
  batch.drum('trim',x,z,y+.8,y+1.04,radius+.21,1,sides);
  batch.drum('pavement',x,z,y+.92,y+1.06,radius-.49,1,sides);
  if (!round) return;
  const cadence=Math.max(8,Math.round(2*Math.PI*radius / 3.15));
  for (let i=0;i<cadence;i++) {
    const angle=2*Math.PI*i/cadence;
    batch.box('defense',x+Math.cos(angle)*(radius-.37),y+1.33,z+Math.sin(angle)*(radius-.37),
      .85,.58,1.18,-angle);
  }
}

function ramp(batch: Masonry, chain: Level[], width: number) {
  const edge = chain.map(([x,z,y],i) => {
    const a=chain[Math.max(i-1,0)], b=chain[Math.min(i+1,chain.length-1)];
    const run=distance(a,b), nx=(b[1]-a[1])/run, nz=-(b[0]-a[0])/run;
    return [(sign: number): Point => [x+sign*nx*width/2,y,z+sign*nz*width/2], x,z,y] as const;
  });
  for (let i=1;i<edge.length;i++) {
    const [prev]=edge[i-1], [next]=edge[i];
    const left=prev(-1), right=prev(1), forwardLeft=next(-1), forwardRight=next(1);
    batch.face('pavement',[left,forwardLeft,forwardRight,right],0,0,true);
    for (const [a,b] of [[left,forwardLeft],[forwardRight,right]]) {
      const foot=(p: Point) => pointAbove(p,Math.min(p[1]-1.3,rockHeight(p[0],p[2])-2));
      const span=Math.hypot(a[0]-b[0],a[2]-b[2]);
      batch.face('defense',[foot(a),foot(b),b,a],0,span);
      batch.face('trim',[a,b,pointAbove(b,b[1]+.45),pointAbove(a,a[1]+.45)],0,span);
    }
  }
}

function gate(batch: Masonry, x: number, z: number, y: number, angle: number,
  width: number, height: number, depth: number, color: Stone, jai = false) {
  const local=frame(x,z,angle);
  const block=(stone: Stone,u: number,h: number,v: number,w: number,tall: number,d: number) =>
    placeBox(batch,stone,local,angle,u,h,v,w,tall,d);
  const space=height*.72;
  for (const sign of [-1,1]) {
    // Leave the inner surface to the vault mesh. Coplanar jamb faces flicker in close shots.
    block(color,sign*(width/2+1.37),y+height*.48,0,2.66,height*.98,depth);
    block('trim',sign*(width/2+1.35),y+.63,0,2.88,1.26,depth+.24);
  }
  arch(batch,jai?'trim':color,local,width,space,y,.48,depth/2,depth,26);
  for (let i=1;i<27;i++) {
    // Fill the spandrel with the actual arch profile, preserving the walk-through opening.
    const a=Math.PI*(1-(i-1)/26), b=Math.PI*(1-i/26);
    const point=(rad: number,v: number): Point => {
      const t=1-rad/Math.PI;
      return local(Math.cos(rad)*width/2,y+space-width*.43 +
        (.81*Math.sin(rad)+.19*(1-Math.abs(t*2-1)))*width*.43,v);
    };
    const top=(rad: number,v: number): Point => local(Math.cos(rad)*width/2,y+height-.45,v);
    for (const sign of [-1,1]) {
      const v=depth/2*sign-.045*sign;
      const vertices:[Point,Point,Point,Point]=[point(a,v),point(b,v),top(b,v),top(a,v)];
      const ua=Math.cos(a)*width/8, ub=Math.cos(b)*width/8;
      batch.face(color,vertices,0,0,false,[ua,vertices[0][1]/4,ub,vertices[1][1]/4,
        ub,vertices[2][1]/4,ua,vertices[3][1]/4]);
    }
  }
  block('trim',0,y+height-.28,0,width+5.75,.56,depth+.53);
  if (jai) {
    const entry = frame(x,z,angle+Math.PI);
    const front=depth*.5+.07;
    const ornament=(stone: Stone,u: number,h: number,v: number,w: number,tall: number,d: number) =>
      placeBox(batch,stone,entry,angle+Math.PI,u,h,v,w,tall,d);
    const archTop=y+space+.94;
    const upright=width/2+.77;
    for (const offset of [1.12,-.98,-2.71]) {
      arch(batch,'trim',entry,width-.20,space-.20,y,.19,offset,.38,26,0,false);
    }
    arch(batch,'pale',entry,width+.10,space+.16,y,.20,front+.31,.24,26,0,false);
    arch(batch,'trim',entry,width+.52,space+.46,y,.22,front+.25,.15,44,9,false);
    for (const sign of [-1,1]) {
      ornament('trim',sign*upright,y+space*.56,front,.65,space*1.12,.32);
      ornament('pale',sign*(upright-.39),y+space*.55,front+.16,.105,space*1.1,.17);
      ornament('pale',sign*(upright+.39),y+space*.55,front+.16,.105,space*1.1,.17);
      ornament('trim',sign*upright,y+.38,front+.14,.98,.76,.42);
      ornament('palace',sign*(upright+1.08),y+height*.50,front-.14,1.13,height-.9,.24);
      for (let i=1;i<=7;i++) {
        const h=y+space*i/8;
        ornament('pale',sign*upright,h,front+.14,.56,.11,.105);
        ornament('carving',sign*upright,h+.29,front+.181,.21,.21,.07);
        ornament('pale',sign*(upright+.10),h+.36,front+.225,.091,.096,.053);
      }
    }
    ornament('pale',0,archTop,front+.22,width+2.62,.2,.42);
    ornament('trim',0,archTop+.46,front+.17,width+2.54,.63,.38);
    ornament('pale',0,archTop+.84,front+.28,width+2.7,.17,.52);
    for (let j=-3;j<=3;j++) {
      ornament('pale',j*1.02,archTop+.46,front+.39,.82,.46,.15);
      ornament('carving',j*1.02,archTop+.46,front+.48,.22,.22,.08);
    }
    // Narrow openings in the upper wall are structural gaps between stone piers.
    block('defense',0,y+height+.22,0,width+5.52,.43,depth+.18);
    for (let j=-4;j<=4;j++) block('defense',j*1.07,y+height+.90,front-.36,.90,1.16,.60);
    block('defense',0,y+height+1.55,front-.36,width+5.52,.29,.69);
  } else {
    block(color,0,y+height+.21,0,width+5.42,.39,depth+.22);
    for (let i=-2;i<=2;i++) {
      block(color,i*(width+4.8)/5,y+height+.64,depth*.43,.62,.49,.62);
      block(color,i*(width+4.8)/5,y+height+.64,-depth*.43,.62,.49,.62);
    }
  }
}

function facade(batch: Masonry, x: number, z: number, angle: number, base: number,
  width: number, levels: number, pitch: number, rich: boolean, seed: number) {
  const local=frame(x,z,angle);
  const block=(stone: Stone,u: number,y: number,v: number,w: number,h: number,d: number) =>
    placeBox(batch,stone,local,angle,u,y,v,w,h,d);
  const spacing=3.83;
  const count=Math.max(1,Math.round((width-1)/spacing));
  const bay=width/count;
  for (let floor=0;floor<levels;floor++) {
    const y=base+floor*pitch;
    block('trim',0,y+.34,.14,width+.16,.23,.43);
    if (rich && (floor===levels-1 || floor===1)) {
      block('trim',0,y+pitch-.03,.32,width+.38,.15,.78);
      block('carving',0,y+pitch-.18,.23,width+.23,.13,.61);
    }
    block('palace',0,y+pitch-.32,.16,width,.16,.39);
    for (let j=0;j<count;j++) {
      const u=-width/2+(j+.5)*bay;
      const gallery = seed===12 || seed===16;
      const projecting=rich && (gallery ? floor===1 || (floor===2 && j%2===0)
        : (j+floor+seed)%4!==0 && (floor>0 || seed%3===1));
      const arcade=gallery && floor===0;
      const w=arcade ? bay*.72 : projecting ? bay*.65 : Math.min(1.55,bay*.49);
      const bayDepth=projecting ? .92+(j%3)*.12 : .11;
      const sill=y+(arcade?.18:.73), tall=pitch*(arcade?.79:.57);
      const [wx,,wz] = local(u,0,0);
      const bayFrame = frame(wx,wz,angle);
      // A pierced layer sits in front of the core so the reveal and soffit can cast real shadows.
      if (rich) {
        const skin=gallery?'trim':'palace';
        const flank=(bay-w)/2;
        for (const sign of [-1,1]) {
          block(skin,u+sign*(w/2+flank/2),y+pitch/2,-.05,flank+.015,pitch,.43);
        }
        block(skin,u,y+(sill-y)/2,-.05,w,sill-y,.43);
        const rise=archCurve(w,tall,8);
        for (let k=1;k<rise.length;k++) {
          const a=rise[k-1], b=rise[k];
          const points:[Point,Point,Point,Point]=[
            bayFrame(a.x,sill+a.y,.165),bayFrame(b.x,sill+b.y,.165),
            bayFrame(b.x,y+pitch,.165),bayFrame(a.x,y+pitch,.165),
          ];
          batch.face(skin,points,0,0,false,[a.x/4,(sill+a.y)/4,b.x/4,(sill+b.y)/4,
            b.x/4,(y+pitch)/4,a.x/4,(y+pitch)/4]);
        }
      }
      if (projecting) {
        block('carving',u,sill-.20,bayDepth*.42,w+.46,.30,bayDepth+ .35);
        block('trim',u,sill-.03,bayDepth*.45,w+.66,.14,bayDepth+.52);
        for (const sign of [-1,1]) {
          block('palace',u+sign*(w*.5+.12),sill+tall*.52,bayDepth*.48,.23,tall,bayDepth+.10);
          block('carving',u+sign*w*.29,sill-.37,bayDepth*.32,.24,.28,bayDepth*.57);
          block('trim',u+sign*w*.29,sill-.51,bayDepth*.22,.19,.21,bayDepth*.43);
          block('carving',u+sign*w*.29,sill-.66,bayDepth*.12,.14,.19,bayDepth*.30);
        }
        block('palace',u,sill+tall+.18,bayDepth*.52,w+.33,.38,bayDepth+.34);
        block('trim',u,sill+tall+.38,bayDepth*.47,w+.46,.18,bayDepth+.74);
      }
      opening(batch,bayFrame,sill,w,tall,rich?-.22:.025);
      arch(batch,projecting?'carving':'trim',bayFrame,w,tall,sill,projecting?.16:.13,
        Math.max(bayDepth,.22),rich?.48:.11,8,0,false);
      if (gallery && projecting) {
        const hood = tall + .60;
        arch(batch,'trim',bayFrame,w+.46,hood,sill+.11,.21,bayDepth+.29,.26,12,6,false);
        arch(batch,'carving',bayFrame,w+.92,hood+.16,sill+.14,.115,bayDepth+.34,.23,12,6,false);
        block('pale',u,sill+.21,bayDepth+.065,w+.18,.18,.15);
        for (const sign of [-1,1]) {
          block('pale',u+sign*w*.29,sill+tall*.38,bayDepth+.08,.115,tall*.74,.13);
          block('trim',u+sign*(w*.5+.24),sill+.02,bayDepth*.51,.26,.16,bayDepth+.43);
        }
      }
      if (rich && floor>0 && (projecting || (j+floor)%3===0)) {
        const bars=projecting ? 5 : 2;
        for (let k=1;k<=bars;k++) {
          block('carving',u+w*(k/(bars+1)-.5),sill+tall*.37,bayDepth-.09,.075,tall*.70,.09);
        }
        for (let k=1;k<=3;k++) block('carving',u,sill+tall*.173*k,bayDepth-.09,w,.067,.09);
      }
      if (rich && (floor+seed)%3!==0) {
        block('trim',u-bay*.48,y+pitch*.55,.12,.17,pitch*.79,.23);
      }
    }
  }
}

function range(batch: Masonry, x: number, z: number, ground: number, w: number, d: number,
  levels: number, angle: number, rich: boolean, seed: number) {
  const pitch=3.65, top=ground+levels*pitch;
  const transform=frame(x,z,angle);
  const box=(stone: Stone,u: number,y: number,v: number,a: number,h: number,b: number) =>
    placeBox(batch,stone,transform,angle,u,y,v,a,h,b);
  box(rich?'palace':'defense',0,ground-3,0,w+.1,6.58,d+.1);
  box('palace',0,(top+ground)/2,0,w-(rich?.72:0),top-ground,d-(rich?.72:0));
  box('trim',0,top-.11,0,w+.63,.40,d+.62);
  box('pavement',0,top+.11,0,w,.13,d);
  for (let i=0;i<4;i++) {
    const rot=angle+i*Math.PI/2;
    const [fx,,fz]=transform(i%2===0?0:(i===1?1:-1)*(w/2),0,
      i%2===1?0:(i===0?1:-1)*(d/2));
    const span=i%2===0?w:d;
    const edge=frame(fx,fz,rot);
    placeBox(batch,'palace',edge,rot,0,top+.62,.04,span+.35,.99,.35);
    placeBox(batch,'trim',edge,rot,0,top+1.13,.04,span+.46,.17,.49);
    if (i!==((seed+1)%4) && (rich || i%2===seed%2)) {
      facade(batch,fx,fz,rot,ground,span,levels,pitch,rich,seed+i);
      if (rich && (i===0 || i===1)) {
        for (let j=1;j<span/1.57;j++) placeBox(batch,'palace',edge,rot,-span/2+j*1.57,top+1.26,.03,.668,.28,.40);
      }
    } else if (rich) {
      placeBox(batch,'palace',edge,rot,0,(ground+top)/2,-.14,span,top-ground,.30);
    }
  }
  if (seed%3!==1) {
    const w2=w*(.30+.065*(seed%4)), d2=d*.58;
    const u=w*.21*(seed%2?1:-1);
    box('palace',u,top+1.32,0,w2,2.51,d2);
    box('trim',u,top+2.59,0,w2+.56,.26,d2+.56);
    box('tile',u,top+2.75,0,w2+.13,.18,d2+.13);
  }
}

function palace(batch: Masonry) {
  // North palace terraces, paired courts in the centre, and lower ancillary ranges by the gun terrace.
  const ranges = [
    [56,-135,114,22,17,3,.21,1], [42,-128,115,22,16,4,.32,1],
    [21,-117,118,26,13,4,.50,1], [33,-110,116,19,15,3,.45,1],
    [55,-110,115,18,21,4,.19,1], [60,-91,113,17,17,3,.05,1],
    [41,-94,114,22,10,3,.23,1], [21,-92,115,20,13,4,.31,1],
    [8,-82,116,17,15,4,.27,1], [9,-66,115,19,14,3,.30,1],
    [44,-76,113,17,21,4,.08,1], [23,-63,114,25,12,4,.12,1],
    [5,-52,114,20,15,3,.23,1], [-13,-42,114,12,18,3,.27,1],
    [-15,-29,113,12,13,2,.26,1], [43,-35,111,14,32,4,.02,1],
    [-5,1,112,47,11,2,-.08,0], [-24,7,112,16,16,2,.31,0],
    [-35,22,110,15,15,2,.44,0], [-11,35,108,36,15,2,.42,0],
    [19,37,108,17,24,2,.32,0], [-34,54,107,57,14,1,.60,0],
    [-62,74,105,17,14,1,.73,0], [-91,101,102,14,12,1,.50,0],
  ];
  for (const [i,[x,z,y,w,d,levels,a,rich]] of ranges.entries()) {
    range(batch,x,z,y,w,d,levels,a,Boolean(rich),i+1);
  }
  // Short joins on the already occupied side of each court link neighboring wings.
  batch.box('palace',31,119.8,-118,9,8.1,6,.35);
  batch.box('palace',37,118.6,-70,8.6,7.3,5.2,.05);
  batch.box('palace',16,117.7,-59,7.3,7.1,5.8,.26);
  batch.box('pavement',11,112.05,-26,53,1.65,48,.02);
  batch.box('pavement',34,112.25,-43,13,.62,24,.06);
  batch.box('trim',15,112.45,-43,28,.47,1.9,.07);
  batch.box('trim',15,112.22,-41.7,28,.26,1.4,.07);
  batch.box('pavement',34,114.1,-101,31,.95,19,.23);
  batch.box('pavement',36,112.9,-78,24,.95,23,.19);
  // Chamunda temple precinct: a modest terminal mass beneath the south ramparts.
  range(batch,-206,151,102,12,8,1,.07,false,4);
  batch.drum('pale',-206,151,105.8,112,1.1,2.3,12);
  batch.drum('carving',-206,151,111.9,113,.26,2.0,10);
  range(batch,-120,-50,58,25,18,1,.27,false,9);
  batch.box('pavement',-160,52,-67,58,.9,6,.27);
}

export function buildFort(materials: Materials, own: <T extends Resource>(item: T) => T) {
  // The batched wall facets can be inspected from either side of the crest.
  for (const key of ['defense','palace','trim','pavement','recess','pale','carving','tile'] as const) {
    materials[key].side=DoubleSide;
  }
  const group = new Group();
  const defenses = new Masonry();
  wall(defenses,crest,33,true,true);
  wall(defenses,garden,15,true,false);
  const batteries: [number,number,number,number,number,boolean?][] = [
    [70,-161,114,7.8,78,false], [79,-126,114,5.1,75], [77,-114,114,4.3,75],
    [77,-101,114,5.3,73], [76,-84,113.5,4.8,75], [74,-59,113,3.75,76,false],
    [68,-25,112,3.8,74,false], [54,14,110,5.7,71], [44,42,108,3.9,72,false],
    [19,79,106,5.2,72], [-31,111,102,4.9,70,false], [-70,137,101,3.8,66],
    [-121,162,104,4.9,67], [-154,162,105,4.7,70], [-204,157,104,7.1,67],
    [-190,130,103,3.4,70,false], [-154,112,103,4.8,67], [-126,89,106,3.4,72],
    [-87,63,109,5.1,70], [-55,30,112,4.8,73], [-39,1,114,4.4,78],
    [-27,-36,116,3.6,82,false], [-18,-72,118,4.7,79], [-3,-99,120,5.1,81],
    [16,-123,121,5.2,79], [39,-147,119,7.6,80,false],
    [-175,-139,62,6.2,40], [-205,-97,58,5.1,36], [-253,-61,53,9.6,28],
    [-219,-33,48,4.5,29], [-180,4,48,3.7,30],
  ];
  for (const b of batteries) bastion(defenses,...b);

  // Lower, unfinished eastern gun terrace below the high palace bastions.
  const lowerBattery: Level[] = [[75,-121,72],[100,-121,69],[112,-107,67],[112,-80,64],[87,-77,66]];
  wall(defenses,lowerBattery,23,false,false);
  bastion(defenses,100,-121,69,5.1,43);
  bastion(defenses,112,-107,67,5.2,40);
  bastion(defenses,112,-81,64,5.4,37);
  defenses.box('defense',96,61,-98,25,10,39,.10);
  defenses.box('pavement',96,66.05,-98,24.9,.20,39,.10);
  group.add(...defenses.finish(materials,own));

  const approaches = new Masonry();
  ramp(approaches,lowerApproach,7.8);
  ramp(approaches,gardenApproach,5.9);
  for (const item of gates) {
    const [x,z,y]=lowerApproach[item.index];
    const a=lowerApproach[item.index-1], b=lowerApproach[item.index+1];
    const angle=Math.atan2(b[0]-a[0],b[1]-a[1]);
    const jai=item.name==='Jai Pol';
    gate(approaches,x,z,y,angle,jai?4.70:item.width,item.height,jai?6.25:item.depth,item.color,jai);
  }
  // Jai Pol is framed by the retaining wings and lower arcaded blocks of the arrival court.
  wall(approaches,[[121,-195,86],[102,-196,86],[86,-195,87],[75,-196,88]],6,false,false);
  wall(approaches,[[75,-187,91],[87,-185,91],[106,-185,89],[121,-184,88]],7,false,false);
  range(approaches,94,-198,84,21.5,5,1,.05,false,6);
  range(approaches,85,-182.7,85,14,4.4,1,.03,false,9);
  gate(approaches,-235,97,29.2,2.41,3.8,7,4.2,'defense');
  bastion(approaches,-242,95,34,4.8,16);
  bastion(approaches,-234,101,34,4.5,18);
  gate(approaches,55,-78,114.8,1.60,3.4,6.8,3.9,'trim');
  group.add(...approaches.finish(materials,own));

  const precinct = new Masonry();
  palace(precinct);
  group.add(...precinct.finish(materials,own));
  return group;
}
