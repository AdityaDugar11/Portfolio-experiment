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
const out=new URL(mode+'/',evidence);
await mkdir(out,{recursive:true});
const options={port:4098};
const baseParams='?review=1&view=hero';
const oldViews={hero:47,rear:46,approach:44,masonry:28,mansingh:45,jharokha:35,suraj:49,chand:49,neutral:47,cinematic:47};
const settle=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
async function makePage(mobile=false,params=''){
  const page=await browser.newPage(mobile?{...devices['Pixel 7'],deviceScaleFactor:1,reducedMotion:'reduce'}:viewport);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&!m.location().url.includes('favicon'))errors.push(m.text()+' ['+m.location().url+']')});
  page.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))errors.push(r.status()+' '+r.url())});
  await page.goto('http://127.0.0.1:'+options.port+'/'+baseParams+params,{waitUntil:'domcontentloaded',timeout:20000});
  await page.waitForFunction(()=>document.body.dataset.state!=='loading',null,{timeout:30000});
  assert.equal(await page.locator('body').getAttribute('data-state'),'ready',await page.locator('#status').textContent());
  await page.waitForFunction(()=>window.amberReview.info().first.postDraw!==null);
  const info=await page.evaluate(()=>window.amberReview.info());
  if(process.env.WAYLAND_DISPLAY)assert.match(info.renderer,/NVIDIA.*5060/i);
  assert.match(info.webgl,/WebGL 2/);
  return {page,errors};
}
async function capture(session,key,gpu=false,oldView=null){
  const {page,errors}=session;
  await settle(page);
  const info=await page.evaluate(()=>({ ...window.amberReview.info(), viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio}}));
  if(oldView){
    const neutral=oldView==='neutral';
    info.state={fov:oldViews[oldView],profile:neutral?'neutral':'cinematic',tone:'ACESFilmic',exposure:1.03,
      fog:{density:.00122,color:neutral?'#d9dfe3':'#d6e3e5'},sun:{intensity:neutral?2.42:3.16,color:neutral?'#fff7ed':'#ffe0b0',position:neutral?[190,194,-140]:[291,150,146],target:[0,34,0]},
      hemi:{intensity:neutral?1.82:1.84,sky:'#f2f3ff',ground:'#a78c68'},diffuseGains:{base:1.48,roof:1.82,paving:2.15,wood:1.45,otherSelected:1.2},material:'PBR',lod:'185m cutoff'};
  }
  if(gpu){
    info.gpu=await page.evaluate(()=>window.amberReview.measure());
    assert.ok(info.gpu.samples>=15,JSON.stringify(info.gpu));
  }
  await page.screenshot({path:new URL(key+'.png',out).pathname,type:'png',timeout:12000});
  assert.deepEqual(errors,[]);
  result.frames[key]=info;
  if(!info.before&&info.view==='hero'&&info.stage==='photo'&&!info.closed){assert.ok(Object.values(info.markedCrossing).every(hits=>hits.length===0)); assert.ok(Object.values(info.doorProbe).every(sides=>sides.every(hits=>hits.length===0)));}
  if(info.closed&&info.doorProbe){assert.ok(Object.values(info.doorProbe).every(sides=>sides.every(hits=>hits.length>0)));}
  console.log(mode,key,info.drawCalls,info.triangles,info.gpu?.median??'');
}
const set=async (session,config)=>{
  await session.page.evaluate(config=>window.amberReview.configure(config),config);
  await settle(session.page);
};
try{
  if(mode==='clay'){
    for(const before of [true,false]){
      const session=await makePage(false,'&stage=clay'+(before?'&model=before':''));
      try{
        for(const view of ['hero','maota','rear','west','aerial','plan','marked','ganesh','suraj-facade','chand','mansingh','jaleb','private','overview','jharokha','chhatri','junction','defence']){
          await set(session,{view,profile:'Kn',details:'full'});
          await capture(session,view+(before?'-before':'-proof'));
        }
      }finally{await session.page.close()}
    }
  }else if(mode==='proof'||mode==='final'){
    for(const before of [true,false]){
      const session=await makePage(false,before?'&model=before':'');
      try{
        for(const view of ['hero','marked','marked-top','ramp-eye','ramp-drone','suraj-facade','suraj-eye','suraj-court','proof-facade','section','chand','chand-eye','chand-court','chand-junction','chand-section','rear','lake','mansingh','jharokha','chhatri','masonry','aerial']){
          await set(session,{view,profile:'K',surface:'combined',details:'full',channel:'pbr',water:'fresnel'});
          await capture(session,view+(before?'-before':'-proof'),view==='hero');
        }
      }finally{await session.page.close()}
    }
    const terrain=await makePage(false,'&model=before&terrain=light');
    try{await set(terrain,{view:'hero'});await capture(terrain,'terrain-light-before');}finally{await terrain.page.close()}
    const details=await makePage();
    try{
      for(const view of ['suraj-door','chand-door','suraj-facade','masonry','hero']){
        await set(details,{view,profile:'K',surface:'combined'});await capture(details,view+'-open');
        if(['suraj-facade','masonry','hero'].includes(view)){
          for(const surface of ['base','macro','medium','micro','combined']){
            await set(details,{surface});await capture(details,view+'-layer-'+surface);
          }
          await set(details,{profile:'Kn',surface:'combined'});await capture(details,view+'-neutral');
        }
      }
    }finally{await details.page.close()}
    const clay=await makePage(false,'&stage=clay');
    try{
      for(const view of ['marked','suraj-facade','proof-facade','section','chand','chand-section','hero']){
        await set(clay,{view});
        await capture(clay,view+'-clay');
      }
    }finally{await clay.page.close()}
    const closed=await makePage(false,'&doors=closed');
    try{
      for(const view of ['suraj-door','suraj-eye','suraj-court','chand-door','chand-eye','chand-court']){
        await set(closed,{view});
        await capture(closed,view+'-closed');
      }
    }finally{await closed.page.close()}
  }else if(mode==='motion'){
    const session=await makePage();
    try{
      await set(session,{view:'comparison',profile:'K',surface:'combined'});
      const {page}=session;
      const start=await page.evaluate(()=>window.amberReview.info().camera);
      await page.mouse.move(730,480); await page.mouse.down();
      for(let i=0;i<24;i++){
        await page.mouse.move(730+i*4,480+Math.round(i*.8));
        await capture(session,String(i).padStart(3,'0'));
      }
      await page.mouse.up();
      const rotated=await page.evaluate(()=>window.amberReview.info().camera);
      assert.notDeepEqual(start,rotated);
      await page.evaluate(()=>document.querySelector('#reset').click());
      assert.ok((await page.evaluate(()=>window.amberReview.info().camera)).every((v,i)=>Math.abs(v-start[i])<1e-5));
      result.checks.motion={start,rotated};
    }finally{await session.page.close()}
  }else{
    const session=await makePage();
    try{
      for(const view of ['hero','rear','comparison','approach','aerial','masonry','lab-stone','lab-ochre','lab-cream','lab-wood','suraj-eye','chand-eye','public','private','lake','lab']){
        for(const surface of ['calibrated','combined']){
          await set(session,{view,profile:'K',surface,details:'full',channel:'pbr',water:'fresnel'});
          await capture(session,view+'-'+surface,view==='hero');
        }
      }
      for(const view of ['hero','lab','masonry']){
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
      await set(session,{view:'hero',profile:'K',fog:'profile',channel:'pbr',surface:'combined',details:'full',water:'fresnel'});
      const starting=await page.evaluate(()=>window.amberReview.info().camera);
      await page.mouse.move(720,470); await page.mouse.down(); await page.mouse.move(804,525,{steps:6}); await page.mouse.up();
      await settle(page);
      const rotated=await page.evaluate(()=>window.amberReview.info().camera);
      assert.notDeepEqual(rotated,starting);
      await page.evaluate(()=>document.querySelector('#reset').click());
      const restored=await page.evaluate(()=>window.amberReview.info().camera);
      assert.ok(restored.every((v,i)=>Math.abs(v-starting[i])<1e-5));
      result.checks.orbit={starting,rotated,restored};
      assert.ok(await page.evaluate(()=>window.amberReview.context()));
      await page.waitForFunction(()=>window.amberReview.info().restored>=1,null,{timeout:9500});
      await capture(session,'context-restored');
      result.checks.restored=await page.evaluate(()=>window.amberReview.info().restored);
      result.checks.disposal=await page.evaluate(()=>window.amberReview.dispose());
      assert.deepEqual(result.checks.disposal,{geometries:0,textures:0});
    }finally{await session.page.close()}
    const raw=await makePage(false,'&batch=off');
    try{
      for(const view of ['hero','masonry','suraj']){
        await set(raw,{view,profile:'K',surface:'combined',details:'full',water:'fresnel'});
        await capture(raw,'raw-'+view,view==='hero');
      }
    }finally{await raw.page.close()}
    const mobile=await makePage(true);
    try{
      await set(mobile,{view:'hero',profile:'K',surface:'combined',details:'full',water:'fresnel'});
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
    }finally{await mobile.page.close()}
  }
}finally{
  await writeFile(new URL('metrics.json',out),JSON.stringify(result,null,2)+'\n');
  await browser.close();
}
