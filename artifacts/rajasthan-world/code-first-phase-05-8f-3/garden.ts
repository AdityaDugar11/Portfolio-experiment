import * as T from 'three';
import beds from './assets/beds.json';

export const gardenMaps={
  quay:{source:'plaster',tint:0xffcf94,scale:3.3,normal:.51},
  court:{source:'plaster',tint:0xffcc8e,scale:3,normal:.39},
  toe:{source:'ashlar',tint:0xe3cab3,scale:2.65,normal:.76},
  lime:{source:'plaster',tint:0xfff1d7,scale:2,normal:.26},
  jali:{source:'ashlar',tint:0xe38e78,scale:1.3,normal:.28},
  path:{source:'paving',tint:0xffedda,scale:2.65,normal:.46},
  pool:{source:'rock',tint:0x8b9480,scale:2.2,normal:.38},
  earth:{source:'soil',tint:0xc3986c,scale:1.7,normal:.72},
};

// Site coordinates and water datum, independent of the pivot of each assembled part.
export function weather(mat:T.MeshStandardMaterial,level:number,stone:T.Texture){
  mat.customProgramCacheKey=()=> 'kyari-'+mat.name;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.quarry={value:stone};
    shader.uniforms.waterDatum={value:level};
    shader.vertexShader='varying vec3 vSite;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvSite=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 vSite; uniform sampler2D quarry; uniform float waterDatum;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 face=vec2(vSite.x+vSite.z,vSite.y);
        float coarse=texture2D(quarry,face*vec2(.081,.138)).g;
        float chip=texture2D(quarry,face*vec2(.31,.22)).r;
        float above=vSite.y-waterDatum;
        float wet=1.-smoothstep(-.12,.18+.28*coarse,above+.17*(chip-.29));
        float streak=texture2D(quarry,face*vec2(.49,.062)).g;
        float fine=texture2D(quarry,vec2(face.x*.037,face.y*.29+coarse*.39)).g;
        float wear=1.-smoothstep(.022,.068,.38*coarse+.23*chip+.21*streak+.18*fine);
        diffuseColor.rgb*=mix(vec3(2.18,2.09,1.98),vec3(1.54,1.34,1.16),wear);
        float spall=1.-smoothstep(.012,.027,chip*.65+.35*streak);
        diffuseColor.rgb*=1.-.21*spall-.12*(1.-smoothstep(.02,.09,streak))*(1.-smoothstep(.4,3.1,above));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.49,.55,.50),wet);
        diffuseColor.rgb*=exp(-vec3(.17,.13,.16)*max(0.,-above));
      `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.42,wet*.78);');
  };
}

export function planting(env:T.Group,photo:boolean){
  // The inherited preview appends one tree at the old parterre elevation. Keep all
  // other trees intact and replace only that last trunk and its eight crown lobes.
  env.traverse(o=>{
    if(!(o instanceof T.InstancedMesh))return;
    const m=new T.Matrix4();
    while(o.count>0){
      o.getMatrixAt(o.count-1,m);
      const p=new T.Vector3().setFromMatrixPosition(m);
      if(Math.hypot(p.x-246,p.z+15)>3)break;
      o.count--;
    }
  });
  let seed=15397;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const group=new T.Group();
  type Plant=[number,number,number,number,number,number,number];
  const shrubs:Plant[]=[],leaves:Plant[]=[],trunks:Plant[]=[];
  const colors:Record<string,number[]>={red:[0x8c4225,0x754224,0x8c3521,0x724324,0x616824],
    dark:[0x4e6524,0x3e591d,0x586c22,0x3a5119],sage:[0x62764a,0x425e37,0x556e3a],gold:[0x9c9d21,0x858d1b,0xa9a134,0x8c9826]};
  for(const {x,y,z,sx,sy,n,m,kind} of beds){
    const tone=colors[kind];
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const a=x+sx*(i+.5),b=y+sy*(j+.5);
      const flowers=kind==='red',size=Math.min(sx,sy);
      const clump=(u:number,v:number,r:number,c:number)=>{
        const w=r*size*(.9+.20*random());
        shrubs.push([a+u*sx,b+v*sy,z-.03,w,w*(.78+.35*random()),(.24+random()*.27)*(flowers?.77:1),c]);
      };
      const count=flowers?13:11;
      for(let k=0;k<count;k++){
        const angle=(k+random()*.55)*Math.PI*2/count,rad=.18+.115*random();
        clump(Math.cos(angle)*rad,Math.sin(angle)*rad,flowers?.117:kind==='sage'?.157:.187,tone[Math.floor(random()*tone.length)]);
      }
      clump(0,0,flowers?.136:.20,flowers?0x693421:tone[(i+j)%tone.length]);
      if(kind==='dark'||flowers){
        for(let k=0;k<4;k++){
          const sign=k%2?1:-1,dir=k<2?1:-1;
          clump(.37*sign,.37*dir,.094+random()*.023,tone[(i+k)%tone.length]);
        }
      }
      if(i&&j)clump(-.5,-.5,flowers?.14:.213,tone[(i+j+1)%tone.length]);
    }
  }
  for(const [x,y,z,r] of [[258.6,-26,4.98,4.45],[207.4,-14,4.98,1.7],[207.5,-24,4.98,1.32],
                           [207.6,-44,4.98,1.68],[214,-6.9,4.98,1.86],[239,-6.8,4.98,1.65],
                           [215,-55.84,7.22,1.9],[221,-55.84,7.22,1.68],[235,-55.84,7.22,1.64]]){
    trunks.push([x,y,z-.04,r*.083,r*.083,1.53*r,0x614730]);
    for(let i=0;i<49;i++){
      const angle=i*2.4,a=random()**.5,rad=r*(.24+random()*.24);
      leaves.push([x+r*a*Math.cos(angle),y+r*a*Math.sin(angle),z+r*(1.13+.47*(1-a*a)+random()*.31)-rad*.52,
        rad,rad*.94,rad*1.72,[0x314824,0x58712a,0x48631f,0x35491c,0x526329][i%5]]);
    }
  }
  function clusters(name:string,data:Plant[],geometry:T.BufferGeometry){
    const mat=new T.MeshStandardMaterial({roughness:.91,vertexColors:geometry.hasAttribute('color')&&photo});
    if(photo&&name!=='tree trunks'){
      mat.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 vFoliage;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nvFoliage=(instanceMatrix*vec4(position,1.)).xyz;');
        shader.fragmentShader='varying vec3 vFoliage;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          vec3 leaf=vFoliage*vec3(64.,57.,52.);
          vec3 cell=floor(leaf*.87);
          vec3 hash=fract(cell*vec3(.1031,.103,.0973));
          hash+=dot(hash,hash.yzx+33.33);
          float seed=fract((hash.x+hash.y)*hash.z);
          leaf+=2.7*vec3(sin(leaf.x*.64+leaf.z*.35),cos(leaf.z*.49-leaf.x*.36),sin(leaf.y*.37+leaf.z*.31));
          float sprig=sin(dot(leaf,vec3(.53,.84,.11))+sin(leaf.x*1.56))*cos(leaf.y*.92+leaf.z*.67);
          float grain=sin(leaf.x*2.29+leaf.z*1.18)*cos(leaf.y*1.94+sin(leaf.z*2.8));
          float tuft=sin(leaf.x*.27+leaf.z*.32)*cos(leaf.z*.21+leaf.y*.24);
          float coverage=.43*sprig+.23*grain+.29*tuft+.67*(seed-.46);
          if(coverage<-.46)discard;
          vec3 shrub=diffuseColor.rgb;
          if(shrub.r>1.7*shrub.g){
            float bud=smoothstep(.06,.39,coverage+.18*tuft);
            shrub=mix(shrub.grb*vec3(.71,.52,.73),shrub*vec3(1.95,.49,.51),bud);
          }
          diffuseColor.rgb=shrub*(1.12+.82*coverage+.34*tuft);
        `);
      };
    }
    const mesh=new T.InstancedMesh(geometry,mat,data.length);
    const dummy=new T.Object3D(),tint=new T.Color();
    data.forEach(([x,y,z,w,d,h,c],i)=>{
      dummy.position.set(x,z,-y);dummy.rotation.y=random()*Math.PI*2;
      dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,photo?tint.setHex(c).multiplyScalar(.79+random()*.42):tint.setHex(0xbab29f));
    });
    mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
    return mesh;
  }
  // A skirt shades the soil. Serrated tips break up the surface at inspection scale.
  function tuft(detail:boolean,distant=false){
    const geo=distant?new T.OctahedronGeometry(1):new T.IcosahedronGeometry(1,detail?1:0);
    const pos=geo.getAttribute('position'),rgb=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const scale=.96+.18*Math.sin(x*27+y*34-z*19);
      pos.setXYZ(i,x*scale,.46+.53*y*scale,z*scale);
      const light=.26+.77*Math.max(0,y*.88+.31)+.12*scale;
      rgb.push(light,light,light*.91);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));const normal=geo.getAttribute('normal');
    for(let i=0;i<pos.count;i++){
      const n=new T.Vector3(pos.getX(i),2*pos.getY(i)-.85,pos.getZ(i)).normalize();
      normal.setXYZ(i,n.x,n.y,n.z);
    }
    return geo;
  }
  const low=clusters('bed foliage',shrubs,tuft(false));
  const high=clusters('close foliage',shrubs,tuft(true));
  high.instanceMatrix.copy(low.instanceMatrix);high.instanceColor!.copy(low.instanceColor!);
  const crowns=clusters('tree crowns',leaves,tuft(true));
  const remote=clusters('distant beds',shrubs,tuft(false,true));
  const distantTrees=clusters('distant trees',leaves,tuft(false));
  remote.instanceMatrix.copy(low.instanceMatrix);remote.instanceColor!.copy(low.instanceColor!);
  distantTrees.instanceMatrix.copy(crowns.instanceMatrix);distantTrees.instanceColor!.copy(crowns.instanceColor!);
  clusters('tree trunks',trunks,new T.CylinderGeometry(.60,1,1,9).translate(0,.5,0));
  const centre=new T.Vector3(228,5,17);
  return {group,count:shrubs.length,update(camera:T.Camera){
    const d=camera.position.distanceTo(centre);
    const close=d<90,far=d>195;
    const change=high.visible!==close||remote.visible!==far;
    high.visible=close;low.visible=!close&&!far;
    remote.visible=distantTrees.visible=far;crowns.visible=!far;
    return change;
  }};
}

