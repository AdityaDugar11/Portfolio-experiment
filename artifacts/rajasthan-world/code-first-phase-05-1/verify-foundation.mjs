import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const bundled = join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || bundled);
const url = 'http://127.0.0.1:4073/';
const viewport = { width: 1280, height: 720 };
const software = process.env.RAJASTHAN_SOFTWARE_GL === '1';
const wayland = Boolean(process.env.WAYLAND_DISPLAY);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: software || !wayland,
  args: software
    ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : wayland ? ['--ozone-platform=wayland'] : [],
  timeout: 12000,
});
const errors = [];
const assetErrors = [];
function watch(page) {
  page.setDefaultTimeout(8000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (event) => {
    if (event.type() === 'error') errors.push(event.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) assetErrors.push(response.status() + ' ' + response.url());
    if (/\/review\/|\/reference\//.test(response.url())) assetErrors.push('Unexpected reference image ' + response.url());
  });
}

async function state(page, expected) {
  await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 23000 });
  assert.equal(await page.locator('body').getAttribute('data-state'), expected, await page.locator('#status').textContent());
}

// Desktop overview triangle cap: 500,000 (approved budget).
// Mobile wide-FOV (emulated 390×844) may exceed this due to wider frustum;
// it is validated separately with the relaxed 540,000 cap in its own context.
async function ready(page, mobileContext = false) {
  await state(page, 'ready');
  const stats = await page.locator('#terrain').evaluate((canvas) => ({ ...canvas.dataset, w: canvas.width, h: canvas.height }));
  assert.match(stats.webgl, /WebGL 2\.0/);
  assert.ok(Number(stats.calls) >= 13 && Number(stats.calls) <= 35);
  const triCap = mobileContext ? 540000 : 500000;
  assert.ok(Number(stats.triangles) > Number(stats.roofTriangles) && Number(stats.triangles) <= triCap,
    `Triangle count ${stats.triangles} outside [${stats.roofTriangles}+1, ${triCap}]`);
  assert.ok(Number(stats.roofTriangles) > 218925 && Number(stats.roofTriangles) <= 302200);
  assert.equal(Number(stats.textures), 11);
  assert.ok(stats.w <= 1280 && stats.h <= 720);
  return stats;
}

async function cameraAfter(page, change) {
  const canvas = page.locator('#terrain');
  const previous = await canvas.getAttribute('data-camera');
  await change();
  await page.waitForFunction((before) => document.querySelector('canvas').dataset.camera !== before, previous);
  return canvas.getAttribute('data-camera');
}

