import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type MeshStandardMaterial } from 'three';
import type { Materials } from '../code-first-phase-05-6c/materials';

function plasterWear(material:MeshStandardMaterial){
  const photographed=material.onBeforeCompile;
  material.customProgramCacheKey=()=> 'amber-058b-lime-wash';
  material.onBeforeCompile=(shader,renderer)=>{
    photographed.call(material,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',`
      #include <alphamap_fragment>
      vec2 wallPosition=vec2(vSurface.x*.71+vSurface.z*.78,vSurface.y);
      float weather=scanNoise(wallPosition*vec2(.34,.15))*.64+scanNoise(wallPosition*1.59)*.36;
      float runoff=smoothstep(.56,.85,weather);
      float patches=scanNoise(vec2(wallPosition.x*.077,wallPosition.y*.092));
      float crust=smoothstep(.53,.70,patches)*smoothstep(.54,.77,weather);
      diffuseColor.rgb*=mix(vec3(1.08,1.09,1.12),vec3(.63,.57,.55),runoff*.89);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.56+vec3(.052,.044,.038),crust*.61);
    `);
  };
}
function paintedLime(maxAnisotropy:number){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const brush=canvas.getContext('2d')!;
  brush.fillStyle='#bb9570';
  brush.fillRect(0,0,256,256);
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
    const X=col*64+32,Y=row*64+32;
    brush.lineWidth=1.4;
    brush.strokeStyle='#edd0a7';
    brush.strokeRect(X-31,Y-31,62,62);
    brush.strokeStyle='#8a5347';
    brush.beginPath();
    brush.moveTo(X,Y-26);brush.lineTo(X+27,Y);brush.lineTo(X,Y+26);
    brush.lineTo(X-27,Y);brush.closePath();brush.stroke();
    for(let i=0;i<8;i++){
      const theta=i*Math.PI/4;
      brush.fillStyle=i%2?'#486e60':'#efe1b6';
      brush.beginPath();
      brush.ellipse(X+11*Math.cos(theta),Y+11*Math.sin(theta),8,2.7,theta,0,Math.PI*2);
      brush.fill();
    }
    brush.fillStyle='#91634b';
    brush.fillRect(X-2,Y-2,4,4);
  }
  const texture=new CanvasTexture(canvas);
  texture.name='Original Amber painted lime motif';
  texture.colorSpace=SRGBColorSpace;
  texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.repeat.setScalar(3.28);
  texture.anisotropy=Math.min(maxAnisotropy,8);
  return texture;
}
export function amberMaterials(materials:Materials,maxAnisotropy:number){
  materials.plaster.color.setHex(0xffd294);
  materials.dressed.color.setHex(0xf5cea2);
  materials.trim.color.setHex(0xfff2d7);
  materials.rubble.color.setHex(0xded0bd);
  materials.timber.color.setHex(0xa38a71);
  materials.iron.color.setHex(0xffeedb);
  materials.iron.map=paintedLime(maxAnisotropy);
  materials.iron.metalness=0;
  materials.iron.roughness=.93;
  materials.plaster.normalScale.setScalar(.44);
  materials.rubble.normalScale.setScalar(.74);
  const rubbleResponse=materials.rubble.onBeforeCompile;
  materials.rubble.customProgramCacheKey=()=> 'amber-058b-ochre-rubble';
  materials.rubble.onBeforeCompile=(shader,renderer)=>{
    rubbleResponse.call(materials.rubble,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',`
      #include <alphamap_fragment>
      float beddingTone=scanNoise(vec2(vSurface.x+vSurface.z*.43,vSurface.y)*vec2(.19,.29));
      diffuseColor.rgb=diffuseColor.rgb*vec3(1.18,1.14,1.10)+vec3(.042,.029,.017)*(0.69+beddingTone*.32);
    `);
  };
  materials.trim.normalScale.setScalar(.32);
  materials.dressed.roughness=.94;
  materials.trim.roughness=.86;
  materials.dressed.aoMap=materials.dressed.roughnessMap;
  materials.dressed.aoMapIntensity=.30;
  materials.plaster.aoMap=materials.plaster.roughnessMap;
  materials.plaster.aoMapIntensity=.18;
  materials.paving.onBeforeCompile=()=>{};
  materials.paving.customProgramCacheKey=()=> 'amber-058b-photographic-paving';
  materials.paving.color.setHex(0xe4ddd1);
  materials.paving.normalScale.setScalar(.62);
  materials.terrain.normalScale.setScalar(.87);
  materials.garden.color.setHex(0x77874b);
  plasterWear(materials.plaster);
  return materials.iron.map;
}
