import {
  BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry,
  InstancedMesh, Mesh, Object3D, ShaderMaterial, SphereGeometry, BackSide, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Materials } from './materials';
import { approach, clamp, field, height, nearest, noise, pads, templeWalk, walls } from './site';

function axis(lo:number,hi:number,innerLo:number,innerHi:number){
  const positions=[lo];
  let p=lo;
  while(p<hi){
    const outside=Math.max(0,innerLo-p,p-innerHi);
    p=Math.min(hi,p+2.65+Math.min(260,outside*.100));
    positions.push(p);
  }
  return positions;
}
export function terrain(materials:Materials){
  const geo=new BufferGeometry(), coords:number[]=[], colors:number[]=[], uv:number[]=[], indices:number[]=[];
  const xs=axis(-12500,12500,-190,384), zs=axis(-12500,12500,-176,392);
  const grass=new Color(0x536726), bare=new Color(0x81795f), loam=new Color(0x766841),
    deep=new Color(0x374424), sage=new Color(0x718044), tone=new Color();
  for(const [j,z0] of zs.entries()){
    for (const [i,x0] of xs.entries()){
      const x=x0,z=z0;
      const y=height(x,z);
      const slope=Math.hypot(height(x+2,z)-y,height(x,z+2)-y)*.5;
      const cover=field(x,z,51)*.53+field(x,z,14)*.32+field(x,z,4)*.15;
      const mineral=clamp((slope-.43)*1.4+(field(x+z*.41,z-x*.3,12)-.49)*1.72);
      const heat=field(x+856,z-761,24);
      tone.copy(grass).lerp(deep,clamp((cover-.46)*2.8)).lerp(sage,clamp(.4-heat*.43))
        .lerp(loam,(1-cover)*.28).lerp(bare,mineral*.78);
      const far=clamp((Math.hypot(x-360,z+100)-1800)/7000);
      coords.push(x,y+far*(field(x+z*1.65,z*.56,570)*255+field(x+z*.35,z,1900)*460-150),z);
      tone.multiplyScalar(.89+field(x-z*.24,z,18)*.18);
      tone.toArray(colors,colors.length);
      uv.push((x+y*.28)/11,(z+y*.39)/11);
      if(i&&j){
        const k=j*xs.length+i,w=xs.length;
        if((i+j)%2)indices.push(k-w-1,k-1,k,k-w-1,k,k-w);
        else indices.push(k-w-1,k-1,k-w,k-1,k,k-w);
      }
    }
  }
  geo.setIndex(indices);
  geo.setAttribute('position',new Float32BufferAttribute(coords,3));
  geo.setAttribute('color',new Float32BufferAttribute(colors,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  const mesh=new Mesh(geo,materials.terrain);
  mesh.name='Continuous Aravalli ridge and valley terrain';
  mesh.receiveShadow=true;
  const cell=(axis:number[],n:number)=>{
    let low=0,high=axis.length-1;
    while(high-low>1){
      const middle=(low+high)>>1;
      if(axis[middle]<=n)low=middle;
      else high=middle;
    }
    return low;
  };
  function surface(x:number,z:number){
    const i=cell(xs,x),j=cell(zs,z),width=xs.length;
    const u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j]);
    const Y=(a:number,b:number)=>coords[(a+b*width)*3+1];
    const a=Y(i,j),b=Y(i+1,j),c=Y(i,j+1),d=Y(i+1,j+1);
    if((i+j)%2)return v>=u?a+(d-c)*u+(c-a)*v:a+(b-a)*u+(d-b)*v;
    return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
  }
  return {mesh,surface};
}

function crown(detail:boolean,seed:number){
  const parts=[];
  const greens=[0x46601c,0x566820,0x394b1c,0x4e6a21,0x4e6022,0x647738].map(c=>new Color(c));
  const n=detail?4:2;
  for(let i=0;i<n;i++){
    const a=i*2.39996+seed,r=i===0?0:.33+noise(i,seed)*.33;
    const g=new IcosahedronGeometry(1,detail?1:0), p=g.attributes.position;
    const colours:number[]=[];
    const scale=.41+noise(seed,i*79)*.18;
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
      const variance=noise(Math.round(x*90+seed*100),Math.round(y*76+z*392+i*15));
      const f=scale*(.88+variance*.24)*(detail?1:1.34);
      p.setXYZ(j,x*f+Math.cos(a)*r,
        y*f*.67+1.00+(1-r)*.42+noise(i,seed+28)*.18,z*f+Math.sin(a)*r*.8);
      greens[(i+seed)%greens.length].clone().multiplyScalar(.73+variance*.39+(y+1)*.21)
        .toArray(colours,colours.length);
    }
    g.setAttribute('color',new Float32BufferAttribute(colours,3));

    parts.push(g);
  }
  const joined=mergeGeometries(parts)!;
  parts.forEach(p=>p.dispose());
  return joined;
}

