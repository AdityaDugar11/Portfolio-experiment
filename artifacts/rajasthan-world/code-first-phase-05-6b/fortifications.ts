import { Group } from 'three';
import { Batch, portal, type Vertex } from './geometry';
import type { Materials, Surface } from './materials';
import { approach, courtWall, eastWall, gateFloor, hanuman, documentedHeight, height, kartar, noise, perimeter, ram, templeWalk, vijay, westWall, type Point } from './site';

type Sample={x:number;z:number;nx:number;nz:number;y:number;base:number;distance:number};
const point=(p:Sample,d:number,y:number):Vertex=>[p.x+p.nx*d,y,p.z+p.nz*d];

function centerline(points:Point[], interval:number){
  const samples:Point[]=[points[0]];
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[X,Z]=points[i];
    const n=Math.ceil(Math.hypot(X-x,Z-z)/interval);
    for(let j=1;j<=n;j++)samples.push([x+(X-x)*j/n,z+(Z-z)*j/n]);
  }
  return samples;
}

function section(points:Point[],offset:number,interval:number,half:number,level?:number,surface=height,batter=1.10):Sample[]{
  const line=centerline(points,interval);
  let distance=0;
  return line.map(([x,z],i)=>{
    const [ax,az]=line[Math.max(0,i-1)], [bx,bz]=line[Math.min(i+1,line.length-1)];
    const len=Math.hypot(bx-ax,bz-az), nx=-(bz-az)/len,nz=(bx-ax)/len;
    if(i)distance+=Math.hypot(x-ax,z-az);
    if(!Number.isFinite(nx))throw new Error('Degenerate wall sample');
    const across=[surface(x,z),surface(x+nx*(half+batter),z+nz*(half+batter)),surface(x-nx*(half+batter),z-nz*(half+batter))];
    const ground=Math.max(...across);
    const fade=Math.max(0,1-Math.min(distance,Math.hypot(x-line.at(-1)![0],z-line.at(-1)![1]))/12);
    const y=level===undefined?ground+offset:(ground+offset)*(1-fade)+level*fade;
    return {x,z,nx,nz,distance,y,base:Math.min(...across,y)-2.2};
  });
}

function strip(batch:Batch, surface:Surface, top:Surface, line:Sample[], half:number, batter:number){
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i];
    batch.quad(surface,[point(a,half+batter,a.base),point(b,half+batter,b.base),point(b,half,b.y),point(a,half,a.y)],a.distance,b.distance);
    batch.quad(surface,[point(b,-half-batter,b.base),point(a,-half-batter,a.base),point(a,-half,a.y),point(b,-half,b.y)],-b.distance,-a.distance);
    batch.quad(top,[point(a,half,a.y),point(b,half,b.y),point(b,-half,b.y),point(a,-half,a.y)],0,0,true);
  }
  const a=line[0],b=line.at(-1)!;
  batch.quad(surface,[point(a,-half-batter,a.base),point(a,half+batter,a.base),point(a,half,a.y),point(a,-half,a.y)],0,half*2);
  batch.quad(surface,[point(b,half+batter,b.base),point(b,-half-batter,b.base),point(b,-half,b.y),point(b,half,b.y)],0,half*2);
}

export function merlon(batch:Batch,x:number,y:number,z:number,angle:number,width=.91, tall=1){
  const depth=.55, shoulder=tall*.66;
  batch.box('dressed',x,y+shoulder/2,z,width,shoulder,depth,angle);
  const pointAt=(u:number,h:number,v:number):Vertex=>[x+Math.cos(angle)*u+Math.sin(angle)*v,y+h,z-Math.sin(angle)*u+Math.cos(angle)*v];
  const roof:Vertex[]=[pointAt(-width/2,shoulder,depth/2),pointAt(width/2,shoulder,depth/2),pointAt(width*.28,tall*.91,depth/2),
    pointAt(0,tall,depth/2),pointAt(-width*.28,tall*.91,depth/2)];
  const rear=roof.map((_,i)=>pointAt([-.5,.5,.28,0,-.28][i]*width,[shoulder,shoulder,tall*.91,tall,tall*.91][i],-depth/2));
  for(let i=1;i<4;i++){
    batch.quad('dressed',[roof[0],roof[i],roof[i+1],roof[i+1]],0,width);
    batch.quad('dressed',[rear[0],rear[i+1],rear[i],rear[i]],0,width);
  }
  for(let i=1;i<5;i++){
    const j=(i+1)%5;
    batch.quad('dressed',[roof[j],roof[i],rear[i],rear[j]],0,width);
  }
}

