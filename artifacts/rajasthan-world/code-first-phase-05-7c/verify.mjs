import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { installAudit } from './audit.mjs';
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
const newUrl='http://127.0.0.1:4088/';
const oldUrl='http://127.0.0.1:4087/';
const review=fileURLToPath(new URL('./review/',import.meta.url));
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
    const entry=msg.text().match(/^\[057[bc]\] (.+) (\d+)$/);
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

const anchor=JSON.parse(await readFile(new URL('../code-first-phase-05-1/foundation/data/anchors.json',import.meta.url))).chapters[2];
const reference=JSON.parse(await readFile(new URL('../code-first-phase-05-6c/review/measurements.json',import.meta.url)));
const details={
  elevated:{eye:[280,217,349],target:[105,106,111],fov:41},
  rubble:{eye:[188,91,227],target:[178,90,198],fov:47},
  summit:{eye:[113,207,99],target:[10,157,-3],fov:40},
  stairs:{eye:[184.6,84.7,217.1],target:[172.1,81.5,204.1],fov:49},
  timber:{eye:[166.5,90.3,197.7],target:[159.9,89.8,190],fov:49},
};
const hash=async(name)=>createHash('sha256').update(await readFile(resolve(review,name+'.jpg'))).digest('hex');

async function checkPhase(page,frame,scale,profile){
  const p=JSON.parse(frame.placement);
  assert.equal(p.multiplier,170);
  assert.equal(p.kumbhMultiplier,scale);
  assert.deepEqual(p.kumbhalgarh.canonical,anchor.foundation_xyz_km);
  assert.deepEqual(p.kumbhalgarh.anchor,[anchor.latitude,anchor.longitude]);
  assert.deepEqual(p.kumbhalgarh.heading,[0,0,0]);
  assert.equal(frame.profile,profile);
  assert.equal(p.junModelTriangles,153618);
  assert.equal(p.nativeUV,true);
  const portrait=frame.width<frame.height;
  assert.ok(+frame.effectiveDpr<=(portrait?1.5:1.76));
  return p;
}

async function checkChannels(page,regional){
  const actual=await page.evaluate(()=>window.regionalTest.architectureMaterials());
  const sharing=await page.evaluate(()=>window.regionalTest.channelSharing());
  assert.equal(actual.length,6);
  assert.deepEqual([sharing.maps,sharing.normals,sharing.packed,sharing.materials],[5,5,5,6]);
  for(const material of actual){
    assert.ok(material.normalStrength[0]>0&&material.normalStrength[1]>0);
    assert.equal(material.metalness,0);
    assert.equal(material.channels[0].space,'srgb');
    assert.equal(material.channels[1].space,'');
    assert.equal(material.channels[2].space,'');
    const packedAO=/rubble|paving/.test(material.slot);
    assert.equal(material.usesPackedAO,packedAO);
    assert.equal(material.aoIntensity>0,packedAO);
    for(const tex of material.channels){
      assert.deepEqual(tex.repeat,material.channels[0].repeat);
      assert.equal(tex.flipY,!regional);
      assert.equal(tex.mips,true);
      assert.deepEqual(tex.wrap,[1000,1000]);
      assert.ok(tex.anisotropy>0&&tex.anisotropy<=8);
    }
    if(regional){
      assert.deepEqual(material.channels[0].size,[1024,1024]);
      assert.deepEqual(material.channels[1].size,[512,512]);
      assert.deepEqual(material.channels[2].size,[512,512]);
    }
  }
  const rubble=actual.find(m=>m.slot.endsWith('rubble'));
  assert.deepEqual(rubble.channels[0].repeat,[6/4.72,6/5.59]);
  return {actual,sharing};
}

async function restart(){
  await browser.close();
  browser=await launch();
}

