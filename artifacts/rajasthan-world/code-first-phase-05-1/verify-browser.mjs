import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const bundled = join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || bundled);
const preview = process.env.PREVIEW_URL || 'http://127.0.0.1:4073/';
const review = fileURLToPath(new URL('./review/', import.meta.url));
const executablePath = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const viewport = { width: 1440, height: 960 };
const afterPaint = (page) => page.evaluate(() =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
);
const screenshots = [
  ['Overview', 'overview', '01-overview.png'],
  ['Thar Desert', 'desert', '02-thar-desert.png'],
  ['Aravallis', 'aravalli', '03-aravallis.png'],
  ['Water & edge', 'water', '04-water-and-edge.png'],
];
await mkdir(review, { recursive: true });

const browser = await chromium.launch({
  executablePath, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const errors = [];
let frame;
function watch(page) {
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
    if (/\/review\/|\/reference\//.test(response.url())) errors.push('Unexpected review image request ' + response.url());
  });
}

async function rendered(page) {
  await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 34000 });
  assert.equal(await page.locator('body').getAttribute('data-state'), 'ready', await page.locator('#status').textContent());
  const stats = await page.locator('canvas').evaluate((canvas) => ({ ...canvas.dataset }));
  assert.match(stats.webgl, /WebGL 2\.0/);
  assert.ok(Number(stats.triangles) >= 500000, 'Expected terrain, cutaway, and vegetation submissions');
  assert.ok(Number(stats.textures) >= 16, 'Required textures were uploaded to WebGL');
  return stats;
}

