import * as T from 'three';
import {gardenMaps as inherited} from '../code-first-phase-05-8f-3/garden';
export const gardenMaps={
  ...inherited,
  quay:{source:'plaster',tint:0xffdaab,scale:3.8,normal:.28},
  court:{source:'plaster',tint:0xffd49c,scale:3.4,normal:.26},
  toe:{source:'ashlar',tint:0xeaded1,scale:2.5,normal:.49},
  lime:{source:'plaster',tint:0xfff6e8,scale:2.6,normal:.17},
  path:{source:'paving',tint:0xfff4ed,scale:2.65,normal:.28},
  jali:{source:'ashlar',tint:0xcd8072,scale:1.5,normal:.24},
  earth:{source:'soil',tint:0xe1c5ac,scale:1.45,normal:.5},
};

// Tileable mineral field. Independent octaves, no lighting or colour baked in.
export function mineral(){
  const n=512,data=new Uint8Array(n*n);
  let seed=4721;
  const values=new Float32Array(n*n);
  for(let period=4;period<=512;period*=2){
    const grid=Float32Array.from({length:period**2},()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)-.5);
    const at=(x:number,y:number)=>grid[(x%period)+period*(y%period)];
    const ease=(x:number)=>x*x*(3-2*x);
    for(let i=0;i<n*n;i++){
      const a=(i%n)*period/n,b=Math.floor(i/n)*period/n,x=Math.floor(a),y=Math.floor(b);
      const u=ease(a-x),v=ease(b-y);
      values[i]+=((1-v)*((1-u)*at(x,y)+u*at(x+1,y))+v*((1-u)*at(x,y+1)+u*at(x+1,y+1)))*.44*(4/period)**.32;
    }
  }
  values.forEach((v,i)=>data[i]=T.MathUtils.clamp(128+255*v,0,255));
  const tex=new T.DataTexture(data,n,n,T.RedFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}
const masonry=`
  vec2 face=vec2(site.x+site.z,site.y);
  float height=site.y-datum;
  float cloud=field(face*.050);
  float pock=field(face*.62+cloud*.07);
  float thread=field(face*vec2(.48,.039)+.029*pock);
  float stream=field(face*vec2(.123,.024)+.059*cloud);
  float edge=site.y<3.3?3.28:site.y<4.84?4.83:site.y<7.06?7.04:9.20;
  float run=max(0.,edge-site.y);
  float path=smoothstep(.52,.81,.49*thread+.37*stream+.14*pock);
  float drip=path*exp(-run*(1.13+3.3*(1.-path)));
  float tide=height+.24*(pock-.5)+.64*(cloud-.5)+.14*(thread-.5);
  float wet=1.-smoothstep(.04,.55,tide);
  float salt=(1.-smoothstep(.46,.99,tide))*(.32+.56*pock);
  float damage=.44*cloud+.28*pock+.18*thread+.10*field(face*2.)+.09*(1.-smoothstep(.65,1.55,tide));
  float spall=smoothstep(.72,.795,damage+.046*drip+.054*salt);
  vec3 coat=mix(vec3(1.),diffuseColor.rgb/vec3(.42,.287,.155),.27)*baseTint;
  coat*=.82+.27*cloud+.10*pock;
  coat=mix(coat,vec3(.61,.52,.39),salt);
  coat*=mix(vec3(1.),vec3(.37,.30,.25),.64*drip+.19*path);
  vec2 brick=face/vec2(.34,.095);
  brick.x+=.5*mod(floor(brick.y),2.);
  vec2 rim=abs(fract(brick)-.5);
  float joint=smoothstep(.432,.495,max(rim.x,rim.y))*(1.-smoothstep(.14,.58,fwidth(brick.y)));
  coat=mix(coat,mix(vec3(.31,.132,.066)*(.63+pock*.73),vec3(.41,.30,.21),joint),spall);
  diffuseColor.rgb=coat*mix(vec3(1.),vec3(.32,.39,.31),wet)*exp(-vec3(.17,.13,.16)*max(0.,-height));
  cavity=(1.-.33*exp(-run*8.))*(1.-.23*wet);
  finish=.81+.15*pock-.35*wet;
`;
const flags=`
  float grain=field(site.xz*.19);
  vec2 slab=site.xz/vec2(1.08,.68);
  vec2 footprint=max(fwidth(slab),vec2(.0005));
  slab.x+=.5*mod(floor(slab.y),2.);
  float block=field(floor(slab)*.317);
  vec2 gap=(.5-abs(fract(slab)-.5))*vec2(1.08,.68);
  float r=min(gap.x,gap.y)+.004*(grain-.5);
  float aa=max(.002,max(footprint.x,footprint.y)*.48);
  float seam=(1.-smoothstep(.005-aa,.005+aa,r))*(1.-smoothstep(.02,.10,aa));
  float dust=(1.-smoothstep(.0,.063,r))*(1.-smoothstep(.04,.15,aa));
  float topFace=smoothstep(.74,.98,abs(vNormal.y*viewMatrix[1].y+vNormal.x*viewMatrix[1].x+vNormal.z*viewMatrix[1].z));
  vec3 stone=mix(vec3(1.),diffuseColor.rgb/baseMean,.38)*baseTint;
  stone*=.788+.224*block+.192*grain;
  diffuseColor.rgb=stone*(1.-topFace*(.43*seam+.106*dust));
  cavity=1.-.24*seam*topFace;
  finish=.71+.14*grain+.09*dust;
`;
export function surface(mat:T.MeshStandardMaterial,level:number,noise:T.Texture,contact:T.Texture,heights:T.Texture){
  const name=mat.name, wall=['quay','court','toe'].includes(name);
  const tint:Record<string,number[]>={
    quay:[.95,.675,.397],court:[.88,.573,.285],toe:[.48,.39,.294],
    lime:[.865,.80,.681],path:[.674,.55,.431],
  };
  mat.customProgramCacheKey=()=> 'lime4-'+name;
  mat.onBeforeCompile=s=>{
    s.uniforms.heights={value:heights};s.uniforms.mineral={value:noise};s.uniforms.cover={value:contact};s.uniforms.datum={value:level};
    s.uniforms.baseTint={value:new T.Vector3(...(tint[name]??[1,1,1]))};
    s.uniforms.baseMean={value:name==='path'?new T.Vector3(.343,.239,.176):new T.Vector3(.414,.39,.34)};
    s.vertexShader='varying vec3 site;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 point=vec4(position,1.);
      #ifdef USE_INSTANCING
        point=instanceMatrix*point;
      #endif
      site=(modelMatrix*point).xyz;`);
    const treatment=wall?masonry:name==='path'||name==='lime'?flags:name==='jali'?`
      float patina=field(vec2(site.x+site.z,site.y)*.31);
      diffuseColor.rgb=mix(vec3(.405,.154,.107),diffuseColor.rgb,.4)*(.82+.46*patina);
      finish=.77+.16*patina;`:`
      diffuseColor.rgb*=1.1+.7*field(site.xz*.41);
      finish=.94;`;
    s.fragmentShader=`varying vec3 site;
      uniform sampler2D mineral,cover,heights;
      uniform float datum;
      uniform vec3 baseTint,baseMean;
      float field(vec2 uv){return texture2D(mineral,uv).r;}
    `+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
       float cavity=1., finish=.9;
       vec3 outward=inverseTransformDirection(normalize(vNormal),viewMatrix);
       float horizon=0.;
       for(int i=0;i<12;i++){
         float t=float(i)*2.39996;
         float radius=i<7?.159:.466;
         vec2 dir=vec2(cos(t),sin(t));
         vec2 p=site.xz+outward.xz*.102+dir*radius;
         float dh=texture2D(heights,(p-vec2(190.,-30.))*vec2(.0125,-1./120.)+vec2(0.,1.)).r*15.-site.y;
         horizon+=smoothstep(.038,.038+radius,dh)*smoothstep(-.41,.04,dot(outward.xz,dir));
       }
       ${treatment}
       ${['earth','lime','path'].includes(name)?'cavity*=1.-.49*texture2D(cover,(site.xz-vec2(190.,-30.))/vec2(80.,120.)).r;':''}
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(mix(finish,roughnessFactor,.19),.4,.99);`)
    .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=cavity*(1.-.065*horizon);');
  };
}

