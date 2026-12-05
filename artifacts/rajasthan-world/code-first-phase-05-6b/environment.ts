import {
  BufferGeometry, Color, CylinderGeometry, CanvasTexture, DoubleSide, DodecahedronGeometry, Float32BufferAttribute, Group, PlaneGeometry,
  InstancedMesh, Mesh, MeshStandardMaterial, Object3D, ShaderMaterial, SphereGeometry, BackSide, Vector3, Quaternion, SRGBColorSpace,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Materials } from './materials';
import { approach, clamp, field, height, nearest, noise, pads, templeWalk, walls, terraces, forward, local, documentedHeight } from './site';

function axis(lo:number,hi:number,innerLo:number,innerHi:number){
  const positions=[lo];
  let p=lo;
  while(p<hi){
    const outside=Math.max(0,innerLo-p,p-innerHi);
    p=Math.min(hi,p+2.25+Math.min(240,outside*.075));
    positions.push(p);
  }
  return positions;
}
export function terrain(materials:Materials){
  const geo=new BufferGeometry(), coords:number[]=[], colors:number[]=[], uv:number[]=[], indices:number[]=[];
  const xs=axis(-12500,12500,-181,403), zs=axis(-12500,12500,-166,405);
  const grass=new Color(0x4f6422), bare=new Color(0x8d795d), loam=new Color(0x766841),
    deep=new Color(0x2c3d20), sage=new Color(0x68783f), tone=new Color();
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
      const far=clamp((Math.hypot(x-360,z+100)-1600)/6500);
      const fold=field(x+z*.53,z*.95,620)**1.43*287+field(x+z*.36,z-x*.18,2180)**1.38*511;
      coords.push(x,y+far*(fold-146),z);
      if(far>0)tone.lerp(deep,far*(.24+cover*.44));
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

export function documentedApron(materials:Materials,surface:(x:number,z:number)=>number){
  const geo=new PlaneGeometry(135,92,70,49).rotateX(-Math.PI/2);
  const p=geo.attributes.position,uv=geo.attributes.uv,colors:number[]=[];
  const base=new Color(0x757144);
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getZ(i)+30;
    const [x,z]=forward(u,v), terrain=surface(x,z);
    const edge=clamp((67.5-Math.abs(u))/16)*clamp((46-Math.abs(v-30))/14);
    const y=terrain+(Math.max(terrain,documentedHeight(x,z))-terrain)*edge-.04;
    p.setXYZ(i,x,y,z);
    uv.setXY(i,x/9,z/9);
    base.clone().multiplyScalar(.82+field(x,z,11)*.31).toArray(colors,colors.length);
  }
  geo.setAttribute('color',new Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const mesh=new Mesh(geo,materials.terrain);
  mesh.receiveShadow=true;
  mesh.name='Documented Ram Pol road grade';
  return mesh;
}

function leafTexture(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const paint=canvas.getContext('2d')!;
  const colors=['#34481b','#425c20','#556b21','#657e28','#788738','#8d9a42'];
  for(let stem=0;stem<12;stem++){
    const span=.48+noise(stem,71)*.31, angle=stem*2.39996;
    for(let i=0;i<94;i++){
      const t=.13+noise(i,stem+98)*.86;
      const swell=Math.sin(t*Math.PI)*31;
      const offset=(noise(i+31,stem)-.5)*swell;
      const x=128+Math.cos(angle)*t*span*142+Math.sin(angle)*offset;
      const y=128+Math.sin(angle)*t*span*142-Math.cos(angle)*offset;
      const radius=2.3+noise(i,stem+122)*5.6;
      paint.fillStyle=colors[Math.floor(noise(i+301,stem)*colors.length)];
      paint.beginPath();
      paint.ellipse(x,y,radius*1.50,radius*.74,angle+(noise(i,151)-.5)*1.4,0,Math.PI*2);
      paint.fill();
    }
  }
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

function cards(near:boolean,seed:number){
  const p:number[]=[],uv:number[]=[],colors:number[]=[],indices:number[]=[];
  const count=near?31:11;
  const center=new Vector3(),a=new Vector3(),b=new Vector3(),normal=new Vector3();
  for(let i=0;i<count;i++){
    const theta=i*2.39996+seed, rad=i<3?.18:.22+noise(i,seed)*.63;
    const tip=i<3?1.48:1.37-rad*.47+(noise(i,seed+6)-.5)*.52;
    center.set(Math.cos(theta)*rad,tip,Math.sin(theta)*rad*.90);
    const angle=theta+(noise(i+7,seed)-.5)*2.8;
    normal.set(Math.cos(angle),.28+noise(i+19,seed)*.83,Math.sin(angle)).normalize();
    a.set(normal.z,0,-normal.x).normalize().multiplyScalar(.39+noise(i,seed+23)*.24);
    b.crossVectors(normal,a).multiplyScalar(.86+noise(i,seed+6)*.51);
    if(!near){a.multiplyScalar(1.23);b.multiplyScalar(1.21);}
    const base=p.length/3;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const point=center.clone().addScaledVector(a,u).addScaledVector(b,v);
      p.push(point.x,point.y,point.z);
      uv.push((u+1)/2,(v+1)/2);
      const light=.67+(tip-.6)*.28+noise(i+45,seed)*.32;
      colors.push(light*1.16,light*1.21,light*.84);
    }
    indices.push(base,base+1,base+2,base,base+2,base+3);
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
function branches(){
  const parts:CylinderGeometry[]=[];
  const limb=(from:Vector3,to:Vector3,base:number,top:number)=>{
    const delta=to.clone().sub(from);
    const g=new CylinderGeometry(top,base,delta.length(),5,1,true);
    g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),delta.normalize()));
    const center=from.clone().add(to).multiplyScalar(.5);
    parts.push(g.translate(center.x,center.y,center.z));
  };
  limb(new Vector3(0,-.09,0),new Vector3(.04,1.38,-.03),.055,.012);
  for(let i=0;i<5;i++){
    const angle=i*2.39996,r=.67+noise(i,65)*.18;
    limb(new Vector3(.02,.44+i*.085,0),
      new Vector3(Math.sin(angle)*r,1+noise(i,43)*.29,Math.cos(angle)*r),.031,.008);
  }
  const joined=mergeGeometries(parts)!;
  parts.forEach(p=>p.dispose());
  return joined;
}