function parapet(batch:Batch, line:Sample[], half:number, detailed:boolean, side=1){
  const parapetLine=line.map(p=>({...p,x:p.x+p.nx*(half-.24)*side,z:p.z+p.nz*(half-.24)*side,base:p.y-.12,y:p.y+.48}));
  strip(batch,'dressed','trim',parapetLine,.28,0);
  let next=.6;
  const pitch=detailed?1.57:4;
  for(let i=1;i<parapetLine.length;i++){
    const a=parapetLine[i-1],b=parapetLine[i];
    while(next<b.distance){
      const t=(next-a.distance)/(b.distance-a.distance);
      const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t;
      const angle=-Math.atan2(b.z-a.z,b.x-a.x);
      if(detailed)merlon(batch,x,y,z,angle,1.02+.16*noise(Math.floor(next),98),.74+.23*noise(Math.floor(next),22));
      else batch.box('dressed',x,y+.25,z,2.7,.54,.58,angle);
      next+=pitch;
    }
  }
}
function foot(x:number,z:number,radius:number,surface:(x:number,z:number)=>number){
  let y=surface(x,z);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    y=Math.min(y,surface(x+Math.cos(a)*radius,z+Math.sin(a)*radius));
  }
  return y-2.6;
}
export function bastion(batch:Batch,x:number,z:number,top:number,radius:number,detail=true,surface=height){
  const bottom=Math.min(top-3,foot(x,z,radius*1.27,surface));
  batch.cylinder('rubble',x,z,bottom,top-.65,radius*1.27,radius,detail?34:12);
  batch.cylinder('dressed',x,z,top-.72,top,radius*1.01,radius*1.02,detail?34:12);
  const count=Math.max(9,Math.floor(radius*2*Math.PI/(detail?1.45:3.4)));
  for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count,X=x+Math.sin(a)*(radius-.29),Z=z+Math.cos(a)*(radius-.29);
    if(detail)merlon(batch,X,top,Z,a,.96,.9);
    else batch.box('dressed',X,top+.26,Z,1.8,.55,.65,a);
  }
}

