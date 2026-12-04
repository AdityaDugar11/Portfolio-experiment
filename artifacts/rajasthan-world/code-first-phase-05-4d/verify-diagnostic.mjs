import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

const require=createRequire(import.meta.url);
const { chromium }=require(process.env.PLAYWRIGHT_MODULE ||
  resolve(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const wayland=Boolean(process.env.WAYLAND_DISPLAY);
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless:!wayland,args:wayland?['--ozone-platform=wayland']:[],timeout:12000});
const output=new URL('./review/',import.meta.url);
const errors=[];
const samples={};
try {
  await mkdir(output,{recursive:true});
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',entry=>{if(entry.type()==='error')errors.push(entry.text());});
  page.on('response',response=>{if(response.status()>=400)errors.push(response.url());});
  for (const distance of ['close','medium','hero']) {
    await page.goto('http://127.0.0.1:4081/diagnostic.html?distance='+distance,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.body.dataset.state!=='loading',null,{timeout:20000});
    assert.equal(await page.locator('body').getAttribute('data-state'),'ready',errors.join('\n'));
    samples[distance]=await page.locator('canvas').evaluate(canvas=>({
      renderer:canvas.dataset.renderer,...JSON.parse(canvas.dataset.material),
    }));
    assert.match(samples[distance].renderer,/NVIDIA.*5060/i);
    assert.deepEqual(samples[distance].size,[2048,1024]);
    assert.equal(samples[distance].color,'srgb');
    assert.equal(samples[distance].normal,'');
    assert.equal(samples[distance].roughness,'');
    assert.equal(samples[distance].mipmaps,true);
    await page.screenshot({path:new URL(`diagnostic-${distance}.jpg`,output).pathname,quality:95});
  }
  assert.deepEqual(errors,[]);
  await writeFile(new URL('diagnostic.json',output),JSON.stringify({samples,errors},null,2)+'\n');
} finally {
  await browser.close();
}