const body=new Object3D();
type Plant={x:number;y:number;z:number;s:number;angle:number;stretch:number;value:number};
function instance(geometry:BufferGeometry,material:MeshStandardMaterial,rows:Plant[],shadow:boolean){
  const mesh=new InstancedMesh(geometry,material,rows.length), colour=new Color();
  for(const [i,r] of rows.entries()){
    body.position.set(r.x,r.y,r.z);
    body.rotation.set(0,r.angle,0);
    body.scale.set(r.s,r.s*r.stretch,r.s);
    body.updateMatrix();
    mesh.setMatrixAt(i,body.matrix);
    colour.setRGB(r.value*1.04,r.value,r.value*.94);
    mesh.setColorAt(i,colour);
  }
  mesh.computeBoundingSphere();
  mesh.castShadow=shadow;
  mesh.receiveShadow=true;
  return mesh;
}

function clearOfArchitecture(x:number,z:number,s:number){
  if(walls.some(line=>nearest(x,z,line)<s+4.3) ||
    nearest(x,z,approach)<s+2.5 || nearest(x,z,templeWalk)<s+2.6 ||
    pads.some(p=>Math.abs(x-p.x)<p.w/2+s+.9 && Math.abs(z-p.z)<p.d/2+s+.9))return false;
  const [u,v]=local(x,z);
  if(v>-16-s&&v<18+s&&Math.abs(u)<55+s)return false;
  if(v>=0&&v<56+s&&Math.abs(u)<5+s)return false;
  return !terraces.some(p=>Math.abs(u-p.u)<p.w/2+s&&Math.abs(v-p.v)<p.d/2+s);
}

export function vegetation(materials:Materials,surface:(x:number,z:number)=>number){
  const group=new Group();
  group.name='Aravalli woodland canopy, saplings and scrub';
  const foliageMap=leafTexture();
  const foliage=new MeshStandardMaterial({map:foliageMap,vertexColors:true,alphaTest:.42,
    alphaToCoverage:true,side:DoubleSide,roughness:1,emissive:0x44511c,emissiveIntensity:.16});
  const near:Plant[][]=[[],[]], distant:Plant[][]=[[],[]], shrubs:Plant[]=[];
  for(let j=-265;j<=206;j++){
    for(let i=-202;i<=283;i++){
      const x=i*5.9+(noise(i+56,j)-.5)*8.6,z=j*5.9+(noise(j+71,i)-.5)*8.6;
      const d=Math.hypot((x-119)*.83,z-75), rich=d<214, middle=d<590;
      if(!rich && (i%2!==0||j%2!==0))continue;
      if(!middle && (i%4!==0||j%4!==0))continue;
      const Y=surface(x,z), grade=Math.hypot(surface(x+2,z)-Y,surface(x,z+2)-Y)*.5;
      const cover=field(x+61,z-63,59)*.64+field(x,z,19)*.36;
      const chance=.19+(1-cover)*.44+Math.max(0,grade-.56)*.22;
      const s=(rich?1:middle?1.36:2.05)*(2.1+noise(i+523,j)**1.57*3.64);
      if(!clearOfArchitecture(x,z,s))continue;
      const row={x,z,y:Y-.23,s,angle:noise(j+81,i)*6.283,stretch:.76+noise(i,j+652)*.50,
        value:.73+noise(j+19,i)*.45};
      if(noise(i+813,j)>chance)(rich?near:distant)[(i+j+2000)%2].push(row);
      if(rich && cover>.31 && grade<1.63){
        const a=noise(i+19,j)*6.28,X=x+Math.cos(a)*2.1,Z=z+Math.sin(a)*2.1;
        if(clearOfArchitecture(X,Z,1.1))shrubs.push({...row,x:X,z:Z,y:surface(X,Z)-.36,s:.68+noise(j+832,i)*1.48,stretch:.76});
      }
    }
  }
  // Low thickets occupy the cut shoulder beside the stair and buttresses.
  for(let j=0;j<20;j++)for(let i=0;i<33;i++){
    const u=-67+i*4.2+noise(i,j)*2.7,v=15+j*3.1+noise(j,i)*2.2;
    if(Math.abs(u)<8.3||Math.hypot(Math.abs(u)-15.2,v-6.8)<13||
      Math.hypot(Math.abs(u)-38.6,v+5.2)<12||noise(i+38,j)<.21)continue;
    const [x,z]=forward(u,v);
    if(nearest(x,z,walls[0])<3.6||nearest(x,z,walls[1])<3.6)continue;
    const size=1.24+noise(i,j+75)**1.38*2.76;
    shrubs.push({x,z,y:surface(x,z)-.42,s:size,angle:j+i,stretch:.87,value:.75+noise(i+43,j)*.44});
  }
  for(const [u,v,s] of [[-30,-31,3.25],[8,-44,3.6],[-11,-74,4.13],[26,-67,3.96],[-15,-115,3.2],[4,-174,2.9]]){
    const [x,z]=forward(u,v),court=terraces.find(p=>Math.abs(v-p.v)<p.d/2)!;
    near[0].push({x,z,y:court.y-.02,s,angle:u,stretch:.95,value:1.04});
  }
  for(const [i,rows] of near.entries())group.add(instance(cards(true,i+1),foliage,rows,true));
  for(const [i,rows] of distant.entries())group.add(instance(cards(false,i+11),foliage,rows,false));
  group.add(instance(cards(false,54),foliage,shrubs,false));
  group.add(instance(branches(),materials.bark,near.flat(),true));
  return {group,foliage,foliageMap,trees:near.flat().length+distant.flat().length,shrubs:shrubs.length};
}

