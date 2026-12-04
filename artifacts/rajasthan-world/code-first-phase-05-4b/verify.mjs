import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE ||
  resolve(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const out = fileURLToPath(new URL('./review/', import.meta.url));
const baseline = 'http://127.0.0.1:4078/';
const root = 'http://127.0.0.1:4079/';
const poses=JSON.parse(await readFile(new URL('./poses.json',import.meta.url),'utf8'));
const write = process.env.PHASE054B_WRITE_REVIEW === '1';
const smoke = process.env.PHASE054B_SMOKE === '1';
const errors = [];
const wayland = Boolean(process.env.WAYLAND_DISPLAY);
await mkdir(out,{recursive:true});

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: !wayland,
  args: wayland ? ['--ozone-platform=wayland'] : [],
  timeout: 12000,
});
const result = {chrome:browser.version(), desktop:{}, mobile:{}, checks:{}};
const views = Object.keys(poses);

async function watched(options) {
  const page = await browser.newPage(options);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',entry=>{ if (entry.type()==='error') errors.push(entry.text()); });
  page.on('response',response=>{ if (response.status()>=400) errors.push(response.status()+' '+response.url()); });
  page.on('requestfailed',request=>{
    if (request.failure()?.errorText!=='net::ERR_ABORTED') errors.push(request.failure()?.errorText+' '+request.url());
  });
  await page.addInitScript(()=>{
    const source = WebGL2RenderingContext.prototype.shaderSource;
    const seen = {};
    Object.assign(window,{mehrangarhShaders:seen});
    WebGL2RenderingContext.prototype.shaderSource = function(shader,text) {
      if (text.includes('weathering') && text.includes('stoneMean')) {
        seen.nativeCoordinates ||= text.includes('vStonePosition') && text.includes('vMapUv+shift');
        seen.linearRGB ||= text.includes('sourceRGB / stoneMean') && text.includes('mix(vec3(1.0),response,.86)');
        seen.weathering ||= text.includes('fwidth(bedding)') && text.includes('age*weathering');
        seen.alignedNormalAndRoughness ||= text.includes('vNormalMapUv + shift') && text.includes('vRoughnessMapUv + shift');
      }
      return source.call(this,shader,text);
    };
  });
  page.setDefaultTimeout(8500);
  return page;
}

const state = page => page.locator('#scene').evaluate((e)=>({...e.dataset,width:e.width,height:e.height}));
const settle = page => page.evaluate(()=>new Promise((resolve)=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));

async function ready(page,pose,base=root) {
  await page.goto(`${base}?verify=1&view=${pose}`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body.dataset.state!=='loading',null,{timeout:32000});
  assert.equal(await page.locator('body').getAttribute('data-state'),'ready',await page.locator('#status').textContent());
  const sample=await state(page);
  assert.match(sample.renderer,/NVIDIA.*5060/i);
  assert.deepEqual(JSON.parse(sample.anchor),[26.298055555556,73.018888888889]);
  assert.ok(+sample.triangles>100000 && +sample.calls<80);
  assert.ok(+sample.textures>=9 && +sample.textures<=11);
  return sample;
}

async function capture(page,name) {
  if (!write) return;
  const closeup = name==='masonry';
  await page.screenshot({
    path:resolve(out,name+(closeup?'.png':'.jpg')),
    ...(closeup?{}:{quality:94}),
    style:name.endsWith('mobile')?'':'#panel { visibility:hidden }',
  });
}
function stats(values) {
  if (!values.length) return null;
  const sorted=[...values].sort((a,b)=>a-b);
  return {median:sorted[Math.floor(sorted.length/2)],p95:sorted[Math.ceil(sorted.length*.95)-1]};
}
async function measure(page) {
  const timing=await page.evaluate(()=>window.mehrangarhTest.measure());
  return {cpuMs:stats(timing.cpu),gpuMs:stats(timing.gpu),samples:timing.cpu.length,...timing.extensions};
}

