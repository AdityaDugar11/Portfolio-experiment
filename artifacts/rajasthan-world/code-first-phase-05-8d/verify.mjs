import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {resolve} from 'node:path';

const require=createRequire(import.meta.url);
const path=[process.env.PLAYWRIGHT_MODULE,
  resolve(homedir(),'.local/lib/node_modules/omniroute/node_modules/playwright'),
  resolve(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')].find(p=>p&&existsSync(p));
assert.ok(path,'Use an existing Playwright installation');
const {chromium,devices}=require(path);
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/google-chrome',
  headless:!process.env.WAYLAND_DISPLAY,args:process.env.WAYLAND_DISPLAY?['--ozone-platform=wayland','--no-first-run']:['--enable-unsafe-swiftshader'],
  timeout:14000});
const checkpoint=process.argv[2]??'C';
const variant={A:'clay',B:'detail',C:'photo'}[checkpoint];
assert.ok(variant);
const pres=process.argv.slice(3);
const keys=pres.length?pres:checkpoint==='C'
  ? ['hero','approach','suraj','suraj-court','chand','jaleb','public','ganesh','private','mansingh','rear','west-outer','left','right','aerial','lake','ridge','chhatri','jharokha','masonry','junction','chand-junction','section','chand-section','comparison','neutral','unbatched','mobile']
  : ['hero','aerial','left','rear','jaleb'];
const out=new URL('evidence/'+checkpoint+'/',import.meta.url);
await mkdir(out,{recursive:true});
const metricsFile=new URL('metrics.json',out);
const data=pres.length&&existsSync(metricsFile)?JSON.parse(await readFile(metricsFile,'utf8')):
  {chrome:browser.version(),frames:{},checks:{}};
try{
  for(const key of keys){
    const mobile=key==='mobile';
    const page=await browser.newPage(mobile?{...devices['Pixel 7'],deviceScaleFactor:1,reducedMotion:'reduce'}:
      {viewport:{width:1600,height:1000},deviceScaleFactor:1});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname);});
    try {
      const view=['neutral','unbatched','mobile'].includes(key)?'hero':key;
      const search=new URLSearchParams({stage:variant,view,review:''});
      if(key==='neutral')search.set('light','neutral');
      if(key==='unbatched')search.set('batch','off');
      await page.goto('http://127.0.0.1:4093/?'+search,{timeout:20000,waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>document.body.dataset.state!=='loading',null,{timeout:28000});
      assert.equal(await page.locator('body').getAttribute('data-state'),'ready',await page.locator('#status').textContent());
      await page.waitForFunction(()=>window.amberReview.info().first.postDraw!==null);
      const report=await page.evaluate(()=>window.amberReview.info());
      assert.equal(report.three,'174');
      assert.match(report.webgl,/WebGL 2/);
      if(process.env.WAYLAND_DISPLAY)assert.match(report.renderer,/NVIDIA.*5060/i);
      assert.ok(report.placedTriangles>0);
      for(const check of Object.values(report.portal)){
        assert.ok(check); assert.equal(check.forward,0); assert.equal(check.reverse,0); assert.ok(check.above>0);
      }
      assert.deepEqual(errors,[]);
      if(checkpoint==='C'&&['hero','unbatched','mobile'].includes(key)){
        report.gpu=await page.evaluate(()=>window.amberReview.measure());
        if(process.env.WAYLAND_DISPLAY)assert.ok(report.gpu.samples>=15,JSON.stringify(report.gpu));
      }
      const filename=new URL(key+'.jpg',out).pathname;
      await page.screenshot({path:filename,type:'jpeg',quality:94,timeout:10000});
      data.frames[key]=report;
      console.log(checkpoint,key,report.drawCalls,report.placedTriangles,Math.round(report.first.submitted),report.gpu?.median??'');
      if(checkpoint==='C'&&key==='hero'){
        const before=report.camera;
        await page.mouse.move(720,470); await page.mouse.down(); await page.mouse.move(804,525,{steps:6}); await page.mouse.up();
        await page.waitForTimeout(60);
        const rotated=await page.evaluate(()=>window.amberReview.info().camera);
        assert.notDeepEqual(rotated,before);
        await page.evaluate(()=>document.querySelector('#reset').click());
        const restored=await page.evaluate(()=>window.amberReview.info().camera);
        assert.ok(restored.every((n,i)=>Math.abs(n-before[i])<1e-5));
        data.checks.orbitAndReset={before,rotated,restored};
        const supported=await page.evaluate(()=>window.amberReview.context());
        assert.ok(supported,'WEBGL_lose_context missing');
        await page.waitForFunction(()=>window.amberReview.info().restored>=1,null,{timeout:9500});
        await page.screenshot({path:new URL('context-restored.jpg',out).pathname,quality:92});
        data.checks.restored=await page.evaluate(()=>window.amberReview.info().restored);
        data.checks.disposal=await page.evaluate(()=>window.amberReview.dispose());
        assert.deepEqual(data.checks.disposal,{geometries:0,textures:0});
      }
      if(mobile){
        const client=await page.context().newCDPSession(page);
        const before=report.camera;
        await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y:410}]});
        await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:240,y:455}]});
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        const rotated=await page.evaluate(()=>window.amberReview.info().camera);
        assert.notDeepEqual(rotated,before);
        data.checks.mobileTouch={before,rotated};
        await page.evaluate(()=>document.querySelector('#reset').click());
        await page.screenshot({path:new URL('mobile-reset.jpg',out).pathname,quality:93});
      }
    } finally { await page.close(); }
  }
} finally {
  await writeFile(metricsFile,JSON.stringify(data,null,2)+'\n');
  await browser.close();
}
