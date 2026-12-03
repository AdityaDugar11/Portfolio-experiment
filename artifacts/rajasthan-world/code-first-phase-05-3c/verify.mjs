import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const playwright = resolve(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || playwright);
const output = fileURLToPath(new URL('./review/', import.meta.url));
const historical = 'http://127.0.0.1:4075/';
const current = 'http://127.0.0.1:4076/';
const viewport = { width: 1280, height: 720 };
const screenshotStyle = '#panel { visibility: hidden !important; }';
const software = process.env.RAJASTHAN_SOFTWARE_GL === '1';
const wayland = Boolean(process.env.WAYLAND_DISPLAY);
const capture = process.env.PHASE053C_WRITE_REVIEW === '1';
const errors = [];
const results = { captures: {}, views: {}, timings: {}, regionalScales: {}, diagnostics: {} };
const available = Number((await readFile('/proc/meminfo', 'utf8')).match(/^MemAvailable:\s+(\d+)/m)[1]) / 1024;
assert.ok(available >= 5120);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: software || !wayland,
  args: software ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : wayland ? ['--ozone-platform=wayland'] : [],
  timeout: 12000,
});
results.chrome = browser.version();
const canvas = '#terrain';
const stats = (page) => page.locator(canvas).evaluate((element) =>
  ({ ...element.dataset, width: element.width, height: element.height }));
const numbers = (csv) => csv.split(',').map(Number);
const similar = (a, b, epsilon = .0001) => {
  assert.equal(a.length, b.length);
  a.forEach((n, i) => assert.ok(Math.abs(n - b[i]) < epsilon, `${n} != ${b[i]} at ${i}`));
};
const next = async (page, previous) => {
  await page.waitForFunction((frames) => +document.querySelector('#terrain').dataset.frames > +frames, previous);
  return stats(page);
};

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

async function open(page, url, state = 'ready') {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 32000 });
  assert.equal(await page.locator('body').getAttribute('data-state'), state, await page.locator('#status').textContent());
  return stats(page);
}

async function choose(page, view) {
  const previous = await stats(page);
  if (previous.view === view) return previous;
  await page.locator('#views').selectOption(view);
  const current = await next(page, previous.frames);
  assert.equal(current.view, view);
  return current;
}

async function save(page, name, controls = false) {
  if (!capture) return;
  await page.screenshot({ path: resolve(output, name + '.png'), style: controls ? undefined : screenshotStyle,
    scale: controls ? 'css' : 'device', timeout: 12000 });
  results.captures[name] = true;
}

function validate(s, local = false, mobile = false) {
  assert.ok(software || /NVIDIA.*5060/i.test(s.renderer), s.renderer);
  assert.equal(s.materialTier, '05-2b-5');
  assert.deepEqual([+s.bastions, +s.chhatris, +s.jharokhas, +s.fortTriangles, +s.fortTextures], [37, 20, 28, 154134, 21]);
  assert.equal(+s.roofTriangles, 282337);
  similar(numbers(s.siteOrigin), [-67.03571, 6.484719, -168.64825]);
  assert.ok(s.width <= 2560 && s.height <= 1440);
  if (s.revision === '05.3c') {
    assert.equal(s.heading, '+X');
    assert.equal(s.representation, local ? 'local' : 'regional');
    assert.equal(+s.activeScale, local ? 1 : +s.scale);
    similar(numbers(s.fortOrigin), local ? [0, 0, 0] : numbers(s.siteOrigin));
  }
  if (local) {
    assert.ok(+s.calls <= 40 && +s.triangles <= 380000 && +s.textures <= 36, JSON.stringify(s));
    assert.ok(+s.localContactError <= .0001);
    assert.ok(+s.treeHeightMinM >= 2.6 && +s.treeHeightMaxM <= 7.1);
    assert.equal(s.vegetationExclusions, 'pass');
  } else {
    assert.ok(+s.calls <= 56 && +s.triangles <= (mobile ? 694224 : 654224) && +s.textures <= 32, JSON.stringify(s));
  }
}

