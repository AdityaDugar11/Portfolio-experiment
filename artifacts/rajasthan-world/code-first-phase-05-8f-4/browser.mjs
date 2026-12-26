import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {resolve} from 'node:path';

const require=createRequire(import.meta.url);
const modulePath=[process.env.PLAYWRIGHT_MODULE,
  resolve(homedir(),'.local/lib/node_modules/omniroute/node_modules/playwright'),
  resolve(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')].find(p=>p&&existsSync(p));
assert.ok(modulePath);
const {chromium,devices}=require(modulePath);
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/google-chrome',
  headless:!process.env.WAYLAND_DISPLAY,args:process.env.WAYLAND_DISPLAY?['--ozone-platform=wayland','--no-first-run']:['--enable-unsafe-swiftshader'],
  timeout:14000});
const mode=process.argv[2]??'verify';
const viewport={viewport:{width:1600,height:1000},deviceScaleFactor:1};
const result={mode,chrome:browser.version(),frames:{},checks:{}};
const evidence=new URL('evidence/',import.meta.url);
const out=new URL(['motion','detail','waves','proof'].includes(mode)?'../private-review/'+mode+'/':mode+'/',evidence);
await mkdir(out,{recursive:true});
const options={port:4101};
const baseParams=mode==='live'?'?view=mirror':'?review=1&view=hero';
const settle=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
async function makePage(mobile=false,params=''){
  const page=await browser.newPage(mobile?{...devices['Pixel 7'],deviceScaleFactor:1,reducedMotion:'reduce'}:viewport);
  const errors=[];page.on("pageerror",err=>console.error(err));
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&!m.location().url.includes('favicon'))errors.push(m.text()+' ['+m.location().url+']')});
  page.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))errors.push(r.status()+' '+r.url())});
  await page.goto('http://127.0.0.1:'+options.port+'/'+baseParams+params,{waitUntil:'domcontentloaded',timeout:20000});
  await page.waitForFunction(()=>document.body.dataset.state!=='loading',null,{timeout:30000});
  assert.equal(await page.locator('body').getAttribute('data-state'),'ready',await page.locator('#status').textContent());
  await page.waitForFunction(()=>window.amberReview.info().first.postDraw!==null);
  const info=await page.evaluate(()=>window.amberReview.info());
  assert.match(info.renderer,/NVIDIA.*5060/i);
  assert.match(info.webgl,/WebGL 2/);
  return {page,errors};
}
async function capture(session,key,gpu=false){
  const {page,errors}=session;
  await settle(page);
  const info=await page.evaluate(()=>({ ...window.amberReview.info(), viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio}}));
  if(gpu){
    info.gpu=await page.evaluate(()=>window.amberReview.measure());
    assert.ok(info.gpu.samples>=15,JSON.stringify(info.gpu));
  }
  await page.screenshot({path:new URL(key+'.png',out).pathname,type:'png',timeout:12000});
  assert.deepEqual(errors,[]);
  result.frames[key]=info;
  if(!info.before&&info.view==='hero'&&info.stage==='photo'&&!info.closed){assert.ok(Object.values(info.markedCrossing).every(hits=>hits.length===0)); assert.ok(Object.values(info.doorProbe).every(sides=>sides.every(hits=>hits.length===0)));}
  if(info.closed&&info.doorProbe){assert.ok(Object.values(info.doorProbe).every(sides=>sides.every(hits=>hits.length>0)));}
  console.log(mode,key,info.drawCalls,info.triangles,...(info.gpu?[info.gpu.median]:[]));
}
const set=async (session,config)=>{
  await session.page.evaluate(config=>window.amberReview.configure(config),config);
  await settle(session.page);
};
try{
  if(mode==='live'){
    const session=await makePage(),{page}=session;
    await capture(session,'running');
    await page.waitForFunction(t=>window.amberReview.info().waterInfo.time>t+.68,result.frames.running.waterInfo.time);
    await capture(session,'running-next');
    assert.equal(result.frames.running.waterInfo.passes,result.frames['running-next'].waterInfo.passes);
    await page.emulateMedia({reducedMotion:'reduce'});
    await set(session,{view:'corner'});
    await capture(session,'joint');
    await page.waitForTimeout(350);
    await capture(session,'joint-repeat');
    await set(session,{view:'mirror'});
    await capture(session,'still');
    await page.waitForTimeout(400);
    await capture(session,'still-repeat');
    assert.equal(result.frames.still.waterInfo.time,result.frames['still-repeat'].waterInfo.time);
    await page.close();
  }else if(mode==='proof'){
    options.port=4100;
    if(process.env.COMPARE_RUNNING==='1'){
      const old=await makePage();await set(old,{view:'kyari'});await capture(old,'existing');await old.page.close();
    }
    options.port=4101;
    const session=await makePage();
    for(const view of ['kyari','flower','tree','plaster','rail','path','steps','oblique','corner','gardenPlan','mirror','beds']){
      await set(session,{view});await capture(session,view);
    }
    await set(session,{view:'steps',channel:'sunMask'});await capture(session,'light');
    await session.page.close();
  }else if(mode==='final'||mode==='clay'){
    for(const before of [true,false]){
      const params=(before?'&model=before':'')+(mode==='clay'?'&stage=clay':'');
      const session=await makePage(false,params);
      try{
        for(const view of mode==='clay'?['kyari','oblique']:['hero','panorama','kyari','reference','parterres','gardenPlan','oblique','perimeterClose','corner','beds','access','mirror','cutaway','bedrock','flower','plaster','rail','tree','path','steps']){
          await set(session,{view,profile:mode==='clay'?'Kn':'K',details:'full'});
          await capture(session,view+(before?'-before':'-proof'),mode==='final'&&['hero','kyari','panorama','beds','mirror'].includes(view));
        }
        if(mode==='final'){
          result.checks[before?'oldUV':'newUV']=await session.page.evaluate(()=>window.amberReview.checkMapping());
          const version=before?'old':'new',suffix=before?'-before':'-proof';
          for(const channel of ['baseColor','normals','finish','occlusion','sunMask']){
            await set(session,{view:channel==='sunMask'||channel==='occlusion'?'steps':'plaster',profile:'K',channel});
            await capture(session,channel+suffix);
          }
          for(const view of ['kyari','plaster','flower']){
            await set(session,{view,profile:'Kn',channel:'pbr'});await capture(session,view+'Neutral'+suffix);
          }
          await set(session,{view:'kyari',profile:'K'});
          for(const [name,refresh,moving] of [['Static',false,false],['Travel',true,true]]){
            const timing=await session.page.evaluate(([a,b])=>window.amberReview.measure(a,b),[refresh,moving]);
            assert.ok(timing.samples>=30);result.checks[version+name]=timing;
          }
          await set(session,{view:'mirror',water:'reflected'});
          await capture(session,'reflected'+(before?'-before':'-proof'));
          await set(session,{view:'hero',water:'fresnel'});
          result.checks[before?'oldCached':'newCached']=await session.page.evaluate(()=>window.amberReview.measure(false));
        }
      }finally{await session.page.close()}
      if(mode==='final'){
        const mobile=await makePage(true,params);
        await set(mobile,{view:'kyari'});await capture(mobile,'mobile'+(before?'-before':'-proof'),true);
        await set(mobile,{view:'steps'});await capture(mobile,'mobileDetail'+(before?'-before':'-proof'),true);
        await mobile.page.close();
      }
    }
  }else if(mode==='motion'||mode==='detail'||mode==='waves'){
    const session=await makePage();
    try{
      const {page,errors}=session;
      const path=[];
      for(let i=0;i<144;i++){
        path.push(mode==='motion'?await page.evaluate(angle=>window.amberReview.orbit(angle),i*Math.PI/72):await page.evaluate(([u,water])=>window.amberReview.inspect(u,water),[i/143,mode==='waves']));
        await settle(page);

        await page.screenshot({path:new URL(String(i).padStart(3,'0')+'.jpg',out).pathname,type:'jpeg',quality:95});
      }
      assert.deepEqual(errors,[]);
      result.checks.motion={path,fps:24,frames:path.length};
    }finally{await session.page.close()}
  }else{
    const session=await makePage();
    try{
      for(const view of ['kyari','access']){
        for(const surface of ['calibrated','combined']){
          await set(session,{view,profile:'K',surface,details:'full',channel:'pbr',water:'fresnel'});
          await capture(session,view+'-'+surface,['maota','hero'].includes(view));
        }
      }
      for(const view of ['corner']){
        for(const surface of ['macro','medium','micro']){
          await set(session,{view,surface});
          await capture(session,view+'-'+surface);
        }
        await set(session,{view,surface:'combined',profile:'Kn'});
        await capture(session,view+'-neutral');
        await set(session,{profile:'K'});
      }
      await set(session,{view:'hero',surface:'combined'});
      const page=session.page;
      await page.evaluate(()=>document.body.removeAttribute('data-review'));
      await page.locator('#baseline').click();
      let ui=await page.evaluate(()=>window.amberReview.info().state);
      assert.equal(ui.profile,'K');assert.equal(ui.surface,'calibrated');assert.equal(ui.details,'full');
      await page.selectOption('#light','K');
      await page.selectOption('#surface','calibrated');
      await page.selectOption('#fog','off');
      await page.selectOption('#channel','normal');
      await page.selectOption('#details','full');
      await page.selectOption('#water','fresnel');
      ui=await page.evaluate(()=>window.amberReview.info().state);
      assert.equal(ui.profile,'K');assert.equal(ui.surface,'calibrated');assert.equal(ui.fog,null);
      assert.equal(ui.channel,'normal');assert.equal(ui.details,'full');assert.equal(ui.water,'fresnel');
      result.checks.ui=ui;
      await page.evaluate(()=>document.body.setAttribute('data-review',''));
      await set(session,{view:'kyari',profile:'K',fog:'profile',channel:'pbr',surface:'combined',details:'full',water:'fresnel'});
      const starting=await page.evaluate(()=>window.amberReview.info().camera);
      await page.mouse.move(720,470); await page.mouse.down(); await page.mouse.move(804,525,{steps:6}); await page.mouse.up();
      await settle(page);
      const rotated=await page.evaluate(()=>window.amberReview.info().camera);
      assert.notDeepEqual(rotated,starting);
      await page.evaluate(()=>document.querySelector('#reset').click());
      const restored=await page.evaluate(()=>window.amberReview.info().camera);
      assert.ok(restored.every((v,i)=>Math.abs(v-starting[i])<1e-5));
      result.checks.orbit={starting,rotated,restored};
      await set(session,{details:'current',view:'hero'});await capture(session,'lod-distant');
      await set(session,{view:'suraj-eye'});await capture(session,'lod-near');
      await set(session,{details:'full',view:'kyari'});
      assert.ok(await page.evaluate(()=>window.amberReview.context()));
      await page.waitForFunction(()=>window.amberReview.info().restored>=1,null,{timeout:9500});
      await capture(session,'context-restored');
      result.checks.restored=await page.evaluate(()=>window.amberReview.info().restored);
      result.checks.disposal=await page.evaluate(()=>window.amberReview.dispose());
      assert.deepEqual(result.checks.disposal,{geometries:0,textures:0});
    }finally{await session.page.close()}
    const closed=await makePage(false,'&doors=closed');
    await set(closed,{view:'kyari'});await capture(closed,'closed');
    await closed.page.close();
    const raw=await makePage(false,'&batch=off');
    try{
      for(const view of ['kyari']){
        await set(raw,{view,profile:'K',surface:'combined',details:'full',water:'fresnel'});
        await capture(raw,'raw-'+view,true);
      }
    }finally{await raw.page.close()}
    const mobile=await makePage(true);
    try{
      await set(mobile,{view:'kyari',profile:'K',surface:'combined',details:'full',water:'fresnel'});
      await capture(mobile,'mobile',true);
      const {page}=mobile;
      const client=await page.context().newCDPSession(page);
      const starting=await page.evaluate(()=>window.amberReview.info().camera);
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y:410}]});
      await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:240,y:455}]});
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      const rotated=await page.evaluate(()=>window.amberReview.info().camera);
      assert.notDeepEqual(rotated,starting);
      await page.evaluate(()=>document.querySelector('#reset').click());
      const resetCamera=await page.evaluate(()=>window.amberReview.info().camera);
      assert.ok(resetCamera.every((v,i)=>Math.abs(v-starting[i])<1e-5));
      result.checks.mobileTouch={starting,rotated,resetCamera};
      await capture(mobile,'mobile-reset');
      await set(mobile,{view:'maota'});await capture(mobile,'mobile-maota');
      for(const view of ['kyari','corner']){await set(mobile,{view});await capture(mobile,'mobile-'+view,true);}
    }finally{await mobile.page.close()}
  }
}finally{
  await writeFile(['motion','detail','waves'].includes(mode)?new URL(mode+'.json',evidence):new URL('metrics.json',out),JSON.stringify(result,null,2)+'\n');
  await browser.close();
}
