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
  const unchanged=kumbh.root.children.filter(x=>x.name!=='05.7D repaired gate junctions');
  return {kumbhalgarh:await structureEvidence(unchanged),atlasPlants:await structureEvidence([vegetation.root]),
    roof:await roofEvidence()};
}
async function repairEvidence(){
  const {structureEvidence}=await import(ARCHIVE_MAPPING_MODULE);
  const group=kumbh.root.getObjectByName('05.7D repaired gate junctions');
  let bad=0;
  group.traverse(obj=>{
    if(!obj.isMesh)return;
    for(const attribute of ['position','normal','uv']){
      for(const number of obj.geometry.attributes[attribute].array)if(!Number.isFinite(number))bad++;
    }
  });
  const bounds=new T.Box3().setFromObject(group);
  const parent=new T.Box3();
  for(const child of kumbh.root.children)if(child!==group)parent.expandByObject(child);
  return {bad,within:parent.containsBox(bounds),shapes:await structureEvidence(group.children)};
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

const model=String.raw`
const lightRead=()=>({sun:sun.intensity,hemi:sky.intensity,fill:fill.intensity,
  sunColor:sun.color.getHexString(),skyColor:sky.color.getHexString(),groundColor:sky.groundColor.getHexString(),
  exposure:gpu.toneMappingExposure,direction:sun.position.clone().sub(sun.target.position).normalize().toArray(),
  shadowMap:sun.shadow.mapSize.toArray()});
function matchPose(pose){
  const factor=closeProfile?kScale:presentationScale;
  const basis=kGround.origin.clone().add(new T.Vector3(0,closeProfile?0:-103*factor,0));
  const toWorld=values=>new T.Vector3().fromArray(values).multiplyScalar(factor).add(basis);
  camera.position.copy(toWorld(pose.eye));
  controls.target.copy(toWorld(pose.target));
  if(pose.up)camera.up.fromArray(pose.up);
  else camera.up.set(0,1,0);
  camera.fov=pose.fov;
  camera.lookAt(controls.target);
  camera.updateProjectionMatrix();
  draw();
}
function lightTest(mode){
  const use=field=>mode===true||mode===field;
  const factor=closeProfile?kScale:presentationScale;
  sun.color.set(use('sun')?0xffe2b0:0xfff1da);
  sun.intensity=use('sun')?3.38:2.7;
  fill.intensity=use('fill')?0:.95;
  sky.intensity=use('hemi')?1.38:.82;
  sky.color.set(use('hemi')?0xd9e8ff:0xe4edf7);
  sky.groundColor.set(use('hemi')?0x9a815d:0x887461);
  gpu.toneMappingExposure=use('exposure')?1.04:.98;
  sun.target.position.copy(kGround.origin).addScaledVector(new T.Vector3(121,closeProfile?93:-10,89),factor);
  const orientation=use('direction')?new T.Vector3(126,306,470):new T.Vector3(-660,510,-90);
  sun.position.copy(sun.target.position).add(orientation.setLength(550*factor));
  const span=540*factor;
  Object.assign(sun.shadow.camera,{left:-span,right:span,bottom:-span,top:span,near:8*factor,far:1600*factor});
  sun.shadow.camera.updateProjectionMatrix();
  gpu.shadowMap.needsUpdate=true;
  draw();
}
function inspectConnections(hidden=false){
  const groups=kumbh.root.children.filter(g=>/Cinematic entrance|Interpretive stepped|Detailed defensive|Seat.*connector|Gateway sequence|05.7D repaired/.test(g.name));
  const colour=own(new T.MeshBasicMaterial({color:0xffb744,wireframe:true,toneMapped:false}));
  const originals=[];
  for(const group of groups)group.traverse(obj=>{
    if(obj.isMesh){originals.push([obj,obj.material]);obj.material=colour;}
  });
  const points=[];
  const factor=closeProfile?kScale:presentationScale;
  const origin=kGround.origin.clone().add(new T.Vector3(0,closeProfile?0:-103*factor,0));
  const point=(p,y)=>new T.Vector3(p[0],y,p[1]).multiplyScalar(factor).add(origin);
  for(const [p,y,color] of [[forward(0,-5.4),85,0xff00d8],[forward(-2,-20),94.97,0xff00d8],[[141,188],93,0x00fff0],
    [forward(-20,-1),92,0x00fff0],[[211,175],91,0x35ff75],[[203,198],89,0x35ff75]]){
    const sphere=new T.Mesh(own(new T.SphereGeometry(factor*.8,12,8)),own(new T.MeshBasicMaterial({color,depthTest:false,toneMapped:false})));
    sphere.position.copy(point(p,y));scene.add(sphere);points.push(sphere);
  }
  if(hidden)for(const group of groups)group.visible=false;
  draw();
  for(const [object,m] of originals)object.material=m;
  scene.remove(...points);
}
`;

export async function installAudit(page){
  await page.route('**/preview.ts',async route=>{
    const response=await route.fetch();
    const body=await response.text();
    const library=body.match(/await import\(("[^"]*code-first-phase-05-6c\/materials\.ts")\)/)?.[1];
    if(!library||!body.includes('nativeEvidence: kumbh.nativeEvidence')||!body.includes('let profiling = false;'))throw new Error('Unsupported preview response');
    const notes=audit.replaceAll('ARCHIVE_MAPPING_MODULE',library.replace('materials.ts','mapping.ts'))+model;
    const text=body.replace('let profiling = false;','let profiling = false;\n'+notes)
      .replace('nativeEvidence: kumbh.nativeEvidence,','nativeEvidence: kumbh.nativeEvidence, inspectNative, isolateArchitecture, sceneEvidence, repairEvidence, channelSharing, lightRead, matchPose, lightTest, inspectConnections,');
    await route.fulfill({response,body:text});
  });
}