try{
  for(const [kind,url] of [['before',oldUrl],['after',newUrl]]){
    const page=await watched(viewport);
    await installAudit(page,kind==='before');
    const frame=await ready(page,url+'?verify=1&view=wide&scale=208');
    const placement=await checkPhase(page,frame,208,'presentation');
    report.regional[kind]={...selectMetrics(frame),placement,firstFrameCalls:await page.evaluate(()=>window.callEvidence()),
      ...await measure(page)};
    const row=report.regional[kind];
    await capture(page,kind+'-wide');
    await page.requestGC();
    row.geometry=await page.evaluate(()=>window.regionalTest.sceneEvidence());
    if(kind==='after'){
      row.materials=await checkChannels(page,true);
      assert.deepEqual(row.geometry,report.regional.before.geometry);
      assert.deepEqual(row.placement,report.regional.before.placement);
      equalCamera(row.camera,report.regional.before.camera);
      assert.equal(row.exposure,report.regional.before.exposure);
      assert.equal(row.triangles,report.regional.before.triangles);
      assert.equal(row.calls,report.regional.before.calls);
    }
    await page.evaluate(()=>window.regionalTest.isolateArchitecture(true));
    await capture(page,kind+'-protected-world');
    await page.evaluate(()=>window.regionalTest.isolateArchitecture(false));
    row.views={};
    for(const [view,file] of [
      ['three','three'],['k-medium','regional'],['k-regional-contact','regional-contact'],
      ['k-walls','walls'],['k-ridge','ridge'],['junagarh','junagarh'],['frontal','mehrangarh'],
      ['both','both'],['north','north'],['close','mehr-close'],['mountain','mehr-mountain'],
      ['approach','mehr-approach'],['jai','mehr-jai'],['masonry','mehr-masonry'],['scale-study','scale-study'],
    ]){
      row.views[view]=selectMetrics(await choose(page,view));
      if(['three','k-medium','k-regional-contact','junagarh','frontal'].includes(view))await capture(page,kind+'-'+file);
      if(kind==='after'){
        equalCamera(row.views[view].camera,report.regional.before.views[view].camera);
        assert.equal(row.views[view].exposure,report.regional.before.views[view].exposure);
      }
    }
    if(kind==='before'){
      console.log('controlled material diagnostics');
      await choose(page,'k-regional-contact');
      for(const branch of ['a','b','c-normal','c-arm','c','c-ao','c-2k','d-flat','d']){
        await page.evaluate(mode=>window.regionalTest.materialBranch(mode),branch);
        await capture(page,'diagnostic-'+branch);
      }
      report.orientation=await page.evaluate(()=>window.regionalTest.orientation());
      assert.ok(report.orientation.oppositeImageOrientation<report.orientation.sameImageOrientation*.6);
    }else{
      console.log('checking desktop orbit and reset');
      const start=await choose(page,'k-medium');
      await page.waitForTimeout(220);
      assert.equal((await state(page)).frames,start.frames);
      await page.mouse.move(672,466);
      await page.mouse.down();
      await page.mouse.move(798,501,{steps:6});
      await page.mouse.up();
      await page.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera!==camera,start.camera);
      await page.locator('#reset').click();
      await page.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera===camera,start.camera);
      report.checks.desktop={idle:true,orbit:true,reset:true};
    }
    await page.close();
    await restart();
  }

  console.log('comparing native materials and geometry');
  for(const [kind,url] of [['before',oldUrl],['after',newUrl]]){
    const page=await watched(photographicViewport);
    await installAudit(page);
    const frame=await ready(page,url+'?verify=1&view=k-approach&scale=208');
    const row={...selectMetrics(frame),placement:await checkPhase(page,frame,42,'native'),views:{}};
    report.native[kind]=row;
    await capture(page,kind+'-approach');
    await page.requestGC();
    row.geometry=await page.evaluate(()=>window.regionalTest.sceneEvidence());
    if(kind==='after'){
      row.materials=await checkChannels(page,false);
      assert.deepEqual(row.geometry,report.native.before.geometry);
      assert.deepEqual(row.placement,report.native.before.placement);
      equalCamera(row.camera,report.native.before.camera);
      assert.equal(row.exposure,report.native.before.exposure);
      const shapes=await page.evaluate(()=>window.regionalTest.nativeEvidence());
      assert.equal(shapes.length,9);
      for(const part of shapes){
        const baseline=reference.structure.refined.find(item=>item.name===part.name);
        assert.ok(baseline,part.name);
        for(const key of ['structure','uv','bounds','meshes','vertices']) assert.deepEqual(part[key],baseline[key],part.name+' '+key);
      }
      row.nativeArchive=shapes;
    }
    for(const [view,file] of [['k-match','hero'],['k-elevated','elevated-preset'],['k-contact','contact'],
      ['k-woodland','woodland'],['k-entrance','cinematic'],['k-ram-pol','ram-pol']]){
      const current=await choose(page,view);
      if(view==='k-ram-pol'||view==='k-entrance')assert.equal(current.kEntrance,view==='k-ram-pol'?'documented':'cinematic');
      row.views[view]=selectMetrics(current);
      if(!['k-contact','k-woodland'].includes(view))await capture(page,kind+'-'+file);
      if(kind==='after'){
        equalCamera(row.views[view].camera,report.native.before.views[view].camera);
        assert.equal(row.views[view].exposure,report.native.before.views[view].exposure);
      }
    }
    await choose(page,'k-match');
    for(const [name,pose] of Object.entries(details)){
      await page.evaluate(pose=>window.regionalTest.inspectNative(pose),pose);
      row.views[name]=selectMetrics(await state(page));
      await capture(page,kind+'-'+name);
      if(kind==='after'){
        equalCamera(row.views[name].camera,report.native.before.views[name].camera);
        assert.equal(row.views[name].exposure,report.native.before.views[name].exposure);
      }
    }
    await page.close();
    await restart();
  }

  console.log('checking Pixel 7 and context recovery');
  for(const [kind,url] of [['before',oldUrl],['after',newUrl]]){
    const page=await watched({...devices['Pixel 7'],reducedMotion:'reduce'});
    const wide=await ready(page,url+'?verify=1&view=wide&scale=208');
    await capture(page,kind+'-mobile-wide');
    const medium=await choose(page,'k-medium');
    await capture(page,kind+'-mobile-regional');
    report.mobile[kind]={cssViewport:page.viewportSize(),wide:selectMetrics(wide),regional:selectMetrics(medium)};
    if(kind==='after'){
      equalCamera(report.mobile.after.wide.camera,report.mobile.before.wide.camera);
      equalCamera(report.mobile.after.regional.camera,report.mobile.before.regional.camera);
      const cdp=await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:130,y:422}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:187,y:452}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera!==camera,medium.camera);
      const box=await page.locator('#reset').boundingBox();
      assert.ok(box);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
      await page.waitForTimeout(105);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForFunction(camera=>document.querySelector('#terrain').dataset.camera===camera,medium.camera);
      await page.evaluate(()=>window.regionalTest.lose());
      await page.waitForFunction(()=>document.querySelector('#terrain').dataset.released==='true');
      await page.locator('#recovery').click();
      await page.waitForFunction(()=>document.body.dataset.state!=='loading',null,{timeout:45000});
      assert.equal(await page.locator('body').getAttribute('data-state'),'ready',await page.locator('#status').textContent());
      assert.equal((await state(page)).profile,'presentation');
      report.checks.mobile={emulated:'Pixel 7',touchOrbit:true,touchReset:true,contextRecovery:true,release:true};
    }
    await page.close();
  }

  report.checks.pixels={};
  for(const view of ['junagarh','mehrangarh','protected-world']){
    const before=await hash('before-'+view),after=await hash('after-'+view);
    assert.equal(before,after,view);
    report.checks.pixels[view]={before,after};
  }
  report.checks.errors=errors;
  assert.deepEqual(errors,[]);
  await writeFile(resolve(review,'measurements.json'),JSON.stringify(report,null,2)+'\n');
}catch(error){console.error(error);throw error;}finally{await browser.close();}
