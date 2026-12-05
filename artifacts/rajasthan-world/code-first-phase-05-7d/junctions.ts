import * as T from 'three';
import { Batch, type Vertex } from '../code-first-phase-05-6b/geometry';
import { merlon } from '../code-first-phase-05-6b/fortifications';
import { forward, type Point } from '../code-first-phase-05-6b/site';
import type { Materials } from '../code-first-phase-05-6c/materials';

type Own=<Item extends {dispose():void}>(value:Item)=>Item;
type Ground={origin:T.Vector3;sample:(x:number,z:number)=>number|undefined};
type Station={x:number;z:number;y:number};
type Details={name:string;start:number[];end:number[];contact:[string,string];samples:number;footingMin:number;heights:number[][];minimumClearance:number};
type Span={name:string;path:Point[];entry:number;exit:number;half:number;stairs?:boolean;
  entryGroup:string;exitGroup:string};

export function repairJunctions(fort:T.Group,materials:Materials,ground:Ground,scale:number,regional:boolean,own:Own){
  const repairs=new T.Group();
  repairs.name='05.7D repaired gate junctions';
  const metrics:Details[]=[];
  const datum=regional?103:0;
  const unit=regional?scale:1;
  const world=(x:number,y:number,z:number)=>new T.Vector3(x*scale,(y-datum)*scale,z*scale).add(ground.origin);
  const groundHeight=(x:number,z:number)=>{
    const p=world(x,0,z), y=ground.sample(p.x,p.z);
    if(y===undefined)throw new Error('Missing roof sample at Kumbhalgarh junction');
    return (y-ground.origin.y)/scale+datum;
  };
  const ray=new T.Raycaster();
  fort.updateMatrixWorld(true);
  function deckAt([x,z]:Point,approximate:number,names:string){
    const origin=world(x,200,z);
    ray.set(origin,new T.Vector3(0,-1,0));
    const target=fort.children.filter(group=>group.name.includes(names));
    const hits=ray.intersectObjects(target,true).filter(hit=>{
      const item=hit.object as T.Mesh;
      return ['paving','dressed','trim','rubble'].includes(item.name)&&hit.face!.normal.y>.4;
    });
    const heights=hits.map(hit=>(hit.point.y-ground.origin.y)/scale+datum)
      .sort((a,b)=>Math.abs(a-approximate)-Math.abs(b-approximate));
    return {value:heights.find(y=>Math.abs(y-approximate)<4)??approximate,heights};
  }
  function connect(span:Span){
    const [begin,end]=[span.path[0],span.path.at(-1)!];
    const aContact=deckAt(begin,span.entry,span.entryGroup), bContact=deckAt(end,span.exit,span.exitGroup);
    const first=aContact.value,last=bContact.value;
    const samples:Point[]=[begin];
    for(let i=1;i<span.path.length;i++){
      const a=span.path[i-1],b=span.path[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(span.stairs?.61:1.30));
      for(let j=1;j<=n;j++)samples.push([T.MathUtils.lerp(a[0],b[0],j/n),T.MathUtils.lerp(a[1],b[1],j/n)]);
    }
    const batch=new Batch();
    let min=Infinity,clearance=Infinity;
    let previousStep=first;
    const section=samples.map(([x,z],i)=>{
      const ratio=i/(samples.length-1),link=T.MathUtils.smoothstep(ratio,0,.13)*(1-T.MathUtils.smoothstep(ratio,.87,1));
      const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)];
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      const native=(offset:number,h:number):Station=>({x:x-dz/len*offset,z:z+dx/len*offset,y:h});
      const grade=T.MathUtils.lerp(first,last,ratio);
      const deckGround=Math.max(...[-span.half,0,span.half].map(offset=>{
        const p=native(offset,0);
        return groundHeight(p.x,p.z);
      }));
      const y=span.stairs&&i<samples.length-1?Math.max(grade,deckGround+.24,previousStep):grade;
      previousStep=y;
      clearance=Math.min(clearance,y-groundHeight(x,z));
      const left=native(span.half+.16,y),right=native(-span.half-.16,y);
      for(const p of [left,right]){
        const seat=groundHeight(p.x,p.z);
        p.y=Math.min(seat-.48,y-1.28);
        min=Math.min(min,seat-p.y);
      }
      return {baseL:left,baseR:right,l:native(span.half,y),r:native(-span.half,y),
        crenels:link>.96,angle:-Math.atan2(dz,dx)};
    });
    let distance=0;
    const vertex=({x,z,y}:Station):Vertex=>[x*unit,(y-datum)*unit,z*unit];
    const withY=(p:Station,y:number)=>vertex({...p,y});
    for(let i=1;i<section.length;i++){
      const a=section[i-1],b=section[i];
      const start=distance;
      distance+=Math.hypot(a.l.x-b.l.x,a.l.z-b.l.z);
      const deck=span.stairs?a.l.y:b.l.y;
      const al=vertex(a.l),ar=vertex(a.r),bl=withY(b.l,deck),br=withY(b.r,deck);
      batch.quad('rubble',[vertex(a.baseL),vertex(b.baseL),bl,al],start,distance);
      batch.quad('rubble',[vertex(b.baseR),vertex(a.baseR),ar,br],-distance,-start);
      batch.quad('paving',[al,bl,br,ar],start,distance,true);
      if(span.stairs)batch.quad('dressed',[bl,vertex(b.l),vertex(b.r),br],start,distance);
      if(!span.stairs&&i>1&&i<section.length-1){
        const gap=Math.hypot(a.l.x-b.l.x,a.l.z-b.l.z);
        const cap = new Batch();
        for(const [one,two] of [[a.l,b.l],[a.r,b.r]]){
          const slope=(two.y-one.y)/gap;
          const x=(one.x+two.x)/2,y=(one.y+two.y)/2,z=(one.z+two.z)/2;
          const crest = new T.BoxGeometry(Math.hypot(gap,two.y-one.y)*unit,.31*unit,.37*unit)
            .rotateZ(Math.atan(slope)).rotateY(b.angle).translate(x*unit,(y+.14-datum)*unit,z*unit);
          cap.add('trim',crest);
        }
        batch.place(cap,0,0,0);
      }
      if(!span.stairs&&b.crenels&&i%2===0)for(const p of [b.l,b.r]){
        const part=new Batch();
        merlon(part,0,0,0,b.angle,1,.85);
        if(regional){
          const geometry=part.finish(materials,'Coping block');
          geometry.traverse(item=>{
            if(item instanceof T.Mesh)batch.add(item.name as 'dressed',item.geometry.scale(unit,unit,unit).translate(...vertex(p)));
          });
        }else batch.place(part,p.x,p.y,p.z);
      }
    }
    const a=section[0],b=section.at(-1)!;
    batch.quad('rubble',[vertex(a.baseR),vertex(a.baseL),vertex(a.l),vertex(a.r)]);
    batch.quad('rubble',[vertex(b.baseL),vertex(b.baseR),vertex(b.r),vertex(b.l)]);
    const geometry=batch.finish(materials,span.name);
    geometry.traverse(item=>{
      if(item instanceof T.Mesh){
        if(regional){
          const uv=item.geometry.getAttribute('uv');
          const pos=item.geometry.getAttribute('position');
          // Batch quad sides already use native U distances. Restore the native vertical and paving basis.
          for(let i=0;i<uv.count;i++){
            if(item.name==='paving')uv.setXY(i,pos.getX(i)/unit/6,pos.getZ(i)/unit/6);
            else uv.setY(i,pos.getY(i)/unit/6);
          }
        }
        own(item.geometry);
      }
    });
    repairs.add(geometry);
    metrics.push({name:span.name,start:[...begin,a.l.y],end:[...end,b.l.y],contact:[span.entryGroup,span.exitGroup],
      samples:section.length,footingMin:min,minimumClearance:clearance,heights:[aContact.heights,bContact.heights]});
  }

  connect({name:'Rear gate stair and landing',path:[forward(0,-6.0),forward(-.6,-11),forward(-2,-20.6)],
    entry:84.98,exit:94.97,half:2.72,stairs:true,entryGroup:'Cinematic entrance',exitGroup:'Interpretive stepped'});
  connect({name:'West curtain to gate bastion',path:[[139.8,187.7],forward(-16.6,-6.1),forward(-21.5,-.8)],
    entry:93,exit:91.7,half:1.58,entryGroup:'Detailed defensive',exitGroup:'Cinematic entrance'});
  connect({name:'East terrace wall return',path:[[210.1,173.9],[211,180.2],[207.6,189.3],regional?[201.2,196.9]:[193.5,200]],
    entry:84.15,exit:regional?69.7:65,half:1.30,entryGroup:'Detailed defensive',exitGroup:regional?'Seated east connector':'Detailed defensive'});
  fort.add(repairs);
  repairs.updateWorldMatrix(true,true);
  return {repairs,metrics};
}
