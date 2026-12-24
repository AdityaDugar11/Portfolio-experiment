import * as T from 'three';
import { Batch, type Vertex } from '../code-first-phase-05-6b/geometry';
import type { Materials } from '../code-first-phase-05-6c/materials';
import { chhatri } from './masonry';
import { curtains,height,sockets,wallPaths,type Pt,type SocketId } from './site';

export function fortifications(materials:Materials){
  const mesh=new Batch(), nodes=new Map<SocketId,number>();
  for(const id of Object.keys(sockets) as SocketId[]){
    const socket=sockets[id], [x,z]=socket.point,kind=socket.kind;
    const base=height(x,z);
    const deck='deck' in socket?socket.deck:base+5.30;
    nodes.set(id,deck);
    if(kind==='approach parapet'){
      mesh.box('rubble',x,(base+deck-.7)/2,z,2.66,deck-base+1.3,2.77);
      mesh.box('dressed',x,deck+.36,z,2.60,.75,2.85);
      continue;
    }
    const r=kind==='palace return'?3.5:3.82;
    const low=Math.min(deck-4,...Array.from({length:8},(_,i)=>{
      const q=i*Math.PI/4;
      return height(x+Math.cos(q)*r*1.24,z+Math.sin(q)*r*1.24)-1.22;
    }));
    mesh.cylinder('rubble',x,z,low,deck-1.23,r*1.24,r,16);
    mesh.cylinder('dressed',x,z,deck-1.26,deck,r,r*1.05,16);
    for(let j=0;j<14;j++){
      const q=j*Math.PI/7;
      mesh.box('dressed',x+Math.sin(q)*(r-.32),deck+.35,z+Math.cos(q)*(r-.32),.80,.72,.53,q);
    }
    if(kind==='roofed watchtower')chhatri(mesh,x,deck+.06,z,3.32,true);
  }

  const edges=curtains.map(({from,to},index)=>{
    const waypoints=wallPaths[index];
    const path:Pt[]=[waypoints[0]];
    for(let i=1;i<waypoints.length;i++){
      const a=waypoints[i-1],b=waypoints[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.9);
      for(let j=1;j<=n;j++)path.push([T.MathUtils.lerp(a[0],b[0],j/n),T.MathUtils.lerp(a[1],b[1],j/n)]);
    }
    const halfway=1.44;
    let footMargin=Infinity,walkwayClearance=Infinity;
    const sections=path.map(([x,z],i)=>{
      const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      const normal=[-dz/len,dx/len];
      const grade=height(x,z);
      const y1=height(x+normal[0]*halfway,z+normal[1]*halfway);
      const y2=height(x-normal[0]*halfway,z-normal[1]*halfway);
      const base1=height(x+normal[0]*2.03,z+normal[1]*2.03),base2=height(x-normal[0]*2.03,z-normal[1]*2.03);
      const atStart=T.MathUtils.smoothstep(i,0,Math.min(9,(path.length-1)*.46));
      const atEnd=T.MathUtils.smoothstep(path.length-1-i,0,Math.min(9,(path.length-1)*.46));
      const top=Math.max(grade,y1,y2)+4.87;
      const deck=T.MathUtils.lerp(T.MathUtils.lerp(top,nodes.get(from)!,1-atStart),nodes.get(to)!,1-atEnd);
      const foot=Math.min(base1,base2,grade,deck-1.40)-1.09;
      footMargin=Math.min(footMargin,base1-foot,base2-foot);
      walkwayClearance=Math.min(walkwayClearance,deck-grade,deck-y1,deck-y2);
      return {foot,deck,point:(o:number,y:number):Vertex=>[x+normal[0]*o,y,z+normal[1]*o],
        angle:-Math.atan2(dz,dx)};
    });
    let run=0;
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      const length=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
      mesh.quad('rubble',[a.point(2.03,a.foot),b.point(2.03,b.foot),b.point(halfway,b.deck),a.point(halfway,a.deck)],run,run+length);
      mesh.quad('rubble',[b.point(-2.03,b.foot),a.point(-2.03,a.foot),a.point(-halfway,a.deck),b.point(-halfway,b.deck)],-run-length,-run);
      mesh.quad('paving',[a.point(halfway,a.deck),b.point(halfway,b.deck),b.point(-halfway,b.deck),a.point(-halfway,a.deck)],0,0,true);
      for(const side of [-1,1]){
        const o=halfway*side, inner=o-side*.39;
        const next=(section:typeof a,offset:number,raise:number)=>section.point(offset,section.deck+raise);
        const outer=[next(a,o,0),next(b,o,0),next(b,o,.66),next(a,o,.66)];
        const face=[next(a,inner,0),next(b,inner,0),next(b,inner,.66),next(a,inner,.66)];
        const cap=[next(a,o,.66),next(b,o,.66),next(b,inner,.66),next(a,inner,.66)];
        mesh.quad('dressed',side===1?outer:outer.reverse(),run,run+length);
        mesh.quad('dressed',side===1?face.reverse():face,run,run+length);
        mesh.quad('trim',side===1?cap:cap.reverse(),0,0,true);
        if(i>2&&i<sections.length-2){
          const [x,y,z]=next(a,(o+inner)/2,1.00);
          mesh.box('dressed',x,y,z,.80,.68,.42,a.angle);
        }
      }
      run+=length;
    }
    return {from,to,length:run,footMargin,walkwayClearance,start:sections[0].deck,end:sections.at(-1)!.deck,
      points:[path[0],path.at(-1)!],samples:path.length};
  });
  const group=mesh.finish(materials,'Connected contour walls, palace returns and watchtowers');

  const overlay=new T.Group();
  overlay.name='Connectivity inspection';
  const material=new T.MeshBasicMaterial({color:0xffdb73,toneMapped:false,depthTest:false});
  const marker=new T.SphereGeometry(1.32,12,8);
  for(const [id,y] of nodes){
    const [x,z]=sockets[id].point;
    const mesh=new T.Mesh(marker,material);
    mesh.position.set(x,y+2.0,z);
    overlay.add(mesh);
  }
  const colors=[0xc2ff7a,0x89dced,0xffb77e];
  for(const [i,edge] of edges.entries()){
    const p=wallPaths[i].map(([x,z],j,list)=>new T.Vector3(x,(j===0?edge.start:j===list.length-1?edge.end:height(x,z)+5)+1.8,z));
    overlay.add(new T.Line(new T.BufferGeometry().setFromPoints(p),
      new T.LineBasicMaterial({color:colors[i%3],depthTest:false,toneMapped:false})));
  }
  overlay.visible=false;
  return {group,overlay,edges,nodes:[...nodes].map(([id,deck])=>({id,deck,...sockets[id]}))};
}