export function outcrops(materials:Materials,surface:(x:number,z:number)=>number){
  const geo=new DodecahedronGeometry(1,1), pos=geo.attributes.position,uv=geo.attributes.uv;
  const tones:number[]=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const notch=noise(Math.round(x*97),Math.round(z*91+y*7));
    const fault=Math.sin((z+y*.8)*8.1);
    const stepped=Math.round((y+(x*.19+z*.23))*5.7)/5.7;
    pos.setXYZ(i,x*(1.28+notch*.17),stepped*(.66+notch*.25),z*.76+fault*.045);
    uv.setXY(i,(x+z*.7)*1.4,(y+z)*1.17);
    const tint=.70+notch*.23+fault*.09+(y+1)*.11;
    tones.push(tint,tint*.97,tint*.88);
  }
  geo.setAttribute('color',new Float32BufferAttribute(tones,3));
  geo.computeVertexNormals();
  const ledges:Plant[]=[];
  for(let j=-52;j<75;j++)for(let i=-49;i<83;i++){
    const x=i*6.3+(noise(i,j)-.5)*6,z=j*6.3+(noise(j+72,i)-.5)*5.3;
    const Y=surface(x,z),slope=Math.hypot(surface(x+3,z)-Y,surface(x,z+3)-Y)/3;
    const split=field(x*.59+z*.71,z*.57-x*.17,21);
    const n=noise(i+78,j+42);
    if(n<.49 || slope<.53 || split<.44)continue;
    const radius=1.15+n*n*4.64;
    if(!clearOfArchitecture(x,z,radius*.65))continue;
    ledges.push({x,z,y:Y-radius*.36,s:radius,angle:.46+split*.69,stretch:.55+n*.23,value:.76+split*.41});
  }
  for(const [u,v,r] of [[-23,26,6],[-28,29,4.1],[-31,37,4.5],[-36,40,3.8],[23,33,5.2],[26,37,4.2],[32,40,4.6],[38,49,4.2]]){
    const [x,z]=forward(u,v);
    ledges.push({x,z,y:surface(x,z)-r*.30,s:r,angle:.55,stretch:.65,value:.95});
  }
  for(let side of [-1,1])for(let i=0;i<24;i++){
    const u=side*(11+i*1.61),v=23+i*.57+noise(i,side)*10;
    const [x,z]=forward(u,v),r=2+noise(i+9,side)**1.3*3.7;
    ledges.push({x,z,y:surface(x,z)-r*.35,s:r,angle:.46,stretch:.70,value:.83+noise(i,side)*.25});
  }
  const mesh=instance(geo,materials.rock,ledges,true);
  mesh.name='Embedded fractured Aravalli stone';
  return {mesh,count:ledges.length};
}

export function sky(){
  const material=new ShaderMaterial({
    side:BackSide,depthWrite:false,fog:false,
    uniforms:{horizon:{value:new Color(0xaac1cf)},zenith:{value:new Color(0x779fbd)},sun:{value:new Vector3(-.54,.65,.54).normalize()}},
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
