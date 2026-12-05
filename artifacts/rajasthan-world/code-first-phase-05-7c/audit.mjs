// Browser-only inspection. Intercepted modules and captures stay outside archived phases.
const hook=String.raw`
const architecturalSlots=['rubble','dressed','trim','plaster','paving','timber'];
const oldSlots=Object.fromEntries(architecturalSlots.map(key=>[key,photos.materials[key]]));
const usages=[];
kumbh.root.traverse(object=>{
  if(!object.isMesh)return;
  const key=architecturalSlots.find(k=>object.material===oldSlots[k]);
  if(key)usages.push([object,key]);
});
let scanned;
const branchCache=new Map();
async function materialBranch(branch){
  if(branch==='a'){
    for(const [object,key] of usages)object.material=oldSlots[key];
    draw();
    return;
  }
  if(!branchCache.has(branch)){
    if(branch!=='b'&&!scanned){
      const library=await import(ARCHIVE_MATERIAL_MODULE);
      scanned=(await library.makeMaterials('refined',gpu.capabilities.getMaxAnisotropy())).materials;
      Object.values(scanned).forEach(own);
      library.materialTextures(scanned).forEach(own);
    }
    const materials={};
    for(const key of architecturalSlots){
      const prev=oldSlots[key];
      const source=scanned?.[key];
      const m=own((branch.startsWith('d')?source:prev).clone());
      if(['c','c-normal','c-arm','c-ao','c-2k'].includes(branch)){
        if(branch!=='c-arm'){
          m.normalMap=source.normalMap;
          m.normalScale.copy(source.normalScale);
        }
        if(branch!=='c-normal'){
          m.roughnessMap=source.roughnessMap;
          m.roughness=source.roughness;
        }
        if(branch==='c-ao'){
          m.aoMap=source.aoMap;
          m.aoMapIntensity=source.aoMapIntensity;
        }
        if(branch==='c-2k')m.map=source.map;
      }
      if(branch==='d'){
        const origin=kGround.origin, factor=presentationScale;
        m.customProgramCacheKey=()=> '057c-archive-d-'+source.customProgramCacheKey();
        m.onBeforeCompile=(shader,renderer)=>{
          source.onBeforeCompile(shader,renderer);
          shader.uniforms.dOrigin={value:origin};
          shader.uniforms.dScale={value:factor};
          shader.vertexShader='uniform vec3 dOrigin; uniform float dScale;\n'+shader.vertexShader
            .replace('vCraft=position;','vCraft=position/dScale;')
            .replace('vSurface=(modelMatrix*surfacePosition).xyz;','vSurface=((modelMatrix*surfacePosition).xyz-dOrigin)/dScale;');
        };
      }
      materials[key]=m;
    }
    branchCache.set(branch,materials);
  }
  for(const [object,key] of usages)object.material=branchCache.get(branch)[key];
  draw();
}
async function orientation(){
  if(!scanned)await materialBranch('c');
  const img=oldSlots.rubble.map.image, source=scanned.rubble.map.image;
  const w=32,h=32,m=document.createElement('canvas');
  m.width=w;m.height=h;
  const ctx=m.getContext('2d');
  const sample=(value,flip)=>{
    ctx.setTransform(1,0,0,flip?-1:1,0,flip?h:0);
    ctx.drawImage(value,0,0,w,h);
    return ctx.getImageData(0,0,w,h).data;
  };
  const bitmap=sample(img,true), correct=sample(source,false), wrong=sample(source,true);
  const distance=(a,b)=>Array.from(a).reduce((sum,x,i)=>sum+Math.abs(x-b[i]),0)/a.length;
  return {oppositeImageOrientation:distance(bitmap,correct),sameImageOrientation:distance(bitmap,wrong),bitmapFlipY:oldSlots.rubble.map.flipY,
    htmlFlipY:scanned.rubble.map.flipY,bitmapSize:[img.width,img.height],htmlSize:[source.width,source.height]};
}
`;
const audit=String.raw`
const inspectedSlots=['rubble','dressed','trim','plaster','paving','timber'];
const baseArchitectural=new Set(inspectedSlots.map(key=>photos.materials[key]));
const isArchitectural=object=>object.isMesh&&(baseArchitectural.has(object.material)||
    object.material?.name?.startsWith('Kumbhalgarh '));
function isolateArchitecture(hidden){
  kumbh.root.traverse(object=>{if(isArchitectural(object))object.layers[hidden?'disable':'enable'](0);});
  gpu.shadowMap.needsUpdate=true;
  // The builders group all visible geometry as separate meshes. Preserve their parent visibility for Ram Pol.
  draw();
}
function inspectNative(pose){
  if(!closeProfile)throw new Error('Material inspection requires the native profile');
  kumbhCamera(pose.eye,pose.target,pose.fov);
  controls.target.copy(target);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  controls.update();
  draw();
}
async function sha(array){
  const digest=await crypto.subtle.digest('SHA-256',new Uint8Array(array.buffer,array.byteOffset,array.byteLength));
  return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
async function roofEvidence(){
  const atlas=terrain.tiles[0];
  const shared={};
  for(const name of Object.keys(atlas.attributes).sort())shared[name]=await sha(atlas.attributes[name].array);
  const tiles=[];
  for(const tile of terrain.tiles)tiles.push([tile.name,await sha(tile.index.array)]);
  return {shared,tiles,wall:await sha(terrain.wall.getAttribute('position').array)};
}
async function sceneEvidence(){
  const { structureEvidence }=await import(ARCHIVE_MAPPING_MODULE);
  return {kumbhalgarh:await structureEvidence([kumbh.root]),atlasPlants:await structureEvidence([vegetation.root]),
    roof:await roofEvidence()};
}
function channelSharing(){
  const maps=new Set(), normals=new Set(), packed=new Set(), all=new Set(), meshCounts={};
  kumbh.root.traverse(object=>{
    if(!isArchitectural(object))return;
    const m=object.material;
    maps.add(m.map);normals.add(m.normalMap);packed.add(m.roughnessMap);all.add(m);
    meshCounts[m.name]=(meshCounts[m.name]??0)+1;
  });
  return {maps:maps.size,normals:normals.size,packed:packed.size,materials:all.size,meshCounts};
}
`;

export async function installAudit(page,diagnostic=false){
  await page.route('**/preview.ts',async route=>{
    const response=await route.fetch();
    const body=await response.text();
    const library=body.match(/await import\(("[^"]*code-first-phase-05-6c\/materials\.ts")\)/)?.[1];
    if(!library||!body.includes('nativeEvidence: kumbh.nativeEvidence')||!body.includes('let profiling = false;')){
      throw new Error('Unsupported preview response');
    }
    const notes=audit.replace('ARCHIVE_MAPPING_MODULE',library.replace('materials.ts','mapping.ts'))+
      (diagnostic?hook.replace('ARCHIVE_MATERIAL_MODULE',library):'');
    const methods='inspectNative, isolateArchitecture, sceneEvidence, channelSharing, '+
      (diagnostic?'materialBranch, orientation, ':'');
    const text=body.replace('let profiling = false;','let profiling = false;\n'+notes)
      .replace('nativeEvidence: kumbh.nativeEvidence,','nativeEvidence: kumbh.nativeEvidence, '+methods);
    await route.fulfill({response,body:text});
  });
}
