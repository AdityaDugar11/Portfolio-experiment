import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const candidates = [
  process.env.PLAYWRIGHT_MODULE,
  resolve(homedir(), '.local/lib/node_modules/omniroute/node_modules/playwright'),
  resolve(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'),
];
const playwright = candidates.find((path) => path && existsSync(path));
assert.ok(playwright, 'Point PLAYWRIGHT_MODULE at an existing installation');
const { chromium, devices } = require(playwright);
const headed = Boolean(process.env.WAYLAND_DISPLAY);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
  headless: !headed,
  args: headed ? ['--ozone-platform=wayland', '--no-first-run'] : ['--enable-unsafe-swiftshader'],
  timeout: 12000,
});
const url = 'http://127.0.0.1:4092/artifacts/rajasthan-world/code-first-phase-05-8c/preview.html';
const frames = [
  ['import-clay', 'view=elevated'],
  ['material-photo', 'view=elevated&material=photo'],
  ['import-native-materials', 'view=elevated&material=native'],
  ['opening', 'view=opening'],
  ['junction', 'view=junction'],
  ['ornament', 'view=ornament&material=photo'],
  ['front-photo', 'view=front&material=photo'],
  ['matched-current', 'view=comparison'],
  ['matched-05-8b', 'view=comparison&model=05-8b'],
  ['mobile-photo', 'view=elevated&material=photo'],
];
const results = { chrome: browser.version(), mode: headed ? 'headed Wayland' : 'headless', frames: {} };
try {
  for (const [name, query] of frames) {
    const page = await browser.newPage(name === 'mobile-photo'
      ? { ...devices['Pixel 7'], reducedMotion: 'reduce', deviceScaleFactor: 1 }
      : { viewport: {width: 1440, height: 900}, deviceScaleFactor: 1 });
    try {
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('response', (response) => {
        if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
      });
      await page.goto(url + '?' + query, {timeout: 15000});
      await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, {timeout: 18000});
      assert.equal(await page.locator('body').getAttribute('data-state'), 'ready', await page.locator('#status').innerText());
      await page.waitForFunction(() => globalThis.gatewayMetrics.gpuTime !== 'pending', null, {timeout: 5000});
      const data = await page.evaluate(() => globalThis.gatewayMetrics);
      assert.equal(data.revision, '174');
      assert.ok(data.meshes.every((mesh) => mesh.normals && mesh.indexed));
      if (!data.historical) {
        assert.equal(data.meshes.length, 132);
        assert.deepEqual(data.openingTest.clearanceForward, []);
        assert.deepEqual(data.openingTest.clearanceReverse, []);
        assert.ok(data.openingTest.soffitControl.length && data.openingTest.jambControl.length);
      }
      assert.deepEqual(errors, []);
      await page.screenshot({ path: new URL('evidence/' + name + '.png', import.meta.url).pathname, timeout: 8000 });
      results.frames[name] = {...data, viewport: page.viewportSize()};
      console.log(name, data.drawCalls, data.gpuTime, data.renderer);
    } finally {
      await page.close();
    }
  }
} finally {
  await writeFile(new URL('evidence/browser.json', import.meta.url), JSON.stringify(results, null, 2) + '\n');
  await browser.close();
}
