import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const bundled = join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || bundled);
const viewport = { width: 1280, height: 720 };
const phaseB = process.env.PHASE053B === '1';
const root = `http://127.0.0.1:4075/?revision=${phaseB ? '05.3b' : '05.3a'}`;
const views = ['wide', 'placement', 'panorama', 'approach', 'entrance', 'foundation', 'rear'];
const review = process.env.PHASE053A_WRITE_REVIEW === '1';
const comparison = process.env.PHASE053A_COMPARE_BASELINES === '1';
const output = fileURLToPath(new URL(phaseB ? '../code-first-phase-05-3b/review/' : './review/', import.meta.url));
const wayland = Boolean(process.env.WAYLAND_DISPLAY);
const software = process.env.RAJASTHAN_SOFTWARE_GL === '1';
const availableMiB = Number((await readFile('/proc/meminfo', 'utf8')).match(/^MemAvailable:\s+(\d+)/m)?.[1]) / 1024;
assert.ok(availableMiB >= 5120, `Preflight requires 5120 MiB available. Measured ${availableMiB.toFixed(0)} MiB.`);
console.log(`Integration preflight RAM: ${availableMiB.toFixed(0)} MiB.`);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: software || !wayland,
  args: software
    ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : wayland ? ['--ozone-platform=wayland'] : [],
  timeout: 12000,
});
const errors = [];
const failedRequests = [];
const allViews = {};
const timings = {};
const resolutions = {};
const screenshotStyle = '#panel { visibility: hidden !important; }';

