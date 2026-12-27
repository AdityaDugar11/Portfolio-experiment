// Browser overlays use native-space points projected with the actual inspection camera.
export async function diagnostics(page, capture, i) {
  const pose = async (name, eye, target, points) => {
    await page.evaluate(
      ({ eye, target }) => {
        const a = atlas.detail
        a.camera.position.fromArray(eye)
        a.camera.lookAt(...target)
        a.camera.updateMatrixWorld()
        a.draw()
      },
      { eye, target },
    )
    await capture(name)
    await page.evaluate((points) => {
      const camera = atlas.detail.camera,
        box = document.querySelector('canvas').getBoundingClientRect()
      const notes = document.createElement('div')
      notes.id = 'notes'
      document.body.append(notes)
      for (const [text, ...xyz] of points) {
        const p = camera.position.clone().fromArray(xyz).project(camera)
        const tag = document.createElement('span')
        tag.style.cssText =
          'position:fixed;color:white;background:#542414eb;border:1px solid white;padding:4px 8px;font:14px system-ui;transform:translate(-50%,-100%);border-radius:4px;left:' +
          ((1 + p.x) * box.width) / 2 +
          'px;top:' +
          (box.top + ((1 - p.y) * box.height) / 2) +
          'px'
        tag.textContent = text
        notes.append(tag)
      }
    }, points)
    await capture(name + '-notes')
    await page.evaluate(() => document.querySelector('#notes').remove())
  }
  if (i === 0) {
    await pose(
      'courts',
      [1, 73, 14],
      [0, 0, 0],
      [
        ['J1 · North parade court', -3, 0, -13],
        ['J2 · Central court', 5, 0, 1],
        ['J3 · SW quadrangle', -8, 0, 10],
      ],
    )
    await pose('sand', [28, 2.8, 17], [20, 0, 9], [['J4 · Repeated sand field', 24, 0, 13]])
  }
  if (i === 1) {
    await pose('road',[304,159,-320],[135,64,-213],[])
    await pose('bridge',[337,120,70],[182,34,-15],[])
    await pose(
      'returns',
      [263, 261, -48],
      [86, 68, -48],
      [
        ['M1 · West shelf end', 112, 91, -74],
        ['M2 · East shelf start', 108, 93, -28],
        ['M3 · South return', 67, 94, 51],
      ],
    )
    await pose(
      'battery',
      [192, 145, -188],
      [94, 73, -102],
      [
        ['M4 · Lower battery', 87, 66, -77],
        ['M5 · North return', 82, 84, -125],
      ],
    )
  }
  if (i === 2) {
    await pose('west-wing',[77,116,268],[119,87,211],[])
    await pose('stair-toe',[223,96,262],[188,71,230],[])
    await pose('pavilion',[294,144,267],[259,86,166],[])
    await pose('temple',[357,129,215],[304,86,144],[])
    await pose('gate-plan',[159,240,214],[159,76,205],[])
    await pose('owner-front',[345,177,411],[137,97,148],[])
    await pose(
      'junctions',
      [297, 256, 310],
      [160, 81, 170],
      [
        ['K1 · West curtain', 140, 93, 188],
        ['K2 · East return', 211, 84, 175],
        ['K3 · East run', 175, 93, 188],
      ],
    )
    await pose(
      'kartar',
      [90, 250, 270],
      [78, 93, 131],
      [
        ['K4 · Kartar start', 114, 90, 177],
        ['K5 · Kartar end', 55, 90, 151],
      ],
    )
    await page.evaluate(() => atlas.inspect(0))
    await capture('light-corrected')
    for (const mode of ['direction', 'legacy', 'native']) {
      await page.evaluate((mode) => {
        const a = atlas.detail,
          hemi = a.scene.children.find((o) => o.isHemisphereLight)
        const fill = a.scene.children.find((o) => o.isDirectionalLight && o !== a.sun)
        if (mode === 'direction')
          a.sun.position.set(-660, 510, -90).setLength(550).add(a.sun.target.position)
        if (mode === 'legacy') {
          a.sun.color.set(0xfff1da)
          a.sun.intensity = 2.7
          hemi.intensity = 0.82
        }
        if (mode === 'native') {
          a.sun.position.set(247, 399, 559)
          a.sun.color.set(0xffe2b0)
          a.sun.intensity = 3.38
          hemi.intensity = 1.38
          hemi.color.set(0xd9e8ff)
          hemi.groundColor.set(0x9a815d)
          fill.intensity = 0
          a.renderer.toneMappingExposure = 1.13
        }
        a.renderer.shadowMap.needsUpdate = true
        a.draw()
      }, mode)
      await capture('light-' + mode)
    }
  }
  await page.evaluate(() => atlas.inspect(0))
}
