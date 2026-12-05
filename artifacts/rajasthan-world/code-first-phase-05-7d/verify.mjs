import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { installAudit } from './browser-evidence.mjs';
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
const newUrl='http://127.0.0.1:4089/';
const oldUrl=process.env.BASELINE_URL??'http://127.0.0.1:4088/';
const review=process.env.EVIDENCE_DIR??fileURLToPath(new URL('./private-review/frames',import.meta.url));
const photographicViewport={viewport:{width:1440,height:814},deviceScaleFactor:1};
const errors=[];
const viewport={viewport:{width:1440,height:960},deviceScaleFactor:1};
const launch=()=>chromium.launch({executablePath:chrome,headless:!wayland,
  args:wayland?['--ozone-platform=wayland','--no-first-run']:['--no-first-run'],timeout:12000});
let browser=await launch();
const report={chrome:browser.version(),regional:{},native:{},mobile:{},checks:{},method:{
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
  page.trace={};
  page.on('console',msg=>{
    const entry=msg.text().match(/^\[057[bcd]\] (.+) (\d+)$/);
    if(entry)page.trace[entry[1]]=Number(entry[2]);
  });
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url()+' '+r.failure()?.errorText);});
  await page.addInitScript(()=>{
    const api=WebGL2RenderingContext.prototype;
    const bind=api.bindTexture,active=api.activeTexture;
    const attach=api.framebufferTexture2D,del=api.deleteTexture;
    const cpuCalls={};
    for(const name of ['bufferData','bufferSubData','texStorage2D','texSubImage2D','compileShader','linkProgram']){
      const original=api[name];
      cpuCalls[name]={ms:0,calls:0};
      api[name]=function(...args){
        const start=performance.now();
        try{return original.apply(this,args);}
        finally{cpuCalls[name].ms+=performance.now()-start;cpuCalls[name].calls++;}
      };
    }
    window.callEvidence=()=>structuredClone(cpuCalls);
    const storage=api.texStorage2D;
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
  await page.goto(url+(url.includes('?')?'&':'?')+'trace=1',{waitUntil:'domcontentloaded'});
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
    kEntrance,aravalliCleared,exposure,profile,startupStages,imageStages}=frame;
  return {renderer,webgl2,width,height,dpr:Number(effectiveDpr),view,camera:JSON.parse(camera),calls:+calls,triangles:+triangles,
    textures:+textures,geometries:+geometries,startupMs:+startupMs,photoLoadMs:+photoLoadMs,kEntrance,aravalliCleared:+aravalliCleared,exposure:+exposure,profile,
    startupStages:startupStages?JSON.parse(startupStages):null,imageStages:imageStages?JSON.parse(imageStages):null};
}


const owner={eye:[114.55286983775879,135.6127281337715,204.32453479892496],
  target:[150.5633806992357,103.49092936765715,191.23128648062337],fov:57,
  up:[.5763390145424361,.7641664659016681,-.28962553876964725]};
