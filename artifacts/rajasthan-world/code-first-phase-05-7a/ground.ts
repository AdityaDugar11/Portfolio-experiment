import * as T from 'three';
import type { loadTerrain } from '../code-first-phase-05-1/foundation/terrain';
import type { integrateGround } from '../code-first-phase-05-5a/ground';
import { anchor, approach, documentedHeight, field, local, templeWalk, walls, type Point } from '../code-first-phase-05-6b/site';
import type { Materials } from '../code-first-phase-05-6c/materials';

export const SCOPES=[30,42,54] as const;
export const DEFAULT=42;
const [x0,y0,z0]=anchor.foundation_xyz_km;
const bounds=[-760,1840,-2010,1250] as const;
const attributes=['position','color','duneAmount','rimAmount','rockAmount','mehrGround'] as const;
type Terrain=Awaited<ReturnType<typeof loadTerrain>>;
type Triangle=[number,number,number];
type Section=[Point,Point];
const fade=(n:number,lo:number,hi:number)=>1-T.MathUtils.smoothstep(n,lo,hi);

function corridorIndex(){
  const step=256, bins=new Map<string,Section[]>();
  for(const line of [...walls,approach,templeWalk]){
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i];
      for(let x=Math.floor((Math.min(a[0],b[0])-440)/step);x<=Math.floor((Math.max(a[0],b[0])+440)/step);x++){
        for(let z=Math.floor((Math.min(a[1],b[1])-440)/step);z<=Math.floor((Math.max(a[1],b[1])+440)/step);z++){
          const key=x+','+z;
          if(!bins.has(key))bins.set(key,[]);
          bins.get(key)!.push([a,b]);
        }
      }
    }
  }
  return (x:number,z:number)=>{
    let distance=Infinity;
    for(const [a,b] of bins.get(Math.floor(x/step)+','+Math.floor(z/step))??[]){
      const dx=b[0]-a[0],dz=b[1]-a[1];
      const t=T.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
      distance=Math.min(distance,(x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2);
    }
    return Math.sqrt(distance);
  };
}

function heightQuery(positions:T.BufferAttribute,indices:number[][],scale:number){
  const step=Math.max(.85,scale*24),bins=new Map<string,Triangle[]>();
  for(const tile of indices)for(let i=0;i<tile.length;i+=3){
    const face:Triangle=[tile[i],tile[i+1],tile[i+2]];
    const [a,b,c]=face, xs=[positions.getX(a),positions.getX(b),positions.getX(c)];
    const zs=[positions.getZ(a),positions.getZ(b),positions.getZ(c)];
    if(Math.max(...xs)<x0+bounds[0]*scale||Math.min(...xs)>x0+bounds[1]*scale||
      Math.max(...zs)<z0+bounds[2]*scale||Math.min(...zs)>z0+bounds[3]*scale)continue;
    for(let x=Math.floor(Math.min(...xs)/step);x<=Math.floor(Math.max(...xs)/step);x++){
      for(let z=Math.floor(Math.min(...zs)/step);z<=Math.floor(Math.max(...zs)/step);z++){
        const key=x+','+z;
        if(!bins.has(key))bins.set(key,[]);
        bins.get(key)!.push(face);
      }
    }
  }
  return (x:number,z:number)=>{
    for(const [a,b,c] of bins.get(Math.floor(x/step)+','+Math.floor(z/step))??[]){
      const ax=positions.getX(a),az=positions.getZ(a);
      const bx=positions.getX(b)-ax,bz=positions.getZ(b)-az,cx=positions.getX(c)-ax,cz=positions.getZ(c)-az;
      const dx=x-ax,dz=z-az, det=bx*cz-bz*cx;
      if(Math.abs(det)<1e-11)continue;
      const u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001){
        return (1-u-v)*positions.getY(a)+u*positions.getY(b)+v*positions.getY(c);
      }
    }
    return undefined;
  };
}

