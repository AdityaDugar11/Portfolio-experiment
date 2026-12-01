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

const url = 'http://127.0.0.1:4074/?variant=realism&materials=05-2b-2';
const writeScreenshots = process.env.JUNAGARH_WRITE_SCREENSHOTS === '1';
const viewport = { width: 1280, height: 720 };
const software = process.env.RAJASTHAN_SOFTWARE_GL === '1';
const wayland = Boolean(process.env.WAYLAND_DISPLAY);

// 1. Check host memory headroom before launching Chrome
const meminfo = await readFile('/proc/meminfo', 'utf8');
const availMiB = Math.floor(Number(meminfo.match(/^MemAvailable:\s+(\d+)/m)?.[1]) / 1024);
const vramMiB = Math.max(
  ...execFileSync('nvidia-smi', ['--query-gpu=memory.used', '--format=csv,noheader,nounits'], {
    encoding: 'utf8',
    timeout: 2000,
  }).trim().split('\n').map(Number),
);
console.log(`Preflight headroom: MemAvailable=${availMiB} MiB, VRAM=${vramMiB} MiB`);
assert.ok(availMiB >= 5120, `Available RAM ${availMiB} MiB is below 5 GiB checkpoint limit`);
assert.ok(vramMiB < 4096, `VRAM ${vramMiB} MiB exceeds startup threshold`);

// 2. Verify frozen Phase 05.1F.4 screenshot SHA-256 hashes read-only
const f4Dir = new URL('../../code-first-phase-05-1/foundation/review/05-1f-4/', import.meta.url);
const expectedF4 = [
  ['01-overview.png', 'cd3e9b6fd4369c524a563783a018e18fcb6a7d688667381855be5d8245f172af'],
  ['02-lake-shoreline.png', 'da66e1bd57cd87c26f440b182db61c4d742b77bd692a1eb5cf9d97c193969c37'],
  ['03-cutaway-wall.png', 'f5f74024974c987c1c163d57c2f4fdbcd4de900b947b1ade427a99a3f693985e'],
  ['04-western-desert.png', 'c4e2c035a913a5871d6005c83023da1aa6d1fe989045df4560571e9e9733629f'],
];
for (const [file, expectedHash] of expectedF4) {
  const actualHash = createHash('sha256').update(await readFile(fileURLToPath(new URL(file, f4Dir)))).digest('hex');
  assert.equal(actualHash, expectedHash, `Frozen 05-1f-4 screenshot modified: ${file}`);
}
console.log('Verified all 4 frozen Phase 05.1F.4 captures by SHA-256.');

// 3. Single sequential Chrome session
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: software || !wayland,
  args: software
    ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : wayland
      ? ['--ozone-platform=wayland']
      : [],
  timeout: 15000,
});

const errors = [];
const assetErrors = [];

async function waitReady(page) {
  await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 20000 });
  assert.equal(await page.locator('body').getAttribute('data-state'), 'ready', await page.locator('#status').textContent());
}

async function cameraAfter(page, action) {
  const canvas = page.locator('#fort-canvas');
  const before = await canvas.getAttribute('data-camera');
  await action();
  await page.waitForFunction((prev) => document.querySelector('#fort-canvas').dataset.camera !== prev, before);
  return canvas.getAttribute('data-camera');
}

try {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  page.setDefaultTimeout(10000);
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 400) assetErrors.push(`${res.status()} ${res.url()}`);
  });

  await page.goto(url);
  await waitReady(page);
  const canvas = page.locator('#fort-canvas');
  const stats = await canvas.evaluate((el) => ({ ...el.dataset, w: el.width, h: el.height }));
  console.log('Rich-Material WebGL2 frame stats:', JSON.stringify(stats));

  assert.equal(stats.variant, 'realism');
  assert.equal(stats.materials, '05-2b-2');
  assert.match(stats.webgl, /WebGL 2\.0/);
  assert.equal(stats.w, 1280);
  assert.equal(stats.h, 720);
  assert.ok(Number(stats.textures) <= 24, `Resident textures ${stats.textures} > 24`);
  assert.ok(Number(stats.fortTriangles) <= 200000, `Fort triangles ${stats.fortTriangles} > 200000`);
  assert.ok(Number(stats.fortCalls) <= 40, `Fort draw calls ${stats.fortCalls} > 40`);
  assert.equal(Number(stats.bastions), 37);

  // Test orbit, zoom, pan, and Home reset
  const initialCam = await canvas.getAttribute('data-camera');
  await page.mouse.move(640, 360);
  await cameraAfter(page, async () => {
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(720, 390, { steps: 5 });
    await page.mouse.up({ button: 'left' });
  });
  await cameraAfter(page, () => page.mouse.wheel(0, -180));
  await cameraAfter(page, async () => {
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(610, 350, { steps: 5 });
    await page.mouse.up({ button: 'right' });
  });
  await canvas.focus();
  assert.equal(await cameraAfter(page, () => page.keyboard.press('Home')), initialCam);
  await canvas.evaluate((el) => el.blur());
  console.log('Passed orbit, zoom, pan, and Home reset.');

  // Verify historical 05-2b-2 views without overwriting captures unless JUNAGARH_WRITE_SCREENSHOTS=1
  const outDir = new URL('./review/05-2b-2/', import.meta.url);
  if (writeScreenshots) await mkdir(outDir, { recursive: true });
  const views = [
    ['eastMatch', '1', '01-east-reference-match.png'],
    ['overview', '2', '02-complete-fort.png'],
    ['palace', '3', '03-palace-facade.png'],
    ['bastion', '4', '04-sandstone-bastion.png'],
    ['gateway', '5', '05-gateway-approach.png'],
  ];
  const hashes = new Set();
  for (const [view, key, file] of views) {
    if (view !== 'eastMatch') {
      await canvas.focus();
      await cameraAfter(page, () => page.keyboard.press(key));
      await canvas.evaluate((el) => el.blur());
    }
    assert.equal(await canvas.getAttribute('data-view'), view);
    const viewStats = await canvas.evaluate((el) => ({ ...el.dataset }));
    const png = await page.screenshot({ scale: 'css' });
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1280, 720]);
    assert.ok(png.length > 50000, `Screenshot ${file} unexpectedly small`);
    if (writeScreenshots) {
      const dest = fileURLToPath(new URL(file, outDir));
      await writeFile(dest + '.tmp', png);
      await rename(dest + '.tmp', dest);
    }
    hashes.add(createHash('sha256').update(png).digest('hex'));
    console.log(`${writeScreenshots ? 'Captured' : 'Verified'} 05-2b-2/${file} | calls=${viewStats.calls} tris=${viewStats.triangles} fortTris=${viewStats.fortTriangles} tex=${viewStats.textures}`);
  }
  assert.equal(hashes.size, 5, 'Expected 5 distinct captures');

  assert.deepEqual(errors, [], `Console/page errors: ${errors.join('; ')}`);
  assert.deepEqual(assetErrors, [], `HTTP errors: ${assetErrors.join('; ')}`);
  await page.context().close();
} finally {
  await browser.close();
}
