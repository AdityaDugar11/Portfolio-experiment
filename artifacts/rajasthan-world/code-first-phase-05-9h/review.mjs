import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {footprint} from './footprint.mjs'
import {gateFrame} from './defenses.js'
import {names} from './layout.js'
const {chromium}=createRequire(import.meta.url)('/home/adityadugar/.local/lib/node_modules/omniroute/node_modules/playwright')
const job=process.argv[2], baseline=job==='baseline',mobile=job==='mobile'
const root=import.meta.dirname+'/review/'+(process.argv[3]||new Date().toISOString().replaceAll(/[^0-9]/g,''))+'/'
for(const sub of ['screenshots','records'])mkdirSync(root+sub,{recursive:true})
const old=JSON.parse(readFileSync(new URL('../code-first-phase-05-9b/review/laptop-reinspection-20261231-073232/manifest.json',import.meta.url)))
const save=(file,obj)=>writeFileSync(root+file,Buffer.isBuffer(obj)?obj:JSON.stringify(obj,null,1)+'\n',{flag:'wx'})
const errors=[],frames=[],data={job,errors,frames}
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:false,args:['--ozone-platform=wayland','--no-first-run']})
try{
const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1920,height:1080},deviceScaleFactor:1,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('requestfailed',r=>errors.push(r.url()+': '+r.failure()?.errorText))
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
const wait=ms=>page.waitForTimeout(ms)
const shot=async(name,view)=>{
 await wait(320)
 const state=await page.evaluate(()=>{
   const a=atlas,c=a.level===0&&a.detail?a.detail.camera:a.map.camera
   return {eye:c.position.toArray(),aim:(a.level===0&&a.detail?a.detail.controls:a.controls).target.toArray(),fov:c.fov,tier:a.tier,stage:a.stage,draw:{...a.map.renderer.info.render},textures:a.map.renderer.info.memory.textures,heap:performance.memory.usedJSHeapSize}
 })
 save('screenshots/'+name+'.png',await page.screenshot())
 frames.push({name,view,...state});console.log(name)
}
const visit=async([name,eye,aim])=>{
 await page.evaluate(([name,eye,aim])=>{
   const a=atlas,c=a.controls,m=a.models[4],world=arr=>m.localToWorld(c.target.clone().fromArray(arr))
   if(['Detail','Approach','Regional'].includes(name))a.inspect(['Detail','Approach','Regional'].indexOf(name))
   else a.landmark(name)
   if(eye){
     const move=e=>{c.target.copy(world(aim));c.object.position.copy(world(e));c.update()}
     const old=a.detail.camera.position.toArray()
     move([old[0],Math.max(240,old[1]+180),old[2]]);move(eye)
   }
 },[name,eye,aim])
}
await page.goto('http://127.0.0.1:'+(baseline?4115:4116)+'/'+(job==='structure'?'?structure':''))
await page.waitForFunction(()=>!!window.atlas,null,{timeout:20000})
data.browser=browser.version()
data.map=await page.evaluate(()=>{window.first=atlas.map.renderer.domElement;return atlas.info()})
console.log(data.browser,data.map.renderer)
assert.match(data.map.renderer,/NVIDIA/)
if(job==='structure'||baseline)data.probe=await page.evaluate((await import('../code-first-phase-05-8f-9/probe.mjs')).probe)
if(job==='fit'){
 data.fit=[]
 for(const n of [101,102,103,104]){
   const row=(await page.evaluate(footprint,17.6*n/100)).at(-1)
   data.fit.push({percent:n,area:row.area,outside:row.outside})
 }
 console.log(data.fit)
}
if(job==='scales'||baseline){
 data.scales={}
 for(const n of (baseline?[100,105,110,115,125,135]:[100,115,125,135])){
   const rows=await page.evaluate(footprint,17.6*n/100)
   data.scales[n]=rows
   console.log(n,rows.at(-1).area,rows.at(-1).outside)
   if(!baseline||n===100)await shot(baseline?'before-map':'scale-'+n,'Map')
 }
 await page.evaluate(footprint,17.6)
}
if(!['fit','scales'].includes(job)){
 if(mobile||job==='shots')await shot(mobile?'mobile-map':'map','Map')
 await page.locator('header nav button').last().click()
 await page.waitForFunction(()=>atlas.stage==='detail'&&atlas.history.at(-1)?.done,null,{timeout:22000})
 await page.waitForLoadState('networkidle')
 data.detail=await page.evaluate(()=>atlas.info())
 if(job==='structure'){
   data.audit=await page.evaluate((await import('./structural.mjs')).structural)
   console.log(JSON.stringify(data.audit).slice(-2000))
 }else if(mobile){
   await shot('mobile-detail','Detail')
   const s=await page.context().newCDPSession(page)
   const touch=(type,xs)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y:420,id}))})
   await touch('touchStart',[100,280])
   for(let i=8;i<=64;i+=8)await touch('touchMove',[100-i,280+i])
   await touch('touchEnd',[]);await wait(300)
   data.touchEye=await page.evaluate(()=>atlas.detail.camera.position.toArray())
   await page.selectOption('#landmarks',{label:'Kirti Stambha'});await shot('mobile-kirti','Kirti Stambha')
   await visit(['Water court']);await shot('mobile-water','Water court')
   data.mobile=await page.evaluate(()=>({overflow:document.body.scrollWidth-innerWidth,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}))
   assert.notDeepEqual(data.touchEye,data.detail.eye)
   assert.equal(data.mobile.overflow,0)
 }else{
   if(job!=='trial'&&job!=='checkpoint'){
     data.timing={}
     for(const [label,view,mode] of [['detail',['Detail'],'cached'],['orbit',['Detail'],'motion'],['lake',['Water court'],'motion']]){
       await visit(view);await wait(400)
       data.timing[label]=await page.evaluate(m=>atlas.measure(m,90),mode)
     }
     data.memory={node:process.memoryUsage(),browser:await page.evaluate(()=>performance.memory.usedJSHeapSize),
       gpu:execFileSync('nvidia-smi',['--query-gpu=memory.used,temperature.gpu','--format=csv'],{encoding:'utf8'})}
   }
   const views=old.frames.filter(f=>Array.isArray(f.view)).map(f=>[f.name,f.view])
   const scope059h=/^(20-|30-rana|overview|detail$|rana-under|rana-north|rana-overview|kalika-exterior|kalika-flag-closeup|meera-flag|kumbha-shyam-flag|samadhishvara-flag|shyam-flag-|kirti-|jain-|ram-pol-preserved|plateau-overview|roof-kirti)/
   const scopeCheckpoint=/^(kirti-front|kirti-sculpture-main|kirti-sculpture-face|kirti-sculpture-anatomy|kirti-niche-ornament|jain-temple-exterior|jain-entrance-ground|jain-entrance-oblique|jain-complex-combined|shyam-flag-front|shyam-flag-rear)$/
   for(const [name,view] of views.concat(extraViews())){
     if(baseline&&!/^(kirti-|jain-|20-|detail$)/.test(name))continue
     if(job==='checkpoint'&&!scopeCheckpoint.test(name))continue
     if((job==='trial'||job==='shots')&&!scope059h.test(name))continue
     await visit(view);await shot((baseline?'before-':job==='trial'?'trial-':'')+name,view)
   }
   if(!baseline&&job!=='checkpoint'){
     const windPose=['Kalika Mata',[-252,23,694],[-275,16,676]]
     for(const [label,t] of [['t0',0],['t1',0.9],['t2',1.8]]){
       await visit(windPose)
       await page.evaluate(s=>atlas.wind(s,true),t)
       await shot('kalika-wind-'+label,windPose)
     }
     await page.evaluate(()=>atlas.wind(0,false))
     await page.emulateMedia({reducedMotion:'reduce'})
     await wait(120)
     await shot('kalika-wind-reduced',windPose)
     await page.emulateMedia({reducedMotion:'no-preference'})
     await page.evaluate(()=>atlas.wind(null,true))
     // Targeted Kumbha Shyam repaired swallowtail dhwaja wind phases + reduced motion.
     const shyamWindPose=['Kumbha Shyam',[-192.2,26.5,-379.0],[-193.26,26.2,-384.5]]
     for(const [label,t] of [['t0',0],['t1',0.9],['t2',1.8]]){
       await visit(shyamWindPose)
       await page.evaluate(s=>atlas.wind(s,true),t)
       await shot('shyam-wind-'+label,shyamWindPose)
     }
     await page.evaluate(()=>atlas.wind(0,false))
     await page.emulateMedia({reducedMotion:'reduce'})
     await wait(120)
     await shot('shyam-wind-reduced',shyamWindPose)
     await page.emulateMedia({reducedMotion:'no-preference'})
     await page.evaluate(()=>atlas.wind(null,true))
   }
   if(job==='shots'){
     await visit(['Regional']);await page.mouse.move(760,410)
     data.wheel=[]
     for(const sign of [-1,1])for(let j=0;j<22;j++){
       await page.mouse.wheel(0,sign*100);await wait(40)
       data.wheel.push(await page.evaluate(()=>atlas.tier))
     }
     for(const sign of [-1,1]){await page.mouse.wheel(0,sign*750);await wait(200);data.wheel.push(await page.evaluate(()=>atlas.tier))}
     await page.keyboard.press('Escape');await wait(180);data.reset=await page.evaluate(()=>atlas.tier)
   }
 }
 await page.evaluate(()=>atlas.select(-1))
 data.return=await page.evaluate(()=>({same:first===atlas.map.renderer.domElement,count:document.querySelectorAll('canvas').length,stage:atlas.stage,eye:atlas.map.camera.position.toArray(),history:atlas.history,disposals:atlas.disposals,memory:atlas.info().memory}))
 assert(data.return.same&&data.return.count===1&&data.return.stage==='map')
}
}finally{
 await browser.close()
 save('records/'+job+'.json',data)
}
assert.deepEqual(errors,[])
if(data.audit){
 const a=data.audit,p=data.probe
 assert(!p.newOpenEdges&&!p.nonmanifold&&!p.invalid&&!p.stats.some(s=>s.outside))
 assert(!a.geometry.invalid&&!a.geometry.degenerate&&!Object.values(a).some(s=>s.fail))
 assert(a.gates.every(g=>g.clearance>3.5)&&a.basins.every(b=>b.min>=0))
}
function extraViews(){
 const views=[['detail',['Detail']],['overview',['Western ascent']]]
 const view=(name,key,eye,aim)=>views.push([name,[key,eye,aim]])
 for(let j=0;j<7;j++){
  const [x,z,y,nx,nz]=gateFrame(j)
  for(const s of [-1,1]){
   const d=23*s
   view('gate-'+(j+1)+'-'+names[j]+'-'+(s>0?'front':'rear'),'Western ascent',
     [x+nz*d+nx*2,y+7,z-nx*d+nz*2],[x,y+3.7,z])
  }
 }
 view('pair-uphill','Western ascent',[-436,-7,-705],[-418,-26,-736])
 view('pair-downhill','Western ascent',[-401,-1,-763],[-418,-26,-736])
 view('lower-apron','Western ascent',[-610,-134,203],[-553,-177,170])
 view('island-rear','Water court',[-99,7,915],[-117,1.7,944])
 view('shore-long','Water court',[-180,95,820],[-118,-3,1070])
 view('mainland-west','Water court',[-208,10,917],[-186,1,891])
 for(const [key,x,z,y] of [['Meera',-202,-352,8],['Kumbha Shyam',-187,-385,14],
 ['Samadhishvara',-249,-9,12],['Kalika Mata',-271,676,11],['Kirti Stambha',308,-543,8]]){
   view('roof-'+key.toLowerCase().replaceAll(' ','-'),key,[x+16,y+8,z+17],[x-1,y,z])
 }
 view('rana-owner','Rana Kumbha',[-360,4.2,-479],[-322,6,-502])
 view('rana-under','Rana Kumbha',[-325,2.6,-500],[-338,2.9,-490])
 view('rana-north','Rana Kumbha',[-345,4.2,-499],[-334,3.2,-489])
 view('rana-overview','Rana Kumbha',[-296,29,-455],[-336,5,-500])
 view('kalika-flag-closeup','Kalika Mata',[-251,24,693],[-274,17,676])
 view('kalika-exterior','Kalika Mata',[-229,15,709],[-272,10,676])
 view('meera-flag','Meera',[-173,12,-336],[-204,10,-352])
 view('kumbha-shyam-flag','Kumbha Shyam',[-156,22,-360],[-191,17,-385])
 view('samadhishvara-flag','Samadhishvara',[-214,17,12],[-252,13,-9])
 view('kirti-jain-noflag','Kirti Stambha',[314,7,-508],[303,11,-543])
 // Phase 05.9G dedicated Kirti Stambha, Jain temple & repaired dhwaja views
 view('shyam-flag-front','Kumbha Shyam',[-192.2,26.5,-379.0],[-193.26,26.2,-384.5])
 view('shyam-flag-rear','Kumbha Shyam',[-194.3,26.5,-390.0],[-193.26,26.2,-384.5])
 view('shyam-flag-temple','Kumbha Shyam',[-166,24,-364],[-191,18,-385])
 view('kirti-front','Kirti Stambha',[297,12.2,-495],[297,13.2,-543])
 view('kirti-rear','Kirti Stambha',[297,12.2,-591],[297,13.2,-543])
 view('kirti-side-west','Kirti Stambha',[251,12.0,-543],[297,13.0,-543])
 view('kirti-side-east','Kirti Stambha',[351,12.0,-543],[303,12.0,-543])
 view('kirti-three-quarter','Kirti Stambha',[269,13.8,-503],[297,13.2,-543])
 view('kirti-ground','Kirti Stambha',[297,2.4,-518],[297,12.5,-543])
 view('kirti-elevated','Kirti Stambha',[326,31,-504],[303,11,-543])
 view('kirti-sculpture-main','Kirti Stambha',[297,7.25,-533.1],[297,7.25,-538.9])
 view('kirti-sculpture-face','Kirti Stambha',[297,8.42,-536.65],[297,8.42,-538.9])
 view('kirti-sculpture-anatomy','Kirti Stambha',[298.8,7.05,-534.2],[297,7.05,-538.9])
 view('kirti-niche-ornament','Kirti Stambha',[297,7.55,-529.8],[297,7.55,-538.9])
 view('kirti-upper-tiers','Kirti Stambha',[297,17.5,-521],[297,17.5,-543])
 view('kirti-summit-pavilion','Kirti Stambha',[306,22.8,-528],[297,22.6,-543])
 view('jain-temple-exterior','Kirti Stambha',[312,7.6,-517],[310.5,7.2,-543])
 view('jain-entrance-ground','Kirti Stambha',[324.2,2.2,-543.0],[314.8,2.5,-543.0])
 view('jain-entrance-oblique','Kirti Stambha',[323.5,3.8,-536.2],[315.0,2.6,-543.0])
 view('jain-complex-combined','Kirti Stambha',[305,11.8,-492],[304,11.2,-543])
 view('ram-pol-preserved','Ram Pol')
 view('plateau-overview','Plateau')
 return views
}