export function seatKumbhalgarh(data:Terrain,native:(x:number,z:number)=>number,scale:number,
  jodhpur:ReturnType<typeof integrateGround>){
  const origin=new T.Vector3(x0,y0-native(0,0)*scale,z0);
  const distance=corridorIndex();
  const zone=(x:number,z:number,d=distance(x,z))=>{
    const core=Math.hypot((x-106)/458,(z-14)/398);
    const bed=field(x+z*.39,z,137)*.63+field(x,z,73)*.37;
    return Math.max(fade(core,1.01,1.69+(bed-.5)*.35),fade(d,95,280+bed*106));
  };
  const envelope=(x:number,z:number)=>x>=bounds[0]&&x<=bounds[1]&&z>=bounds[2]&&z<=bounds[3];
  const fromAtlas=(x:number,z:number):Point=>[(x-x0)/scale,(z-z0)/scale];
  const overlaps=(x:number,y:number,z:number)=>{
    if(z>jodhpur.origin.z+66)return false;
    const [level,rock,road]=jodhpur.shape(x,y,z);
    return Math.max(Math.abs(level-y),rock,road)>1e-6;
  };
  const weightAt=(x:number,y:number,z:number)=>{
    const [u,v]=fromAtlas(x,z);
    if(!envelope(u,v)||overlaps(x,y,z))return 0;
    return zone(u,v);
  };
  const localApron=(x:number,z:number)=>{
    const [u,v]=local(x,z);
    const edge=T.MathUtils.clamp((67.5-Math.abs(u))/16,0,1)*T.MathUtils.clamp((46-Math.abs(v-30))/14,0,1);
    return edge*Math.max(0,documentedHeight(x,z)-native(x,z))-.04*edge;
  };

  const source=data.tiles[0], old=source.getAttribute('position') as T.BufferAttribute;
  const oldNormals=(source.getAttribute('normal') as T.BufferAttribute).array;
  const attrs=attributes.map(name=>source.getAttribute(name) as T.BufferAttribute);
  const values=attrs.map(attr=>Array.from(attr.array));
  const pos=values[0], tileIndices=data.tiles.map(tile=>Array.from(tile.index!.array));
  const atlasBefore=heightQuery(old,tileIndices,scale);
  const frozenAnchor=atlasBefore(x0,z0);
  const originalTriangles=tileIndices.reduce((n,i)=>n+i.length/3,0);
  const changedTiles=new Set<number>();
  // Shared edge vertices prevent mismatched subdivision along tile and feather boundaries.
  for(let pass=0;pass<5;pass++){
    const split=new Map<number,Map<number,number>>();
    function edge(a:number,b:number,create:boolean){
      if(a>b)[a,b]=[b,a];
      const row=split.get(a);
      const found=row?.get(b);
      if(found!==undefined||!create)return found;
      const wx=(pos[a*3]+pos[b*3])*.5,wz=(pos[a*3+2]+pos[b*3+2])*.5;
      const [u,v]=fromAtlas(wx,wz);
      if(!envelope(u,v)||overlaps(wx,(pos[a*3+1]+pos[b*3+1])*.5,wz))return;
      const d=distance(u,v),core=Math.hypot((u-95)/405,(v-37)/335);
      if(zone(u,v,d)===0)return;
      const desired=core<.62?3.5:core<1.00?6:d<24?8:d<96?16:38;
      const length=Math.hypot(pos[a*3]-pos[b*3],pos[a*3+2]-pos[b*3+2])/scale;
      if(length<=desired)return;
      const id=pos.length/3;
      for(const [k,attr] of attrs.entries())for(let j=0;j<attr.itemSize;j++){
        values[k].push((values[k][a*attr.itemSize+j]+values[k][b*attr.itemSize+j])*.5);
      }
      if(!row)split.set(a,new Map([[b,id]]));
      else row.set(b,id);
      return id;
    }
    for(const indices of tileIndices)for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      if(!envelope((pos[a*3]-x0)/scale,(pos[a*3+2]-z0)/scale)&&
         !envelope((pos[b*3]-x0)/scale,(pos[b*3+2]-z0)/scale)&&
         !envelope((pos[c*3]-x0)/scale,(pos[c*3+2]-z0)/scale))continue;
      edge(a,b,true);edge(b,c,true);edge(c,a,true);
    }
    if(!split.size)break;
    for(const [id,indices] of tileIndices.entries()){
      const refined:number[]=[];
      for(let i=0;i<indices.length;i+=3){
        let a=indices[i],b=indices[i+1],c=indices[i+2];
        let ab=edge(a,b,false),bc=edge(b,c,false),ca=edge(c,a,false);
        if(ab!==undefined&&bc!==undefined&&ca!==undefined){
          refined.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
        }else if(ab!==undefined||bc!==undefined||ca!==undefined){
          while(ab===undefined){[a,b,c]=[b,c,a];[ab,bc,ca]=[bc,ca,ab];}
          if(bc!==undefined)refined.push(a,ab,c,ab,b,bc,ab,bc,c);
          else if(ca!==undefined)refined.push(a,ab,ca,ab,b,c,ab,c,ca);
          else refined.push(a,ab,c,ab,b,c);
        }else refined.push(a,b,c);
      }
      if(refined.length!==indices.length){tileIndices[id]=refined;changedTiles.add(id);}
    }
  }
  const mix=new Float32Array(pos.length/3*2), shift:[number,number][]=[];
  let changed=0,maxCut=0,maxFill=0,jodhpurChanges=0;
  const changedBox=new T.Box3(),p=new T.Vector3();
  for(let i=0;i<pos.length/3;i++){
    const wx=pos[i*3], y=pos[i*3+1], wz=pos[i*3+2], [x,z]=fromAtlas(wx,wz);
    const w=weightAt(wx,y,wz);
    if(!w)continue;
    const ny=T.MathUtils.lerp(y,origin.y+native(x,z)*scale,w);
    mix.set([w,field(x,z,51)*.61+field(x+83,z-95,123)*.39],i*2);
    pos[i*3+1]=ny;
    const apron=localApron(x,z)*scale*w;
    if(Math.abs(apron)>.00001)shift.push([i,apron]);
    changedBox.expandByPoint(p.set(wx,ny,wz));
    changed++;
    if(overlaps(wx,y,wz))jodhpurChanges++;
    maxCut=Math.max(maxCut,y-ny);
    maxFill=Math.max(maxFill,ny-y);
  }

  const shared=attributes.map((name,i)=>[name,new T.Float32BufferAttribute(values[i],attrs[i].itemSize)] as const);
  const position=shared[0][1];
  const index=new Uint32Array(tileIndices.reduce((n,i)=>n+i.length,0));
  let cursor=0;
  for(const tile of tileIndices){index.set(tile,cursor);cursor+=tile.length;}
  const joined=new T.BufferGeometry().setAttribute('position',position).setIndex(new T.BufferAttribute(index,1));
  function normals(){
    joined.computeVertexNormals();
    const normal=joined.getAttribute('normal') as T.BufferAttribute;
    for(let i=0;i<old.count;i++)if(mix[i*2]===0)
      normal.setXYZ(i,oldNormals[i*3],oldNormals[i*3+1],oldNormals[i*3+2]);
    normal.needsUpdate=true;
    return normal;
  }
  const normal=normals(), marks=new T.BufferAttribute(mix,2);
  for(const [id,tile] of data.tiles.entries()){
    for(const [name,value] of shared)tile.setAttribute(name,value);
    tile.setAttribute('normal',normal);
    tile.setAttribute('kumbhGround',marks);
    if(changedTiles.has(id))tile.setIndex(new T.BufferAttribute(new Uint32Array(tileIndices[id]),1));
    const box=tile.boundingBox!.makeEmpty();
    for(const idx of tileIndices[id])box.expandByPoint(p.fromBufferAttribute(position,idx));
    box.getBoundingSphere(tile.boundingSphere!);
  }
  const sample=heightQuery(position,tileIndices,scale);
  const siteDistance=(x:number,z:number)=>distance(x,z);
  let documented=false;
  function setDocumented(show:boolean){
    if(show===documented)return;
    documented=show;
    for(const [i,dy] of shift)position.setY(i,pos[i*3+1]+(show?dy:0));
    position.needsUpdate=true;
    normals();
  }
  const contacts=walls.flatMap(line=>line.map(([x,z])=>{
    const actual=sample(x0+x*scale,z0+z*scale);
    return {x,z,errorM:actual===undefined?null:(actual-origin.y)/scale-native(x,z)};
  }));
  const errors=contacts.flatMap(p=>p.errorM===null?[]:[Math.abs(p.errorM)]);
  return {origin,sample,fromAtlas,localApron,weightAt,siteDistance,setDocumented,dispose:()=>joined.dispose(),
    stats:{frozenAnchor,anchorTarget:y0,adaptedAnchor:sample(x0,z0),changedVertices:changed,
      refinedTiles:changedTiles.size,addedTriangles:index.length/3-originalTriangles,
      transitionBounds:[changedBox.min.toArray(),changedBox.max.toArray()],maxCut,maxFill,jodhpurChanges,
      contactCount:errors.length,contactMeanM:errors.reduce((n,e)=>n+e,0)/errors.length,
      contactMaxM:Math.max(...errors),contactP95M:[...errors].sort((a,b)=>a-b)[Math.floor(errors.length*.95)],contacts}};
}