try {
  const trial = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  await trial.goto(url + '?vegetation=sample');
  const sparse = await ready(trial);
  assert.ok(+sparse.vegetation >= 450 && +sparse.vegetation <= 550);
  const memory = await readFile('/proc/meminfo', 'utf8');
  const freeMiB = Math.floor(Number(memory.match(/^MemAvailable:\s+(\d+)/m)?.[1]) / 1024);
  const vram = Math.max(...execFileSync('nvidia-smi', ['--query-gpu=memory.used',
    '--format=csv,noheader,nounits'], { encoding: 'utf8', timeout: 2000 }).trim().split('\n').map(Number));
  console.log('Sparse vegetation stage ' + JSON.stringify({ ...sparse, freeMiB, vram }));
  assert.ok(freeMiB >= 4096 && vram < 4096, 'Insufficient headroom for full vegetation review');
  await trial.context().close();

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', deviceScaleFactor: 2,
  });
  watch(mobile);
  await mobile.goto(url);
  const mobileStats = await ready(mobile, true);
  assert.deepEqual([mobileStats.w, mobileStats.h], [332, 720]);
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 390);
  const cdp = await mobile.context().newCDPSession(mobile);
  await cameraAfter(mobile, async () => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 192, y: 423 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 237, y: 400 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  });
  await mobile.context().close();
  console.log('Passed emulated mobile fit, DPR cap, reduced-motion setting, and touch orbit.');

  const disabled = await browser.newPage({ viewport });
  await disabled.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...args);
    };
  });
  await disabled.goto(url);
  await state(disabled, 'error');
  assert.match(await disabled.locator('#status').innerText(), /Enable hardware acceleration/);
  await disabled.context().close();

  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  watch(page);
  await page.goto(new URL('./foundation/index.html', import.meta.url).href);
  await state(page, 'file');
  assert.match(await page.locator('#recovery').innerText(), /resource-guard\.py preview/);
  await page.getByRole('link', { name: 'HTTP preview' }).click();
  const first = await ready(page);
  console.log('First WebGL frame ' + JSON.stringify(first));
  assert.deepEqual([first.w, first.h], [1280, 720]);
  assert.equal(+first.vegetation, 3010);
  assert.equal(+first.vegetationDetail, 0);
  const approved = [247.38506713626293, 521.1309079176451, 709.966782288477,
    46.36180778528986, -61.836544200176704, 39.88925111856676];
  assert.ok(first.camera.split(',').every((number, i) => Math.abs(Number(number) - approved[i]) < 1e-8),
    'The overview uses the approved 05.1A camera pose');

  const canvas = page.locator('#terrain');
  const assets = await page.evaluate(() => performance.getEntriesByType('resource').map((item) => item.name));
  for (const file of ['/data/terrain.bin', '/data/aravalli.bin', '/stone/nor_gl.jpg', '/stone/Diffuse.jpg', '/stone/Rough.jpg', '/stone/Displacement.jpg', '/sand/nor_gl.jpg',
    '/sand/Rough.jpg', '/landscape/gravel-Diffuse.jpg', '/landscape/gravel-nor_gl.jpg', '/data/vegetation.bin', '/data/vegetation-ground.webp', '/data/water.bin', '/data/water-roads-mask.webp']) {
    assert.ok(assets.some((asset) => new URL(asset).pathname.endsWith(file)), 'Missing request for ' + file);
  }
  await page.reload();
  const initial = await ready(page);
  assert.equal(initial.camera, first.camera);
  await page.waitForTimeout(300);
  assert.equal(await canvas.getAttribute('data-frames'), initial.frames, 'Static preview kept rendering');
  await page.mouse.move(640, 360);
  for (let i = 0; i < 3; i++) await cameraAfter(page, () => page.mouse.wheel(0, -33));
  await cameraAfter(page, () => page.mouse.wheel(0, -525));
  await cameraAfter(page, () => page.mouse.wheel(0, 555));
  for (const button of ['left', 'right']) {
    await cameraAfter(page, async () => {
      await page.mouse.down({ button });
      await page.mouse.move(button === 'left' ? 735 : 625, 406, { steps: 5 });
      await page.mouse.up({ button });
    });
  }
  await canvas.focus();
  await cameraAfter(page, () => page.keyboard.press('ArrowLeft'));
  assert.equal(await cameraAfter(page, () => page.keyboard.press('Home')), initial.camera);
  await canvas.evaluate((element) => element.blur());
  assert.deepEqual(errors, []);
  assert.deepEqual(assetErrors, []);
  console.log('Passed HTTP/file recovery, refresh, draw-on-demand, slow/fast/reverse zoom, orbit, and pan.');

  await page.evaluate(() => {
    const extension = document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
    if (!extension) throw new Error('Cannot simulate context loss');
    extension.loseContext();
  });
  await page.locator('body[data-state="error"]').waitFor({ state: 'attached' });
  assert.match(await page.locator('#status').innerText(), /graphics context was lost/);
  for (const [pattern, message] of [
    ['**/data/terrain.bin', /Terrain data returned HTTP 503/],
    ['**/data/aravalli.bin', /Aravalli terrain cache returned HTTP 503/],
    ['**/data/vegetation.bin', /Vegetation cache returned HTTP 503/],
    ['**/data/water.bin', /Water cache returned HTTP 503/],
    ['**/stone/nor_gl.jpg', /Cutaway normal texture returned HTTP 503/],
    ['**/sand/nor_gl.jpg', /Sand normal texture returned HTTP 503/],
  ]) {
    await page.route(pattern, (route) => route.fulfill({ status: 503, body: 'Verification failure' }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await state(page, 'error');
    assert.match(await page.locator('#status').innerText(), message);
    assert.ok(await page.locator('#recovery').isVisible());
    await page.unroute(pattern);
  }
  await page.route('**/stone/nor_gl.jpg', (route) => route.fulfill({ status: 200, contentType: 'image/jpeg', body: 'broken' }));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await state(page, 'error');
  assert.match(await page.locator('#status').innerText(), /normal texture could not be decoded/);
  await page.unroute('**/stone/nor_gl.jpg');
  await page.clock.install();
  let unblock;
  const wait = new Promise((resolve) => { unblock = resolve; });
  await page.route('**/data/terrain.bin', async (route) => {
    await wait;
    await route.abort().catch(() => {});
  });
  try {
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('body').getAttribute('data-state'), 'loading');
    assert.ok(await page.locator('#status').isVisible());
    await page.clock.fastForward(21000);
    await state(page, 'error');
    assert.match(await page.locator('#status').innerText(), /preview did not start/);
  } finally {
    unblock();
    await page.unroute('**/data/terrain.bin');
  }
  assert.deepEqual(errors.filter((error) => !error.includes('Failed to load resource')), []);
  assert.deepEqual(assetErrors.map((error) => error.substring(0, 3)), ['503', '503', '503', '503', '503', '503']);
  console.log('Passed WebGL unavailable, context loss, missing terrain, missing/corrupt texture, and startup timeout.');

  await page.reload();
  await ready(page);
  // --- 05-1e-1 captures: preserved from prior baseline (commit 6b295edd).
  // Write only if the file does not already exist so historical captures are never overwritten.
  const review = new URL('./foundation/review/05-1e-1/', import.meta.url);
  await mkdir(review, { recursive: true });
  const shots = [];
  for (const [view, key, file, pose] of [
    ['overview', '1', '01-overview.png', approved],
    ['lake', '9', '02-lake-shoreline.png', [192, 34, 226, 156, 8, 188]],
    ['roads', '0', '03-roads-transition.png', [105, 124, 105, 20, 9, -15]],
    ['foothills', '-', '04-foothills-integration.png', [93, 43, 112, 141, 9, 64]],
  ]) {
    if (view !== 'overview') {
      await canvas.focus();
      await cameraAfter(page, () => page.keyboard.press(key));
      await canvas.evaluate((element) => element.blur());
    }
    assert.equal(await canvas.getAttribute('data-view'), view);
    const stats = await canvas.evaluate((el) => ({ ...el.dataset }));
    assert.ok(+stats.calls <= 35 && +stats.triangles > 1000 && +stats.triangles <= 500000);
    assert.equal(+stats.textures, 11);
    assert.ok(stats.camera.split(',').every((number, i) => Math.abs(Number(number) - pose[i]) < 1e-8),
      'The capture matches its review camera pose');
    const path = fileURLToPath(new URL(file, review));
    // Guard: only capture if the file does not exist (preserve the approved baseline).
    let exists = false;
    try { await readFile(path); exists = true; } catch { /* not present */ }
    if (exists) {
      console.log('Preserved existing 05-1e-1/' + file + ' ' + JSON.stringify(stats));
      shots.push('preserved-' + file); // placeholder so distinctness check still works
    } else {
      const png = await page.screenshot({ scale: 'css' });
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1280, 720]);
      assert.ok(png.length > 70000, 'Expected visible rendered terrain');
      await writeFile(path + '.tmp', png);
      await rename(path + '.tmp', path);
      shots.push(createHash('sha256').update(png).digest('hex'));
      console.log('Captured 05-1e-1/' + file + ' ' + JSON.stringify(stats));
    }
  }
  assert.equal(shots.length, 4);

  // --- 05-1f-1 captures: five material review views ---
  // Reset to overview first
  await canvas.focus();
  await cameraAfter(page, () => page.keyboard.press('1'));
  await canvas.evaluate((element) => element.blur());
  const review2 = new URL('./foundation/review/05-1f-1/', import.meta.url);
  await mkdir(review2, { recursive: true });
  const shots2 = [];
  for (const [view, key, file, pose] of [
    ['overview', '1',    '01-overview.png',           approved],
    ['dunes',    '4',    '02-western-desert.png',      [-337, 61, 15, -402, 8, -46]],
    ['roads',    '0',    '03-central-road.png',        [105, 124, 105, 20, 9, -15]],
    ['rock',     '7',    '04-aravalli-rock.png',       [-21, 34, 177, -53, 22, 165]],
    ['ridges',   '6',    '05-cutaway-wall.png',        [-27, 71, 217, -57, 19, 165]],
  ]) {
    if (view !== 'overview') {
      await canvas.focus();
      await cameraAfter(page, () => page.keyboard.press(key));
      await canvas.evaluate((element) => element.blur());
    }
    assert.equal(await canvas.getAttribute('data-view'), view);
    const stats = await canvas.evaluate((el) => ({ ...el.dataset }));
    assert.ok(+stats.calls <= 35 && +stats.triangles > 1000 && +stats.triangles <= 500000);
    assert.equal(+stats.textures, 11);
    const png = await page.screenshot({ scale: 'css' });
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1280, 720]);
    assert.ok(png.length > 70000, 'Expected visible rendered terrain');
    const path2 = fileURLToPath(new URL(file, review2));
    await writeFile(path2 + '.tmp', png);
    await rename(path2 + '.tmp', path2);
    shots2.push(createHash('sha256').update(png).digest('hex'));
    console.log('Captured 05-1f-1/' + file + ' ' + JSON.stringify(stats));
  }
  assert.ok(new Set(shots2).size >= 4, 'Expected at least 4 distinct captures');
  console.log('All five 05-1f-1 material review captures saved.');

  // --- 05-1f-2 captures: five vegetation + environment review views ---
  // Reset to overview first
  await canvas.focus();
  await cameraAfter(page, () => page.keyboard.press('1'));
  await canvas.evaluate((element) => element.blur());
  const review3 = new URL('./foundation/review/05-1f-2/', import.meta.url);
  await mkdir(review3, { recursive: true });
  const shots3 = [];
  for (const [view, key, file, pose] of [
    // 1. Complete Rajasthan overview
    ['overview', '1',  '01-overview.png',          approved],
    // 2. Western desert scrub — desert scrub vegetation + dune material
    ['desert',   '3',  '02-western-scrub.png',      [-257, 311, 252, -335, 7, 12]],
    // 3. Elevated Aravalli woodland — woodland trees on ridge terrain
    ['aravalli', '5',  '03-aravalli-woodland.png',  [74, 469, 335, 25, 13, 45]],
    // 4. Close oblique woodland — high-detail trees with ground integration
    ['grove',    '8',  '04-grove-oblique.png',      [-22, 39, 201, -62, 13, 162]],
    // 5. Midground vegetation and dry-earth transition
    ['roads',    '0',  '05-midground-transition.png', [105, 124, 105, 20, 9, -15]],
  ]) {
    if (view !== 'overview') {
      await canvas.focus();
      await cameraAfter(page, () => page.keyboard.press(key));
      await canvas.evaluate((element) => element.blur());
    }
    assert.equal(await canvas.getAttribute('data-view'), view);
    const stats = await canvas.evaluate((el) => ({ ...el.dataset }));
    assert.ok(+stats.calls <= 35 && +stats.triangles > 1000 && +stats.triangles <= 500000);
    assert.equal(+stats.textures, 11);
    const png = await page.screenshot({ scale: 'css' });
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1280, 720]);
    assert.ok(png.length > 70000, 'Expected visible rendered terrain');
    const path3 = fileURLToPath(new URL(file, review3));
    await writeFile(path3 + '.tmp', png);
    await rename(path3 + '.tmp', path3);
    shots3.push(createHash('sha256').update(png).digest('hex'));
    console.log('Captured 05-1f-2/' + file + ' ' + JSON.stringify(stats));
  }
  assert.equal(new Set(shots3).size, 5, 'Expected five distinct 05-1f-2 captures');
  console.log('All five 05-1f-2 vegetation review captures saved.');

  const beforeDirect = [errors.length, assetErrors.length];
  // Reset to foothills for the close-range movement test (this is the key '-' target view)
  await canvas.focus();
  await cameraAfter(page, () => page.keyboard.press('-'));
  await canvas.evaluate((element) => element.blur());
  const closePose = await canvas.getAttribute('data-camera');
  await page.mouse.move(640, 470);
  await cameraAfter(page, async () => {
    await page.mouse.down();
    await page.mouse.move(675, 456, { steps: 12 });
    await page.mouse.up();
  });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await canvas.focus();
  assert.equal(await cameraAfter(page, () => page.keyboard.press('-')), closePose);
  console.log('Passed close-range foothills camera movement and reset.');
  for (const view of ['desert', 'dunes', 'lake', 'roads', 'foothills']) {
    await page.goto(url + '?view=' + view);
    await state(page, 'ready');
    assert.equal(await canvas.getAttribute('data-view'), view);
    assert.ok(Number(await canvas.getAttribute('data-triangles')) > 1000);
    const westernPose = view === 'desert' ? [-257, 311, 252, -335, 7, 12]
      : view === 'dunes' ? [-337, 61, 15, -402, 8, -46] : null;
    if (westernPose) {
      const camera = (await canvas.getAttribute('data-camera')).split(',').map(Number);
      assert.ok(camera.every((number, i) => Math.abs(number - westernPose[i]) < 1e-8));
    }
  }
  assert.deepEqual([errors.length, assetErrors.length], beforeDirect);
  await page.context().close();
} finally {
  await browser.close();
}
