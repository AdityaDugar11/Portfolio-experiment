import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
export async function record(page, out, select) {
  const folder = await mkdtemp(tmpdir() + '/chittor-video-')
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
    everyNthFrame: 1,
  })
  const wait = (ms) => page.waitForTimeout(ms)
  async function mark(label){
    chapters.push({label,frame:frames.length,time:frames.at(-1)?.time,tier:await page.evaluate(()=>atlas.tier)})
  }
  await page.evaluate(()=>atlas.draw())
  await wait(1150)
  await mark('Rajasthan')
  await page.locator('header').getByText('Chittorgarh',{exact:true}).click()
  await page.waitForFunction(()=>atlas.stage==='detail')
  await wait(650)
  await page.getByText('Regional',{exact:true}).click()
  await page.mouse.move(650,400)
  await wait(1000)
  async function zoom(sign){
    for(let k=0;k<22;k++){
      await page.mouse.wheel(0,sign*100)
      await wait(75)
      if(k===(sign<0?7:15)){await mark('Approach');await wait(700)}
    }
    await wait(800)
  }
  await mark('Regional');await zoom(-1);await mark('Detail')
  for(const name of ['Ram Pol approach','Ram Pol','Vijay Stambha','Vijay balconies','Kirti Stambha','Kumbha Shyam','Gaumukh Kund','At the spring','Padmini Palace']){
    await page.selectOption('#landmarks',{label:name})
    await wait(230);await mark(name);await wait(1070)
  }
  await page.getByText('Detail',{exact:true}).click()
  await page.mouse.move(650,400)
  await wait(650);await zoom(1);await mark('Regional return')
  await select(0);await mark('Junagarh');await wait(1200)
  await select(4);await mark('Chittorgarh return');await wait(1300)
  await page.mouse.move(610,390)
  await page.mouse.down();await page.mouse.move(715,383,{steps:24});await page.mouse.up()
  await wait(800)
  await page.evaluate(()=>atlas.draw())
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
