import { createRequire } from 'node:module'
import { writeFile, mkdir } from 'node:fs/promises'
const require = createRequire(import.meta.url),
  { chromium } = require('/home/adityadugar/.local/lib/node_modules/omniroute/node_modules/playwright')
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: false,
  args: ['--ozone-platform=wayland', '--no-first-run'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
page.on('console', (m) => {
  if (m.type() === 'error') console.log('console', m.text())
})
page.on('framenavigated',f=>console.log('Navigation',f.url()))
page.on('crash',()=>console.log('page crashed'))
page.on('pageerror', (e) => console.log('error', e.message))
const job=process.argv[2], base=job.startsWith('base')
const out=new URL('evidence/'+(base?job:job==='trial'?'trial':'final')+'/',import.meta.url)
await mkdir(out,{recursive:true})
const save=(name,obj)=>writeFile(new URL(name+'.json',out),JSON.stringify(obj,null,1))
const wait=ms=>page.waitForTimeout(ms)
const shot=async name=>{await wait(180);await page.screenshot({path:new URL(name+'.png',out).pathname})}
const select=async id=>{
  const [stage,done,canvas,mem]=await page.evaluate(async id=>{
    await atlas.select(id)
    return [atlas.stage,atlas.history.at(-1).done,document.querySelectorAll('canvas').length===1&&atlas.map.renderer.domElement===window.first,atlas.info().memory]
  },id)
  console.log(id,stage,done,mem)
  if(stage!==(id<0?'map':'detail')||!canvas)throw Error('Failed selection or lost canvas')
}
const preset=l=>page.evaluate(l=>atlas.inspect(l,0,[1,1.55,2.9][l]),l)
const start=async()=>{
  await page.goto('http://127.0.0.1:'+(base?4109:4110)+(job==='structure'?'/?structure':'/'))
  await page.waitForFunction(()=>!!window.atlas,null,{timeout:15000})
  const gpu=await page.evaluate(()=>{window.first=atlas.map.renderer.domElement;return atlas.info().renderer})
  console.log(gpu)
  if(!/NVIDIA/.test(gpu)) throw Error('Hardware renderer required')
}
try{
  if(job==='mobile'){await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'})}
  await start()
  if(base||job==='frozen'){
    const poses=[]
    for(let i=0;i<(job==='basevariance'?2:4);i++){
      await select(i)
      for(const l of [2,1,0]){
        await preset(l)
        if(job!=='basevariance'||(i===1&&l===2))await shot('fort-'+i+'-'+l)
        poses.push(await page.evaluate(()=>{const {eye,fov,scene,architecture,water}=atlas.info();return {eye,fov,scene,architecture,water,target:atlas.detail.controls.target.toArray()}}))
      }
    }
    await save('frozen',poses)
  }else await (await import('./checks.mjs')).checks({job,page,browser,start,select,preset,shot,wait,save,out})
}finally{await browser.close()}