async function stationary(page) {
  const first = await stats(page);
  await page.waitForTimeout(350);
  assert.equal((await stats(page)).frames, first.frames);
  return 0;
}

async function sweep(page) {
  await page.locator(canvas).focus();
  await page.locator(canvas).evaluate((element) => {
    element.addEventListener('pointerdown', (event) => { element.dataset.testPointer = event.pointerId; }, { once: true });
  });
  await page.mouse.move(650, 385);
  await page.mouse.down();
  try {
    return await page.locator(canvas).evaluate((element) => new Promise((resolve) => {
      const cpu = [], gpu = [], intervals = [];
      let start, lastDraw, frames = +element.dataset.frames, samples = +(element.dataset.gpuSamples || 0);
      const percentile = (values, q) => values.length ? values.toSorted((a, b) => a - b)[Math.floor((values.length - 1) * q)] : null;
      function frame(now) {
        start ??= now;
        const elapsed = now - start;
        if (+element.dataset.frames !== frames) {
          cpu.push(+element.dataset.submitMs);
          frames = +element.dataset.frames;
          if (lastDraw !== undefined) intervals.push(now - lastDraw);
          lastDraw = now;
        }
        if (+element.dataset.gpuSamples > samples) {
          gpu.push(+element.dataset.gpuFrameMs);
          samples = +element.dataset.gpuSamples;
        }
        if (elapsed >= 2000) {
          resolve({ frames: cpu.length, interactiveFps: +(cpu.length * 1000 / elapsed).toFixed(1),
            cpuMedian: percentile(cpu, .5), cpuP95: percentile(cpu, .95), gpuSamples: gpu.length,
            gpuMedian: percentile(gpu, .5), gpuP95: percentile(gpu, .95), frameIntervalP95: percentile(intervals, .95) });
          return;
        }
        element.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, buttons: 1, pointerType: 'mouse',
          pointerId: +element.dataset.testPointer, clientX: 650 + Math.sin(elapsed / 510) * 37,
          clientY: 385 + Math.sin(elapsed / 660) * 11 }));
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }));
  } finally {
    await page.mouse.up();
  }
}

async function profile(page, name) {
  const initial = await stats(page);
  const timing = await sweep(page);
  assert.ok(timing.frames > 20, JSON.stringify(timing));
  if (initial.gpuTimer === 'available') assert.ok(timing.gpuSamples > 0);
  results.timings[name] = { ...timing, width: initial.width, height: initial.height,
    calls: +initial.calls, triangles: +initial.triangles, residentTextures: +initial.textures };
  const last = await stats(page);
  await page.keyboard.press('Home');
  similar(numbers((await next(page, last.frames)).camera), numbers(initial.camera));
}

