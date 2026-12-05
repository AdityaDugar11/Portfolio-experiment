import * as T from 'three';
import type { loadTerrain } from '../code-first-phase-05-1/foundation/terrain';
import type { integrateGround } from '../code-first-phase-05-5a/ground';
import { anchor, field, height, local } from '../code-first-phase-05-6b/site';

export const candidates=[156,208,260] as const;
export const provisional=208;
export const canonical=new T.Vector3(...anchor.foundation_xyz_km as [number,number,number]);
const [x0,y0,z0]=canonical.toArray();
const coreRadius=315;
const outerRadius=91;
const elevationDatum=103;
const envelope=110;
const names=['position','color','duneAmount','rimAmount','rockAmount','mehrGround'] as const;
type Terrain=Awaited<ReturnType<typeof loadTerrain>>;
type Face=[number,number,number];

export function mapSite(scale:number){
  const inner=coreRadius*scale, tail=outerRadius-inner;
  const horizontal=(x:number,z:number):[number,number]=>{
    const d=Math.hypot(x,z);
    if(d<=coreRadius)return [x*scale,z*scale];
    const r=inner+tail*(-Math.expm1(-(d-coreRadius)*scale/tail));
    return [x*r/d,z*r/d];
  };
  const native=(x:number,z:number):[number,number]=>{
    const d=Math.hypot(x,z);
    if(d<=inner)return [x/scale,z/scale];
    const r=coreRadius-tail*Math.log1p(-Math.min(.99999,(d-inner)/tail))/scale;
    return [x*r/d,z*r/d];
  };
  const weight=(x:number,z:number)=>{
    if(Math.hypot(x,z)>outerRadius*.99)return 0;
    const [u,v]=native(x,z);
    // Oblique spur through the palace and entrance, with an uneven geological shoulder.
    const along=(u*.644+v*.765-104)/241;
    const across=(u*.765-v*.644-7)/154;
    const radius=Math.hypot(along,across)+(field(u+80,v-13,96)-.5)*.12;
    return 1-T.MathUtils.smoothstep(radius,.94,1.29);
  };
  return {horizontal,native,weight,level:(y:number)=>y0+(y-elevationDatum)*scale};
}

function ridgeHeight(x:number,z:number){
  const y=height(x,z),[u,v]=local(x,z);
  const toe=T.MathUtils.smoothstep(v,44,50)*(1-T.MathUtils.smoothstep(v,53,74))
    *(1-T.MathUtils.smoothstep(Math.abs(u),5,15));
  return y+Math.max(0,66.2-Math.max(0,v-50)*.38-y)*toe;
}

