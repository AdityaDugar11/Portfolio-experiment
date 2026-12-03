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
const output = fileURLToPath(new URL('./review/', import.meta.url));
const viewport = { width: 1280, height: 720 };
const wayland = Boolean(process.env.WAYLAND_DISPLAY);
const capture = process.env.PHASE053D_WRITE_REVIEW === '1';
const smoke = process.env.PHASE053D_SMOKE === '1';
const available = Number((await readFile('/proc/meminfo', 'utf8')).match(/^MemAvailable:\s+(\d+)/m)[1]) / 1024;
assert.ok(available >= 5120);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: !wayland,
  args: wayland ? ['--ozone-platform=wayland'] : [],
  timeout: 12000,
});
const results = { chrome: browser.version(), poses: {}, sweeps: {}, residency: [] };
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

async function save(page, name, mobile = false) {
  if (!capture && !smoke) return;
  const path = smoke ? resolve('/tmp', 'living-signal-053d-' + name + '.jpg') : resolve(output, name + '.jpg');
  await page.screenshot({ path, quality: 95, type: 'jpeg', scale: mobile ? 'css' : 'device',
    style: mobile ? undefined : '#panel { visibility: hidden }' });
}

async function sweep(page) {
  await page.locator(terrain).focus();
  await page.locator(terrain).evaluate((e) => {
    e.addEventListener('pointerdown', (event) => { e.dataset.testPointer = event.pointerId; }, { once: true });
  });
  await page.mouse.move(650, 385);
  await page.mouse.down();
  try {
    const result = await page.locator(terrain).evaluate((e) => new Promise((resolve) => {
      const cpu = [], gpu = [];
      let start, frames = +e.dataset.frames, samples = +(e.dataset.gpuSamples || 0);
      const percentile = (items, p) => items.length ? items.sort((a, b) => a - b)[Math.floor((items.length - 1) * p)] : null;
      const frame = (now) => {
        start ??= now;
        const elapsed = now - start;
        if (+e.dataset.frames !== frames) {
          cpu.push(+e.dataset.submitMs);
          frames = +e.dataset.frames;
        }
        if (+e.dataset.gpuSamples > samples) {
          gpu.push(+e.dataset.gpuFrameMs);
          samples = +e.dataset.gpuSamples;
        }
        if (elapsed >= 2000) {
          resolve({ frames: cpu.length, fps: +(cpu.length * 1000 / elapsed).toFixed(1),
            cpuMedian: percentile(cpu, .5), cpuP95: percentile(cpu, .95), gpuSamples: gpu.length,
            gpuMedian: percentile(gpu, .5), gpuP95: percentile(gpu, .95) });
          return;
        }
        e.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, buttons: 1, pointerType: 'mouse',
          pointerId: +e.dataset.testPointer, clientX: 650 + Math.sin(elapsed / 510) * 37,
          clientY: 385 + Math.sin(elapsed / 660) * 11 }));
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }));
    assert.ok(result.frames > 20);
    if ((await snapshot(page)).gpuTimer === 'available') assert.ok(result.gpuSamples > 0);
    return result;
  } finally {
    await page.mouse.up();
  }
}

function match(before, after, local) {
  assert.equal(after.camera, before.camera);
  assert.equal(after.fov, before.fov);
  assert.deepEqual([after.width, after.height], [before.width, before.height]);
  assert.equal(after.scale, before.scale);
  assert.equal(after.siteOrigin, before.siteOrigin);
  assert.equal(after.fortOrigin, local ? '0,0,0' : before.siteOrigin);
  assert.equal(after.heading, '+X');
  assert.equal(after.activeScale, local ? '1' : '2.5');
  assert.equal(after.representation, local ? 'local' : 'regional');
  for (const key of ['bastions', 'chhatris', 'jharokhas', 'roofTriangles', 'materialTier', 'fortTextures']) {
    assert.equal(after[key], before[key], key);
  }
  if (local) {
    assert.ok(+after.localContactError <= .0001);
    assert.equal(after.localContactError, before.localContactError);
    assert.equal(after.vegetationExclusions, 'pass');
  }
  assert.equal(after.gateClearance, 'pass');
  assert.equal(+after.mappedReturns, 1);
  assert.ok(+after.wings >= 5 && +after.beltEdits > 0 && +after.plinthEdits > 0);
}

async function stationary(page) {
  const old = +(await snapshot(page)).frames;
  await page.waitForTimeout(320);
  return +(await snapshot(page)).frames - old;
}