try {
  await mkdir(output, { recursive: true });
  const desktop = await watched({ viewport, deviceScaleFactor: 1.5 });
  let state = await open(desktop, historical);
  validate(state);
  assert.equal(state.revision, '05.3b');
  assert.equal(+state.scale, 3.5);
  results.views.historicalWide = state;
  await save(desktop, '01-historical-overview');
  await profile(desktop, 'historicalWide');
  const matches = ['panorama', 'approach', 'entrance', 'foundation', 'joint', 'courtyard', 'side'];
  for (const name of matches) {
    results.views['historical-' + name] = await choose(desktop, name);
    if (name === 'panorama' || name === 'entrance') await profile(desktop, 'historical-' + name);
    await save(desktop, 'match-b-' + name);
  }
  state = await open(desktop, historical + '?revision=05.3a');
  assert.equal(state.revision, '05.3a');
  assert.equal(+state.scale, 1);

  const mapCamera = results.views.historicalWide.camera;
  for (const [label, scale] of [['02', 2.5], ['03', 3], ['04', 3.5]]) {
    state = await open(desktop, current + '?scale=' + scale);
    validate(state);
    assert.equal(+state.scale, scale);
    assert.equal(state.camera, mapCamera);
    assert.deepEqual([state.width, state.height], [1920, 1080]);
    results.regionalScales[scale] = state;
    await save(desktop, label + '-overview-' + scale);
  }
  for (const scale of ['1', '4']) {
    await desktop.locator('#scale').selectOption(scale);
    await desktop.waitForURL(new RegExp('scale=' + scale + '&'));
    await desktop.waitForFunction((scale) =>
      document.body.dataset.state === 'ready' && document.querySelector('#terrain').dataset.scale === scale, scale);
    state = await stats(desktop);
    validate(state);
    assert.equal(state.camera, mapCamera);
  }

  state = await open(desktop, current + '?scale=3.5&matched=1');
  await profile(desktop, 'matchedWide');
  for (const name of matches) {
    const local = await choose(desktop, name);
    validate(local, true);
    const base = results.views['historical-' + name];
    const anchor = numbers(base.siteOrigin);
    similar(numbers(local.camera), numbers(base.camera).map((p, i) => (p - anchor[i % 3]) / 3.5));
    results.views['matched-' + name] = local;
    if (name === 'panorama' || name === 'entrance') await profile(desktop, 'matched-' + name);
    await save(desktop, 'match-c-' + name);
  }
  state = await open(desktop, current + '?scale=3.5&matched=1&view=joint&shadow=off');
  results.diagnostics.jointShadowDisabled = state;
  await save(desktop, 'diagnostic-joint-shadow-off');
  state = await open(desktop, current + '?scale=3.5&matched=1&view=joint&shadow=historical');
  results.diagnostics.jointHistoricalFilter = state;
  await save(desktop, 'diagnostic-joint-historical-filter');

  state = await open(desktop, current + '?view=placement');
  assert.equal(+state.scale, 2.5);
  results.coldLocalFirstRenderMs = +state.firstRenderMs;
  const views = [['05', 'placement'], ['06', 'panorama'], ['07', 'approach'], ['08', 'entrance'],
    ['09', 'foundation'], ['10', 'joint'], ['11', 'rear'], ['12', 'courtyard'], ['13', 'side'],
    ['14', 'road'], ['15', 'vegetation']];
  for (const [label, name] of views) {
    state = await choose(desktop, name);
    validate(state, true);
    results.views[name] = state;
    await save(desktop, label + '-local-' + name);
  }

  const local = await choose(desktop, 'approach');
  results.stationaryLocal = await stationary(desktop);
  assert.equal(await desktop.locator('#scale').isVisible(), false);
  await desktop.locator(canvas).focus();
  await desktop.mouse.move(650, 390);
  await desktop.mouse.down();
  await desktop.mouse.move(733, 414, { steps: 6 });
  await desktop.mouse.up();
  let moved = await next(desktop, local.frames);
  assert.notEqual(moved.camera, local.camera);
  const orbitRange = (entry) => {
    const [x, y, z, tx, ty, tz] = numbers(entry.camera);
    return Math.hypot(x - tx, y - ty, z - tz);
  };
  for (const [delta, expectCloser] of [[-35, true], [-210, true], [245, false]]) {
    const before = moved;
    await desktop.mouse.wheel(0, delta);
    moved = await next(desktop, before.frames);
    assert.equal(orbitRange(moved) < orbitRange(before), expectCloser);
  }
  await desktop.mouse.down({ button: 'right' });
  await desktop.mouse.move(760, 443, { steps: 4 });
  await desktop.mouse.up({ button: 'right' });
  let panned = await next(desktop, moved.frames);
  assert.notEqual(numbers(panned.camera).slice(3).join(), numbers(moved.camera).slice(3).join());
  await desktop.keyboard.press('ArrowRight');
  moved = await next(desktop, panned.frames);
  assert.notEqual(moved.camera, panned.camera);
  await desktop.keyboard.press('Home');
  similar(numbers((await next(desktop, moved.frames)).camera), numbers(local.camera));
  await desktop.keyboard.press('1');
  state = await next(desktop, local.frames);
  await desktop.waitForFunction(() => document.querySelector('#terrain').dataset.representation === 'regional');
  state = await stats(desktop);
  validate(state);
  results.stationaryRegional = await stationary(desktop);
  assert.equal(await desktop.locator('#scale').isVisible(), true);
  const residency = [];
  for (let i = 0; i < 4; i++) {
    const a = await choose(desktop, 'panorama');
    const b = await choose(desktop, 'wide');
    validate(a, true);
    validate(b);
    residency.push([+a.textures, +b.textures, +a.geometries, +b.geometries]);
  }
  assert.deepEqual(residency[3], residency[1]);
  results.modeSwitchResidency = residency;

  await desktop.setViewportSize({ width: 1920, height: 1080 });
  await desktop.waitForFunction(() => document.querySelector('#terrain').width === 2560);
  state = await stats(desktop);
  assert.deepEqual([state.width, state.height], [2560, 1440]);
  await desktop.setViewportSize(viewport);
  await desktop.waitForFunction(() => document.querySelector('#terrain').width === 1920);
  results.resized = [state.width, state.height];
  await desktop.close();

  const mobile = await watched({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    deviceScaleFactor: 3, reducedMotion: 'reduce' });
  state = await open(mobile, current);
  validate(state, false, true);
  results.views.mobileOverview = state;
  await save(mobile, '16-mobile-overview', true);
  const approach = await choose(mobile, 'approach');
  validate(approach, true, true);
  results.views.mobileApproach = approach;
  await save(mobile, '17a-mobile-approach', true);
  const cdp = await mobile.context().newCDPSession(mobile);
  async function touch(start, end) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: start });
    if (end) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: end });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await touch([{ x: 190, y: 510 }], [{ x: 227, y: 536 }]);
  const afterOrbit = await next(mobile, approach.frames);
  assert.notEqual(afterOrbit.camera, approach.camera);
  await touch([{ x: 125, y: 530 }, { x: 240, y: 530 }], [{ x: 106, y: 553 }, { x: 270, y: 554 }]);
  moved = await next(mobile, afterOrbit.frames);
  assert.ok(orbitRange(moved) < orbitRange(afterOrbit));
  const button = await mobile.locator('#reset').boundingBox();
  await touch([{ x: button.x + button.width / 2, y: button.y + button.height / 2 }]);
  similar(numbers((await next(mobile, moved.frames)).camera), numbers(approach.camera));
  results.views.mobileEntrance = await choose(mobile, 'entrance');
  await save(mobile, '17b-mobile-entrance', true);

  const contextLoss = await mobile.locator(canvas).evaluate((element) => {
    const extension = element.getContext('webgl2').getExtension('WEBGL_lose_context');
    if (extension) extension.loseContext();
    return Boolean(extension);
  });
  assert.ok(contextLoss);
  await mobile.waitForFunction(() => document.querySelector('#terrain').dataset.released === 'true');
  assert.match(await mobile.locator('#status').textContent(), /context was lost/);
  state = await open(mobile, current);
  assert.equal(state.revision, '05.3c');
  const release = await mobile.locator(canvas).evaluate((element) => {
    window.dispatchEvent(new PageTransitionEvent('pagehide'));
    return [element.dataset.released, element.getContext('webgl2').isContextLost()];
  });
  assert.deepEqual(release, ['true', true]);
  await mobile.close();

  const fallback = await watched({ viewport });
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...options);
    };
  });
  await open(fallback, current, 'error');
  assert.match(await fallback.locator('#status').textContent(), /WebGL 2 is required/);
  assert.ok(await fallback.getByRole('link', { name: 'Reload the preview' }).isVisible());
  await fallback.close();
  assert.deepEqual(errors, []);
  results.browserErrors = errors;
  console.log(JSON.stringify({ chrome: results.chrome, timings: results.timings, residency, errors }, null, 2));
  if (capture) await writeFile(resolve(output, 'measurements.json'), JSON.stringify(results, null, 2) + '\n');
} finally {
  await browser.close();
}
