import * as T from 'three';
import site from '../code-first-phase-05-8d/site.json';

// Follow the two rails of each vertical sheet in plan. The only texture seam is
// at the end cap. Height stays on the common site datum, including at the drums.
export function courses(g:T.BufferGeometry,period:number){
  const p=g.getAttribute('position'),uv=g.getAttribute('uv');
  const key=(i:number)=>p.getX(i)+','+p.getZ(i);
  const links=new Map<string,{to:string,len:number}>(),faces:number[]=[];
  for(let i=0;i<p.count;i+=3){
    const a=new T.Vector3().fromBufferAttribute(p,i),b=new T.Vector3().fromBufferAttribute(p,i+1),c=new T.Vector3().fromBufferAttribute(p,i+2);
    const normal=b.sub(a).cross(c.sub(a));
    if(Math.abs(normal.y)>1e-5||normal.lengthSq()<1e-10)continue;
    const j=key(i+1)===key(i)?i+2:i+1;
    const dx=p.getX(j)-a.x,dz=p.getZ(j)-a.z;
    const forward=dx*normal.z-dz*normal.x>0;
    links.set(key(forward?i:j),{to:key(forward?j:i),len:Math.hypot(dx,dz)});
    faces.push(i);
  }
  const start=links.keys().next().value!;
  let v=start,total=0;
  const along=new Map<string,number>();
  while(links.has(v)&&!along.has(v)){
    const edge=links.get(v)!;
    along.set(v,total);total+=edge.len;v=edge.to;
  }
  if(!links.size||along.size!==links.size||v!==start)throw Error('Open texture rail');
  for(const i of faces){
    const end=[i,i+1,i+2].some(j=>along.get(key(j))!>total*.5);
    for(let j=i;j<i+3;j++)uv.setXY(j,((end&&key(j)===start)?total:along.get(key(j))!)/period,p.getY(j)/period);
  }
  return {faces:faces.length,perimeter:total};
}

// Sample finished paving and the local terrain, including both edges of a
// pedestrian envelope. Keep the individual source meshes for identifying hits.
export function approaches(source:T.Group,hills:T.Mesh){
  const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0);
  const solids:T.Mesh[]=[];
  source.traverse(o=>{if(o instanceof T.Mesh)solids.push(o);});
  const boxes=solids.map(o=>new T.Box3().setFromObject(o));
  return Object.fromEntries((['suraj','chand'] as const).map(gate=>{
    const path=site.routes[gate].points;
    let count=0,missing=0,terrain=0,maxRise=0,highest=0;
    const hits=new Map<string,number>();
    for(let i=1;i<path.length;i++){
      const [x,n,h]=path[i-1],[xx,nn,hh]=path[i],dx=xx-x,dn=nn-n,d=Math.hypot(dx,dn),steps=Math.ceil(d/.35);
      const bounds=new T.Box3().setFromPoints([new T.Vector3(x,h,-n),new T.Vector3(xx,hh,-nn)]).expandByScalar(4);
      const local=solids.filter((o,k)=>bounds.intersectsBox(boxes[k]));
      const floor=local.filter(o=>o.name===gate+'_route'||o.name==='jaleb_court_paving');
      for(const offset of [-.85,0,.85]){
        let prev:number|undefined;
        for(let j=0;j<steps;j++){
          const t=(j+.5)/steps;
          const a=new T.Vector3(x+dx*t-dn/d*offset,h+(hh-h)*t+1.6,-n-dn*t-dx/d*offset);
          const ray=new T.Raycaster(a,down,0,4);
          const bed=ray.intersectObjects(floor,false)[0];
          count++;
          if(!bed){missing++;continue;}
          const z=bed.point.y;
          if(prev!==undefined)maxRise=Math.max(maxRise,Math.abs(prev-z));
          prev=z;
          // Same diagonal as the 2.5 m DEM mesh, including the revised littoral.
          const u=(a.x+360)/2.5,v=(570-a.z)/2.5,j0=Math.floor(v),i0=Math.floor(u);
          const k=j0*329+i0,p=hills.geometry.getAttribute('position'),s=u-i0,r=v-j0;
          const height=s+r<=1?p.getY(k)*(1-s-r)+p.getY(k+1)*s+p.getY(k+329)*r:
            p.getY(k+330)*(s+r-1)+p.getY(k+329)*(1-s)+p.getY(k+1)*(1-r);
          if(height>z+.02)terrain++;
          const probe=new T.Raycaster(bed.point.clone().addScaledVector(up,.035),up,0,2.065);
          for(const hit of probe.intersectObjects(local,false)){
            hits.set(hit.object.name,(hits.get(hit.object.name)??0)+1);highest=Math.max(highest,hit.distance);
          }
        }
      }
    }
    return [gate,{count,missing,terrain,maxRise,highest,hits:Object.fromEntries(hits)}];
  }));
}
