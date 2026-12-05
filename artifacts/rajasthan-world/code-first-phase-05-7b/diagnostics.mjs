// Intercept only the test page's transpiled module. Historic files and servers receive no writes.
const diagnosticCode=String.raw`
const debugMaterial = own(new T.MeshBasicMaterial({color:0xff00ff,toneMapped:false}));
let diagnosticMode = 'plain';
function primary(root) {
  return root.children.filter(item=>/Cinematic entrance|Interpretive stepped|Palace ranges|Palace roof/.test(item.name));
}
function applyDiagnostic() {
  const undo=[];
  const hide=obj=>{const b=obj.visible; obj.visible=false; undo.push(()=>{obj.visible=b;});};
  if (diagnosticMode==='vegetation') {
    hide(vegetation.root);
    kumbh.root.children.filter(item=>item.type==='InstancedMesh'||/woodland|outcrop/i.test(item.name)).forEach(hide);
  }
  if(diagnosticMode==='shadow'){
    kumbh.root.traverse(item=>{
      if(!item.isMesh||!item.receiveShadow)return;
      item.receiveShadow=false;
      undo.push(()=>{item.receiveShadow=true;});
    });
  }
  if (diagnosticMode==='walls') {
    kumbh.root.children.filter(item=>!/Simplified distant F1/.test(item.name)).forEach(hide);
  }
  if (diagnosticMode.startsWith('core')||diagnosticMode==='architecture') {
    if(diagnosticMode==='core-unoccluded')scene.children.filter(item=>/^Rajasthan base tile/.test(item.geometry?.name??'')).forEach(hide);
    const roots=diagnosticMode==='architecture'
      ?kumbh.root.children.filter(item=>item.isGroup&&!/woodland/i.test(item.name))
      :primary(kumbh.root);
    for(const root of roots)root.traverse(item=>{
      if(!item.isMesh)return;
      const saved=item.material;
      item.material=debugMaterial;
      undo.push(()=>{item.material=saved;});
    });
  }
  return ()=>undo.reverse().forEach(fn=>fn());
}
function prominence() {
  camera.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  const p=new T.Vector3();
  function bounds(roots) {
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    function visit(item) {
      if(!item.visible)return;
      if(item.isMesh&&!item.isInstancedMesh) {
        const pos=item.geometry.getAttribute('position');
        for(let i=0;i<pos.count;i++) {
          p.fromBufferAttribute(pos,i).applyMatrix4(item.matrixWorld).project(camera);
          const x=(p.x+1)*canvas.width/2,y=(1-p.y)*canvas.height/2;
          x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y);
        }
      }
      item.children.forEach(visit);
    }
    roots.forEach(visit);
    return {rect:[x0,y0,x1,y1],width:x1-x0,height:y1-y0};
  }
  const core=primary(kumbh.root);
  let terrainArea=0;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(const tile of terrain.tiles){
    const mark=tile.getAttribute('kumbhRelief')??tile.getAttribute('kumbhGround');
    const pos=tile.getAttribute('position'),idx=tile.index;
    if(!mark)continue;
    for(let i=0;i<idx.count;i+=3){
      const x=idx.getX(i), y=idx.getX(i+1), z=idx.getX(i+2);
      if(mark.getX(x)+mark.getX(y)+mark.getX(z)<.15)continue;
      a.fromBufferAttribute(pos,x);b.fromBufferAttribute(pos,y).sub(a);c.fromBufferAttribute(pos,z).sub(a);
      terrainArea+=Math.abs(b.x*c.z-b.z*c.x)/2;
    }
  }
  return {terrainArea,
    core:bounds(core),gate:bounds(core.filter(item=>/Cinematic/.test(item.name))),
    palace:bounds(core.filter(item=>/Palace/.test(item.name))),
    junagarh:bounds([junagarh.group]),mehrangarh:bounds(mehr.root.children.slice(0,1)),
    outerBounds:new T.Box3().setFromObject(kumbh.root.children.find(item=>/Simplified distant F1/.test(item.name))).getSize(p).toArray(),
    environmentBounds:kumbh.root.children.filter(item=>item.isInstancedMesh||/woodland/i.test(item.name)).map(item=>({name:item.name,bounds:new T.Box3().setFromObject(item).getSize(p).toArray()})),
  };
}
function coreMask(mode){
  diagnosticMode=mode;
  draw();
  const pixels=new Uint8Array(canvas.width*canvas.height*4);
  gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  let n=0,minX=canvas.width,minY=canvas.height,maxX=0,maxY=0;
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i]<211||pixels[i+1]>41||pixels[i+2]<211)continue;
    const x=(i/4)%canvas.width,y=canvas.height-1-Math.floor(i/4/canvas.width);
    minX=Math.min(x,minX);minY=Math.min(y,minY);maxX=Math.max(x,maxX);maxY=Math.max(y,maxY);n++;
  }
  diagnosticMode='plain';
  draw();
  return {pixels:n,rect:[minX,minY,maxX,maxY],width:maxX-minX+1,height:maxY-minY+1};
}
`;
export async function installDiagnostic(page) {
  await page.route('**/preview.ts',async route=>{
    const response=await route.fetch();
    const body=await response.text();
    const draw='draw';
    if(!draw)throw new Error('Missing draw function');
    const next=body.replace(/let profiling\s*=\s*false;/,m=>m+'\n'+diagnosticCode)
      .replace('gpu.render(scene, camera);','const restoreDiagnostic=applyDiagnostic(); try { gpu.render(scene, camera); } finally { restoreDiagnostic(); }')
      .replace(/nativeEvidence\s*:\s*kumbh\.nativeEvidence\s*,/,'setDiagnostic(mode){diagnosticMode=mode; '+draw+'();}, prominence, coreMask, nativeEvidence: kumbh.nativeEvidence,');
    if(!next.includes('function applyDiagnostic')||!next.includes('setDiagnostic(mode)'))throw new Error('Unrecognized preview module');
    await route.fulfill({response,body:next});
  });
}
