import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ||
  resolve(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const c = 'http://127.0.0.1:4076/';
const d = 'http://127.0.0.1:4077/';
const output = fileURLToPath(new URL('./review/r1/', import.meta.url));
const viewport = { width: 1280, height: 720 };
const wayland = Boolean(process.env.WAYLAND_DISPLAY);
const capture = process.env.PHASE053D_WRITE_REVIEW === '1';
const available = Number((await readFile('/proc/meminfo', 'utf8')).match(/^MemAvailable:\s+(\d+)/m)[1]) / 1024;
assert.ok(available >= 5120);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: !wayland,
  args: wayland ? ['--ozone-platform=wayland'] : [],
  timeout: 12000,
});
const results = { chrome: browser.version(), poses: {}, residency: [] };
const errors = [];
const terrain = '#terrain';

async function watched(options) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(8500);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (entry) => { if (entry.type() === 'error') errors.push(entry.text()); });
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  page.on('requestfailed', (request) => {
    if (request.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(`${request.failure()?.errorText} ${request.url()}`);
  });
  return page;
}

const snapshot = (page) => page.locator(terrain).evaluate((e) => ({ ...e.dataset, width: e.width, height: e.height }));
const query = (root, options) => root + '?' + new URLSearchParams(options);

async function ready(page, url, state = 'ready') {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 32000 });
  assert.equal(await page.locator('body').getAttribute('data-state'), state, await page.locator('#status').textContent());
  const sample = await snapshot(page);
  if (state === 'ready') assert.match(sample.renderer, /NVIDIA.*5060/i);
  return sample;
}

async function choose(page, view) {
  await page.locator('#views').selectOption(view);
  await page.waitForFunction((value) => document.querySelector('#terrain').dataset.view === value, view);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return snapshot(page);
}

async function save(page, name) {
  if (!capture) return;
  await page.screenshot({
    path: resolve(output, name + '.png'), scale: 'device', style: '#panel { visibility: hidden }',
  });
}

const views = ['approach', 'entrance', 'threshold', 'street', 'panorama'];

try {
  const page = await watched({ viewport, deviceScaleFactor: 1.5 });
  for (const view of views) {
    // The shared inspector's baseline mode supplies the unmodified 05.3C model for D-only poses.
    const baselineUrl = ['threshold', 'street'].includes(view) ? query(d, { view, model: 'baseline' }) : query(c, { view });
    const before = await ready(page, baselineUrl);
    assert.ok(before.revision === '05.3c' || before.model === 'baseline');
    await save(page, view + '-053c');
    const after = await ready(page, query(d, { view, masonry: 'r1' }));
    assert.equal(after.model, 'r1');
    assert.equal(after.entranceSource, 'c282ad8');
    assert.equal(after.representation, 'local');
    assert.equal(after.activeScale, '1');
    assert.equal(after.heading, '+X');
    assert.equal(+after.wings, 3);
    assert.equal(+after.mappedReturns, 1);
    assert.ok(+after.beltEdits > 0);
    for (const key of ['camera', 'fov', 'siteOrigin', 'fortOrigin', 'scale', 'width', 'height',
      'shadowSize', 'materialTier', 'fortTextures', 'localContactError']) {
      assert.equal(after[key], before[key], key + ' at ' + view);
    }
    assert.deepEqual([after.width, after.height, after.fov], [1920, 1080, before.fov]);
    assert.equal(+after.textures, 26);
    results.poses[view] = { baselineUrl, before, after };
    await save(page, view + '-r1');
  }

  const originalMap = await choose(page, 'wide');
  assert.equal(originalMap.scale, '2.5');
  assert.equal(originalMap.representation, 'regional');
  assert.equal(originalMap.fortOrigin, originalMap.siteOrigin);
  assert.equal(originalMap.textures, '32');
  for (let i = 0; i < 3; i++) {
    const local = await choose(page, 'entrance');
    const map = await choose(page, 'wide');
    assert.equal(local.activeScale, '1');
    assert.equal(local.textures, '36');
    assert.equal(map.activeScale, '2.5');
    assert.equal(map.textures, '32');
    results.residency.push([+local.geometries, +map.geometries, +local.textures, +map.textures]);
  }
  assert.deepEqual(results.residency[0], results.residency[2]);
  assert.deepEqual(await page.locator('#scale option').evaluateAll((options) => options.map((option) => option.value)),
    ['1', '2.5', '3', '3.5', '4']);
  const idle = await snapshot(page);
  await page.waitForTimeout(300);
  assert.equal((await snapshot(page)).frames, idle.frames);
  assert.deepEqual(await page.locator(terrain).evaluate((element) => {
    window.dispatchEvent(new PageTransitionEvent('pagehide'));
    return [element.dataset.released, element.getContext('webgl2').isContextLost()];
  }), ['true', true]);
  await page.close();
  assert.deepEqual(errors, []);
  results.errors = errors;
  if (capture) await writeFile(resolve(output, 'measurements.json'), JSON.stringify(results, null, 2) + '\n');
  console.log('Matched five 05.3C and R1 poses on hardware WebGL, with stable resource residency and disposal.');
} finally {
  await browser.close();
}
