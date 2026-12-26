export async function test({ job, page, browser, out, save }) {
  const capture = async (name) => {
    await page.waitForTimeout(120)
    await page.screenshot({ path: new URL(name + '.png', out).pathname })
  }
  const ready = async () => {
    await page.goto('http://127.0.0.1:4106/')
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
  await capture(job + '-map')
  if (job === 'verify') {
    await page.mouse.move(855, 434)
    await page.mouse.down()
    await page.mouse.move(610, 434, { steps: 28 })
    await page.mouse.up()
    await capture('orbit')
  }
  if (job === 'verify') {
    for (const i of [0, 1, 2, 3]) {
      await select(i)
      await save('check-' + i, await snapshot())
      for (const lod of [2, 1, 0]) {
        await page.evaluate((l) => atlas.inspect(l), lod)
        await capture('fort-' + i + '-' + lod)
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
    for (const pass of ['cold', 'warm']) {
      if (pass === 'warm') await ready()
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
    await page.goto('http://127.0.0.1:4102/page01/')
    await page.waitForTimeout(3000)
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
  if (job === 'record') await (await import('./record.mjs')).record(page, out, select)
  if (job === 'stress') {
    const data = []
    await page.evaluate(() => {
      window.originalCanvas = atlas.map.renderer.domElement
    })
    for (const i of [3, 2, 3, 1, 0, -1]) {
      await select(i)
      const row = await page.evaluate(() => ({
        canvas: originalCanvas === atlas.map.renderer.domElement,
        count: document.querySelectorAll('main canvas').length,
        stage: atlas.stage,
        memory: atlas.info().memory,
        programs: atlas.info().programs,
      }))
      if (!row.canvas || row.count !== 1) throw Error('renderer changed')
      data.push(row)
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
    await capture('mobile-motion')
    await save('mobile-frames', await page.evaluate(() => atlas.measure('cached', 180)))
  }
}