try {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  watch(page);
  await page.goto(preview);
  frame = await rendered(page);
  const canvas = page.locator('#terrain');
  const assets = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => new URL(entry.name).pathname));
  for (const name of [
    '/sand/Diffuse.jpg', '/sand/nor_gl.jpg', '/sand/Rough.jpg', '/landscape/gravel-Diffuse.jpg',
    '/landscape/gravel-nor_gl.jpg', '/landscape/gravel-Rough.jpg', '/stone/Diffuse.jpg', '/stone/nor_gl.jpg',
    '/stone/Rough.jpg', '/stone/AO.jpg', '/stone/Displacement.jpg', '/landscape/sky.hdr',
    '/data/terrain.bin', '/data/terrain-atlas.webp', '/data/measured-detail.webp', '/data/contact-water.webp',
  ]) assert.ok(assets.some((path) => path.endsWith(name)), 'Missing actual resource request ' + name);

  let previous;
  for (const [label, view, filename] of screenshots) {
    const button = page.getByRole('button', { name: label, exact: true });
    await button.click();
    await afterPaint(page);
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(new URL(page.url()).searchParams.get('view'), view);
    const png = await canvas.screenshot({
      path: join(review, filename), style: 'nav { visibility: hidden !important; }',
    });
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [viewport.width, viewport.height]);
    assert.ok(png.length > 150000, 'The canvas contains detail beyond the background');
    if (previous) assert.notDeepEqual(png, previous);
    previous = png;
    console.log('Captured ' + filename);
  }
  await page.reload();
  await rendered(page);
  assert.equal(await page.getByRole('button', { name: 'Water & edge' }).getAttribute('aria-pressed'), 'true');
  await page.setViewportSize({ width: 864, height: 576 });
  const capture = () => canvas.screenshot({ style: 'nav { visibility: hidden !important; }' });
  const initial = await capture();
  await page.mouse.move(430, 232);
  for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -33);
  assert.notDeepEqual(await capture(), initial, 'Slow zoom changes the scene');
  await page.mouse.wheel(0, -390);
  const zoomed = await capture();
  assert.notDeepEqual(zoomed, initial);
  await page.mouse.wheel(0, 489);
  assert.notDeepEqual(await capture(), zoomed, 'Reverse zoom changes distance');
  await page.getByRole('button', { name: 'Water & edge' }).click();
  assert.deepEqual(await capture(), initial, 'The preset resets the camera exactly');
  await page.mouse.move(430, 232);
  await page.mouse.down();
  await page.mouse.move(521, 257, { steps: 6 });
  await page.mouse.up();
  const orbited = await capture();
  assert.notDeepEqual(orbited, initial, 'Left drag orbits');
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(581, 218, { steps: 5 });
  await page.mouse.up({ button: 'right' });
  assert.notDeepEqual(await capture(), orbited, 'Right drag pans');

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    reducedMotion: 'reduce', deviceScaleFactor: 1,
  });
  watch(mobile);
  await mobile.goto(preview);
  await rendered(mobile);
  assert.deepEqual(await mobile.locator('canvas').evaluate((el) => [el.width, el.height]), [390, 844]);
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 390);
  const before = await mobile.locator('canvas').screenshot();
  const cdp = await mobile.context().newCDPSession(mobile);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 192, y: 423 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 237, y: 400 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.notDeepEqual(await mobile.locator('canvas').screenshot(), before, 'Touch can orbit');
  await mobile.getByRole('button', { name: 'Overview' }).tap();
  await afterPaint(mobile);
  assert.deepEqual(await mobile.locator('canvas').screenshot({ path: join(review, '06-mobile-verification.png') }),
    before, 'The mobile overview returns to the complete-state framing');

  const file = await browser.newPage();
  watch(file);
  await file.goto(new URL('./index.html', import.meta.url).href);
  assert.equal(await file.locator('body').getAttribute('data-state'), 'file');
  assert.match(await file.locator('#recovery').innerText(), /npm exec -- vite/);
  assert.ok(await file.getByRole('link', { name: 'HTTP preview' }).isVisible());
  await file.getByRole('link', { name: 'HTTP preview' }).click();
  await rendered(file);
  assert.deepEqual(errors, []);
  console.log('Passed WebGL 2, sixteen asset requests, camera presets, refresh, slow/fast/reverse zoom, orbit, pan, mobile touch and direct-file recovery.');

  const missingAsset = await browser.newPage();
  await missingAsset.route('**/terrain.bin', (route) => route.fulfill({ status: 503, body: 'Verification failure' }));
  await missingAsset.goto(preview);
  await missingAsset.locator('body[data-state="error"]').waitFor({ state: 'attached' });
  assert.match(await missingAsset.locator('#status').innerText(), /Terrain data returned HTTP 503/);
  assert.ok(await missingAsset.locator('#recovery').isVisible());

  const stalled = await browser.newPage();
  await stalled.addInitScript(() => {
    const schedule = window.setTimeout.bind(window);
    window.setTimeout = (callback, ms, ...args) => schedule(callback, ms === 26000 ? 2200 : ms, ...args);
  });
  let unblock;
  const wait = new Promise((resolve) => { unblock = resolve; });
  await stalled.route('**/terrain.bin', async (route) => {
    await wait;
    await route.abort().catch(() => {});
  });
  await stalled.goto(preview, { waitUntil: 'domcontentloaded' });
  assert.ok(await stalled.locator('#status').isVisible());
  await stalled.locator('body[data-state="error"]').waitFor({ state: 'attached' });
  unblock();
  assert.match(await stalled.locator('#status').innerText(), /initialization took too long/);
  assert.ok(await stalled.locator('#recovery').isVisible());
  console.log('HTTP 503 and a stalled asset both gave visible recovery instructions.');
} finally {
  await browser.close();
}

const disabled = await chromium.launch({ executablePath, args: ['--disable-webgl'] });
try {
  const page = await disabled.newPage();
  await page.goto(preview);
  await page.locator('body[data-state="error"]').waitFor({ state: 'attached' });
  assert.match(await page.locator('#status').innerText(), /WebGL 2/);
  assert.ok(await page.locator('#recovery').isVisible());
  assert.equal(await page.locator('canvas').isHidden(), true);
  console.log('WebGL-disabled browser showed an actionable error. ' + JSON.stringify(frame));
} finally {
  await disabled.close();
}
