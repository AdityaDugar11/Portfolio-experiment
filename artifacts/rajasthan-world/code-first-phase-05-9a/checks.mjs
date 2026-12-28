import assert from 'node:assert/strict'
export async function checks({job,page,browser,start,select,preset,shot,wait,save,out}){
  const pose=name=>page.evaluate(name=>atlas.landmark(name),name)
  const snapshot=()=>page.evaluate(()=>({
    info:atlas.info(),history:atlas.history,disposals:atlas.disposals,
    mirrors:atlas.detail?.waters?.map(w=>w.lake.info()),vegetation:atlas.detail?.vegetation,
    heap:performance.memory.usedJSHeapSize,
    transfer:performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0)+performance.getEntriesByType('navigation')[0].transferSize,
    ready:atlas.ready,stage:atlas.stage,
  }))
  if(job==='bench'){
    const results=[]
    for(const run of ['cold','warm','repeat']){
      if(run!=='cold')await start()
      const map=await snapshot()
      await select(4)
      const site=await snapshot()
      const draw=await page.evaluate(()=>atlas.measure('cached',120))
      const motion=await page.evaluate(()=>atlas.measure('motion',90))
      const first=await page.evaluate(()=>{
        const before=atlas.detail.waters.map(w=>w.lake.info()),t=performance.now()
        atlas.landmark('At the spring')
        return {ms:performance.now()-t,before,after:atlas.detail.waters.map(w=>w.lake.info())}
      })
      await wait(120)
      const water=await page.evaluate(()=>atlas.measure('motion',60))
      await select(-1)
      const back=await snapshot()
      results.push({run,map,site,draw,motion,first,water,back})
      await save('benchmark',results)
    }
    return
  }
  if(job==='stress'){
    // Euler circuit of the complete five-vertex directed graph.
    const edges=Array.from({length:5},(_,i)=>[0,1,2,3,4].filter(j=>j!==i))
    const order=[]
    function visit(i){while(edges[i].length)visit(edges[i].pop());order.push(i)}
    visit(4)
    assert.equal(new Set(order.slice(1).map((v,i)=>order[i]+'>'+v)).size,20)
    const visits=[]
    for(const id of [...order,-1,4,0,4,-1]){
      await select(id)
      const {history,info,heap,disposals}=await snapshot()
      visits.push({id,marks:history.at(-1),heap,memory:info.memory,latestDisposal:disposals.at(-1)})
      await save('directed',visits)
    }
    return
  }
  if(job==='mobile'){
    await shot('mobile-map')
    await select(4)
    await shot('mobile')
    const session=await page.context().newCDPSession(page)
    await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3})
    const eye=()=>page.evaluate(()=>atlas.map.camera.position.toArray())
    const gesture=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((x,id)=>({x,y:420,id}))})
    const before=await eye()
    await gesture('touchStart',[100,280])
    for(let d=0;d<65;d+=8)await gesture('touchMove',[100-d,280+d])
    await gesture('touchEnd',[])
    await wait(300)
    const after=await eye()
    assert.notDeepEqual(before,after)
    await pose('Vijay Stambha');await shot('mobile-vijay')
    await pose('At the spring')
    await page.evaluate(()=>{const gl=atlas.map.renderer.getContext().getExtension('WEBGL_lose_context');gl.loseContext();setTimeout(()=>gl.restoreContext(),650)})
    await page.waitForFunction(()=>atlas.paused)
    await wait(500)
    await page.waitForFunction(()=>!atlas.paused)
    await wait(400);await shot('restored')
    const state=await page.evaluate(()=>({canvases:document.querySelectorAll('canvas').length,same:first===atlas.map.renderer.domElement,restored:!atlas.paused,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,overflow:document.body.scrollWidth-innerWidth}))
    await save('mobile',{before,after,state,result:await snapshot()})
    assert(state.same&&state.canvases===1&&state.restored&&state.reduced&&state.overflow===0)
    await select(0);await select(4)
    return
  }
  if(job==='interrupt'){
    const states=[]
    for(const [id,delay,next] of [[4,85,0],[4,430,1],[4,790,-1],[3,190,4]]){
      await page.evaluate(id=>{void atlas.select(id)},id)
      await wait(delay)
      await select(next)
      states.push(await snapshot())
    }
    for(const [width,height] of [[1024,640],[390,844],[1280,800]]){
      await page.setViewportSize({width,height});await wait(160)
      const a=await snapshot()
      assert(a.stage==='detail')
      states.push(a)
    }
    const wheel=[]
    await preset(2)
    await page.mouse.move(620,380)
    for(const sign of [-1,1]){
      for(let i=0;i<22;i++){
        await page.mouse.wheel(0,sign*100);await wait(35)
        wheel.push(await page.evaluate(()=>[atlas.tier,atlas.detail.camera.position.distanceTo(atlas.detail.controls.target)]))
      }
    }
    await page.mouse.wheel(0,-750);await wait(180);await page.mouse.wheel(0,750);await wait(180)
    await page.keyboard.press('Escape')
    await save('interrupt',{wheel,states})
    assert.deepEqual([...new Set(wheel.map(x=>x[0]))],[2,1,0])
    assert.equal(wheel.at(-1)[0],2)
    return
  }
  if(job==='record')return (await import('./record.mjs')).record(page,out,select)
  if(job==='structure'){
    const geo=await page.evaluate((await import('../code-first-phase-05-8f-9/probe.mjs')).probe)
    await save('probe',geo)
    await select(4)
    const audit=await page.evaluate((await import('./structural.mjs')).structural)
    await save('structural',audit)
    console.log(JSON.stringify(audit))
    assert(!geo.newOpenEdges&&!geo.nonmanifold&&!geo.invalid&&!geo.stats.some(s=>s.outside))
    assert(!audit.geometry.invalid&&!audit.geometry.degenerate&&!Object.values(audit).some(s=>s.fail))
    assert(audit.gates.every(g=>g.clearance>3.5)&&audit.basins.every(b=>b.min>=0))
    return
  }
  if(['trial','shots'].includes(job)){
    const results=[await snapshot()]
    await shot('overview')
    await select(4)
    for(const l of [2,1,0]){await preset(l);await shot(['detail','approach','regional'][l])}
    results.push(await snapshot())
    for(const key of await page.evaluate(()=>Object.keys(atlas.detail.poses))){
      const cost=await page.evaluate(name=>{
        const t=performance.now();atlas.landmark(name)
        return {name,draw:performance.now()-t,eye:atlas.detail.camera.position.toArray(),mirrors:atlas.detail.waters.map(w=>w.lake.info())}
      },key)
      await shot(key.toLowerCase().replaceAll(' ','-'))
      results.push(cost)
    }
    await save('shots',results)
    return
  }
}
