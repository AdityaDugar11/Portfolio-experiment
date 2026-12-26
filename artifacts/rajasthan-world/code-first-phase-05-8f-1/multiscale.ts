import * as T from 'three';
type Maps={map:T.Texture;normal:T.Texture;arm:T.Texture};
type Shader=Parameters<T.MeshStandardMaterial['onBeforeCompile']>[0];
type Layer='base'|'macro'|'medium'|'micro'|'combined';
export const treatments:Record<string,{tint:number;macro:number;runoff:number;wear:number;micro:number;gain:number}> = {
  base:{tint:0xe9d1aa,macro:.30,runoff:.19,wear:.30,micro:.24,gain:1.18},
  dressed:{tint:0xf1dfbf,macro:.17,runoff:.10,wear:.12,micro:.22,gain:1.12},
  red:{tint:0xc39374,macro:.15,runoff:.07,wear:.10,micro:.19,gain:1},
  ochre:{tint:0xe4c28c,macro:.28,runoff:.23,wear:.24,micro:.32,gain:1.08},
  cream:{tint:0xece1ca,macro:.22,runoff:.17,wear:.18,micro:.27,gain:1},
  wood:{tint:0xf1e4cd,macro:.21,runoff:.10,wear:.13,micro:.12,gain:1.60},
  roof:{tint:0xd9d6ce,macro:.24,runoff:.04,wear:.32,micro:.26,gain:1.58},
  paving:{tint:0xe8deca,macro:.20,runoff:.04,wear:.24,micro:.23,gain:1.55},
  rock:{tint:0xc7b9a6,macro:.26,runoff:.07,wear:.15,micro:.25,gain:1},
  fresco:{tint:0xd3b486,macro:.13,runoff:.08,wear:.10,micro:.16,gain:1},
  green_inlay:{tint:0x71917d,macro:.10,runoff:.03,wear:.05,micro:.10,gain:1},
};
const noise = `
float hash3(vec3 p) { p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float materialNoise(vec3 p) {
 vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 float a=mix(hash3(i),hash3(i+vec3(1.,0.,0.)),f.x);
 float b=mix(hash3(i+vec3(0.,1.,0.)),hash3(i+vec3(1.,1.,0.)),f.x);
 float c=mix(hash3(i+vec3(0.,0.,1.)),hash3(i+vec3(1.,0.,1.)),f.x);
 float d=mix(hash3(i+vec3(0.,1.,1.)),hash3(i+vec3(1.,1.,1.)),f.x);
 return mix(mix(a,b,f.y),mix(c,d,f.y),f.z);
}
float filteredNoise(vec3 p) {
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 return mix(materialNoise(p),.5,smoothstep(.35,1.4,footprint));
}
`;
function world(shader:Shader,baseMask:boolean){
  const attr=baseMask?'attribute float partBase; attribute float exposureClass; varying float vPartBase; varying float vExposure;\n':'';
  shader.vertexShader=attr+'varying vec3 vMaterialWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec4 materialPosition=vec4(position,1.);
    #ifdef USE_INSTANCING
    materialPosition=instanceMatrix*materialPosition;
    #endif
    vMaterialWorld=(modelMatrix*materialPosition).xyz;
    ${baseMask?'vPartBase=partBase; vExposure=exposureClass;':''}`);
  shader.fragmentShader=(baseMask?'varying float vPartBase; varying float vExposure;\n':'')+'varying vec3 vMaterialWorld;\n'+noise+shader.fragmentShader;
}
const value=(n:number)=>n.toFixed(4);
export function refineMaterial(mat:T.MeshStandardMaterial,layer:Layer,map:Maps,wall:Maps|undefined,grain:Maps|undefined,atlas?:T.DepthTexture){
 const s=treatments[mat.name]; if(!s)return;
 const macro=layer==='combined'||layer==='macro', medium=layer==='combined'||layer==='medium', micro=layer==='combined'||layer==='micro';
 const facade=atlas&&['ochre','cream','dressed','base','fresco'].includes(mat.name);
 const pigments:Record<string,number>={ochre:0xfbc574,cream:0xffebc6,dressed:0xffddaa,base:0xd6b48b,roof:0xd7cabc,paving:0xe5e2db,fresco:0xffda96};
 mat.color.set(facade?pigments[mat.name]:s.tint);
 mat.onBeforeCompile=shader=>{
   world(shader,true);
   if(atlas){
     shader.uniforms.shelterMap={value:atlas};
     shader.fragmentShader='uniform sampler2D shelterMap;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
        vec2 planUV=vec2(vMaterialWorld.x,-vMaterialWorld.z)/376.+.5;
        float cover=0.;
        for(int i=0;i<8;i++){
          float a=float(i)*2.39996;
          float r=.24+.158*float(i);
          float height=128.*(1.-texture2D(shelterMap,planUV+vec2(cos(a),sin(a))*(r/376.)).x);
          cover+=smoothstep(.08,.75*r+.14,height-vMaterialWorld.y);
        }
        cover*=.125*step(max(abs(planUV.x-.5),abs(planUV.y-.5)),.496);
        reflectedLight.indirectDiffuse*=1.-.32*cover;
        reflectedLight.indirectSpecular*=1.-.38*cover;
     `);
   }
   if(grain&&micro){
     shader.uniforms.grainMap={value:grain.normal};
     shader.fragmentShader='uniform sampler2D grainMap;\n'+shader.fragmentShader;
   }
   if(wall&&mat.name==='base'){
     shader.uniforms.wallScan={value:wall.map};
     shader.fragmentShader='uniform sampler2D wallScan;\n'+shader.fragmentShader;
   }
   const wood=mat.name==='wood', floor=mat.name==='roof'||mat.name==='paving';
   const plaster=['ochre','cream','fresco','green_inlay'].includes(mat.name);
   const weather=`
     vec3 p=vMaterialWorld;
     float broad=filteredNoise(p/${wood?'vec3(.4,2.2,.4)':'vec3(5.1,4.4,5.1)'});
     float wearPatch=filteredNoise(p/1.85);
     float streak=filteredNoise(p/vec3(.65,5.4,.65));
     float baseDirt=(1.-smoothstep(.06,.85,vPartBase))*smoothstep(.37,.77,wearPatch);
     float runoff=smoothstep(.52,.86,streak)*smoothstep(.30,.65,broad);
     float weather=1.+(broad-.5)*${value(s.macro)}+(wearPatch-.5)*${value(s.macro*.55)}
       -runoff*${value(s.runoff*.72)}*vExposure-baseDirt*${value(s.wear)}*vExposure;
     ${facade?`
     float stain=filteredNoise(p/vec3(.23,3.65,.23)+vec3(11.3,0.,5.8));
     float salt=filteredNoise(vec3(p.x*.87+p.z*.49,p.y+p.x*.31,p.z*.87-p.x*.49)/.36+vec3(2.,7.2,3.));
     float aggregate=filteredNoise(p/.086);
     float ragged=wearPatch*.27+salt*.33+aggregate*.40;
     float damp=(1.-smoothstep(.05,2.3,vPartBase))*smoothstep(.33,.69,ragged);
     float drain=smoothstep(.55,.83,stain)*smoothstep(.30,.74,wearPatch);
     float spall=smoothstep(.627,.755,ragged+.068*drain+.04*damp);
     weather*=clamp(1.105+(broad-.5)*.18+(wearPatch-.5)*.11-
       vExposure*(.16*drain+.17*damp+.23*spall),.63,1.32);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.88,.89,.90),spall);
     `:''}
     diffuseColor.rgb *= weather;
     ${atlas&&mat.name==='fresco'?`
     // Original foliate stencil restricted to the court-facing lime finish.
     vec2 cell=vec2(p.x,p.y-54.)*2.15;
     vec2 tile=fract(cell)-.5;
     float theta=atan(tile.y,tile.x);
     float petal=abs(length(tile)-(.19+.082*cos(8.*theta)));
     float edge=clamp(fwidth(petal),.003,.10);
     float ink=(1.-smoothstep(.012,.019+edge,petal))*(1.-smoothstep(.04,.17,fwidth(cell.x)));
     float leaf=1.-smoothstep(.015,.04+edge,abs(abs(tile.x)+abs(tile.y)-.47));
     vec3 pattern=mix(vec3(1.),vec3(.48,.28,.19),ink);
     pattern=mix(pattern,vec3(.19,.48,.32),leaf*.76);
     diffuseColor.rgb*=mix(vec3(1.),pattern,step(p.z,-2.4)*smoothstep(.10,.63,broad));
     `:''}
     ${floor?'diffuseColor.rgb*=.86+.22*filteredNoise(p/vec3(1.4,9.,4.5));':''}
     ${plaster?'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.77,.72,.64),smoothstep(.72,.91,wearPatch)*.32);':''}
   `;
   const mediumCode=`
   #ifdef USE_MAP
     vec3 alt=texture2D(map,vMapUv+vec2(.371,.613)).rgb;
     float blend=filteredNoise(vMaterialWorld/3.4);
     ${plaster||wood?'diffuseColor.rgb=mix(diffuseColor.rgb,alt*diffuse,blend*.21);': 'diffuseColor.rgb*=.87+.26*filteredNoise(vMaterialWorld/vec3(.47,.34,.47));'}
     ${wall&&mat.name==='base'?'float rugged=dot(texture2D(wallScan,vMapUv*.52).rgb,vec3(.2126,.7152,.0722)); diffuseColor.rgb*=mix(.82,1.18,clamp(rugged*2.,0.,1.));':''}
   #endif
   `;
   // Layer controls preserve the underlying photographic PBR calibration in every mode.
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      diffuseColor.rgb *= ${value(s.gain)};
      ${macro?weather:''}
      ${medium?mediumCode:''}
      ${micro?'float fine=filteredNoise(vMaterialWorld/'+(wood?'vec3(.025,.29,.025)':'vec3(.055)')+'); diffuseColor.rgb*=1.+(fine-.5)*'+value(s.micro*.27)+';':''}`);
   if(atlas)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     reflectedLight.indirectDiffuse*=1.38;
   `);
   if(macro||micro) shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor${macro?'+(1.-weather)*.26':''}${micro?'+(fine-.5)*.16':''},.43,1.);`);
   if(micro) shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',
     T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;',`mapN.xy *= normalScale;
        vec3 fineN=texture2D(${grain&&!wood?'grainMap':'normalMap'},vNormalMapUv*${wood?'vec2(3.0,1.7)':'vec2(4.2)'}+vec2(.19,.37)).xyz*2.-1.;
        mapN.xy+=fineN.xy*${value(s.micro)};`));
 };
 mat.customProgramCacheKey=()=>mat.name+(atlas?'-F1-':'-E1-')+layer;
}
export function refineTerrain(mat:T.MeshStandardMaterial,soil:Maps,layer:Layer){
 const macro=layer==='combined'||layer==='macro', medium=layer==='combined'||layer==='medium', micro=layer==='combined'||layer==='micro';
 mat.onBeforeCompile=shader=>{
   world(shader,false);
   shader.uniforms.soilMap={value:soil.map};
   shader.uniforms.soilNormal={value:soil.normal};
   shader.uniforms.soilRough={value:soil.arm};
   shader.vertexShader='attribute float rockBlend; varying float vRock;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRock=rockBlend;');
   shader.fragmentShader='uniform sampler2D soilMap,soilNormal,soilRough; varying float vRock;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 p=vMaterialWorld;
    float field=filteredNoise(p/14.);
    float flecks=filteredNoise(p/2.8);
    float stone=smoothstep(.20,.87,vRock*.36+field*.43+flecks*.35);
    float green=smoothstep(.31,.63,field*.56+flecks*.27+smoothstep(-.04,.10,diffuseColor.g-diffuseColor.r*.80)*.22)*(1.-stone*.9);
    vec2 groundUv=p.xz/3.3;
    vec3 soilRGB=texture2D(soilMap,groundUv).rgb;
    vec3 rockRGB=texture2D(map,vMapUv).rgb;
    vec3 gravel=mix(soilRGB,rockRGB,smoothstep(.50,.82,flecks)*.55);
    float soilTone=dot(gravel,vec3(.22,.70,.08));
    float rockTone=dot(rockRGB,vec3(.22,.70,.08));
    float grains=dot(texture2D(soilMap,groundUv*3.1).rgb,vec3(.22,.70,.08));
    vec3 dry=vec3(.46,.36,.25)*(.70+soilTone*2.4);
    vec3 stony=vec3(.44,.405,.35)*(.62+rockTone*2.8);
    vec3 earth=mix(dry,stony,stone);
    vec3 grass=mix(vec3(.17,.225,.095),vec3(.31,.36,.17),flecks)*(.74+soilTone*1.7);
    diffuseColor.rgb=mix(earth,grass,green*.70);
    ${macro?'diffuseColor.rgb*=.89+.22*field;':''}
    ${medium?'diffuseColor.rgb*=(.87+.26*flecks)*(.84+.65*grains);':''}
    ${micro?'diffuseColor.rgb*=.96+.08*filteredNoise(p/.14);':''}
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`float rockR=texture2D(roughnessMap,vRoughnessMapUv).g; float roughnessFactor=mix(texture2D(soilRough,groundUv).g,rockR,stone);`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',
     T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;',`vec3 soilN=texture2D(soilNormal,groundUv).xyz*2.-1.; mapN=mix(soilN,mapN,stone); mapN.xy*=normalScale;`));
 };
 mat.customProgramCacheKey=()=> 'terrain-E1-'+layer;
 mat.aoMap=null;
}
