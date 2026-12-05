import { Box3, Group, InstancedMesh, Mesh, type Object3D } from 'three';

/** Close each wrapped side at the nearest whole scan repetition. */
export function closeBastionSeams(root:Object3D){
  let groups=0, endpoints=0, largestScaleChange=0, largestSeamError=0;
  root.traverse(object=>{
    if(!(object instanceof Mesh)||object.name!=='rubble')return;
    const {position,uv}=object.geometry.attributes, index=object.geometry.index;
    const map=object.material.map;
    if(!map||!index||!position||!uv)return;
    const scale=map.repeat.x;
    const parent=Int32Array.from({length:position.count},(_,i)=>i);
    function component(i:number){
      while(parent[i]!==i){
        parent[i]=parent[parent[i]];
        i=parent[i];
      }
      return i;
    }
    for(let i=0;i<index.count;i+=3){
      const a=component(index.getX(i));
      parent[component(index.getX(i+1))]=a;
      parent[component(index.getX(i+2))]=a;
    }
    const seen=new Map<string,number>();
    const rings=new Map<number,{left:number;right:number;pairs:number[][]}>();
    const keyPart=(value:number)=>Math.round(value*1000);
    for(let i=0;i<position.count;i++){
      const id=component(i);
      const key=[id,keyPart(position.getX(i)),keyPart(position.getY(i)),keyPart(position.getZ(i)),keyPart(uv.getY(i))].join('/');
      const other=seen.get(key);
      if(other===undefined){seen.set(key,i);continue;}
      const u0=uv.getX(i),u1=uv.getX(other);
      if(Math.abs(u0-u1)*scale<2)continue;
      const left=Math.min(u0,u1),right=Math.max(u0,u1);
      const ring=rings.get(id);
      if(ring&&Math.abs(ring.left-left)<.001&&Math.abs(ring.right-right)<.001)ring.pairs.push([i,other]);
      else if(!ring)rings.set(id,{left,right,pairs:[[i,other]]});
    }
    const valid=[...rings].filter(([,ring])=>ring.pairs.length>=2);
    const remap=new Map(valid.map(([id,r])=>{
      const turns=(r.right-r.left)*scale;
      const correction=Math.round(turns)/turns;
      largestScaleChange=Math.max(largestScaleChange,Math.abs(correction-1));
      groups++;
      return [id,{...r,correction}];
    }));
    for(let i=0;i<uv.count;i++){
      const match=remap.get(component(i));
      if(match)uv.setX(i,match.left+(uv.getX(i)-match.left)*match.correction);
    }
    for(const ring of remap.values())for(const [a,b] of ring.pairs){
      const turns=(uv.getX(a)-uv.getX(b))*scale;
      largestSeamError=Math.max(largestSeamError,Math.abs(turns-Math.round(turns)));
      endpoints++;
    }
    uv.needsUpdate=valid.length>0;
  });
  return {groups,endpoints,largestScaleChange,largestSeamError};
}

export async function structureEvidence(roots:Object3D[]){
  const encoder=new TextEncoder();
  const bytes=(array:ArrayBufferView)=>new Uint8Array(array.buffer,array.byteOffset,array.byteLength);
  const hash=async(parts:Uint8Array[])=>{
    const data=new Uint8Array(parts.reduce((sum,a)=>sum+a.byteLength,0));
    let offset=0;
    for(const a of parts){data.set(a,offset);offset+=a.byteLength;}
    const digest=await crypto.subtle.digest('SHA-256',data);
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  };
  const results=[];
  for(const [order,root] of roots.entries()){
    root.updateWorldMatrix(true,true);
    const shape:Uint8Array[]=[],uvs:Uint8Array[]=[];
    let meshes=0,vertices=0,instances=0;
    root.traverse(object=>{
      shape.push(encoder.encode(object.type+' '+object.name+'\n'),bytes(new Float64Array(object.matrixWorld.elements)));
      if(!(object instanceof Mesh))return;
      const p=object.geometry.attributes.position;
      meshes++;
      vertices+=p.count;
      shape.push(bytes(p.array));
      if(object.geometry.index)shape.push(bytes(object.geometry.index.array));
      if(object.geometry.attributes.uv)uvs.push(bytes(object.geometry.attributes.uv.array));
      if(object instanceof InstancedMesh){
        instances+=object.count;
        shape.push(bytes(object.instanceMatrix.array));
        if(object.instanceColor)shape.push(bytes(object.instanceColor.array));
      }
    });
    const bounds=new Box3().setFromObject(root);
    results.push({order,name:root.name|| (root instanceof Group?'Group':root.type),meshes,vertices,instances,
      bounds:[bounds.min.toArray(),bounds.max.toArray()],structure:await hash(shape),uv:await hash(uvs)});
  }
  return results;
}

/** The archived arch strips collapsed the depth axis into a single texture row. */
export function mapArchReveals(roots:Object3D[]){
  let mapped=0;
  for(const root of roots)root.traverse(object=>{
    if(!(object instanceof Mesh)||!['dressed','plaster'].includes(object.name))return;
    const {position:p,uv}=object.geometry.attributes,indices=object.geometry.index;
    if(!indices||!p||!uv)return;
    for(let i=0;i<indices.count;i+=6){
      const a=indices.getX(i), b=indices.getX(i+1), c=indices.getX(i+2), d=indices.getX(i+5);
      if(b!==a+1||c!==a+2||d!==a+3||indices.getX(i+3)!==a||indices.getX(i+4)!==c)continue;
      const x=p.getX(d)-p.getX(a),z=p.getZ(d)-p.getZ(a),length=Math.hypot(x,z);
      if(length<.32||Math.abs(p.getY(d)-p.getY(a))>.001||
        Math.abs(p.getX(c)-p.getX(b)-x)+Math.abs(p.getZ(c)-p.getZ(b)-z)>.001)continue;
      const aUd=uv.getX(d)-uv.getX(a),aVd=uv.getY(d)-uv.getY(a);
      if(Math.abs(aUd)+Math.abs(aVd)>.000001||
        Math.abs(uv.getX(c)-uv.getX(b))+Math.abs(uv.getY(c)-uv.getY(b))>.000001)continue;
      const start=(p.getX(a)*x+p.getZ(a)*z)/length/6;
      for(const j of [a,b])uv.setY(j,start);
      for(const j of [c,d])uv.setY(j,start+length/6);
      mapped++;
    }
    uv.needsUpdate=true;
  });
  return mapped;
}