const body=new Object3D();
type Tree={x:number;y:number;z:number;s:number;angle:number;stretch:number;value:number};
function instance(geometry:BufferGeometry,material:Materials['foliage'],rows:Tree[],shadow:boolean){
  const mesh=new InstancedMesh(geometry,material,rows.length), colour=new Color();
  for(const [i,r] of rows.entries()){
    body.position.set(r.x,r.y,r.z);
    body.rotation.set(0,r.angle,0);
    body.scale.set(r.s,r.s*r.stretch,r.s);
    body.updateMatrix();
    mesh.setMatrixAt(i,body.matrix);
    colour.setScalar(r.value);
    mesh.setColorAt(i,colour);
  }
  mesh.computeBoundingSphere();
  mesh.castShadow=shadow;
  mesh.receiveShadow=true;
  return mesh;
}
export function vegetation(materials:Materials,surface:(x:number,z:number)=>number){
  const group=new Group();
  group.name='Seasonal dry-deciduous vegetation';
  const rich:Tree[][]=[[],[]], distant:Tree[][]=[[],[]], shrubs:Tree[]=[];
  for(let j=-165;j<=100;j++){
    for(let i=-75;i<=165;i++){
      const x=i*8+(noise(i,j)-.5)*12,z=j*8+(noise(j,i+19)-.5)*12;
      const near=Math.hypot(x-120,(z-104)*1.12)<163;
      const middle=Math.hypot(x-120,(z-104)*.93)<650;
      if(!middle && (j%2!==0 || i%2!==0))continue;
      const patch=field(x-146,z+93,63)*.67+field(x,z,23)*.33;
      const slope=Math.hypot(height(x+2,z)-height(x,z),height(x,z+2)-height(x,z))/2;
      const threshold=near?.04:middle?.45:.64;
      if(noise(i+341,j+11)<threshold+(1-patch)*.27+clamp((slope-.46)*.4))continue;
      const s=(2.05+noise(j-80,i+29)**1.65*4.35)*(near?1:middle?1.24:1.52);
      if(walls.some(line=>nearest(x,z,line)<s+5.2) ||
        nearest(x,z,approach)<s+3.1 || nearest(x,z,templeWalk)<s+3.6 ||
        pads.some(p=>Math.abs(x-p.x)<p.w/2+s+1.8 && Math.abs(z-p.z)<p.d/2+s+1.8))continue;
      const row={x,z,y:surface(x,z)-.18,s,angle:noise(i,j+62)*6.283,stretch:.71+noise(i+59,j)*.45,value:.78+noise(i+381,j)*.29};
      (near?rich:distant)[(i+j+500)%2].push(row);
      if(near&&patch>.53){
        const sx=x+4, sz=z-2;
        if(walls.some(line=>nearest(sx,sz,line)<5.2) || nearest(sx,sz,approach)<4.2 ||
          nearest(sx,sz,templeWalk)<5 || pads.some(p=>Math.abs(sx-p.x)<p.w/2+3 && Math.abs(sz-p.z)<p.d/2+3))continue;
        shrubs.push({...row,x:sx,z:sz,y:surface(sx,sz)-.25,s:s*.29,stretch:.88});
      }
    }
  }
  for(const [i,rows] of rich.entries())group.add(instance(crown(true,i+1),materials.foliage,rows,true));
  for(const [i,rows] of distant.entries())group.add(instance(crown(false,i+12),materials.foliage,rows,false));
  group.add(instance(crown(false,57),materials.foliage,shrubs,false));
  const trunk=new CylinderGeometry(.061,.105,1.32,7).translate(0,.61,0);
  group.add(instance(trunk,materials.bark,rich.flat(),true));
  return {group,trees:rich.flat().length+distant.flat().length,shrubs:shrubs.length};
}

export function sky(){
  const material=new ShaderMaterial({
    side:BackSide,depthWrite:false,fog:false,
    uniforms:{horizon:{value:new Color(0xbac8ce)},zenith:{value:new Color(0x6b97ba)},sun:{value:new Vector3(-.54,.65,.54).normalize()}},
    vertexShader:`
      varying vec3 locus;
      void main(){
        locus=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`
      uniform vec3 horizon; uniform vec3 zenith; uniform vec3 sun; varying vec3 locus;
      void main(){
        vec3 d=normalize(locus);
        float a=pow(clamp(d.y,0.0,1.0),0.46);
        vec3 light=mix(horizon,zenith,a);
        light+=vec3(1.0,0.74,0.45)*pow(max(0.0,dot(d,sun)),10.0)*0.13;
        gl_FragColor=vec4(light,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new Mesh(new SphereGeometry(1,32,16),material);
  mesh.frustumCulled=false;
  mesh.renderOrder=-99;
  return mesh;
}
