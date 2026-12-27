export async function test({ job, page, browser, out, save }) {
  const origin = 'http://127.0.0.1:' + (job === 'before' || process.argv[2].startsWith('base') ? 4108 : 4109)
  const capture = async (name) => {
    await page.waitForTimeout(120)
    await page.screenshot({ path: new URL((job==='before'?'before-':'')+name + '.png', out).pathname })
  }
  const ready = async () => {
    await page.goto(origin+(job==='structure'?'/?structure':'/'))
    await page.waitForFunction(() => !!window.atlas, null, { timeout: 8000 })
  }
  const select = async (i) => {
    await page.evaluate((i) => atlas.select(i), i)
    console.log(
      await page.evaluate(() => [atlas.stage, atlas.history.at(-1).done, atlas.info().memory]),
    )
    if (await page.evaluate(() => atlas.stage === 'error')) throw Error('selection failed')
  }
  const snapshot = () =>
    page.evaluate(() => ({
      terrain:atlas.map.surface.audit,
      heap:performance.memory?.usedJSHeapSize,
      ready: atlas.ready,
      history: atlas.history,
      disposals: atlas.disposals,
      resources: performance.getEntriesByType('resource').map((r) => r.toJSON()),
      info: atlas.info(),
    }))
  if (job === 'mobile') {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
  }
  await ready()
  if(job==='transfer'){
    const data=await snapshot()
    data.bytes=data.resources.reduce((n,r)=>n+r.transferSize,0)
    data.document=await page.evaluate(()=>performance.getEntriesByType('navigation')[0].transferSize)
    await save('transfer',data)
    console.log('Cold overview',data.bytes,'plus document',data.document)
    await capture('transfer')
    return
  }
  if(job==='smoke'){
    const checks=[]
    for(let i=0;i<4;i++){
      await select(i)
      for(let l of [2,1,0]){
        await page.evaluate(l=>atlas.inspect(l,0,[1,1.55,2.9][l]),l)
        await capture('smoke-'+i+'-'+l)
      }
      checks.push(await snapshot())
      await save('smoke',checks)
    }
    return
  }
  if(job==='east'){
    await select(1)
    await save('east-preliminary',await page.evaluate((await import('./east.mjs')).east))
    return
  }
  if(job==='ecology')return (await import('./ecology.mjs')).ecology(page,select,capture,save)
  if(job==='structure'){
    await select(2)
    const witness=JSON.parse(await (await import('node:fs/promises')).readFile(new URL('footprints.json',out),'utf8'))
    await save('structural',await page.evaluate((await import('./structural.mjs')).structural,witness))
    return
  }
  if(job==='probe'){
    const result=await page.evaluate((await import('./probe.mjs')).probe)
    await save('probe',result)
    if(result.newOpenEdges||result.nonmanifold||result.invalid||result.stats.some(x=>x.outside))throw Error('Terrain audit failed')
    return
  }
  await capture(job + '-map')
  if(['survey','extra'].includes(job))return (await import('./survey.mjs')).survey(page,select,capture,save,job==='extra')
  if (job === 'verify' || job === 'before') {
    await page.mouse.move(855, 434)
    await page.mouse.down()
    await page.mouse.move(610, 434, { steps: 28 })
    await page.mouse.up()
    await capture('orbit')
  }
  if (job === 'verify' || job === 'before') {
    for (const i of [0, 1, 2, 3]) {
      await select(i)
      if(i===1&&job==='verify')await save('east-contact',await page.evaluate((await import('./east.mjs')).east))
      for(const [label,l,a,d] of [['boundary',2,0,2.9],['reverse',0,Math.PI,1.6],['plan',0,2.45,1.35]]){await page.evaluate(([l,a,d])=>atlas.inspect(l,a,d),[l,a,d]);await capture(label+'-'+i)}
      await save(job+'-check-' + i, await snapshot())
      await page.evaluate(i=>{
        atlas.proxy(2,.96,3.15)
        atlas.models[i].visible=false
        atlas.map.renderer.render(atlas.map.scene,atlas.map.camera)
      },i)
      await capture('land-'+i)
      await page.evaluate(()=>atlas.inspect(2,-1.4,3.2))
      await capture('bank-'+i)
      for (const lod of [2, 1, 0]) {
        await page.evaluate((l) => atlas.inspect(l,0,[1,1.55,2.9][l]), lod)
        await capture('fort-' + i + '-' + lod)
      }
      await page.evaluate(()=>atlas.inspect(0,1.54,1.5))
      await capture('side-'+i)
      await page.evaluate(()=>atlas.inspect(0))
      if(job==='verify'){
        const hit=await page.evaluate(()=>atlas.wall())
        await save('wall-'+i,hit??null)
        await capture('wall-'+i)
        await page.mouse.move(590,400)
        await page.mouse.wheel(0,-160)
        await page.waitForTimeout(100)
        await page.mouse.down({button:'right'})
        await page.mouse.move(675,445,{steps:7})
        await page.mouse.up({button:'right'})
        await capture('pan-'+i)
        await save('pan-'+i,await page.evaluate(()=>({eye:atlas.detail.camera.position.toArray(),aim:atlas.detail.controls.target.toArray()})))
        await page.keyboard.press('Escape')
        await capture('reset-'+i)
      }
      if (i < 3) await (await import('./diagnostics.mjs')).diagnostics(page, capture, i)
      if (i === 3) {
        await page.getByText('Kesar Kyari', { exact: true }).click()
        await capture('garden')
      }
    }
    await select(-1)
    await capture('return')
  }
  if (job === 'bench') {
    const results = { version: browser.version() }
    for (const pass of ['cold', 'warm','warm2']) {
      if (pass !== 'cold') await ready()
      const run = (results[pass] = {})
      for (const i of [-1, 0, 1, 2, 3]) {
        if (i !== -1) await select(i)
        const data = await snapshot()
        run[i] = { ...data, measures: [] }
        await capture(pass + '-' + i)
        if (pass === 'cold') {
          for (const mode of ['cached', 'shadow', ...(i === 3 ? ['reflection', 'dry'] : [])]) {
            run[i].measures.push(await page.evaluate((mode) => atlas.measure(mode, 180), mode))
          }
        }
        await save('benchmark', results)
      }
      await select(-1)
      run.returned = await snapshot()
      await save('benchmark', results)
    }
    await page.goto(origin+'/page01/')
    await page.waitForTimeout(2300)
    for(const t of [0,.2,.4,.6,.85,1,0]){
      await page.evaluate(t=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*t),t)
      await page.waitForTimeout(t===0?800:460)
      await capture('page01-'+(t===0&&await page.evaluate(()=>!!window.seen)?'reverse':t))
      await page.evaluate(()=>window.seen=true)
    }
    await save(
      'page01',
      await page.evaluate(() => ({
        title: document.title,
        paint: performance.getEntriesByType('paint').map((e) => e.toJSON()),
        requests: performance.getEntriesByType('resource').map((e) => e.toJSON()),
      })),
    )
  }
  if (job === 'mobile') {
    for (const i of [2, 0, 2, 1, 2, 3, 2]) {
      await select(i)
      await capture('reduced-' + i + '-' + (await page.evaluate(() => atlas.history.length)))
    }
    const touch=await page.context().newCDPSession(page)
    await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3})
    const eye=()=>page.evaluate(()=>atlas.map.camera.position.toArray())
    const results=[]
    for(const i of [2,3]){
      if(i===3)await select(3)
      const before=await eye()
      const gesture=(type,points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((x,id)=>({x,y:420,id}))})
      await gesture('touchStart',[100,280])
      for(let d=0;d<65;d+=8)await gesture('touchMove',[100-d,280+d])
      await gesture('touchEnd',[])
      await page.waitForTimeout(300)
      const after=await eye()
      if(JSON.stringify(before)===JSON.stringify(after))throw Error('pinch did not move')
      results.push({i,before,after,marks:await page.evaluate(()=>atlas.history.at(-1))})
      await capture('pinch-'+i)
    }
    await save('touch',results)
    await select(2)
    await page.evaluate(() => {
      const e = atlas.map.renderer.getContext().getExtension('WEBGL_lose_context')
      e.loseContext()
      setTimeout(() => e.restoreContext(), 500)
    })
    await page.waitForFunction(() => atlas.paused)
    await page.waitForFunction(() => !atlas.paused)
    await capture('restored')
    await save('mobile', await snapshot())
    await select(-1)
    await page.evaluate(() => {
      atlas.select(0)
      setTimeout(() => atlas.select(1), 90)
      setTimeout(() => atlas.select(3), 180)
      setTimeout(() => atlas.select(-1), 290)
    })
    await page.waitForTimeout(1800)
    await capture('rapid')
    await save('rapid', await snapshot())
  }
  if(job==='network'){
    await save('probe',await page.evaluate((await import('./probe.mjs')).probe))
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:1500000,uploadThroughput:300000})
    await page.reload()
    await page.waitForFunction(()=>!!window.atlas,null,{timeout:45000})
    await select(0)
    await select(3)
    await save('throttled',await snapshot())
    await capture('throttled')
  }
  if (job === 'record') await (await import('./record.mjs')).record(page, out, select)
  if (job === 'interrupt') {
    const results=[]
    await page.evaluate(()=>window.originalCanvas=atlas.map.renderer.domElement)
    for (let repeat=0; repeat<3; repeat++) {
      await page.evaluate(()=>{
        atlas.select(1)
        setTimeout(()=>atlas.select(2),350)
        setTimeout(()=>atlas.select(0),780)
        setTimeout(()=>atlas.select(-1),1100)
      })
      await page.waitForFunction(()=>atlas.history.at(-1)?.i===-1&&atlas.stage==='map'&&atlas.history.at(-1).done,null,{timeout:45000})
      await page.waitForTimeout(400)
      results.push(await page.evaluate(()=>({
        memory:atlas.info().memory,stage:atlas.stage,canvas:originalCanvas===atlas.map.renderer.domElement,
        count:document.querySelectorAll('main canvas').length,history:atlas.history.slice(-4).map(({i,cancel,done})=>({i,cancel,done}))
      })))
      await save('interrupt',results)
      await capture('interrupt-return-'+repeat)
    }
    await select(2)
    await page.mouse.dblclick(640,455)
    await capture('picked')
    await save('picked',await page.evaluate(()=>({distance:atlas.detail.camera.position.distanceTo(atlas.detail.controls.target)})))
    await page.keyboard.press('Escape')
    await select(-1)
    await page.goto(origin+'/page01/')
    await page.waitForTimeout(1900)
    for (const [w,h] of [[1280,800],[390,844]]) {
      await page.setViewportSize({width:w,height:h})
      const scroll=async t=>page.evaluate(t=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*t),t)
      for (let i=0;i<=40;i++) {
        await scroll(i/40)
        await page.waitForTimeout(85)
        if(i===20||i===40)await capture('scroll-'+w+'-'+i)
      }
      await scroll(0)
      await page.waitForTimeout(900)
      await capture('scroll-'+w+'-reverse')
    }
    if(!results.every(r=>r.canvas&&r.count===1&&r.stage==='map'))throw Error('interrupted return failed')
  }
  if (job === 'stress') {
    const data = []
    await page.evaluate(() => {
      window.originalCanvas = atlas.map.renderer.domElement
    })
    for (const i of [0,1,2,0,3,2,1,3,0,2,3,1,0,-1]) {
      await select(i)
      const row = await page.evaluate(() => ({
        settled:atlas.history.at(-1).done,heap:performance.memory.usedJSHeapSize,
        wall:Date.now()/1000,
        from:atlas.history.at(-2)?.i??-1,to:atlas.history.at(-1).i,
        clearance:atlas.history.at(-1).minimumClearance,
        water:atlas.history.at(-1).waterClearance,
        canvas: originalCanvas === atlas.map.renderer.domElement,
        count: document.querySelectorAll('main canvas').length,
        stage: atlas.stage,
        memory: atlas.info().memory,
        programs: atlas.info().programs,
      }))
      if (!row.canvas || row.count !== 1) throw Error('renderer changed')
      if(i===2)await capture('ridge-after-'+row.from)
      data.push(row)
      await save('directed',data)
    }
    await page.evaluate(() => {
      atlas.select(1)
      setTimeout(() => atlas.select(2), 350)
      setTimeout(() => atlas.select(0), 780)
      setTimeout(() => atlas.select(-1), 1100)
    })
    await page.waitForTimeout(4100)
    await save('stress', { data, final: await snapshot() })
    await capture('interrupted-map')
    await page.setViewportSize({ width: 390, height: 844 })
    await select(2)
    await save('resize',await snapshot())
    await capture('mobile-motion')
    await save('mobile-frames', await page.evaluate(() => atlas.measure('cached', 180)))
  }
}
