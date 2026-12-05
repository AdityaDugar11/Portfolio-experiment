import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require=createRequire(import.meta.url);
const paths=[process.env.PLAYWRIGHT_MODULE,
  resolve(homedir(),'.local/lib/node_modules/omniroute/node_modules/playwright'),
  resolve(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')];
const playwright=paths.find(p=>p&&existsSync(p));
assert.ok(playwright,'An existing Playwright installation is required');
const {chromium,devices}=require(playwright);
const chrome=process.env.CHROME_PATH??'/usr/bin/google-chrome';
const wayland=Boolean(process.env.WAYLAND_DISPLAY);
const newUrl='http://127.0.0.1:4086/';
const oldUrl='http://127.0.0.1:4082/';
const nativeUrl='http://127.0.0.1:4085/';
const review=fileURLToPath(new URL('./review/',import.meta.url));
const smoke=process.env.PHASE057A_SMOKE==='1';
const errors=[];
const viewport={viewport:{width:1440,height:960},deviceScaleFactor:1};
const browser=await chromium.launch({executablePath:chrome,headless:!wayland,
  args:wayland?['--ozone-platform=wayland','--no-first-run']:['--no-first-run'],timeout:12000});
const report={chrome:browser.version(),desktop:{},scales:{},mobile:{},checks:{},method:{
  gpu:'EXT_disjoint_timer_query_webgl2 elapsed GPU time. 18 submitted measurements after 2 warmup draws; disjoint results discarded.',
  cpu:'Wall-clock scene preparation and render submission. No compositing, input latency, or FPS inference.',
  assets:'Browser Resource Timing encoded image and binary asset response sizes. GPU texture estimate from observed WebGL2 texStorage2D allocations, excluding framebuffer attachments. Driver or decoder overhead is outside this estimate.',
}};
await mkdir(review,{recursive:true});
async function watched(options){
  const page=await browser.newPage(options);
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  if(smoke)page.on('console',msg=>{if(msg.text().startsWith('[057a]'))console.log(msg.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url()+' '+r.failure()?.errorText);});
  await page.addInitScript(()=>{
    const api=WebGL2RenderingContext.prototype;
    const bind=api.bindTexture,active=api.activeTexture,storage=api.texStorage2D;
    const attach=api.framebufferTexture2D,del=api.deleteTexture;
    const units=new WeakMap(),contextUnit=new WeakMap(), textures=new Map(),targetTextures=new WeakSet();
    api.activeTexture=function(unit){contextUnit.set(this,unit);return active.call(this,unit);};
    api.bindTexture=function(target,texture){
      if(!units.has(this))units.set(this,new Map());
      units.get(this).set((contextUnit.get(this)??this.TEXTURE0)+':'+target,texture);
      return bind.call(this,target,texture);
    };
    api.texStorage2D=function(target,levels,format,w,h){
      const tex=units.get(this)?.get((contextUnit.get(this)??this.TEXTURE0)+':'+target);
      const sizes={[this.R8]:1,[this.RG8]:2,[this.RGB8]:3,[this.SRGB8]:3,[this.RGBA8]:4,
        [this.SRGB8_ALPHA8]:4,[this.RGBA16F]:8,[this.RGBA32F]:16};
      if(tex){
        let pixels=0;
        for(let i=0;i<levels;i++)pixels+=Math.max(1,w>>i)*Math.max(1,h>>i);
        textures.set(tex,{width:w,height:h,levels,bytes:sizes[format]?pixels*sizes[format]:null});
      }
      return storage.call(this,target,levels,format,w,h);
    };
    api.framebufferTexture2D=function(target,attachment,textarget,texture,level){
      if(texture)targetTextures.add(texture);
      return attach.call(this,target,attachment,textarget,texture,level);
    };
    api.deleteTexture=function(texture){textures.delete(texture);return del.call(this,texture);};
    window.textureStorage=()=>[...textures].filter(([tex])=>!targetTextures.has(tex)).map(([,value])=>value);
  });
  return page;
}
async function state(page,canvas='#terrain'){
  return page.locator(canvas).evaluate(e=>({...e.dataset,width:e.width,height:e.height}));
}
async function ready(page,url,canvas='#terrain'){
  console.log('opening',url);
  await page.goto(smoke?url+'&trace=1':url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body.dataset.state!=='loading',null,{timeout:45000});
  assert.equal(await page.locator('body').getAttribute('data-state'),'ready',await page.locator('#status').textContent());
  const frame=await state(page,canvas);
  assert.match(canvas==='#terrain'?frame.renderer:await page.evaluate(()=>window.fortTest.info().renderer),/NVIDIA.*5060/i);
  return frame;
}
function equalCamera(a,b,tolerance=1e-7){
  for(let i=0;i<3;i++){
    const A=Array.isArray(a[i])?a[i]:[a[i]],B=Array.isArray(b[i])?b[i]:[b[i]];
    for(let j=0;j<A.length;j++)assert.ok(Math.abs(A[j]-B[j])<tolerance,JSON.stringify({a,b,i,j}));
  }
}
function stats(values){
  const s=[...values].sort((a,b)=>a-b);
  if(!s.length)return null;
  const i=(s.length-1)/2;
  return {median:(s[Math.floor(i)]+s[Math.ceil(i)])/2,p95:s[Math.ceil(s.length*.95)-1]};
}
async function capture(page,name){
  await page.screenshot({path:resolve(review,name+'.jpg'),quality:94,style:'#panel,.controls {visibility:hidden}'});
}
async function measure(page){
  const timing=await page.evaluate(()=>window.regionalTest.measure());
  assert.ok(timing.elapsed.length>=15,'Missing valid timer queries');
  const images=await page.evaluate(()=>performance.getEntriesByType('resource').filter(p=>/\.(jpg|jpeg|webp|png|ktx2)(\?|$)/i.test(p.name))
    .map(p=>({asset:new URL(p.name).pathname,encodedBytes:p.encodedBodySize})));
  const binary=await page.evaluate(()=>performance.getEntriesByType('resource').filter(p=>/\.(bin|glb|gltf)(\?|$)/i.test(p.name))
    .map(p=>({asset:new URL(p.name).pathname,encodedBytes:p.encodedBodySize})));
  const heap=await page.evaluate(()=>window.textureStorage());
  return {raw:timing,gpuMs:stats(timing.elapsed),cpuMs:stats(timing.cpu),gpuSamples:timing.elapsed.length,
    estimatedDecodedMiB:heap.reduce((s,x)=>s+(x.bytes??0),0)/1048576,unknownAllocations:heap.filter(x=>x.bytes===null).length,
    observedStorage:heap,encodedImageBytes:images.reduce((s,x)=>s+x.encodedBytes,0),images,binary,
    encodedAssetBytes:[...images,...binary].reduce((s,x)=>s+x.encodedBytes,0)};
}
async function choose(page,view){
  const before=(await state(page)).frames;
  await page.locator('#views').selectOption(view);
  await page.waitForFunction(({view,before})=>{
    const d=document.querySelector('#terrain').dataset;
    return d.view===view&&Number(d.frames)>Number(before);
  },{view,before});
  return state(page);
}
function selectMetrics(frame){
  const {renderer,webgl2,width,height,effectiveDpr,view,camera,calls,triangles,textures,geometries,startupMs,photoLoadMs,
    kEntrance,aravalliCleared,exposure}=frame;
  return {renderer,webgl2,width,height,dpr:Number(effectiveDpr),view,camera:JSON.parse(camera),calls:+calls,triangles:+triangles,
    textures:+textures,geometries:+geometries,startupMs:+startupMs,photoLoadMs:+photoLoadMs,kEntrance,aravalliCleared:+aravalliCleared,exposure:+exposure};
}
const anchors=JSON.parse(await readFile(new URL('../code-first-phase-05-1/foundation/data/anchors.json',import.meta.url)));
function placement(frame,multiplier){
  const p=JSON.parse(frame.placement), chapter=anchors.chapters[2];
  assert.equal(p.multiplier,170);
  assert.equal(p.kumbhMultiplier,multiplier);
  assert.deepEqual(p.kumbhalgarh.canonical,chapter.foundation_xyz_km);
  assert.deepEqual(p.kumbhalgarh.anchor,[chapter.latitude,chapter.longitude]);
  assert.deepEqual(p.kumbhalgarh.heading,[0,0,0]);
  assert.deepEqual([p.kumbhalgarh.rootOrigin[0],p.kumbhalgarh.rootOrigin[2]], [chapter.foundation_xyz_km[0],chapter.foundation_xyz_km[2]]);
  assert.ok(Math.abs(p.aravalli.frozenAnchor-chapter.foundation_xyz_km[1])<.12,JSON.stringify(p.aravalli.frozenAnchor));
  assert.ok(Math.abs(p.aravalli.adaptedAnchor-chapter.foundation_xyz_km[1])<.18);
  assert.equal(p.aravalli.jodhpurChanges,0);
  assert.ok(p.aravalli.contactCount>=90);
  assert.ok(p.aravalli.contactP95M<8,JSON.stringify(p.aravalli.contacts.filter(x=>Math.abs(x.errorM)>8)));
  assert.ok(p.kumbhalgarh.wallLengthM>8250&&p.kumbhalgarh.wallLengthM<8320);
  assert.ok(p.kumbhalgarh.transitionPlants>0);
  assert.equal(p.junModelTriangles,153618);
  for(const [i,origin] of [p.junOrigin,p.mehrOrigin].entries()){
    const known=anchors.chapters[i].foundation_xyz_km;
    assert.ok(Math.abs(origin[0]-known[0])<1e-5&&Math.abs(origin[2]-known[2])<1e-5);
  }
  return p;
}
try{
  if(!smoke){
    const old=await watched(viewport);
    const frame=await ready(old,oldUrl+'?scale=170&verify=1&view=wide');
    report.twoForts={...selectMetrics(frame),...await measure(old),placement:JSON.parse(frame.placement)};
    await capture(old,'two-fort-baseline');
    for(const view of ['both','frontal']){
      const data=await choose(old,view);
      await capture(old,'baseline-'+view);
      report.twoForts[view]=selectMetrics(data);
    }
    await old.close();
  }

  let fixedScale;
  for(const multiplier of [30,42,54]){
    const page=await watched(viewport);
    const frame=await ready(page,newUrl+`?scale=${multiplier}&verify=1&view=scale-study`);
    const p=placement(frame,multiplier);
    const info=selectMetrics(frame);
    if(fixedScale)equalCamera(info.camera,fixedScale);
    fixedScale=info.camera;
    report.scales[multiplier]={...info,placement:p};
    await capture(page,'scale-'+multiplier);
    console.log('scale',multiplier,info.triangles,info.calls,p.aravalli.contactP95M,p.aravalli.maxFill,p.kumbhalgarh.transitionPlants);
    await page.close();
  }

  const page=await watched(viewport);
  const first=await ready(page,newUrl+'?verify=1&view=wide');
  const p=placement(first,42);
  report.placement=p;
  if(report.twoForts){
    assert.deepEqual(p.junOrigin,report.twoForts.placement.junOrigin);
    assert.deepEqual(p.mehrOrigin,report.twoForts.placement.mehrOrigin);
    assert.deepEqual(p.junR2,report.twoForts.placement.junR2);
    assert.deepEqual(p.nativeUV,report.twoForts.placement.nativeUV);
    equalCamera(selectMetrics(first).camera,report.twoForts.camera);
  }
  for(const [view,name] of [
    ['wide','regional-overview'],['three','three-forts'],['k-elevated','kumbhalgarh-overview'],
    ['k-contact','terrain-contact'],['k-woodland','vegetation-transition'],['k-walls','walls'],
    ['k-approach','approach'],['k-entrance','cinematic-entrance'],['k-ram-pol','documented-ram-pol'],
    ['k-match','kumbhalgarh-matched'],['junagarh','junagarh'],['frontal','mehrangarh'],['both','two-northern-forts'],['north','north'],
  ]){
    const frame=await choose(page,view);
    report.desktop[view]=selectMetrics(frame);
    if(!smoke&&['wide','k-elevated','k-match'].includes(view))Object.assign(report.desktop[view],await measure(page));
    if(view==='k-ram-pol'||view==='k-entrance')assert.equal(frame.kEntrance,view==='k-ram-pol'?'documented':'cinematic');
    await capture(page,name);
    console.log(view,frame.triangles,frame.calls,frame.textures);
    if(!smoke&&view==='wide'){
      await page.evaluate(()=>window.regionalTest.setKumbhalgarhVisible(false));
      report.desktop.wideWithoutKumbhalgarhMeshes={...selectMetrics(await state(page)),...await measure(page)};
      await page.evaluate(()=>window.regionalTest.setKumbhalgarhVisible(true));
    }
    if(!smoke&&view==='three'){
      await page.evaluate(()=>window.regionalTest.setBroadTone(false));
      await capture(page,'three-forts-baseline-tone');
      await page.evaluate(()=>window.regionalTest.setBroadTone(true));
    }
  }
  if(!smoke){
    equalCamera(report.desktop.frontal.camera,report.twoForts.frontal.camera);
    equalCamera(report.desktop.both.camera,report.twoForts.both.camera);
    console.log('checking geometry and UV digests');
    await page.requestGC();
    const full=await page.evaluate(()=>window.regionalTest.nativeEvidence());
    const archived=JSON.parse(await readFile(new URL('../code-first-phase-05-6c/review/measurements.json',import.meta.url)));
    for(const surface of full){
      const old=archived.structure.refined.find(r=>r.name===surface.name);
      assert.ok(old,surface.name);
      for(const key of ['bounds','structure','uv','meshes','vertices'])assert.deepEqual(surface[key],old[key],surface.name+' '+key);
    }
    report.nativeArchitecture=full;
    console.log('checking desktop orbit and reset');
    const hero=await choose(page,'k-elevated');
    const idle=Number(hero.frames);
    await page.waitForTimeout(270);
    assert.equal(Number((await state(page)).frames),idle);
    await page.mouse.move(700,470);
    await page.mouse.down();
    await page.mouse.move(817,489,{steps:5});
    await page.mouse.up();
    await page.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera!==camera,hero.camera);
    await page.locator('#reset').click();
    await page.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera===camera,hero.camera);
    equalCamera(JSON.parse((await state(page)).camera),JSON.parse(hero.camera));
    console.log('checking graphics context recovery');
    await page.evaluate(()=>window.regionalTest.lose());
    await page.waitForFunction(()=>document.querySelector('#terrain').dataset.released==='true');
    await page.locator('#recovery').click();
    await page.waitForFunction(()=>document.body.dataset.state==='ready',null,{timeout:45000});
    report.checks.desktop={idle:true,orbit:true,reset:true,contextReload:true};
  }
  await page.close();

  if(!smoke){
    const native=await watched(viewport);
    await ready(native,nativeUrl+'?view=hero','#scene');
    const s=await native.evaluate(()=>window.fortTest.info());
    const current=report.desktop['k-match'];
    const o=p.kumbhalgarh.rootOrigin;
    const toNative=v=>v.map((value,i)=>(value-o[i])/.042);
    equalCamera([toNative(current.camera[0]),toNative(current.camera[1]),current.camera[2]],[s.eye,s.look,s.fov],1e-5);
    assert.equal(current.exposure,s.exposure);
    report.standalone={eye:s.eye,target:s.look,fov:s.fov,exposure:s.exposure,buffer:s.buffer,renderer:s.renderer};
    await capture(native,'standalone-kumbhalgarh');
    await native.close();

    const mobile=await watched({...devices['Pixel 7'],reducedMotion:'reduce'});
    const m=await ready(mobile,newUrl+'?verify=1');
    assert.ok(+m.effectiveDpr<=1.5&&m.width<m.height);
    report.mobile.wide=selectMetrics(m);
    report.mobile.cssViewport=mobile.viewportSize();
    await capture(mobile,'mobile-overview');
    const entry=await choose(mobile,'k-elevated');
    report.mobile.kumbhalgarh={...selectMetrics(entry),...await measure(mobile)};
    await capture(mobile,'mobile-kumbhalgarh');
    const cdp=await mobile.context().newCDPSession(mobile);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:140,y:420}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:194,y:456}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await mobile.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera!==camera,entry.camera);
    const box=await mobile.locator('#reset').boundingBox();
    assert.ok(box);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
    await mobile.waitForTimeout(105);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await mobile.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera===camera,entry.camera);
    await mobile.close();

    const denied=await watched(viewport);
    await denied.addInitScript(()=>{const actual=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:actual.call(this,type,...args);};});
    await denied.goto(newUrl,{waitUntil:'domcontentloaded'});
    await denied.waitForFunction(()=>document.body.dataset.state==='error');
    assert.match(await denied.locator('#status').textContent(),/WebGL 2/);
    await denied.close();
    report.checks.mobile={device:'Pixel 7 emulation',touchOrbit:true,touchReset:true};
    report.checks.denial=true;
  }
  assert.deepEqual(errors,[]);
  report.checks.errors=errors;
  await writeFile(resolve(review,smoke?'smoke.local':'measurements.json'),JSON.stringify(report,null,2)+'\n');
}catch(error){
  console.error(error);
  throw error;
}finally{await browser.close();}