export function fortifications(materials:Materials,surface:(x:number,z:number)=>number){
  const main=new Batch(), ornament=new Batch(), distant=new Batch();
  const metrics:Record<string,{length:number;samples:number;lowestFootingMargin:number}>={};
  const runs=[
    {name:'Ram Pol west',points:westWall,width:2.15,raise:5.9,sign:1,level:gateFloor+8},
    {name:'Ram Pol to Vijay Pol',points:eastWall,width:2.15,raise:5.6,sign:1,level:undefined},
    {name:'Kartar Garh',points:kartar,width:1.9,raise:5.5,sign:-1,level:undefined},
    {name:'Terrace return',points:courtWall,width:1.85,raise:3.5,sign:1,level:undefined},
    {name:'Extended F1',points:perimeter,width:1.85,raise:4.2,sign:1,level:undefined},
  ];
  for(const [index,r] of runs.entries()){
    const far=index===4, batch=far?distant:main, decorated=far?distant:ornament;
    const line=section(r.points,r.raise,far?12:2.8,r.width,r.level,surface,far?.75:2.2);
    if(index===1)line[0].y=gateFloor+8;
    strip(batch,'rubble','paving',line,r.width,far?.75:2.2);
    parapet(decorated,line,r.width,!far,r.sign);
    parapet(decorated,line,r.width,!far,-r.sign);
    let last=-30;
    for(const [i,p] of line.entries()){
      if(i===0||i===line.length-1||p.distance-last<(far?91:22)+noise(i,index)*18)continue;
      const x=p.x+p.nx*r.sign*1.45,z=p.z+p.nz*r.sign*1.45;
      if(Math.hypot(x-ram[0],z-ram[1])<28 || Math.hypot(x-250,z-176)<16 || Math.hypot(x-319,z-137)<22)continue;
      bastion(batch,x,z,p.y,far?3.4:4.5+noise(i,43)*1.75,!far,surface);
      last=p.distance;
    }
    metrics[r.name]={length:line.at(-1)!.distance,samples:line.length,lowestFootingMargin:Math.min(...line.map(p=>
      Math.min(surface(p.x+p.nx*(r.width+(far?.75:2.2)),p.z+p.nz*(r.width+(far?.75:2.2))),
      surface(p.x-p.nx*(r.width+(far?.75:2.2)),p.z-p.nz*(r.width+(far?.75:2.2))))-p.base))};
  }
  return {objects:[main.finish(materials,'Detailed defensive structure'),ornament.finish(materials,'Detailed kanguras'),
    distant.finish(materials,'Simplified distant F1 wall',false)],metrics};
}

function gate(materials:Materials,name:string,position:Point,base:number,w:number,h:number,depth:number,opening:number,primary=false,
  angle=0){
  const b=new Batch();
  portal(b,'dressed',opening,h*.41,h*.68,w,h,depth);
  for(const sign of [-1,1]){
    b.box('trim',0,h*.75,sign*(depth/2+.26),w*.91,.44,.56);
    b.box('trim',0,h-.18,sign*(depth/2+.36),w+.55,.46,.75);
    for(let i=0;i<Math.floor(w/1.25);i++){
      const x=(i-(Math.floor(w/1.25)-1)/2)*1.25;
      merlon(b,x,h,sign*(depth/2+.05),0,1.0,primary?.99:.71);
      if(primary)b.box('dressed',x,h-.59,sign*(depth/2+.13),.45,.48,.54);
    }
  }
  for(const sign of [-1,1]){
    const X=sign*(opening/2+(w-opening)/4);
    b.box('rubble',X,-3,0,(w-opening)/2,6,depth);
    if(primary){
      b.box('interior',sign*w*.33,h*.45,depth/2+.014,.21,.71,.06);
      b.box('dressed',sign*(w/2+1.25),h*.44,-1.1,2.7,h,depth+2.2);
    }
  }
  const structure=b.finish(materials,name);
  structure.position.set(position[0],base,position[1]);
  structure.rotation.y=angle;
  if(primary){
    const leafWidth=opening/2-.05;
    for(const side of [-1,1]){
      const leaf=new Batch();
      for(let i=0;i<8;i++){
        const u=(i+.5)/8,worldX=side*(opening/2-u*leafWidth);
        const top=h*.41+(h*.68-h*.41)*Math.sqrt(1-(worldX/(opening/2))**2)*(1-.19*Math.abs(worldX/(opening/2)));
        leaf.box('timber',side*(-u*leafWidth),(top-.11)/2,0,leafWidth/8-.013,top-.11,.21);
        for(let j=1;j<4;j++)leaf.cylinder('iron',side*(-u*leafWidth),.142,j*.7,j*.7+.09,.053,.053,8);
      }
      for(const y of [.63,1.39,2.13])leaf.box('iron',-side*leafWidth/2,y,.135,leafWidth*.92,.08,.053);
      const mesh=leaf.finish(materials,side<0?'Ram Pol west door leaf':'Ram Pol east door leaf');
      mesh.position.set(side*opening/2,.05,-depth*.17);
      structure.add(mesh);
    }
  }
  return structure;
}