// Inspect the actual shader inputs after mapping, without ACES or fog in the channel passes.
export function diagnostic(mat:T.MeshStandardMaterial,channel:string){
  const outputs:Record<string,string>={
    baseColor:'diffuseColor.rgb',normals:'normal*.5+.5',finish:'vec3(roughnessFactor)',
    occlusion:'vec3(ambientOcclusion)',sunMask:'vec3(getShadowMask())',
  };
  const expr=outputs[channel];if(!expr)return;
  const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-'+channel;
  mat.onBeforeCompile=(s,r)=>{
    compile.call(mat,s,r);
    const diagnosticValue=channel==='occlusion'&&key.startsWith('lime4-')?'vec3(ambientOcclusion*cavity*(1.-.065*horizon))':expr;
    s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <opaque_fragment>',`outgoingLight=${diagnosticValue};\n#include <opaque_fragment>`)
      .replace('#include <tonemapping_fragment>','').replace('#include <fog_fragment>','');
  };
}

// Height of the uppermost stone under each texel. Render once, and again after context loss.
export function relief(renderer:T.WebGLRenderer,architecture:T.Group,mobile:boolean){
  const n=mobile?768:1536;
  const target=new T.WebGLRenderTarget(n,n*1.5,{format:T.RedFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  const camera=new T.OrthographicCamera(-40,40,60,-60,.1,32);
  camera.position.set(230,18,30);camera.up.set(0,0,-1);camera.lookAt(230,0,30);
  const mat=new T.ShaderMaterial({
    vertexShader:`varying float h;
      void main(){
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        p=modelMatrix*p;h=p.y/15.;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:'varying float h;void main(){gl_FragColor=vec4(h,0.,0.,1.);}',
  });
  const pass=new T.Scene();
  function refresh(){
    const previous=renderer.getRenderTarget();
    const list=architecture.children.filter((m):m is T.Mesh=>m instanceof T.Mesh && m.material.name in gardenMaps);
    const originals=list.map(mesh=>mesh.material);
    try{
      for(const mesh of list){mesh.material=mat;pass.add(mesh)}
      renderer.setRenderTarget(target);renderer.render(pass,camera);
    }finally{
      list.forEach((mesh,i)=>{mesh.material=originals[i];architecture.add(mesh)});
      renderer.setRenderTarget(previous);
    }
  }
  return {refresh,texture:target.texture,dispose(){mat.dispose();target.dispose()}};
}
