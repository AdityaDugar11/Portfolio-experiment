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
const options=mode==='baseline'?{port:4093}:{port:4094};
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
  console.log(mode,key,info.drawCalls,info.triangles,info.gpu?.median??'');
}
const set=async (session,config)=>{
  await session.page.evaluate(config=>window.amberReview.configure(config),config);
  await settle(session.page);
};
try{
  if(mode==='baseline'){
    const session=await makePage();
    try{
      const {page}=session;
      for(const key of Object.keys(oldViews)){
        const view=['neutral','cinematic'].includes(key)?'hero':key;
        await page.evaluate(({view,light})=>{
          for(const [id,value] of [['view',view],['light',light]]){
            const control=document.getElementById(id);control.value=value;control.dispatchEvent(new Event('change'));
          }
        },{view,light:key==='neutral'?'neutral':'cinematic'});
        await capture(session,key,key==='hero',key);
      }
    }finally{await session.page.close();}
  } else if(mode==='isolation'){
    const session=await makePage();
    try{
      for(const view of ['hero','masonry','suraj']){
        for(const profile of ['A','B','C','Dh','Ds','D','E','N','F']){
          await set(session,{view,profile,channel:'pbr',surface:'baseline',details:'current',water:'baseline'});
          await capture(session,view+'-'+profile,view==='hero'&&['A','F'].includes(profile));
        }
      }
      await set(session,{view:'lab',profile:'A',surface:'baseline'});
      await capture(session,'lab-A');
      await set(session,{profile:'F'});
      await capture(session,'lab-F');
    }finally{await session.page.close();}
  } else if(mode==='refine'){
    const session=await makePage();
    try{
      for(const view of ['hero','masonry','suraj','lab']){
        for(const [profile,surface] of [['A','baseline'],['H','baseline'],['K0','baseline'],['K0','calibrated'],['KH','calibrated'],['Km','calibrated']]){
          await set(session,{view,profile,surface,channel:'pbr',details:'current',water:'baseline'});
          await capture(session,view+'-'+profile+'-'+surface);
        }
      }
    }finally{await session.page.close();}
  } else if(mode==='boundary'){
    const session=await makePage();
    try{
      await set(session,{view:'aerial',profile:'K',surface:'calibrated',details:'full',water:'fresnel',fog:'off'});
      await session.page.mouse.move(800,510);
      await session.page.mouse.wheel(0,1500);
      await settle(session.page);
      await capture(session,'expanded-orbit-fog-off');
      await set(session,{fog:'on'});
      await capture(session,'expanded-orbit-fog-on');
    }finally{await session.page.close();}
  } else if(mode==='water'){
    const session=await makePage();
    try{
      for(const view of ['hero','lake','lake-edge']){
        for(const water of ['baseline','reflection','base','balanced','fresnel']){
          await set(session,{view,profile:'K',surface:'calibrated',channel:'pbr',details:'full',water,fog:'profile'});
          await capture(session,view+'-'+water,view==='hero'&&water==='fresnel');
        }
      }
      for(const fog of ['on','off','profile']){
        await set(session,{view:'terrain-edge',profile:'K',surface:'calibrated',details:'full',water:'fresnel',fog});
        await capture(session,'terrain-edge-'+fog);
      }
    }finally{await session.page.close();}
  } else if(mode==='verify'){
    const session=await makePage();
    try{
      await set(session,{view:'hero',profile:'A',surface:'baseline',details:'current',channel:'pbr',water:'baseline'});
      await capture(session,'A-final-control',true);
      for(const view of ['hero','rear','approach','masonry','mansingh','jharokha','suraj','suraj-eye','suraj-court','chand','chand-eye','lab','lake']){
        await set(session,{view,profile:'K',surface:'calibrated',details:'current',channel:'pbr',water:'baseline'});
        await capture(session,view+'-calibrated',view==='hero');
        if(['suraj-eye','chand-eye','suraj-court','lake','lab'].includes(view)){
          await set(session,{profile:'A',surface:'baseline'});
          await capture(session,view+'-baseline');
          await set(session,{surface:'calibrated'});
        }
        if(['hero','lab','lake','suraj'].includes(view)){
          await set(session,{profile:'Kn'});
          await capture(session,view+'-neutral');
        }
      }
      for(const channel of ['albedo','normal','roughness','ao','pbr']){
        await set(session,{view:'lab',profile:'K',channel,surface:'calibrated'});
        await capture(session,'lab-'+channel);
        await set(session,{view:'masonry'});
        await capture(session,'masonry-'+channel);
      }
      for(const details of ['current','full']){
        await set(session,{view:'hero',profile:'K',surface:'calibrated',channel:'pbr',details,water:'baseline'});
        await capture(session,'lod-'+details,true);
      }
      for(const water of ['baseline','reflection','base','balanced','fresnel']){
        await set(session,{view:'lake',profile:'K',surface:'calibrated',details:'full',water});
        await capture(session,'water-'+water);
      }
      for(const view of ['hero','masonry','suraj']){
        await set(session,{view,profile:'K',water:'fresnel',details:'full'});
        await capture(session,view==='hero'?'recommended':'batched-'+view,view==='hero');
      }
      await set(session,{view:'hero'});
      const page=session.page;
      await page.evaluate(()=>document.body.removeAttribute('data-review'));
      await page.locator('#baseline').click();
      let ui=await page.evaluate(()=>window.amberReview.info().state);
      assert.equal(ui.profile,'A');assert.equal(ui.surface,'baseline');assert.equal(ui.details,'current');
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
      await set(session,{view:'hero',profile:'K',fog:'profile',channel:'pbr',surface:'calibrated',details:'full',water:'fresnel'});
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
        await set(raw,{view,profile:'K',surface:'calibrated',details:'full',water:'fresnel'});
        await capture(raw,'raw-'+view,view==='hero');
      }
    }finally{await raw.page.close()}
    const mobile=await makePage(true);
    try{
      await set(mobile,{view:'hero',profile:'K',surface:'calibrated',details:'full',water:'fresnel'});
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
      result.checks.mobileTouch={starting,rotated};
      await capture(mobile,'mobile-reset');
    }finally{await mobile.page.close()}
  }
}finally{
  await writeFile(new URL('metrics.json',out),JSON.stringify(result,null,2)+'\n');
  await browser.close();
}
