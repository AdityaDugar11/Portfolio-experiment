import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, Mesh,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Materials, Surface } from './materials';

export type Vertex = readonly [number,number,number];
export class Batch {
  private parts = new Map<Surface,BufferGeometry[]>();
  add(surface:Surface, geo:BufferGeometry){
    if(!this.parts.has(surface))this.parts.set(surface,[]);
    this.parts.get(surface)!.push(geo);
  }
  quad(surface:Surface, vertices:Vertex[], from=0,to=1, horizontal=false, topUV?:number[]){
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(vertices.flatMap(p=>[...p]),3));
    const factor=6;
    geo.setAttribute('uv',new Float32BufferAttribute(topUV ?? vertices.flatMap(([x,y,z],i)=>
      horizontal?[x/factor,z/factor]:[(i===0||i===3?from:to)/factor,y/factor]),2));
    geo.setIndex([0,1,2,0,2,3]);
    geo.computeVertexNormals();
    this.add(surface,geo);
  }
  box(surface:Surface,x:number,y:number,z:number,w:number,h:number,d:number, angle=0){
    if(w<=0||h<=0||d<=0)return;
    const geo=new BoxGeometry(w,h,d), uv=geo.attributes.uv;
    const width=[d,d,w,w,w,w], height=[h,h,d,d,h,h];
    for(let i=0;i<uv.count;i++){
      const f=Math.floor(i/4);
      uv.setXY(i,(uv.getX(i)*width[f]+x*.31+z*.67)/6,
        (uv.getY(i)*height[f]+(f===2||f===3?z:y-h/2))/6);
    }
    this.add(surface,geo.rotateY(angle).translate(x,y,z));
  }
  cylinder(surface:Surface,x:number,z:number,bottom:number,top:number,low:number,high:number,sides=24){
    if(top<=bottom)return;
    const geo=new CylinderGeometry(high,low,top-bottom,sides), {uv,position}=geo.attributes;
    for(let i=0;i<uv.count;i++){
      const px=position.getX(i),pZ=position.getZ(i);
      uv.setXY(i,i<2*(sides+1)?((uv.getX(i)-.5)*Math.PI*(low+high)+x*.23+z*.14)/6:(px+x)/6,
        i<2*(sides+1)?(position.getY(i)+(bottom+top)/2)/6:(pZ+z)/6);
    }
    this.add(surface,geo.translate(x,(bottom+top)/2,z));
  }
  place(parts:Batch,x:number,y:number,z:number,angle=0){
    for(const [surface,geometry] of parts.parts){
      for(const geo of geometry)this.add(surface,geo.rotateY(angle).translate(x,y,z));
    }
    parts.parts.clear();
  }
  finish(materials:Materials,name:string, shadows=true) {
    const group=new Group();
    group.name=name;
    for(const [surface,parts] of this.parts){
      const geo=mergeGeometries(parts);
      for(const part of parts)part.dispose();
      if(!geo)throw new Error('Could not merge '+surface);
      geo.computeBoundingSphere();
      const mesh=new Mesh(geo,materials[surface]);
      mesh.name=surface;
      mesh.castShadow=shadows;
      mesh.receiveShadow=true;
      group.add(mesh);
    }
    this.parts.clear();
    return group;
  }
}

// A true wall opening. The top edge rises to a two-centred pointed crown.
// The left and right haunches each have separately modelled reveals.
export function portal(batch:Batch,surface:Surface,opening:number,spring:number,peak:number,w:number,h:number,d:number,
  surround=true){
  const radius=opening/2, segments=16;
  const edge=(u:number)=>spring+(peak-spring)*Math.sqrt(Math.max(0,1-u*u))*(1-.19*Math.abs(u));
  for(const sign of [-1,1]){
    batch.box(surface,sign*(w+opening)/4,h/2,0,(w-opening)/2,h,d);
  }
  const front=d/2, back=-front;
  for(let i=0;i<segments;i++){
    const a=i/segments*2-1,b=(i+1)/segments*2-1;
    const x=a*radius,X=b*radius,y=edge(a),Y=edge(b);
    batch.quad(surface,[[x,y,front],[X,Y,front],[X,h,front],[x,h,front]],x,X);
    batch.quad(surface,[[X,Y,back],[x,y,back],[x,h,back],[X,h,back]],X,x);
    batch.quad(surface,[[X,Y,front],[x,y,front],[x,y,back],[X,Y,back]],-X,-x);
    if(!surround)continue;
    const band=opening*.11;
    for(const face of [-1,1]){
      const z=face*(front+.08);
      const p: Vertex[]=[[x,y,z],[X,Y,z],[b*(radius+band),Y+band,z],[a*(radius+band),y+band,z]];
      batch.quad(i%3===1?'dressed':'trim',face===1?p:p.reverse(),x,X);
    }
  }
  if(surround)for(const sign of [-1,1])for(const face of [-1,1]){
    batch.box('trim',sign*(radius+opening*.054),spring*.5,face*front,opening*.108,spring,.24);
  }
}
