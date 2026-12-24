import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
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
const url='http://127.0.0.1:4091/';
const review=process.env.EVIDENCE_DIR??fileURLToPath(new URL('./private-review/frames',import.meta.url));
const errors=[];
const viewport={viewport:{width:1440,height:900},deviceScaleFactor:1};
const launch=()=>chromium.launch({executablePath:chrome,headless:!wayland,
  args:wayland?['--ozone-platform=wayland','--no-first-run']:['--no-first-run'],timeout:12000});
const browser=await launch();
const report={chrome:browser.version(),desktop:{},mobile:{},checks:{},method:{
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
    document.addEventListener('webglcontextlost',()=>textures.clear(),true);
    window.textureStorage=()=>[...textures].filter(([tex])=>!targetTextures.has(tex)).map(([,value])=>value);
  });
  return page;
}
const info=page=>page.evaluate(()=>window.amberTest.info());
const ready=page=>page.waitForFunction(()=>document.body.dataset.state!=='loading',null,{timeout:45000});
const camera=p=>JSON.stringify([p.eye,p.look,p.fov]);
const capture=(page,name)=>page.screenshot({path:resolve(review,name+'.jpg'),quality:94,
  style:'.controls{visibility:hidden}'});
function distribution(values){
  const xs=[...values].sort((a,b)=>a-b),i=(xs.length-1)/2;
  return {samples:xs.length,median:(xs[Math.ceil(i)]+xs[Math.floor(i)])/2,p95:xs[Math.ceil(xs.length*.95)-1]};
}
async function measured(page){
  const raw=await page.evaluate(()=>window.amberTest.measure());
  const allocation=await page.evaluate(()=>window.textureStorage());
  const assets=await page.evaluate(()=>performance.getEntriesByType('resource')
    .filter(r=>/\.(webp|png|jpg|bin|glb)(\?|$)/i.test(r.name)).map(r=>({
      path:new URL(r.name).pathname,encoded:r.encodedBodySize})));
  assert.ok(raw.gpu.length>=15);
  assert.ok(assets.length>=20);
  assert.ok(allocation.every(x=>x.bytes>0));
  return {gpuMs:distribution(raw.gpu),cpuMs:distribution(raw.cpu),raw,
    estimatedDecodedMiB:allocation.reduce((sum,t)=>sum+t.bytes,0)/1048576,allocation,
    encodedAssetBytes:assets.reduce((sum,asset)=>sum+asset.encoded,0),assets};
}
try{
  const page=await watched(viewport);
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await ready(page);
  assert.equal(await page.locator('body').getAttribute('data-state'),'ready',await page.locator('#status').textContent());
  const start=await info(page);
  assert.match(start.renderer,/NVIDIA.*5060/i);
  assert.match(start.webgl,/WebGL 2/);
  assert.ok(start.programs>=9);
  report.desktop={...start,...await measured(page),views:{}};
  report.structure=await page.evaluate(()=>window.amberTest.inspect());
  assert.deepEqual(report.structure.bad,[]);
  assert.deepEqual(report.structure.anchor.foundation_xyz_km,[183.49841,13.5667,-55.11041]);
  assert.deepEqual([report.structure.anchor.latitude,report.structure.anchor.longitude],[26.9859,75.8507]);
  assert.equal(report.structure.groups.length,11);
  assert.equal(report.structure.courts.length,4);
  assert.ok(report.structure.courts.every((court,i,courts)=>i===0||court.y>courts[i-1].y));
  const [[west,bottom,north],[east,top,south]]=report.structure.box;
  assert.ok(west< -250&&east>160&&north< -180&&south>200&&bottom> -10&&top>75&&top<110);
  assert.ok(report.structure.triangles>100000);
  assert.ok(report.structure.bases.every(base=>base.burial>=2.39));
  const {nodes,edges,endpoints,openings,landings}=report.structure.connections;
  assert.equal(edges.length,9);
  assert.equal(nodes.length,13);
  for(const edge of edges){
    const from=nodes.find(node=>node.id===edge.from),to=nodes.find(node=>node.id===edge.to);
    assert.deepEqual(edge.points,[from.point,to.point]);
    assert.ok(Math.abs(edge.start-from.deck)<.001&&Math.abs(edge.end-to.deck)<.001);
    assert.ok(edge.footMargin>=1.08&&edge.walkwayClearance>1.1,JSON.stringify(edge));
  }
  for(const endpoint of endpoints)assert.ok(endpoint.top!==null&&Math.abs(endpoint.top-endpoint.deck)<.90,JSON.stringify(endpoint));
  for(const opening of openings)assert.deepEqual(opening.obstructions,[],opening.name+JSON.stringify(opening.obstructions));
  for(const landing of landings)assert.ok(landing.measured!==null&&Math.abs(landing.measured-landing.planned)<.35,JSON.stringify(landing));
  const families=['rubble','dressed','trim','plaster','paving','timber'];
  for(const name of families){
    const channel=start.channels.find(row=>row.name===name);
    assert.equal(channel.colour,'srgb',name);
    assert.equal(channel.normal,'',name);
    assert.equal(channel.roughness,'',name);
    assert.equal(channel.metalness,0,name);
    if(['rubble','dressed','paving','plaster'].includes(name))assert.equal(channel.packedAO,true,name);
  }
  assert.ok(start.images.every(image=>image.width>0&&image.height>0&&image.mipmaps&&image.anisotropy>1));
  const views=await page.evaluate(()=>window.amberTest.views);
  assert.deepEqual(views,['hero','matched-058a','massing','junction','connectivity','geology','elevated-frontal','overview','approach','suraj-pol','chand-pol','jaleb-chowk',
    'ganesh-pol','courtyard','palace-facade','chhatri-detail','jharokha-detail','masonry','hillside-lake',
    'defensive-walls','rear-overview','mobile']);
  for(const name of views.filter(name=>name!=='mobile')){
    const before=(await info(page)).draws;
    await page.locator('#view').selectOption(name);
    await page.waitForFunction(before=>window.amberTest.info().draws>before,before);
    const view=await info(page);
    assert.equal(view.view,name);
    assert.ok(view.eye.every(Number.isFinite)&&view.look.every(Number.isFinite));
    assert.ok(view.render.triangles>10000);
    report.desktop.views[name]={eye:view.eye,look:view.look,fov:view.fov,render:view.render};
    await capture(page,name);
  }
  await page.locator('#view').selectOption('hero');
  const hero=await info(page);
  await page.waitForTimeout(240);
  const idle=await info(page);
  await page.waitForTimeout(240);
  assert.equal((await info(page)).draws,idle.draws);
  await page.mouse.move(652,476);
  await page.mouse.down();
  await page.mouse.move(800,506,{steps:7});
  await page.mouse.up();
  assert.notEqual(camera(await info(page)),camera(hero));
  await page.locator('#reset').click();
  assert.equal(camera(await info(page)),camera(hero));
  report.checks.desktop={idle:true,orbit:true,reset:true};
  await page.close();

  const mobile=await watched({...devices['Pixel 7'],reducedMotion:'reduce'});
  await mobile.goto(url,{waitUntil:'domcontentloaded'});
  await ready(mobile);
  const initial=await info(mobile);
  assert.equal(initial.view,'mobile');
  assert.equal(initial.reduced,true);
  assert.ok(initial.dpr<=1.35);
  report.mobile={...initial,viewport:mobile.viewportSize(),...await measured(mobile)};
  await capture(mobile,'mobile');
  const cdp=await mobile.context().newCDPSession(mobile);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:120,y:348}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:179,y:378}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await mobile.waitForFunction(eye=>JSON.stringify(window.amberTest.info().eye)!==JSON.stringify(eye),initial.eye);
  const button=await mobile.locator('#reset').boundingBox();
  assert.ok(button);
  await mobile.touchscreen.tap(button.x+button.width/2,button.y+button.height/2);
  await mobile.waitForFunction(eye=>window.amberTest.info().eye.every((value,i)=>Math.abs(value-eye[i])<1e-7),initial.eye);
  await mobile.evaluate(()=>window.amberTest.lose());
  await mobile.waitForFunction(()=>document.body.dataset.state==='lost');
  await mobile.evaluate(()=>window.amberTest.restore());
  await mobile.waitForFunction(()=>document.body.dataset.state==='ready');
  assert.equal((await info(mobile)).view,'mobile');
  await mobile.evaluate(()=>window.amberTest.dispose());
  assert.equal(await mobile.locator('body').getAttribute('data-state'),'disposed');
  assert.equal((await info(mobile)).resources,0);
  assert.deepEqual(await mobile.evaluate(()=>window.textureStorage()),[]);
  report.checks.mobile={touchOrbit:true,touchReset:true,contextLost:true,contextRestored:true,resourcesDisposed:true};
  await mobile.close();
  assert.deepEqual(errors,[]);
  await writeFile(resolve(review,'measurements.json'),JSON.stringify(report,null,2)+'\n');
}catch(error){console.error(error);throw error;}finally{await browser.close();}