export function seatPresentation(data:Terrain, scale:number,jodhpur:ReturnType<typeof integrateGround>){
  const site=mapSite(scale);
  const src=data.tiles[0];
  const original=src.getAttribute('position') as T.BufferAttribute;
  const sourceNormal=src.getAttribute('normal') as T.BufferAttribute;
  const attributes=names.map(name=>src.getAttribute(name) as T.BufferAttribute);
  const arrays=attributes.map(attr=>Array.from(attr.array));
  const p=arrays[0];
  let indices=data.tiles.map(tile=>Array.from(tile.index!.array));
  const inRange=(x:number,z:number,r=envelope)=>Math.abs(x-x0)<=r&&Math.abs(z-z0)<=r;
  const weightAt=(x:number,y:number,z:number)=>{
    if(!inRange(x,z,outerRadius))return 0;
    const weight=site.weight(x-x0,z-z0);
    if(!weight)return 0;
    if(z<=jodhpur.origin.z+66){
      const [level,rock,road]=jodhpur.shape(x,y,z);
      if(Math.max(Math.abs(y-level),rock,road)>1e-6)return 0;
    }
    return weight;
  };
  const originalTriangles=indices.reduce((sum,index)=>sum+index.length/3,0);
  // Midpoints stay shared across the original roof tiles. The rest of the atlas keeps its original indices.
  for(let pass=0;pass<2;pass++){
    const midpoints=new Map<number,Map<number,number>>();
    const midpoint=(a:number,b:number,insert=false)=>{
      if(a>b)[a,b]=[b,a];
      const row=midpoints.get(a), found=row?.get(b);
      if(found!==undefined||!insert)return found;
      const x=(p[a*3]+p[b*3])/2,z=(p[a*3+2]+p[b*3+2])/2;
      if(Math.hypot(p[a*3]-p[b*3],p[a*3+2]-p[b*3+2])>1.05&&
        weightAt(x,(p[a*3+1]+p[b*3+1])/2,z)>.10){
        const id=p.length/3;
        for(const [i,attr] of attributes.entries())for(let k=0;k<attr.itemSize;k++){
          arrays[i].push((arrays[i][a*attr.itemSize+k]+arrays[i][b*attr.itemSize+k])/2);
        }
        if(row)row.set(b,id);else midpoints.set(a,new Map([[b,id]]));
        return id;
      }
    };
    for(const tile of indices)for(let i=0;i<tile.length;i+=3){
      const [a,b,c]=[tile[i],tile[i+1],tile[i+2]];
      if(!inRange(p[a*3],p[a*3+2],outerRadius+7))continue;
      midpoint(a,b,true);midpoint(b,c,true);midpoint(c,a,true);
    }
    if(!midpoints.size)break;
    indices=indices.map(tile=>{
      const out:number[]=[];
      for(let i=0;i<tile.length;i+=3){
        let [a,b,c]=[tile[i],tile[i+1],tile[i+2]];
        let ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
        if(ab!==undefined&&bc!==undefined&&ca!==undefined){
          out.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
        }else if(ab!==undefined||bc!==undefined||ca!==undefined){
          while(ab===undefined){[a,b,c]=[b,c,a];[ab,bc,ca]=[bc,ca,ab];}
          if(bc!==undefined)out.push(a,ab,c,ab,b,bc,ab,bc,c);
          else if(ca!==undefined)out.push(a,ab,ca,ab,b,c,ab,c,ca);
          else out.push(a,ab,c,ab,b,c);
        }else out.push(a,b,c);
      }
      return out;
    });
  }
  const binSize=3.5,binKey=(x:number,z:number)=>Math.floor(x/binSize)+'/'+Math.floor(z/binSize);
  const bins=new Map<string,Face[]>();
  const initialY=new Float32Array(p.length/3);
  for(let i=0;i<initialY.length;i++)initialY[i]=p[i*3+1];
  for(const tile of indices)for(let i=0;i<tile.length;i+=3){
    const face:Face=[tile[i],tile[i+1],tile[i+2]];
    if(!inRange(p[face[0]*3],p[face[0]*3+2],envelope+12))continue;
    const xs=face.map(id=>p[id*3]),zs=face.map(id=>p[id*3+2]);
    for(let ix=Math.floor(Math.min(...xs)/binSize);ix<=Math.floor(Math.max(...xs)/binSize);ix++){
      for(let iz=Math.floor(Math.min(...zs)/binSize);iz<=Math.floor(Math.max(...zs)/binSize);iz++){
        const k=ix+'/'+iz;
        const bin=bins.get(k);
        if(bin)bin.push(face);else bins.set(k,[face]);
      }
    }
  }
  const sample=(x:number,z:number,before=false)=>{
    for(const [a,b,c] of bins.get(binKey(x,z))??[]){
      const ax=p[a*3],az=p[a*3+2],bx=p[b*3]-ax,bz=p[b*3+2]-az,cx=p[c*3]-ax,cz=p[c*3+2]-az;
      const u0=x-ax,v0=z-az,denom=bx*cz-bz*cx;
      const u=(u0*cz-v0*cx)/denom,v=(bx*v0-bz*u0)/denom;
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001){
        const ya=before?initialY[a]:p[a*3+1],yb=before?initialY[b]:p[b*3+1],yc=before?initialY[c]:p[c*3+1];
        return ya+(yb-ya)*u+(yc-ya)*v;
      }
    }
  };
  const marks=new Float32Array(initialY.length*2), patch=new T.Box3(), point=new T.Vector3();
  let changed=0,maxCut=0,maxFill=0;
  for(let i=0;i<initialY.length;i++){
    const x=p[i*3], z=p[i*3+2], y=initialY[i], weight=weightAt(x,y,z);
    if(weight<=0)continue;
    const [u,v]=site.native(x-x0,z-z0);
    const level=ridgeHeight(u,v), next=T.MathUtils.lerp(y,site.level(level),weight);
    const cover=field(x+z*.31,z,9)*.57+field(x+21,z-13,4.2)*.43;
    const grade=Math.hypot(ridgeHeight(u+2,v)-level,ridgeHeight(u,v+2)-level)/2;
    // Keep regional undertones visible beneath softer olive and exposed Aravalli bedding.
    const tone=[.215-.067*cover,.173-.008*cover,.094-.027*cover];
    for(let c=0;c<3;c++)arrays[1][i*3+c]=T.MathUtils.lerp(arrays[1][i*3+c],tone[c],weight*.42);
    arrays[4][i]=Math.max(arrays[4][i],T.MathUtils.smoothstep(grade,.27,1.25)*weight*.52);
    p[i*3+1]=next;
    marks[i*2]=weight;
    marks[i*2+1]=cover;
    patch.expandByPoint(point.set(x,next,z));
    maxCut=Math.max(maxCut,y-next);
    maxFill=Math.max(maxFill,next-y);
    changed++;
  }
  const attrs=names.map((name,i)=>[name,new T.Float32BufferAttribute(arrays[i],attributes[i].itemSize)] as const);
  const position=attrs[0][1];
  const geo=new T.BufferGeometry().setAttribute('position',position).setIndex(new T.Uint32BufferAttribute(indices.flat(),1));
  geo.computeVertexNormals();
  const normal=geo.getAttribute('normal') as T.BufferAttribute;
  for(let i=0;i<original.count;i++)if(!marks[i*2])normal.setXYZ(i,sourceNormal.getX(i),sourceNormal.getY(i),sourceNormal.getZ(i));
  const localRelief=new T.BufferAttribute(marks,2);
  for(const [i,tile] of data.tiles.entries()){
    tile.setAttribute('kumbhRelief',localRelief);
    for(const [name,attribute] of attrs)tile.setAttribute(name,attribute);
    tile.setAttribute('normal',normal);
    if(indices[i].length!==tile.index!.count)tile.setIndex(new T.Uint32BufferAttribute(indices[i],1));
    tile.boundingBox!.makeEmpty();
    for(const id of indices[i])tile.boundingBox!.expandByPoint(point.fromBufferAttribute(position,id));
    tile.boundingBox!.getBoundingSphere(tile.boundingSphere!);
  }
  const stats={transitionBounds:[patch.min.toArray(),patch.max.toArray()],
    frozenAnchor:sample(x0,z0,true),adaptedAnchor:sample(x0,z0),changedVertices:changed,maxCut,maxFill,
    addedTriangles:geo.index!.count/3-originalTriangles,datumM:elevationDatum};
  geo.dispose();
  return {origin:canonical, sample, weightAt,site,stats};
}