export function entrances(materials:Materials){
  const b=new Batch(),roads=new Batch(), lowerRoad=new Batch(),ramBastions=new Batch();
  for(const side of [-1,1])bastion(ramBastions,ram[0]+side*12.7,ram[1]+1.7,gateFloor+8.3,6.25);
  bastion(b,hanuman[0]-8,hanuman[1],81.4,3.4);
  bastion(b,hanuman[0]+8,hanuman[1],81.4,3.4);
  const carve=(x:number,z:number)=>{
    const gate=Math.max(0,1-Math.hypot(x-ram[0],z-ram[1])/14);
    const approach=Math.max(0,1-Math.hypot(x-hanuman[0],z-hanuman[1])/12);
    const y=height(x,z)+.30;
    return y+(gateFloor+.05-y)*gate+(76.05-y)*approach;
  };
  for(const [i,path] of [approach,templeWalk].entries()){
    const line=section(path,.32,i===0?1.1:2.7,i===0?2.6:3.3).map(p=>({...p,y:carve(p.x,p.z)}));
    if(i===0){
      const split=line.reduce((best,p,i)=>Math.hypot(p.x-ram[0],p.z-ram[1])<Math.hypot(line[best].x-ram[0],line[best].z-ram[1])?i:best,0);
      const lower=line.slice(0,split+1).map(p=>({...p,y:Math.max(p.y,documentedHeight(p.x,p.z)+.32)}));
      strip(lowerRoad,'rubble','paving',lower,2.7,.05);
      strip(roads,'rubble','paving',line.slice(split),2.7,.05);
    }else strip(roads,'rubble','paving',line,3.35,.05);
    if(i===0){
      const lower=line.filter(p=>p.z>195 && p.z<300).map(p=>({...p,y:Math.max(p.y,documentedHeight(p.x,p.z)+.32)}));
      for(const side of [-1,1]){
        const coping=lower.map(p=>({...p,x:p.x+p.nx*2.55*side,z:p.z+p.nz*2.55*side,base:p.y-.32,y:p.y+.48}));
        if(coping.length>1)strip(lowerRoad,'dressed','trim',coping,.28,.02);
      }
      for(const p of lower){
        if(Math.floor(p.distance*1.15)%2===0){
          lowerRoad.box('paving',p.x,p.y+.04,p.z,5.33,.2,.22,-Math.atan2(p.nx,p.nz));
        }
      }
    }
  }
  const upper=[
    {name:'Bhairon Pol',point:[88,122],angle:.5},
    {name:'Nimboo Pol',point:[73,91],angle:1.0},
    {name:'Chaugan Pol',point:[48,68],angle:-.6},
    {name:'Pagda Pol',point:[66,46],angle:.65},
    {name:'Ganesh Pol',point:[55,28],angle:-.8},
  ] as const;
  const g=new Group();
  g.name='Gateway sequence and stone approaches';
  const documented=new Group();
  documented.name='Ram Pol | documented low gateway';
  documented.add(lowerRoad.finish(materials,'Documented winding approach'),ramBastions.finish(materials,'Documented Ram Pol bastions'),
    gate(materials,'Ram Pol | documented low gateway',ram,gateFloor,17.2,9.8,7,4.25,true));
  g.add(documented,b.finish(materials,'Entrance bastions'),roads.finish(materials,'Paving and approach retainers'),
    gate(materials,'Hanuman Pol',hanuman,76,12,6.2,4.5,3.3,false,-.24),
    gate(materials,'Vijay Pol',vijay,75,13.7,7.5,5,3.3,false,-.5));
  for(const p of upper){
    const y=height(p.point[0],p.point[1]);
    g.add(gate(materials,p.name,p.point,y,8.5,5.3,3.4,2.7,false,p.angle));
  }
  return {g, documented};
}