export function blendAravalli(material:T.MeshStandardMaterial,source:Materials,origin:T.Vector3,scale:number){
  const prepare=material.onBeforeCompile;
  material.customProgramCacheKey=()=> '057a-jodhpur-and-aravalli';
  material.onBeforeCompile=(shader,renderer)=>{
    prepare(shader,renderer);
    Object.assign(shader.uniforms,{
      kOrigin:{value:origin},kScale:{value:scale},kRock:{value:source.rock.map},
      kSoil:{value:source.garden.map},kRelief:{value:source.rock.normalMap},
    });
    shader.vertexShader=shader.vertexShader.replace('#include <common>', `
      #include <common>
      attribute vec2 kumbhGround;
      varying vec2 vK;
      varying vec3 vKNormal;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vK=kumbhGround;
      vKNormal=normal;
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
      #include <common>
      varying vec2 vK;
      varying vec3 vKNormal;
      uniform vec3 kOrigin;
      uniform float kScale;
      uniform sampler2D kRock,kSoil,kRelief;
    `).replace('#include <roughnessmap_fragment>',`
      vec3 kPoint=(vec3(vEastSouth.x,vAltitude,vEastSouth.y)-kOrigin)/kScale;
      vec3 kWeights=pow(abs(normalize(vKNormal)),vec3(4.0));
      kWeights/=max(.0001,dot(kWeights,vec3(1.0)));
      vec3 kUV=kPoint/2.7, kdx=dFdx(kUV), kdy=dFdy(kUV);
      float kCliff=smoothstep(.27,.81,1.0-kWeights.y+vK.y*.16);
      if(vK.x>.001){
        vec3 r=textureGrad(kRock,kUV.zy,kdx.zy,kdy.zy).rgb*kWeights.x
          +textureGrad(kRock,kUV.xz,kdx.xz,kdy.xz).rgb*kWeights.y
          +textureGrad(kRock,kUV.xy,kdx.xy,kdy.xy).rgb*kWeights.z;
        vec3 s=textureGrad(kSoil,kUV.xz*1.25,kdx.xz*1.25,kdy.xz*1.25).rgb;
        float grit=dot(s,vec3(.2126,.7152,.0722));
        float canopy=smoothstep(.26,.66,vK.y+groundNoise(kPoint.xz*.017)*.22);
        vec3 earth=mix(vec3(.243,.204,.116),vec3(.106,.144,.045),canopy)*clamp(.71+grit*1.7,.72,1.24);
        vec3 exposed=mix(vec3(.138,.112,.085),r,.62);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(earth,exposed,kCliff),vK.x*.91);
      }
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.94,vK.x*.94);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      if(vK.x*kCliff>.018){
        vec2 rx=textureGrad(kRelief,kUV.zy,kdx.zy,kdy.zy).xy*2.0-1.0;
        vec2 ry=textureGrad(kRelief,kUV.xz,kdx.xz,kdy.xz).xy*2.0-1.0;
        vec2 rz=textureGrad(kRelief,kUV.xy,kdx.xy,kdy.xy).xy*2.0-1.0;
        vec3 kPerturb=vec3(0.0,rx.y,rx.x)*kWeights.x+vec3(ry.x,0.0,ry.y)*kWeights.y
          +vec3(rz.x,rz.y,0.0)*kWeights.z;
        normal=normalize(normal+mat3(viewMatrix)*kPerturb*vK.x*kCliff*.41);
      }
    `);
  };
}