export function blendPresentationGround(material:T.MeshStandardMaterial,source:{rock:T.MeshStandardMaterial;garden:T.MeshStandardMaterial}){
  const regional=material.onBeforeCompile;
  material.customProgramCacheKey=()=> '057b-aravalli-bedrock';
  material.onBeforeCompile=(shader,renderer)=>{
    regional(shader,renderer);
    shader.uniforms.kRock={value:source.rock.map};
    shader.uniforms.kSoil={value:source.garden.map};
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`
      #include <common>
      attribute vec2 kumbhRelief;
      varying vec2 vKRelief;
      varying vec3 vKRidge;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vKRelief=kumbhRelief;
      vKRidge=normal;
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
      #include <common>
      varying vec2 vKRelief;
      varying vec3 vKRidge;
      uniform sampler2D kRock,kSoil;
    `).replace('#include <roughnessmap_fragment>',`
      vec3 kWorld=vec3(vEastSouth.x,vAltitude,vEastSouth.y)*.39;
      vec3 kDx=dFdx(kWorld),kDy=dFdy(kWorld);
      if(vKRelief.x>.001){
        vec3 kNormal=normalize(vKRidge);
        vec3 kAxes=pow(abs(kNormal),vec3(3.0));
        kAxes/=max(.0001,dot(kAxes,vec3(1.0)));
        vec3 kStone=textureGrad(kRock,kWorld.zy,kDx.zy,kDy.zy).rgb*kAxes.x
          +textureGrad(kRock,kWorld.xz,kDx.xz,kDy.xz).rgb*kAxes.y
          +textureGrad(kRock,kWorld.xy,kDx.xy,kDy.xy).rgb*kAxes.z;
        vec3 kEarth=textureGrad(kSoil,kWorld.xz,kDx.xz,kDy.xz).rgb;
        float kCover=smoothstep(.19,.73,vKRelief.y+groundNoise(kWorld.xz*.48)*.21);
        vec3 kSeason=mix(vec3(.245,.196,.107),vec3(.101,.147,.054),kCover);
        kSeason*=.74+dot(kEarth,vec3(.2126,.7152,.0722))*.90;
        vec3 kBed=mix(vec3(.226,.176,.121),kStone,.57);
        float kExposed=smoothstep(.11,.51,1.0-kNormal.y+(1.0-kCover)*.15);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(kSeason,kBed,kExposed),vKRelief.x*.68);
      }
      #include <roughnessmap_fragment>
    `);
  };
}
