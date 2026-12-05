import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { installDiagnostic } from './diagnostics.mjs';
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
const newUrl='http://127.0.0.1:4087/';
const oldUrl='http://127.0.0.1:4086/';
const review=fileURLToPath(new URL('./review/',import.meta.url));
const candidates=[156,208,260];
const selected=208;
const errors=[];
const viewport={viewport:{width:1440,height:960},deviceScaleFactor:1};
const launch=()=>chromium.launch({executablePath:chrome,headless:!wayland,
  args:wayland?['--ozone-platform=wayland','--no-first-run']:['--no-first-run'],timeout:12000});
let browser=await launch();
const report={recommendation:selected,chrome:browser.version(),desktop:{},scales:{},mobile:{},checks:{},method:{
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
    const entry=msg.text().match(/^\[057[ab]\] (.+) (\d+)$/);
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

const anchors=JSON.parse(await readFile(new URL('../code-first-phase-05-1/foundation/data/anchors.json',import.meta.url)));
const reference=JSON.parse(await readFile(new URL('../code-first-phase-05-6c/review/measurements.json',import.meta.url)));
function placement(frame,scale,profile='presentation'){
  const p=JSON.parse(frame.placement);
  const canonical=anchors.chapters[2].foundation_xyz_km;
  assert.equal(p.multiplier,170);
  assert.equal(p.kumbhMultiplier,scale);
  assert.deepEqual(p.kumbhalgarh.canonical,canonical);
  assert.deepEqual(p.kumbhalgarh.anchor,[25.14916667,73.58111111]);
  assert.deepEqual(p.kumbhalgarh.heading,[0,0,0]);
  assert.deepEqual([p.kumbhalgarh.rootOrigin[0],p.kumbhalgarh.rootOrigin[2]],[canonical[0],canonical[2]]);
  assert.ok(Math.abs(p.aravalli.frozenAnchor-canonical[1])<.05);
  assert.equal(p.junModelTriangles,153618);
  assert.equal(p.nativeUV,true);
  if(profile==='presentation'){
    assert.deepEqual(p.kumbhalgarh.rootOrigin,canonical);
    assert.ok(p.kumbhalgarh.wallSamples>300&&p.kumbhalgarh.wallFootingBuried===1&&p.kumbhalgarh.connectorFootingBuried===1);
    assert.ok(p.aravalli.changedVertices>0&&p.aravalli.changedVertices<89000);
  }
  return p;
}
const hash=async(name)=>createHash('sha256').update(await readFile(resolve(review,name+'.jpg'))).digest('hex');
const plain=async(page)=>await page.evaluate(()=>window.regionalTest.setDiagnostic('plain'));
async function intensity(page){
  return await page.evaluate(()=>({core:window.regionalTest.coreMask('core'),
    withoutRoof:window.regionalTest.coreMask('core-unoccluded')}));
}

try{
  const old=await watched(viewport);
  await installDiagnostic(old);
  const before=await ready(old,oldUrl+'?verify=1&view=wide&scale=42');
  report.before={...selectMetrics(before),firstFrameCalls:await old.evaluate(()=>window.callEvidence()),
    placement:JSON.parse(before.placement),startupStages:old.trace,...await measure(old)};
  report.before.prominence=await old.evaluate(()=>window.regionalTest.prominence());
  report.before.mask=await intensity(old);
  for(const [mode,file] of [
    ['plain','a-057a'],['architecture','b-highlight'],['vegetation','c-no-vegetation'],['walls','d-wall-only'],
    ['core','old-core-highlight'],['shadow','old-without-received-shadows']
  ]){
    await old.evaluate(mode=>window.regionalTest.setDiagnostic(mode),mode);
    await capture(old,file);
  }
  await plain(old);
  for(const [view,name] of [['three','old-three'],['junagarh','old-junagarh'],['frontal','old-mehrangarh']]){
    const data=await choose(old,view);
    report.before[view]=selectMetrics(data);
    await capture(old,name);
  }
  await old.close();

  for(const scale of candidates){
    const page=await watched(viewport);
    await installDiagnostic(page);
    const frame=await ready(page,newUrl+'?verify=1&view=wide&scale='+scale);
    const info=selectMetrics(frame), p=placement(frame,scale);
    equalCamera(info.camera,report.before.camera);
    assert.equal(info.exposure,report.before.exposure);
    for(const key of ['junOrigin','mehrOrigin','junR2','nativeUV'])assert.deepEqual(p[key],report.before.placement[key]);
    const timing=await page.evaluate(()=>window.callEvidence());
    const prominence=await page.evaluate(()=>window.regionalTest.prominence());
    report.scales[scale]={...info,placement:p,prominence,firstFrameCalls:timing,...await measure(page)};
    await capture(page,'wide-'+scale);
    if(scale===selected){
      report.scales[scale].mask=await intensity(page);
      assert.ok(report.scales[scale].mask.core.pixels>report.before.mask.core.pixels*12);
      await page.evaluate(()=>window.regionalTest.setDiagnostic('core'));
      await capture(page,'new-core-highlight');
      await plain(page);
    }
    const tri=selectMetrics(await choose(page,'three'));
    equalCamera(tri.camera,report.before.three.camera);
    assert.equal(tri.exposure,report.before.three.exposure);
    report.scales[scale].three={...tri,prominence:await page.evaluate(()=>window.regionalTest.prominence())};
    await capture(page,'three-'+scale);
    if(scale!==selected){await page.close();continue;}

    console.log('checking regional cameras');
    for(const [view,file] of [['k-medium','kumbhalgarh-medium-distance'],['k-walls','wall-continuity'],['k-ridge','woodland-transition'],['k-regional-contact','terrain-contact'],
      ['junagarh','new-junagarh'],['frontal','new-mehrangarh'],['both','both'],['north','north'],
      ['close','mehr-close'],['mountain','mehr-mountain'],['approach','mehr-approach'],['jai','mehr-jai'],['masonry','mehr-masonry'],
      ['scale-study','scale-study']]){
      const data=await choose(page,view);
      report.desktop[view]=selectMetrics(data);
      if(['k-medium','k-walls','k-ridge','k-regional-contact','junagarh','frontal'].includes(view))await capture(page,file);
    }
    equalCamera(report.desktop.frontal.camera,report.before.frontal.camera);
    equalCamera(report.desktop.junagarh.camera,report.before.junagarh.camera);

    console.log('checking desktop interaction and native handoff');
    const fixed=await choose(page,'k-medium');
    await page.waitForTimeout(220);
    assert.equal((await state(page)).frames,fixed.frames);
    await page.mouse.move(700,468);
    await page.mouse.down();
    await page.mouse.move(826,501,{steps:5});
    await page.mouse.up();
    await page.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera!==camera,fixed.camera);
    await page.locator('#reset').click();
    await page.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera===camera,fixed.camera);
    await page.close();
    report.checks.desktop={idle:true,orbit:true,reset:true};
  }

  await browser.close();
  // Start the profile handoff without retained GPU allocations from earlier diagnostic pages.
  browser=await launch();
  const page=await watched(viewport);
  await ready(page,newUrl+'?verify=1&view=k-medium');
  page.trace={};
  await Promise.all([
    page.waitForURL(/view=k-elevated/),
    page.locator('#views').selectOption('k-elevated'),
  ]);
  await page.waitForFunction(()=>document.body.dataset.state!=='loading',null,{timeout:50000});
  assert.equal(await page.locator('body').getAttribute('data-state'),'ready',await page.locator('#status').textContent());
  const native=await state(page);
  assert.equal(native.profile,'native');
  report.checks.desktop.switchToNative=true;
    const n=placement(native,42,'native');
    report.native={...selectMetrics(native),placement:n,assets:JSON.parse(native.assets)};
    await page.requestGC();
    const architecture=await page.evaluate(()=>window.regionalTest.nativeEvidence());
    assert.equal(architecture.length,9);
    for(const shape of architecture){
      const accepted=reference.structure.refined.find(part=>part.name===shape.name);
      assert.ok(accepted,shape.name);
      for(const key of ['bounds','structure','uv','meshes','vertices'])assert.deepEqual(shape[key],accepted[key],shape.name+' '+key);
    }
    assert.equal(report.native.assets.filter(entry=>/^[a-z]+\/(color|normal|arm)$/.test(entry.name)).length,21);
    report.native.architecture=architecture;
    console.log('checking native cameras and both entrances');
    for(const [view,file] of [['k-match','kumbhalgarh-close-inspection'],['k-contact','native-contact'],
      ['k-woodland','native-woodland'],['k-approach','native-approach'],['k-entrance','cinematic-entrance'],['k-ram-pol','documented-ram-pol']]){
      const data=await choose(page,view);
      const entrance=view==='k-ram-pol'?'documented':'cinematic';
      assert.equal(data.kEntrance,entrance);
      await capture(page,file);
      report.desktop[view]=selectMetrics(data);
    }
    await page.close();


  await browser.close();
  browser=await launch();
  console.log('checking portrait overview and touch');
  const mobile=await watched({...devices['Pixel 7'],reducedMotion:'reduce'});
  const overview=await ready(mobile,newUrl+'?verify=1&view=wide');
  assert.ok(+overview.effectiveDpr<=1.5&&overview.width<overview.height);
  report.mobile={wide:selectMetrics(overview),cssViewport:mobile.viewportSize()};
  await capture(mobile,'mobile-overview');
  const entry=await choose(mobile,'k-medium');
  report.mobile.medium={...selectMetrics(entry),...await measure(mobile)};
  await capture(mobile,'mobile-medium');
  const cdp=await mobile.context().newCDPSession(mobile);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:130,y:422}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:187,y:452}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await mobile.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera!==camera,entry.camera);
  const box=await mobile.locator('#reset').boundingBox();
  assert.ok(box);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
  await mobile.waitForTimeout(105);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await mobile.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera===camera,entry.camera);
  await mobile.evaluate(()=>window.regionalTest.lose());
  await mobile.waitForFunction(()=>document.querySelector('#terrain').dataset.released==='true');
  await mobile.locator('#recovery').click();
  await mobile.waitForFunction(()=>document.body.dataset.state==='ready',null,{timeout:45000});
  await mobile.close();

  const denied=await watched(viewport);
  await denied.addInitScript(()=>{const actual=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:actual.call(this,type,...args);};});
  await denied.goto(newUrl,{waitUntil:'domcontentloaded'});
  await denied.waitForFunction(()=>document.body.dataset.state==='error');
  assert.match(await denied.locator('#status').textContent(),/WebGL 2/);
  await denied.close();

  report.checks.mobile={emulated:'Pixel 7',touchOrbit:true,touchReset:true,contextRecovery:true};
  report.checks.denial=true;
  report.checks.regressionCaptures={
    junagarh:{before:await hash('old-junagarh'),after:await hash('new-junagarh')},
    mehrangarh:{before:await hash('old-mehrangarh'),after:await hash('new-mehrangarh')},
  };
  report.checks.errors=errors;
  assert.deepEqual(errors,[]);
  await writeFile(resolve(review,'measurements.json'),JSON.stringify(report,null,2)+'\n');
}catch(error){console.error(error);throw error;}finally{await browser.close();}