const rear={eye:[192,148,156],target:[154,95,183],fov:50};
const colour={eye:[252,167,315],target:[115,101,122],fov:43};
const restart=async()=>{await browser.close();browser=await launch();};
const activeCamera=page=>page.locator('#terrain').getAttribute('data-camera');
const setPose=(page,pose)=>page.evaluate(p=>window.regionalTest.matchPose(p),pose);
const swatch=page=>page.evaluate(()=>window.regionalTest.lightRead());
const lighting=({shadowMap,...remaining})=>remaining;
const evidence=page=>page.evaluate(()=>window.regionalTest.sceneEvidence());
const assertJunctions=async(page)=>{
  const placement=JSON.parse((await state(page)).placement);
  const detail=await page.evaluate(()=>window.regionalTest.repairEvidence());
  assert.equal(detail.bad,0);
  assert.equal(detail.within,true);
  assert.equal(detail.shapes.length,3);
  assert.equal(placement.junctions.length,3);
  for(const span of placement.junctions){
    assert.ok(span.footingMin>=.47,JSON.stringify(span));
    assert.ok(span.samples>10);
    assert.ok(span.minimumClearance>-.05,JSON.stringify(span));
    assert.ok(span.heights[1].some(y=>Math.abs(y-span.end[2])<.05),JSON.stringify(span));
  }
  return {placement,detail};
};
const hash=async name=>createHash('sha256').update(await readFile(resolve(review,name+'.jpg'))).digest('hex');
try{
  for(const [kind,url] of [['before',oldUrl],['after',newUrl]]){
    const page=await watched(viewport);
    await installAudit(page);
    const frame=await ready(page,url+'?verify=1&view=wide&scale=208');
    const slot=report.regional[kind]={...selectMetrics(frame),...await measure(page),light:await swatch(page)};
    assert.equal(frame.webgl2,'true');
    await capture(page,kind+'-wide');
    for(const view of ['junagarh','frontal']){
      const option=await page.locator('#views option').evaluateAll((items,prefix)=>items.find(el=>el.value===prefix)?.value??
        items.find(el=>el.value.startsWith(prefix.split('-')[0]))?.value,view);
      assert.ok(option,view);
      await choose(page,option);
      await capture(page,kind+'-'+view);
    }
    const medium=await choose(page,'k-medium');
    await capture(page,kind+'-medium');
    slot.geometry=await evidence(page);
    slot.placement=JSON.parse(medium.placement);
    if(kind==='after'){
      slot.repair=await assertJunctions(page);
      assert.deepEqual(slot.geometry,report.regional.before.geometry);
      const {junctions,...prior}=slot.placement;
      assert.deepEqual(prior,report.regional.before.placement);
      assert.ok(slot.triangles<report.regional.before.triangles*1.02);
      assert.ok(slot.calls<report.regional.before.calls*1.12);
      assert.equal(slot.textures,report.regional.before.textures);
      await page.waitForTimeout(250);
      const idle=(await state(page)).frames;
      await page.waitForTimeout(250);
      assert.equal((await state(page)).frames,idle);
      await page.mouse.move(672,466);
      await page.mouse.down();
      await page.mouse.move(798,501,{steps:6});
      await page.mouse.up();
      assert.notEqual(await activeCamera(page),medium.camera);
      await page.locator('#reset').click();
      assert.equal(await activeCamera(page),medium.camera);
      report.checks.desktop={idle:true,orbit:true,reset:true};
    }
    await choose(page,'k-walls');
    await capture(page,kind+'-walls');
    await choose(page,'k-medium');
    await page.setViewportSize(photographicViewport.viewport);
    await page.waitForFunction(height=>document.querySelector('#terrain').height===height,
      photographicViewport.viewport.height);
    await setPose(page,colour);
    await capture(page,kind+'-regional-colour');
    if(kind==='before'){
      await page.evaluate(()=>window.regionalTest.lightTest(true));
      await capture(page,'diagnostic-b');
      slot.nativeSwapLight=await swatch(page);
      for(const factor of ['direction','sun','hemi','fill','exposure']){
        await page.evaluate(factor=>window.regionalTest.lightTest(factor),factor);
        await capture(page,'only-'+factor);
      }
    }
    await page.close();
    await restart();
  }
  for(const [kind,url] of [['before',oldUrl],['after',newUrl]]){
    const page=await watched(photographicViewport);
    await installAudit(page);
    const frame=await ready(page,url+'?verify=1&view=k-approach&scale=208');
    const slot=report.native[kind]={...selectMetrics(frame),light:await swatch(page),...await measure(page)};
    await capture(page,kind+'-approach');
    await setPose(page,owner);
    await capture(page,kind+'-owner');
    await page.evaluate(()=>window.regionalTest.inspectConnections());
    await capture(page,kind+'-wireframe');
    await setPose(page,rear);
    await capture(page,kind+'-rear');
    await setPose(page,colour);
    await capture(page,kind+'-native-colour');
    slot.geometry=await evidence(page);
    if(kind==='before'){
      await page.evaluate(()=>window.regionalTest.lightTest(false));
      await capture(page,'diagnostic-c');
      slot.regionalSwapLight=await swatch(page);
    }else{
      slot.repair=await assertJunctions(page);
      slot.channels=await page.evaluate(()=>window.regionalTest.channelSharing());
      assert.ok(slot.channels.maps>=4&&slot.channels.normals>=4&&slot.channels.packed>=4);
      assert.deepEqual(slot.geometry,report.native.before.geometry);
      equalCamera(slot.camera,report.native.before.camera);
      const shared=lighting(report.regional.after.light);
      const local=lighting(slot.light);
      for(let i=0;i<3;i++)assert.ok(Math.abs(shared.direction[i]-local.direction[i])<1e-12);
      delete shared.direction;
      delete local.direction;
      assert.deepEqual(local,shared);
    }
    await setPose(page,rear); // Restore world up before comparing the ordinary presets.
    const documented=await choose(page,'k-ram-pol');
    await capture(page,kind+'-ram-pol');
    const cinematic=await choose(page,'k-entrance');
    await capture(page,kind+'-entrance');
    assert.equal(documented.kEntrance,'documented');
    assert.equal(cinematic.kEntrance,'cinematic');
    if(kind==='after')report.checks.entrances={documented:documented.camera,cinematic:cinematic.camera};
    await page.close();
    await restart();
  }
  for(const [kind,url] of [['before',oldUrl],['after',newUrl]]){
    const page=await watched({...devices['Pixel 7'],reducedMotion:'reduce'});
    await ready(page,url+'?verify=1&view=k-medium&scale=208');
    const medium=await state(page);
    await capture(page,kind+'-mobile');
    report.mobile[kind]={cssViewport:page.viewportSize(),view:selectMetrics(medium)};
    if(kind==='after'){
      const session=await page.context().newCDPSession(page);
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:130,y:422}]});
      await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:187,y:452}]});
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera!==camera,medium.camera);
      const box=await page.locator('#reset').boundingBox();
      assert.ok(box);
      await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
      await page.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera===camera,medium.camera);
      await page.evaluate(()=>window.regionalTest.lose());
      await page.waitForFunction(()=>document.querySelector('#terrain').dataset.released==='true');
      await page.locator('#recovery').click();
      await page.waitForFunction(()=>document.body.dataset.state!=='loading',null,{timeout:45000});
      assert.equal(await page.locator('body').getAttribute('data-state'),'ready');
      assert.equal((await state(page)).profile,'presentation');
      report.checks.mobile={viewport:page.viewportSize(),touchOrbit:true,touchReset:true,contextRecovery:true,release:true};
    }
    await page.close();
  }
  report.checks.pixels={};
  for(const name of ['junagarh','frontal']){
    const before=await hash('before-'+name),after=await hash('after-'+name);
    assert.equal(before,after,name);
    report.checks.pixels[name]={before,after};
  }
  report.checks.errors=errors;
  assert.deepEqual(errors,[]);
  await writeFile(resolve(review,'measurements.json'),JSON.stringify(report,null,2)+'\n');
}catch(error){console.error(error);throw error;}finally{await browser.close();}