// A vertical quay doesn't shelve like the natural shore. Restrict the correction
// to the island ring, leaving the bank field and all reflection state untouched.
export function quayDepth(material:T.ShaderMaterial,ring:number[][]){
  const marker='vec3 trans=exp(';
  if(!material.fragmentShader.includes(marker))throw Error('Maota depth stage changed');
  material.uniforms.quayXY={value:ring.map(([x,y])=>new T.Vector2(x,y))};
  material.fragmentShader='uniform vec2 quayXY['+ring.length+'];\n'+material.fragmentShader.replace(marker,`
    float quayDist=10.;
    if(p.x>185. && p.x<273. && p.y> -98. && p.y<34.){
      for(int i=0;i<${ring.length};i++){
        vec2 a=quayXY[i], ab=quayXY[(i+1)%${ring.length}]-a;
        vec2 qd=p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);
        quayDist=min(quayDist,length(qd));
      }
    }
    float contact=1.-smoothstep(.0,6.8,quayDist);
    depth=mix(depth,max(depth,3.6),contact);
    `+marker).replace('vec2 refUV=','offset*=mix(.18,1.,smoothstep(0.,1.6,quayDist));\nvec2 refUV=')
    .replace('vec2 uv=vUv','body*=1.-.24*contact;\nvec2 uv=vUv');
}

// Close the clipping plane with actual exported triangle intersections, on demand.
export function sectionModel(section:typeof import('./assets/sections.json')['-19'],prior:boolean){
  const group=new T.Group();
  function face(points:number[][],color:number,z:number){
    const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    const mesh=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
    mesh.position.z=z;group.add(mesh);
  }
  face([[173,-7],...section.bed,[285.75,-7]],0x59473a,18.99);
  face([[173,-4.16],[285.75,-4.16],[285.75,.04],[173,.04]],0x477577,18.98);
  for(const {name,outline} of prior?section.before:section.proof){
    const base=/spread|platform/.test(name);
    face(outline,base?0xb87a45:/string|marble|walk|promenade/.test(name)?0xf2d7ad:0xe4ac6e,18.96);
  }
  group.visible=false;
  return group;
}