try {
  const page=await watched({viewport:{width:1440,height:960},deviceScaleFactor:1});
  const first=await ready(page,'hero');
  result.checks.shader=await page.evaluate(()=>window.mehrangarhShaders);
  assert.equal(Object.keys(result.checks.shader).length,4);
  assert.ok(Object.values(result.checks.shader).every(Boolean));
  for (const view of views) {
    await page.locator('#views').selectOption(view);
    await settle(page);
    const metrics=await state(page);
    assert.equal(metrics.view,view);
    assert.equal(metrics.textures,first.textures);
    assert.equal(metrics.geometries,first.geometries);
    result.desktop[view]={...metrics,timing:smoke?null:await measure(page)};
    await capture(page,view);
  }
  const idle=await state(page);
  await page.waitForTimeout(250);
  assert.equal((await state(page)).frames,idle.frames);
  result.checks.idle=true;

  await page.locator('#views').selectOption('overview');
  await settle(page);
  await page.mouse.move(720,480);
  await page.mouse.wheel(0,-70);
  await settle(page);
  await page.mouse.wheel(0,70);
  await settle(page);
  const framesBeforeReverse=+(await state(page)).frames;
  await page.mouse.wheel(0,-900);
  await settle(page);
  await page.mouse.wheel(0,900);
  await settle(page);
  await page.locator('#reset').click();
  await settle(page);
  assert.ok(+(await state(page)).frames>=framesBeforeReverse+2);
  result.checks.slowFastReverseZoomAndReset=true;
  await page.setViewportSize({width:2560,height:1600});
  await settle(page);
  const bounded=await state(page);
  assert.ok(bounded.width<=1920 && bounded.height<=1440);
  result.checks.desktopBuffer=[bounded.width,bounded.height];
  await page.evaluate(()=>window.mehrangarhTest.lose());
  await page.waitForFunction(()=>document.body.dataset.state==='fallback'&&document.querySelector('#scene').dataset.disposed==='true');
  result.checks.contextLossAndDisposal=true;
  await page.close();

  const mobile=await watched({...devices['Pixel 7'],viewport:{width:390,height:844},reducedMotion:'reduce'});
  result.mobile=await ready(mobile,'overview');
  assert.ok(result.mobile.width<=585);
  const touch=await mobile.context().newCDPSession(mobile);
  const currentFrames=+result.mobile.frames;
  for (const [type,touchPoints] of [
    ['touchStart',[{x:195,y:410}]],['touchMove',[{x:226,y:433}]],['touchMove',[{x:254,y:450}]],['touchEnd',[]],
  ]) {
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints});
  }
  await settle(mobile);
  assert.ok(+(await state(mobile)).frames>currentFrames);
  await mobile.locator('#reset').click();
  await settle(mobile);
  result.mobile={...await state(mobile),timing:smoke?null:await measure(mobile),touchAndReset:true,reducedMotion:true};
  await capture(mobile,'mobile');
  await mobile.close();
  if (!smoke) {
    // Change camera poses only in the served historical JS response for exact A/B projection.
    // The original source, lighting, textures, geometry and archived captures are untouched.
    const addPoses = async (historicPage) => {
      await historicPage.route('**/preview.ts',async (route)=>{
        const response=await route.fetch();
        const source=await response.text();
        assert.match(source,/const views = \{[\s\S]*?\n\};/);
        assert.ok(source.includes('canvas.dataset.view = name;'));
        const body=source.replace(/const views = \{[\s\S]*?\n\};/, `const views = ${JSON.stringify(poses)};`)
          .replace('canvas.dataset.view = name;',
            'canvas.dataset.view = name; canvas.dataset.camera = JSON.stringify([camera.position.toArray(),controls.target.toArray(),camera.fov]);');
        await route.fulfill({response,body});
      });
    };
    const identical = (after,before,key) => {
      assert.equal(after.camera,before.camera,key+' camera and FOV');
      assert.equal(after.width,before.width,key+' canvas width');
      assert.equal(after.height,before.height,key+' canvas height');
    };
    const historical=await watched({viewport:{width:1440,height:960},deviceScaleFactor:1});
    await addPoses(historical);
    const previous=await ready(historical,'overview',baseline);
    assert.deepEqual([+previous.triangles,+previous.calls,+previous.textures],[764452,22,10]);
    result.baseline={desktop:{}};
    for (const view of views) {
      await historical.locator('#views').selectOption(view);
      await settle(historical);
      const metrics=await state(historical);
      identical(result.desktop[view],metrics,view);
      result.baseline.desktop[view]={...metrics,timing:await measure(historical)};
      await capture(historical,'a-'+view);
    }
    await historical.close();
    const historicMobile=await watched({...devices['Pixel 7'],viewport:{width:390,height:844},reducedMotion:'reduce'});
    await addPoses(historicMobile);
    const historicMobileState=await ready(historicMobile,'overview',baseline);
    identical(result.mobile,historicMobileState,'mobile');
    result.baseline.mobile={...historicMobileState,timing:await measure(historicMobile)};
    await capture(historicMobile,'a-mobile');
    await historicMobile.close();
    result.checks.identicalFraming=true;
  }
  const noGL=await watched({viewport:{width:480,height:620}});
  await noGL.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(name,...args) {
      return name.startsWith('webgl')?null:get.call(this,name,...args);
    };
  });
  await noGL.goto(root,{waitUntil:'domcontentloaded'});
  await noGL.waitForFunction(()=>document.body.dataset.state==='fallback');
  result.checks.noWebGLFallback=true;
  await noGL.close();
  // Three emits a single expected creation error while exercising the deliberate WebGL denial.
  const unexpected=errors.filter((item)=>!item.includes('Error creating WebGL context'));
  assert.deepEqual(unexpected,[]);
  result.checks.unexpectedErrors=unexpected;
  if (write) await writeFile(resolve(out,'measurements.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
} finally {
  await browser.close();
}