try {
  const desktop = await watched({ viewport, deviceScaleFactor: 1.5 });
  if (smoke) {
    for (const view of ['wide', 'threshold', 'street', 'panorama', 'joint', 'roofline']) {
      const s = await ready(desktop, query(d, { view }));
      console.log(view, s.triangles, s.calls, s.beltEdits, s.wings);
      await save(desktop, view);
    }
  } else {
    const standard = ['wide', 'panorama', 'approach', 'entrance', 'rear', 'side', 'courtyard', 'joint', 'foundation'];
    const custom = ['threshold', 'street', 'roofline', 'south'];
    const all = [...standard, ...custom];
    for (const model of ['before', 'after']) {
      const initial = await ready(desktop, model === 'before' ? c : d);
      results[`${model}MapFirstRenderMs`] = +initial.firstRenderMs;
      for (const view of all) {
        let state;
        if (model === 'before' && view === custom[0]) {
          state = await ready(desktop, query(d, { view, model: 'baseline' }));
        } else {
          state = await choose(desktop, view);
        }
        assert.deepEqual([state.width, state.height], [1920, 1080]);
        if (model === 'after') match(results.poses[view].before, state, view !== 'wide');
        if (view === 'wide') assert.ok(+state.calls <= 56 && +state.triangles <= 654224 && +state.textures <= 32);
        if (view !== 'wide') assert.ok(+state.calls <= 40 && +state.triangles <= 390000 && +state.textures <= 36);
        (results.poses[view] ??= {})[model] = state;
        await save(desktop, `${view}-${model}`);
        if (['wide', 'panorama', 'entrance'].includes(view)) results.sweeps[`${view}-${model}`] = await sweep(desktop);
      }
    }
    const matched = { view: 'joint', matched: '1' };
    for (const [name, args] of [
      ['bastion-original-profile', { ...matched, belt: 'baseline' }],
      ['bastion-refined-profile', matched],
      ['bastion-shadows-off', { ...matched, shadow: 'off' }],
    ]) {
      results[name] = await ready(desktop, query(d, args));
      await save(desktop, name);
    }
    {
      const state = await ready(desktop, query(d, { view: 'entrance' }));
      results.coldLocalFirstRenderMs = +state.firstRenderMs;
      assert.equal(+state.textures, 26);
      results.stationaryLocal = await stationary(desktop);
      assert.equal(results.stationaryLocal, 0);
      for (let i = 0; i < 4; i++) {
        const map = await choose(desktop, 'wide'), local = await choose(desktop, 'panorama');
        assert.equal(map.textures, '32');
        assert.equal(local.textures, '36');
        results.residency.push([map.textures, local.textures, map.geometries, local.geometries]);
      }
      assert.deepEqual(results.residency[1], results.residency[3]);
      const map = await choose(desktop, 'wide');
      assert.equal(map.activeScale, '2.5');
      assert.equal(map.fortOrigin, map.siteOrigin);
      results.stationaryMap = await stationary(desktop);
      assert.equal(results.stationaryMap, 0);
      assert.deepEqual(await desktop.locator('#scale option').evaluateAll((options) => options.map((o) => o.value)),
        ['1', '2.5', '3', '3.5', '4']);
      for (const scale of ['1', '3', '3.5', '4']) {
        await desktop.locator('#scale').selectOption(scale);
        await desktop.waitForURL((url) => url.searchParams.get('scale') === scale, { waitUntil: 'domcontentloaded' });
        await desktop.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 32000 });
        assert.equal(await desktop.locator('body').getAttribute('data-state'), 'ready', await desktop.locator('#status').textContent());
        const alternate = await snapshot(desktop);
        assert.equal(alternate.activeScale, scale);
        assert.equal(alternate.camera, map.camera);
        assert.equal(alternate.fortOrigin, map.siteOrigin);
      }
      await desktop.setViewportSize({ width: 1920, height: 1080 });
      await desktop.waitForFunction(() => document.querySelector('#terrain').width === 2560 &&
        document.querySelector('#terrain').height === 1440);
      results.dprCap = [2560, 1440];
    }
    await desktop.close();

    const mobile = await watched({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      deviceScaleFactor: 3, reducedMotion: 'reduce' });
    for (const [model, root] of [['before', c], ['after', d]]) {
      await ready(mobile, root);
      for (const view of ['approach', 'entrance']) {
        const state = await choose(mobile, view);
        assert.deepEqual([state.width, state.height], [665, 1440]);
        const key = 'mobile-' + view;
        if (model === 'after') match(results.poses[key].before, state, true);
        (results.poses[key] ??= {})[model] = state;
        await save(mobile, `${key}-${model}`, true);
      }
    }
    const cdp = await mobile.context().newCDPSession(mobile);
    const touch = async (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const last = await snapshot(mobile);
    await touch('touchStart', [{ x: 184, y: 540 }]);
    await touch('touchMove', [{ x: 235, y: 565 }]);
    await touch('touchEnd', []);
    await mobile.waitForFunction((camera) => document.querySelector('#terrain').dataset.camera !== camera, last.camera);
    const reset = await mobile.locator('#reset').boundingBox();
    await touch('touchStart', [{ x: reset.x + reset.width / 2, y: reset.y + reset.height / 2 }]);
    await touch('touchEnd', []);
    await mobile.waitForFunction((camera) => document.querySelector('#terrain').dataset.camera.split(',').every(
      (value, i) => Math.abs(+value - +camera[i]) < .0001), last.camera.split(','));
    await mobile.locator(terrain).evaluate((e) => e.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await mobile.waitForFunction(() => document.querySelector('#terrain').dataset.released === 'true');
    assert.match(await mobile.locator('#status').textContent(), /context was lost/);
    await ready(mobile, d);
    assert.deepEqual(await mobile.locator(terrain).evaluate((e) => {
      window.dispatchEvent(new PageTransitionEvent('pagehide'));
      return [e.dataset.released, e.getContext('webgl2').isContextLost()];
    }), ['true', true]);
    await mobile.close();
    const fallback = await watched({ viewport });
    await fallback.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        return type === 'webgl2' ? null : getContext.call(this, type, ...options);
      };
    });
    await ready(fallback, d, 'error');
    assert.match(await fallback.locator('#status').textContent(), /WebGL 2 is required/);
    await fallback.close();
  }
  assert.deepEqual(errors, []);
  results.errors = errors;
  if (capture) await writeFile(resolve(output, 'measurements.json'), JSON.stringify(results, null, 2) + '\n');
  console.log('Verified hardware WebGL. ' + JSON.stringify({ chrome: results.chrome, sweeps: results.sweeps, residency: results.residency }));
} finally {
  await browser.close();
}
