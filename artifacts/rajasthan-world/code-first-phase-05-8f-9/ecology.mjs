export async function ecology(page,select,capture,save){
  const poses=[]
  for(const [name,eye,aim] of [
    ['west',[-153,10,-193],[-164,4,-205]],
    ['jodhpur',[-137,19,52],[-129,7,29]],
    ['east',[122,18,120],[112,10,109]],
    ['riparian',[122,36,151],[133,8,100]],
    ['basin',[235,33,-17],[182,11,-55]],
    ['ridge',[-20,42,188],[-42,20,165]],
    ['headwater',[-31,27,185],[-39,20,175]]
  ]){
    poses.push(await page.evaluate(({name,eye,aim})=>{
      const {camera,draw,surface}=atlas.map
      camera.position.fromArray(eye)
      camera.lookAt(...aim);camera.near=.05;camera.fov=45
      camera.updateProjectionMatrix();camera.updateMatrixWorld();draw()
      return {name,eye,aim,above:eye[1]-surface.height(eye[0],eye[2])}
    },{name,eye,aim}))
    await capture('ecology-'+name)
  }
  await save('ecology',{poses,audit:await page.evaluate(()=>atlas.map.surface.audit)})
  await select(3)
  const water=await page.evaluate(async()=>{
    const a=atlas.detail,initial=a.lake.info()
    a.camera.position.set(279,3.25,99);a.controls.target.set(224,2.8,34)
    a.camera.lookAt(a.controls.target);a.camera.updateMatrixWorld()
    const start=performance.now()
    a.draw()
    const first=performance.now()-start
    const frames=await atlas.measure('reflection',90)
    return {initial,first,frames,final:a.lake.info()}
  })
  await save('graze-cost',water)
  await capture('ecology-water')
}
