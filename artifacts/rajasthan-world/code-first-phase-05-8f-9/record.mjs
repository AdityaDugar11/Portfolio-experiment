import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
export async function record(page, out, select) {
  const folder = await mkdtemp(tmpdir() + '/f9-video-')
  const session = await page.context().newCDPSession(page)
  const chapters=[]
  const frames = [],
    writes = []
  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    const file = folder + '/' + frames.length + '.jpg'
    frames.push({ file, time: metadata.timestamp })
    writes.push(writeFile(file, Buffer.from(data, 'base64')))
  })
  await session.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 84,
    maxWidth: 1280,
    maxHeight: 800,
    everyNthFrame: 2,
  })
  const wait = (ms) => page.waitForTimeout(ms)
  await wait(400)
  await page.mouse.move(820, 425)
  await page.mouse.down()
  await page.mouse.move(560, 425, { steps: 42 })
  await page.mouse.up()
  for (const i of [0, 1, 2, 3]) {
    await select(i)
    await wait(500)
    await page.getByText('Regional',{exact:true}).click()
    await page.mouse.move(640,410)
    await wait(400)
    for(const sign of [-1,1]){
      chapters.push({i,sign,frame:frames.length,time:frames.at(-1)?.time})
      for(let n=0;n<22;n++){await page.mouse.wheel(0,sign*100);await wait(55)}
      await wait(420)
      Object.assign(chapters.at(-1),await page.evaluate(()=>({
        tier:atlas.tier,level:atlas.level,distance:atlas.detail.camera.position.distanceTo(atlas.detail.controls.target)
      })))
    }
    await page.getByText('Detail',{exact:true}).click()
    await wait(400)
    await page.mouse.move(770,450)
    await page.mouse.down()
    await page.mouse.move(645,460,{steps:32})
    await page.mouse.up()
    await wait(650)
    await page.getByText('Wall', {exact:true}).click()
    await wait(600)
    await page.mouse.move(610,390)
    for(let k=0;k<4;k++){await page.mouse.wheel(0,-75);await wait(125)}
    await page.mouse.down({button:'right'})
    await page.mouse.move(730,438,{steps:14})
    await page.mouse.up({button:'right'})
    await wait(600)
    await page.keyboard.press('Escape')
    await wait(450)
    if (i === 3) {
      await page.getByText('Kesar Kyari', { exact: true }).click()
      await wait(900)
      await page.getByText('Detail', { exact: true }).click()
    }
    if(i===0||i===3)await select(-1)
  }
  for (const name of ['Junagarh', 'Amber', 'Mehrangarh', 'Map']) {
    await page.locator('header').getByText(name, { exact: true }).click()
    await wait(290)
  }
  await wait(2300)
  await session.send('Page.stopScreencast')
  await Promise.all(writes)
  await writeFile(new URL('zoom-chapters.json',out),JSON.stringify(chapters,null,2))
  await writeFile(new URL('navigation-times.json', out), JSON.stringify(frames.map((f) => f.time)))
  await writeFile(
    folder + '/list',
    frames
      .map(
        (f, i) =>
          "file '" +
          f.file +
          "'\nduration " +
          Math.max(0.001, (frames[i + 1]?.time ?? f.time + 0.1) - f.time),
      )
      .join('\n'),
  )
  console.log('encoding', frames.length, folder)
  execFileSync(
    'ffmpeg',
    [
      '-n',
      '-loglevel',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      folder + '/list',
      '-vf',
      'fps=30,format=yuv420p',
      '-threads',
      '2',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '19',
      '-movflags',
      '+faststart',
      new URL('navigation.mp4', out).pathname,
    ],
    { timeout: 90000 },
  )
}
