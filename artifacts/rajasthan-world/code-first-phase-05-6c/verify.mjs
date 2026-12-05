import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require=createRequire(import.meta.url);
const candidates=[process.env.PLAYWRIGHT_MODULE,
  resolve(homedir(),'.local/lib/node_modules/omniroute/node_modules/playwright'),
  resolve(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')];
const playwright=candidates.find(p=>p && existsSync(p));
assert.ok(playwright,'No existing Playwright installation found. Set PLAYWRIGHT_MODULE to its location.');
const {chromium,devices}=require(playwright);
const chrome=process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
assert.ok(existsSync(chrome),'Installed Chrome not found. Set CHROME_PATH to its executable.');
const wayland=Boolean(process.env.WAYLAND_DISPLAY);
const url='http://127.0.0.1:4085/';
const smoke=process.env.PHASE056C_SMOKE==='1';
const diagnostic=process.env.PHASE056C_DIAGNOSTIC==='1';
const baselineUrl=process.env.PHASE056C_BASELINE_URL;
const comparison=['hero','matched','entrance','ram-pol','overview','aerial','approach','courtyard','palace','rampart','masonry','medium-masonry','terrain','side','rear'];
const review=fileURLToPath(new URL('./review/',import.meta.url));
const errors=[];
const samples=20;
const data={method:{samples,tool:'EXT_disjoint_timer_query_webgl2',warmup:4,wayland,chrome,playwright,
  note:'Elapsed GPU queries around warmed renderer.render with cached shadows. CPU measures submission and JavaScript preparation. Display composition and interaction latency are excluded. Draw intervals include asynchronous query polling and browser scheduling.'},
  desktop:{},mobile:{},checks:{}};
const browser=await chromium.launch({executablePath:chrome,headless:!wayland,timeout:12000,
  args:wayland?['--ozone-platform=wayland','--no-first-run']:['--no-first-run']});
data.chrome=browser.version();
await mkdir(review,{recursive:true});
async function open(options){
  const page=await browser.newPage(options);
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()].join(' '));});
  page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url()+' '+r.failure()?.errorText);});
  return page;
}
const info=page=>page.evaluate(()=>window.fortTest.info());
async function ready(page,pose='hero',variant='refined'){
  await page.goto(url+'?view='+pose+'&materials='+variant,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body.dataset.state!=='loading');
  assert.equal(await page.locator('body').getAttribute('data-state'),'ready',await page.locator('#status').textContent());
  const state=await info(page);
  assert.match(state.renderer,/NVIDIA.*5060/i);
  assert.match(state.webgl,/WebGL 2/);
  return state;
}
async function select(page,pose){
  const before=(await info(page)).draws;
  await page.locator('#view').selectOption(pose);
  await page.waitForFunction(n=>window.fortTest.info().draws>n,before);
  const state=await info(page);
  assert.equal(state.view,pose);
  assert.ok(state.render.triangles>10000,pose+' did not render a scene');
  return state;
}
function stats(values){
  if(!values.length)return null;
  const sorted=[...values].sort((a,b)=>a-b);
  const middle=Math.floor(sorted.length/2);
  return {median:(sorted[middle]+sorted[Math.floor((sorted.length-1)/2)])/2,p95:sorted[Math.ceil(sorted.length*.95)-1]};
}
async function record(page,pose,target,timing=false,out=review){
  const state=await select(page,pose);
  const {renderer,webgl,buffer,dpr,render,memory,programs,eye,look,fov,exposure}=state;
  target[pose]={renderer,webgl,buffer,dpr,render,memory,programs,eye,look,fov,exposure};
  await page.screenshot({path:resolve(out,pose+'.jpg'),quality:94,style:'.controls {visibility:hidden}'});
  if(timing){
    await page.evaluate(()=>window.fortTest.measure(4));
    const measured=await page.evaluate(n=>window.fortTest.measure(n),samples);
    assert.ok(measured.gpu.length>=16,'Too few valid GPU samples for '+pose);
    Object.assign(target[pose],{gpuMs:stats(measured.gpu),cpuMs:stats(measured.cpu),queryDrawIntervalsMs:stats(measured.drawIntervals),rawMs:measured});
  }
  console.log(pose,JSON.stringify({calls:render.calls,triangles:render.triangles,...(timing?target[pose].gpuMs:{})}));
}
async function diagnosticViews(){
  const path=resolve(review,'diagnostic');
  await mkdir(path,{recursive:true});
  const evidence={};
  for(const variant of ['baseline','candidate','refined']){
    const page=await open({viewport:{width:1330,height:620},deviceScaleFactor:1});
    await page.goto(url+'diagnostic.html?variant='+variant,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.body.dataset.ready==='true');
    evidence[variant]={resources:await page.evaluate(()=>window.diagnosticStats())};
    for(const distance of ['close','medium','hero']){
      const calibration=await page.evaluate(p=>window.materialView(p),distance);
      assert.match(calibration.renderer,/NVIDIA.*5060/i);
      if(variant!=='baseline')assert.deepEqual(calibration,evidence.baseline[distance]);
      evidence[variant][distance]=calibration;
      await page.screenshot({path:resolve(path,variant+'-'+distance+'.jpg'),quality:95});
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
  await writeFile(resolve(path,'calibration.json'),JSON.stringify(evidence,null,2)+'\n');
}
if(diagnostic){
  try{await diagnosticViews();}
  finally{await browser.close();}
  process.exit(0);
}
try{
  const desktop=await open({viewport:{width:1440,height:960},deviceScaleFactor:1});
  const start=await ready(desktop);
  data.desktop.startupMs=start.startupMs;
  data.desktop.textureLoadMs=start.loadMs;
  data.seams=start.seamEvidence;
  data.mappedArchReveals=start.mappedReveals;
  assert.ok(data.mappedArchReveals>0);
  assert.ok(data.seams.reduce((sum,x)=>sum+x.groups,0)>4,JSON.stringify(data.seams));
  assert.ok(data.seams.every(x=>x.largestSeamError<.00002));
  assert.equal(start.textures.filter(t=>t.name.includes('/')).length,21);
  for(const t of start.textures){
    assert.ok(t.anisotropy<=start.maxAnisotropy&&t.anisotropy<=8&&t.mipmaps);
    assert.equal(t.colourSpace,t.name.endsWith('/color')||t.name===''?'srgb':'');
  }
  data.site={anchor:start.anchor,wallMetrics:start.wallMetrics,wallPoints:start.walls,terrain:start.terrainSamples,
    vegetation:{trees:start.trees,shrubs:start.shrubs},rocks:start.rocks};
  const canonical=JSON.parse(await readFile(new URL('../code-first-phase-05-1/foundation/data/anchors.json',import.meta.url)));
  assert.deepEqual(start.anchor,canonical.chapters.find(c=>c.chapter===3));
  for(const wall of Object.values(start.wallMetrics))assert.ok(wall.lowestFootingMargin>.15,JSON.stringify(wall));
  assert.ok(start.terrainSamples[1]>start.terrainSamples[2]&&start.terrainSamples[2]>start.terrainSamples[0]);
  assert.ok(start.memory.textures>=start.textures.length);
  assert.ok(start.programs>=6);
  data.textures={declared:start.textures,resident:start.memory.textures,
    estimatedRGBA8MipMiB:start.textures.reduce((a,t)=>a+t.width*t.height*4*4/3/1048576,0),
    estimateExcludes:'The shadow render target and driver allocations.'};
  const presets=await desktop.evaluate(()=>window.fortTest.views);
  const audits=await desktop.evaluate(()=>window.fortTest.audits);
  assert.equal(presets.length,19);
  for(const pose of (smoke?['hero','matched','entrance','ram-pol','palace','courtyard']:presets.filter(k=>!k.startsWith('mobile')).concat(audits))){
    await record(desktop,pose,data.desktop,!smoke&&['hero','matched','aerial','entrance','palace'].includes(pose));
  }
  if(!smoke){
    data.structure={refined:await desktop.evaluate(()=>window.fortTest.structure())};
    const fixed=await select(desktop,'hero');
    const idle=(await info(desktop)).draws;
    await desktop.waitForTimeout(260);
    assert.equal((await info(desktop)).draws,idle);
    await desktop.mouse.move(800,470);
    await desktop.mouse.down();
    await desktop.mouse.move(890,495,{steps:6});
    await desktop.mouse.up();
    await desktop.waitForFunction(eye=>window.fortTest.info().eye.some((v,i)=>Math.abs(v-eye[i])>.1),fixed.eye);
    const distance=({eye,look})=>Math.hypot(...eye.map((v,i)=>v-look[i]));
    const before=distance(await info(desktop));
    await desktop.mouse.wheel(0,-700);
    await desktop.waitForFunction(d=>{const {eye,look}=window.fortTest.info();return Math.hypot(...eye.map((v,i)=>v-look[i]))<d-.01;},before);
    await desktop.mouse.wheel(0,700);
    await desktop.locator('#reset').click();
    await desktop.waitForFunction(eye=>window.fortTest.info().eye.every((v,i)=>Math.abs(v-eye[i])<.0001),fixed.eye);
    await desktop.setViewportSize({width:2300,height:1630});
    await desktop.waitForFunction(()=>innerWidth===2300&&window.fortTest.info().dpr<1);
    const bounded=await info(desktop);
    assert.ok(bounded.buffer[0]<=1920&&bounded.buffer[1]<=1440);
    await desktop.evaluate(()=>window.fortTest.lose());
    await desktop.waitForFunction(()=>document.body.dataset.state==='lost');
    await desktop.evaluate(()=>window.fortTest.restore());
    await desktop.waitForFunction(()=>document.body.dataset.state==='ready');
    assert.ok((await info(desktop)).render.triangles>10000);
    await desktop.evaluate(()=>window.fortTest.dispose());
    assert.equal(await desktop.locator('body').getAttribute('data-state'),'disposed');
    const disposed=await info(desktop);
    assert.equal(disposed.memory.geometries,0);
    assert.equal(disposed.memory.textures,0);
    data.checks.desktop={idle:true,orbit:true,zoomBothDirections:true,reset:true,bounded:bounded.buffer,contextRestored:true,disposed:disposed.memory};
  }
  await desktop.close();
  if(!smoke){
    const mobile=await open({...devices['Pixel 7'],reducedMotion:'reduce'});
    const mobileStart=await ready(mobile,'mobile-overview');
    assert.equal(mobileStart.reduced,true);
    assert.ok(mobileStart.buffer[0]<mobileStart.buffer[1]&&mobileStart.dpr<=1.5);
    assert.deepEqual(mobileStart.wallMetrics,start.wallMetrics);
    assert.deepEqual(mobileStart.terrainSamples,start.terrainSamples);
    assert.equal(mobileStart.trees,start.trees);
    data.mobile.startupMs=mobileStart.startupMs;
    data.mobile.textureLoadMs=mobileStart.loadMs;
    for(const pose of ['mobile-overview','mobile-entrance'])await record(mobile,pose,data.mobile,pose==='mobile-entrance');
    const before=await info(mobile);
    const cdp=await mobile.context().newCDPSession(mobile);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:160,y:340}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:211,y:371}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await mobile.waitForFunction(eye=>window.fortTest.info().eye.some((v,i)=>Math.abs(v-eye[i])>.1),before.eye);
    await mobile.evaluate(()=>{
      window.resetInput=[];
      document.querySelector('#reset').addEventListener('pointerup',e=>window.resetInput.push(e.pointerType));
    });
    // Deliver a discrete touch contact with dwell through Chromium's input pipeline.
    const button=await mobile.locator('#reset').boundingBox();
    assert.ok(button);
    const x=button.x+button.width/2,y=button.y+button.height/2;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await mobile.waitForTimeout(105);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await mobile.waitForFunction(()=>window.resetInput.length>0);
    assert.deepEqual(await mobile.evaluate(()=>window.resetInput),['touch']);
    await mobile.waitForFunction(eye=>window.fortTest.info().eye.every((v,i)=>Math.abs(v-eye[i])<.0001),before.eye);
    await mobile.close();
    const denied=await open({});
    await denied.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args);};});
    await denied.goto(url,{waitUntil:'domcontentloaded'});
    await denied.waitForFunction(()=>document.body.dataset.state==='fallback');
    assert.match(await denied.locator('#status').textContent(),/WebGL 2/);
    await denied.close();
    data.checks.mobile={emulated:'Pixel 7',touchOrbit:true,reset:true,resetPointer:'touch',reducedMotion:true};
    data.checks.denialFallback=true;
    data.checks.reproducibleSite=true;
  }
  if(!smoke){
    const baselineReview=resolve(review,'baseline');
    await mkdir(baselineReview,{recursive:true});
    data.phase056B={desktop:{},mobile:{}};
    const archived=await open({viewport:{width:1440,height:960},deviceScaleFactor:1});
    const old=await ready(archived,'hero','baseline');
    data.phase056B.startupMs=old.startupMs;
    data.phase056B.generatedTexturesMs=old.generationMs;
    data.phase056B.residentTextures=old.memory.textures;
    data.phase056B.estimatedRGBA8MipMiB=old.textures.reduce((a,t)=>a+t.width*t.height*4*4/3/1048576,0);
    assert.deepEqual(old.anchor,start.anchor);
    assert.deepEqual(old.wallMetrics,start.wallMetrics);
    assert.deepEqual(old.terrainSamples,start.terrainSamples);
    assert.equal(old.trees,start.trees);
    assert.equal(old.shrubs,start.shrubs);
    assert.equal(old.rocks,start.rocks);
    data.structure.baseline=await archived.evaluate(()=>window.fortTest.structure());
    const withoutUV=({uv,...shape})=>shape;
    assert.deepEqual(data.structure.refined.map(withoutUV),data.structure.baseline.map(withoutUV));
    const changed=data.structure.refined.filter((r,i)=>r.uv!==data.structure.baseline[i].uv);
    assert.ok(changed.length>0&&changed.every(r=>/defen|gateway|rampart|entrance|wall|palace|terrace|neelkanth|vedi|kanguras/i.test(r.name)),JSON.stringify(changed));
    data.structure.uvOnly=changed.map(r=>r.name);
    data.checks.structure={rootGroups:data.structure.refined.length,
      positionTopologyTransformsBoundsAndInstances:'Identical SHA-256 evidence',uvOnly:data.structure.uvOnly};
    for(const pose of [...comparison,...audits]){
      await record(archived,pose,data.phase056B.desktop,['matched','entrance','hero'].includes(pose),baselineReview);
      const before=data.phase056B.desktop[pose],after=data.desktop[pose];
      for(const key of ['eye','look','fov','exposure','buffer','dpr'])assert.deepEqual(before[key],after[key],pose+' '+key);
      assert.equal(before.render.triangles,after.render.triangles,pose+' triangle count');
      assert.equal(before.render.calls,after.render.calls,pose+' draw count');
    }
    await archived.close();
    const oldMobile=await open({...devices['Pixel 7'],reducedMotion:'reduce'});
    const oldMobileStart=await ready(oldMobile,'mobile-overview','baseline');
    data.phase056B.mobileStartupMs=oldMobileStart.startupMs;
    for(const pose of ['mobile-overview','mobile-entrance']){
      await record(oldMobile,pose,data.phase056B.mobile,pose==='mobile-entrance',baselineReview);
      for(const key of ['eye','look','fov','exposure','buffer','dpr'])assert.deepEqual(data.phase056B.mobile[pose][key],data.mobile[pose][key],pose+' '+key);
    }
    await oldMobile.close();
  }
  if(baselineUrl&&!smoke){
    const old=await open({viewport:{width:1440,height:960},deviceScaleFactor:1});
    await old.goto(baselineUrl+'?view=matched',{waitUntil:'domcontentloaded'});
    await old.waitForFunction(()=>document.body.dataset.state==='ready');
    const state=await info(old);
    assert.match(state.renderer,/NVIDIA.*5060/i);
    assert.deepEqual(state.anchor,start.anchor);
    for(const key of ['eye','look','fov','exposure','buffer','dpr'])assert.deepEqual(state[key],data.desktop.matched[key],key);
    assert.equal(state.render.triangles,data.desktop.matched.render.triangles);
    const rawMs=await old.evaluate(n=>window.fortTest.measure(n),samples);
    assert.ok(rawMs.gpu.length>=16);
    data.archiveRerun={startupMs:state.startupMs,render:state.render,memory:state.memory,rawMs,gpuMs:stats(rawMs.gpu)};
    await old.evaluate(()=>window.fortTest.dispose());
    const disposed=await info(old);
    assert.equal(disposed.memory.geometries,0);
    assert.equal(disposed.memory.textures,0);
    await old.close();
    data.checks.archive='05.6B hardware render, anchor, inherited camera, geometry counts, timing and disposal. No writes to its review directory.';
  }
  data.checks.errors=errors;
  assert.deepEqual(errors,[]);
  if(!smoke)await writeFile(resolve(review,'measurements.json'),JSON.stringify(data,null,2)+'\n');
}finally{
  await browser.close();
}