async function watched(browserPage) {
  browserPage.setDefaultTimeout(8000);
  browserPage.on('pageerror', (error) => errors.push(error.message));
  browserPage.on('console', (entry) => { if (entry.type() === 'error') errors.push(entry.text()); });
  browserPage.on('response', (response) => {
    if (response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`);
  });
  browserPage.on('requestfailed', (request) => {
    if (request.failure()?.errorText !== 'net::ERR_ABORTED') failedRequests.push(`${request.failure()?.errorText} ${request.url()}`);
  });
  return browserPage;
}

async function ready(page, url, selector = '#terrain') {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 32000 });
  const state = await page.locator('body').getAttribute('data-state');
  assert.equal(state, 'ready', state === 'ready' ? undefined : await page.locator('#status').textContent());
  return stats(page, selector);
}

function stats(page, selector = '#terrain') {
  return page.locator(selector).evaluate((canvas) => ({ ...canvas.dataset, width: canvas.width, height: canvas.height }));
}

function checkBudget(view, mobile = false) {
  assert.equal(view.materialTier, '05-2b-5');
  if (phaseB) {
    assert.equal(view.revision, '05.3b');
    assert.ok(Math.abs(+view.fortTriangles - 154224) < 350);
  } else {
    assert.equal(view.revision, '05.3a');
    assert.equal(+view.fortTriangles, 154224);
  }
  assert.equal(+view.fortTextures, 21);
  assert.equal(+view.fortDrawCalls, 21);
  assert.deepEqual([+view.bastions, +view.chhatris, +view.jharokhas], [37, 20, 28]);
  assert.equal(+view.vegetation, 3010);
  assert.equal(+view.roofTriangles, 282337);
  assert.ok(software || /NVIDIA.*5060/i.test(view.renderer), `Hardware renderer required: ${view.renderer}`);
  assert.ok(+view.anisotropy >= 4);
  assert.ok(+view.vegetationCleared > 0 && +view.vegetationCleared < (phaseB ? 180 : 60));
  assert.ok(+view.gradedVertices > 0 && +view.gradedVertices < (phaseB ? 6500 : 1000));
  assert.ok(+view.contactError <= .003);
  assert.ok(+view.textures <= 32, JSON.stringify(view));
  assert.ok(+view.calls <= 56, JSON.stringify(view));
  assert.ok(+view.triangles <= (mobile ? 694224 : 654224), JSON.stringify(view));
  assert.ok(view.width <= 2560 && view.height <= 1440, JSON.stringify(view));
}

async function nextFrame(page, previous) {
  await page.waitForFunction((count) => Number(document.querySelector('#terrain').dataset.frames) > count, Number(previous));
  return stats(page);
}

async function choose(page, view) {
  const before = await stats(page);
  if (before.view === view) return before;
  await page.locator('#views').selectOption(view);
  const frame = await nextFrame(page, before.frames);
  assert.equal(frame.view, view);
  return frame;
}

function closeNumbers(actual, expected, epsilon = .0001) {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < epsilon, `${actual} differs from ${expected}`));
}

async function measureSweep(page) {
  const canvas = page.locator('#terrain');
  await canvas.evaluate((element) => {
    element.addEventListener('pointerdown', (event) => { element.dataset.testPointerId = event.pointerId; }, { once: true });
  });
  await page.mouse.move(650, 385);
  await page.mouse.down();
  try {
    const result = await canvas.evaluate((element) => new Promise((resolve) => {
      const cpu = [], gpu = [], prep = [], intervals = [];
      const pointerId = Number(element.dataset.testPointerId);
      let start, lastDraw, lastFrames = Number(element.dataset.frames), lastQuery = Number(element.dataset.gpuSamples || 0);
      const percentile = (array, quantile) => array.length ? +array.toSorted((a, b) => a - b)
        [Math.floor((array.length - 1) * quantile)].toFixed(3) : null;
      function tick(now) {
        start ??= now;
        const elapsed = now - start;
        const frames = Number(element.dataset.frames);
        if (frames !== lastFrames) {
          cpu.push(Number(element.dataset.submitMs));
          prep.push(Number(element.dataset.preparationMs));
          if (lastDraw !== undefined) intervals.push(now - lastDraw);
          lastDraw = now;
          lastFrames = frames;
        }
        const samples = Number(element.dataset.gpuSamples || 0);
        if (samples !== lastQuery) {
          gpu.push(Number(element.dataset.gpuFrameMs));
          lastQuery = samples;
        }
        if (elapsed >= 2000) {
          resolve({
            seconds: +(elapsed / 1000).toFixed(3), renderedFrames: cpu.length,
            interactiveFps: +(cpu.length * 1000 / elapsed).toFixed(1),
            frameIntervalP95Ms: percentile(intervals, .95),
            cpuSubmitMedianMs: percentile(cpu, .50), cpuSubmitP95Ms: percentile(cpu, .95),
            cpuVegetationMedianMs: percentile(prep, .50),
            gpuMedianMs: percentile(gpu, .50), gpuP95Ms: percentile(gpu, .95), gpuSamples: gpu.length,
          });
          return;
        }
        element.dispatchEvent(new PointerEvent('pointermove', {
          pointerId, pointerType: 'mouse', bubbles: true, buttons: 1,
          clientX: 650 + Math.sin(elapsed / 510) * 37, clientY: 385 + Math.sin(elapsed / 660) * 11,
        }));
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }));
    assert.ok(result.renderedFrames > 20, JSON.stringify(result));
    if ((await stats(page)).gpuTimer === 'available') assert.ok(result.gpuSamples > 0, JSON.stringify(result));
    return result;
  } finally {
    await page.mouse.up();
  }
}

try {
  const desktop = await watched(await browser.newPage({ viewport, deviceScaleFactor: 1 }));
  await ready(desktop, root);
  await mkdir(output, { recursive: true });
  for (const [index, name] of views.entries()) {
    const state = await choose(desktop, name);
    checkBudget(state);
    assert.equal(state.width, 1920);
    assert.equal(state.height, 1080);
    allViews[name] = state;
    if (review) {
      const path = join(output, `${String(index + 1).padStart(2, '0')}-${name}.png`);
      await desktop.screenshot({ path, style: screenshotStyle });
    }
  }
  assert.equal(new Set(Object.values(allViews).map((value) => value.camera)).size, 7);
  console.log('All seven cameras:', JSON.stringify(Object.fromEntries(Object.entries(allViews).map(([name, s]) =>
    [name, { calls: +s.calls, triangles: +s.triangles, textures: +s.textures, shadow: +s.shadowSize, camera: s.camera }]))));

  const initial = await choose(desktop, 'panorama');
  await desktop.waitForTimeout(300);
  assert.equal((await stats(desktop)).frames, initial.frames, 'Idle camera redrew the world.');
  const controls = desktop.locator('#terrain');
  await controls.focus();
  await desktop.mouse.move(660, 395);
  await desktop.mouse.down();
  await desktop.mouse.move(750, 418, { steps: 9 });
  await desktop.mouse.up();
  let moved = await nextFrame(desktop, initial.frames);
  assert.notEqual(moved.camera, initial.camera, 'Orbit did not move the camera');
  let before = moved;
  await desktop.mouse.wheel(0, -210);
  moved = await nextFrame(desktop, before.frames);
  assert.notEqual(moved.camera, before.camera, 'Wheel zoom did not move the camera');
  before = moved;
  await desktop.mouse.down({ button: 'right' });
  await desktop.mouse.move(720, 450, { steps: 6 });
  await desktop.mouse.up({ button: 'right' });
  moved = await nextFrame(desktop, before.frames);
  assert.notEqual(moved.camera.split(',').slice(3).join(','), before.camera.split(',').slice(3).join(','), 'Pan did not move the target');
  await desktop.keyboard.press('Home');
  const reset = await nextFrame(desktop, moved.frames);
  closeNumbers(reset.camera.split(',').map(Number), initial.camera.split(',').map(Number));
  await desktop.keyboard.press('5');
  const front = await nextFrame(desktop, reset.frames);
  assert.equal(front.view, 'entrance');
  await desktop.keyboard.press('ArrowRight');
  moved = await nextFrame(desktop, front.frames);
  assert.notEqual(moved.camera, front.camera, 'Arrow key did not pan the camera');
  await desktop.locator('#reset').click();
  closeNumbers((await nextFrame(desktop, moved.frames)).camera.split(',').map(Number), front.camera.split(',').map(Number));

  for (const name of ['wide', 'panorama', 'entrance']) {
    const pose = await choose(desktop, name);
    timings[name] = await measureSweep(desktop);
    checkBudget(await stats(desktop));
    await desktop.keyboard.press('Home');
    await desktop.waitForFunction((camera) => {
      const here = document.querySelector('#terrain').dataset.camera.split(',').map(Number);
      return here.every((v, i) => Math.abs(v - camera[i]) < .0001);
    }, pose.camera.split(',').map(Number));
  }
  console.log('Active two-second orbit sweeps:', JSON.stringify(timings));

  for (const [query, width, height] of [['quality=standard', 1280, 720], ['dpr=1.25', 1600, 900], ['quality=high', 2560, 1440]]) {
    const result = await ready(desktop, root + '&view=panorama&' + query);
    checkBudget(result);
    assert.equal(result.view, 'panorama');
    assert.deepEqual([result.width, result.height], [width, height]);
    resolutions[query] = [result.width, result.height];
  }

  const widePair = {}, fortPair = {};
  const scaleOptions = {};
  if (phaseB) {
    for (const scale of [1, 2.5, 3, 3.5, 4]) {
      const pose = await ready(desktop, root + '&scale=' + scale);
      checkBudget(pose);
      assert.equal(+pose.scale, scale);
      assert.equal(pose.camera, allViews.wide.camera);
      assert.deepEqual([pose.width, pose.height], [1920, 1080]);
      scaleOptions[scale] = pose;
      if (review) await desktop.screenshot({ path: join(output, `scale-${scale}.png`), style: screenshotStyle });
    }
    for (const view of ['joint', 'foundation', 'courtyard', 'side']) {
      const after = await ready(desktop, root + '&view=' + view);
      checkBudget(after);
      allViews[view] = after;
      if (review && view !== 'foundation') await desktop.screenshot({ path: join(output, `detail-${view}.png`), style: screenshotStyle });
      if (view !== 'joint' && view !== 'foundation') continue;
      const before = await ready(desktop, 'http://127.0.0.1:4075/?revision=05.3a&view=' + view);
      const local = (pose) => {
        const origin = pose.siteOrigin.split(',').map(Number);
        return pose.camera.split(',').map((n, i) => (+n - origin[i % 3]) / +pose.scale);
      };
      closeNumbers(local(after), local(before));
      if (review) await desktop.screenshot({ path: join(output, `before-${view}.png`), style: screenshotStyle });
    }
  }
  if (comparison) {
    // Reuse the same tab, loading only one scene at a time. The standalone root is explicitly V5.
    const integratedLandscape = await ready(desktop, root + '&quality=standard');
    assert.deepEqual([integratedLandscape.width, integratedLandscape.height], [1280, 720]);
    widePair.after = integratedLandscape;
    if (review) await desktop.screenshot({ path: join(output, 'compare-integrated-landscape-tmp.png'), style: screenshotStyle });
    const originalLandscape = await ready(desktop, 'http://127.0.0.1:4073/?view=overview');
    closeNumbers(originalLandscape.camera.split(',').map(Number), allViews.wide.camera.split(',').map(Number));
    assert.equal(+originalLandscape.textures, 11);
    widePair.before = originalLandscape;
    if (review) await desktop.screenshot({ path: join(output, 'compare-landscape-tmp.png') });
    const originalFort = await ready(desktop,
      'http://127.0.0.1:4074/?materials=05-2b-5&view=completeFort', '#fort-canvas');
    assert.equal(originalFort.materials, '05-2b-5');
    const recenter = allViews.panorama.siteOrigin.split(',').map(Number);
    closeNumbers(originalFort.camera.split(',').map(Number),
      allViews.panorama.camera.split(',').map((value, index) => Number(value) - recenter[index % 3]));
    fortPair.before = originalFort;
    fortPair.after = allViews.panorama;
    if (review) await desktop.screenshot({ path: join(output, 'compare-fort-tmp.png') });
  }
  await desktop.close();

  const dpi = await watched(await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 }));
  const high = await ready(dpi, root + '&view=placement');
  assert.deepEqual([high.width, high.height, high.nativeDpr], [2560, 1440, '2.000']);
  await dpi.setViewportSize({ width: 1000, height: 640 });
  await dpi.waitForFunction(() => document.querySelector('#terrain').width === 2000
    && document.querySelector('#terrain').height === 1280);
  resolutions.hiDpi = [[high.width, high.height], [2000, 1280]];
  await dpi.close();

  const mobile = await watched(await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, reducedMotion: 'reduce',
  }));
  const handheld = await ready(mobile, root);
  checkBudget(handheld, true);
  assert.deepEqual([handheld.width, handheld.height, handheld.nativeDpr], [665, 1440, '3.000']);
  const mobileInitial = await choose(mobile, 'approach');
  const cdp = await mobile.context().newCDPSession(mobile);
  const touchPoints = [{ x: 195, y: 544 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 236, y: 579 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const afterTouch = await nextFrame(mobile, mobileInitial.frames);
  assert.notEqual(afterTouch.camera, mobileInitial.camera, 'Touch orbit did not move the camera');
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: 130, y: 530 }, { x: 240, y: 530 }],
  });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove', touchPoints: [{ x: 110, y: 565 }, { x: 275, y: 565 }],
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const afterPinch = await nextFrame(mobile, afterTouch.frames);
  const orbitRadius = (state) => {
    const [x, y, z, tx, ty, tz] = state.camera.split(',').map(Number);
    return Math.hypot(x - tx, y - ty, z - tz);
  };
  assert.ok(orbitRadius(afterPinch) < orbitRadius(afterTouch), 'Touch pinch did not zoom the camera');
  assert.notEqual(afterPinch.camera.split(',').slice(3).join(','), afterTouch.camera.split(',').slice(3).join(','),
    'Two-finger drag did not pan the camera target');
  const resetButton = await mobile.locator('#reset').boundingBox();
  assert.ok(resetButton);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: resetButton.x + resetButton.width / 2, y: resetButton.y + resetButton.height / 2 }],
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  closeNumbers((await nextFrame(mobile, afterPinch.frames)).camera.split(',').map(Number), mobileInitial.camera.split(',').map(Number));
  if (review) await mobile.screenshot({ path: join(output, '09-mobile-controls.png'), scale: 'css' });
  resolutions.mobile = [handheld.width, handheld.height];
  await mobile.close();

  const fallback = await watched(await browser.newPage({ viewport }));
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      return type === 'webgl2' ? null : original.call(this, type, ...options);
    };
  });
  await fallback.goto(root);
  await fallback.waitForFunction(() => document.body.dataset.state === 'error');
  assert.match(await fallback.locator('#status').textContent(), /WebGL 2 is required/);
  assert.ok(await fallback.getByRole('link', { name: 'Reload the preview' }).isVisible());
  await fallback.close();

  assert.deepEqual(errors, []);
  assert.deepEqual(failedRequests, []);
  console.log('Passed orbit, pan, zoom, reset, keyboard, touch, WebGL fallback, DPR and idle redraw checks.');
  if (phaseB && review) execFileSync('python3', [fileURLToPath(new URL('../code-first-phase-05-3b/make-review.py', import.meta.url))]);
  if (comparison) console.log('Both source baselines matched to integrated camera poses.');
  if (comparison && review) {
    execFileSync('python3', ['-c', `
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import sys
out = Path(sys.argv[1])
pairs = [
    ('compare-landscape-tmp.png', 'compare-integrated-landscape-tmp.png', 'Frozen Rajasthan World', 'Integrated World  /  Same map camera'),
    ('compare-fort-tmp.png', '03-panorama.png', 'Standalone Junagarh Fort  /  05.2B.5', 'Integrated World  /  Same fort-relative camera'),
]
w, h, gap, label = 1280, 720, 12, 42
sheet = Image.new('RGB', (2*w+gap, 2*(h+label)+gap), '#282018')
draw = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype('DejaVuSans.ttf', 19)
except OSError:
    font = ImageFont.load_default()
for row, (source, target, before, after) in enumerate(pairs):
    for column, (file, title) in enumerate(((source, before), (target, after))):
        x, y = column*(w+gap), row*(h+label+gap)
        with Image.open(out / file) as capture:
            assert capture.size == (w, h)
            sheet.paste(capture, (x, y+label))
        draw.text((x+14, y+10), title, fill='#f6e7ce', font=font)
sheet.save(out / '08-matched-comparison.png')
for file in out.glob('compare-*-tmp.png'):
    file.unlink()
`, output], { stdio: 'inherit' });
  }
  if (review) {
    await writeFile(join(output, 'measurements.json'),
      JSON.stringify({ views: allViews, timings, resolutions, comparison: { widePair, fortPair }, ...(phaseB ? { scaleOptions } : {}), browser: browser.version() }, null, 2) + '\n');
  }
} finally {
  await browser.close();
}
