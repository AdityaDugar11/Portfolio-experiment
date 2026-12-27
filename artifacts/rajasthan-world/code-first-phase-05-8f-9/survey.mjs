// Fixed local coordinates. The map camera is transformed by the same anchor and scale as its mesh.
export async function survey(page,select,capture,save,extra=false) {
  const poses = []
  async function view(i,label,eye,target,mode='native',fov=42) {
    const result = await page.evaluate(({i,eye,target,mode,fov})=>{
      const a=atlas.detail, o=atlas.models[i], local=mode==='native'
      const camera=local?a.camera:atlas.map.camera
      const convert=p=>local?p:o.localToWorld(p)
      if(local)atlas.inspect(0)
      else (atlas.proxy || atlas.inspect)(mode==='map'?2:1,0,2.9)
      camera.position.copy(convert(camera.position.clone().fromArray(eye)))
      const aim=convert(camera.position.clone().fromArray(target))
      if(local)a.controls.target.copy(aim)
      camera.fov=fov
      camera.lookAt(aim)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      if(local)a.draw()
      else atlas.map.draw()
      return {i,eye,target,mode,fov,world:camera.position.toArray(),render:atlas.map.renderer.info.render}
    },{i,eye,target,mode,fov})
    poses.push({label,...result})
    await capture(label)
  }
  if(extra){
    await select(2)
    for(const [name,eye,aim] of [
      ['viaduct',[615,90,105],[396,76,226]],['vijay',[653,106,403],[460,69,310]],
      ['south',[239,122,588],[402,72,293]],['north',[-483,136,-323],[-174,78,-199]],
      ['west',[-363,123,123],[-148,93,-69]],['bank',[480,202,702],[206,62,300]],
      ['reverse',[680,157,274],[379,78,177]],['perimeter',[2160,1320,1100],[505,74,-438]]
    ])for(const m of ['map','mid','native'])await view(2,'flank-'+name+'-'+m,eye,aim,m,53)
    await save('extra-poses',poses)
    await select(-1)
    await select(3)
    await view(3,'lake-grazing',[279,3.25,99],[224,2.8,34],'native',52)
    await view(3,'lake-south',[286,4.6,-56],[225,4.3,9],'native',54)
    await view(3,'lake-plinth',[264,2.4,112],[220,3,27],'native',52)
    await save('extra-poses',poses)
    return
  }
  for(let i=0;i<4;i++){
    await select(i)
    for(const [l,d] of [[2,2.9],[1,1.55],[0,1]]){
      await page.evaluate(([l,d])=>atlas.inspect(l,0,d),[l,d])
      await capture('preset-'+i+'-'+l)
      if(l){
        await page.evaluate(([l,d])=>(atlas.proxy||atlas.inspect)(l,0,d),[l,d])
        await capture('stream-'+i+'-'+l)
        await page.evaluate(d=>atlas.inspect(0,0,d),d)
        await capture('local-'+i+'-'+l)
      }
    }
    await page.evaluate(()=>atlas.inspect(0,1.25,1.6))
    await capture('other-'+i)
    if(i===1)for(const [name,eye,aim] of [
      ['front',[276,155,-92],[142,75,-188]], ['side',[221,106,-186],[140,78,-188]],
      ['rear',[65,103,-242],[139,79,-184]],['plan',[150,191,-194],[145,75,-186]],
      ['low',[178,79,-210],[130,84,-190]],['landing',[196,126,-305],[139,58,-221]]
    ])await view(i,'east-'+name,eye,aim)
    if(i===2)for(const [name,eye,aim] of [
      ['temple',[469,93,89],[309,80,160]], ['platform',[418,92,351],[299,76,153]],
      ['reverse',[225,84,-310],[103,70,-72]],['outer',[-345,111,27],[-80,74,76]],
      ['wall',[463,84,446],[238,67,235]], ['crossing',[398,116,332],[269,72,181]],
      ['high',[408,410,525],[132,74,137]],['valley',[295,236,545],[172,67,276]]
    ])for(const m of ['map','mid','native'])await view(i,'ridge-'+name+'-'+m,eye,aim,m,52)
    if(i===3)for(const name of ['mirror','perimeterClose','kyari','overview','waterline']){
      await page.evaluate(view=>{atlas.inspect(0);atlas.detail.configure({view});atlas.detail.draw()},name)
      await capture('lake-'+name)
    }
    const slots=await page.evaluate(()=>{
      const slots={}
      atlas.detail.architecture.traverseVisible(o=>{
        if(!o.isMesh)return
        const m=o.material,k=m.name+' / '+o.name
        slots[k]={rgb:m.color?.getHexString(),tex:m.map?.image?.width,count:o.geometry.attributes.position.count}
      })
      return slots
    })
    await save('slots-'+i,slots)
    await save('poses',poses)
  }
  await select(-1)
}
