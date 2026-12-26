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
page.on('pageerror', (e) => console.log('error', e.message))
const out = new URL('evidence/', import.meta.url)
await mkdir(out, { recursive: true })
const job = process.argv[2],
  save = (name, x) => writeFile(new URL(name + '.json', out), JSON.stringify(x, null, 1))
try {
  if (!['baseline', 'bake'].includes(job))
    await (await import('./test.mjs')).test({ job, page, browser, out, save })
  if (job === 'bake') {
    const manifest = []
    for (let i = 0; i < 4; i++) {
      await page.goto('http://127.0.0.1:4106/?bake')
      const view = await page.evaluate((i) => bake(i), i)
      for (const lod of [2, 1]) {
        const { data, ...meta } = await page.evaluate((l) => extract(l), lod)
        console.log(i, lod, meta)
        await writeFile(new URL('../lod/' + i + '-' + lod + '.bin', out), Buffer.from(data, 'base64'), {
          flag: 'wx',
        })
        manifest.push({ i, lod, view, ...meta })
        await save('models', manifest)
      }
    }
  }
  if (job === 'baseline') {
    await page.goto('http://127.0.0.1:4102/')
    await page.waitForFunction(() => window.mapReady)
    const rows = []
    for (const i of [0, 1, 2, 3, 2]) {
      const result = await page.evaluate(async (i) => {
        const start = performance.now()
        const ready = atlas.select(i)
        while (!atlas.detail()) await new Promise(requestAnimationFrame)
        const w = document.querySelector('iframe').contentWindow
        return {
          i,
          firstStudy: performance.now() - start,
          ready: await ready,
          requests: w.performance.getEntriesByType('resource').map((r) => r.toJSON()),
        }
      }, i)
      console.log(i, result.firstStudy, result.ready)
      rows.push(result)
      await save('baseline', rows)
      await page.screenshot({ path: new URL('baseline-' + rows.length + '.png', out).pathname })
    }
  }
} finally {
  await browser.close()
}
