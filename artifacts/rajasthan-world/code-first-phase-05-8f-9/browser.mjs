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
const baseline = process.argv[2].startsWith('base')
const out = new URL(baseline ? 'evidence/baseline/' : process.argv[2]==='trial' ? 'evidence/trial/' : 'evidence/final/', import.meta.url)
await mkdir(out, { recursive: true })
const job = process.argv[2].replace(/^base/, '').replace(/^trial$/, 'stress'),
  save = (name, x) => writeFile(new URL(name + '.json', out), JSON.stringify(x, null, 1))
try {
  if (!['bake'].includes(job))
    await (await import('./test.mjs')).test({ job, page, browser, out, save })
  if (job === 'bake') {
    const manifest = []
    for (let i = 0; i < 4; i++) {
      await page.goto('http://127.0.0.1:4109/?bake')
      const view = await page.evaluate((i) => bake(i), i)
      if(i===2)await save('footprints',await page.evaluate(()=>__witness))
      if(i){
        const grid=await page.evaluate(()=>{
          const a=new Uint8Array(new Float32Array(globalThis.__capture).buffer)
          if(!a.length)throw Error('Empty height samples')
          let text=''
          for(let j=0;j<a.length;j+=16384)text+=String.fromCharCode(...a.subarray(j,j+16384))
          return btoa(text)
        })
        await writeFile(new URL('../../lod/'+i+'-4.bin',out),Buffer.from(grid,'base64'))
      }
      for (const lod of [2, 1]) {
        const { grove,field,data, ...meta } = await page.evaluate((l) => extract(l), lod)
        console.log(i, lod, meta)
        if(grove.length)await writeFile(new URL('../../lod/2-3.bin',out),Buffer.from(new Float32Array(grove).buffer))
        if(field)await writeFile(new URL('../../lod/'+i+'-0.bin',out),Buffer.from(field,'base64'))
        if(i===1)await save('rails',await page.evaluate(()=>globalThis.__rails))
        await writeFile(new URL('../../lod/' + i + '-' + lod + '.bin', out), Buffer.from(data, 'base64'), {
          flag: 'w',
        })
        manifest.push({ i, lod, view, ...meta })
        await save('models', manifest)
      }
    }
  }
} finally {
  await browser.close()
}
