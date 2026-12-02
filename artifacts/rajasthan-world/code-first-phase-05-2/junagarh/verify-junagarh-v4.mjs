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

const rootUrl = 'http://127.0.0.1:4074/';
const viewport = { width: 1280, height: 720 };
const software = process.env.RAJASTHAN_SOFTWARE_GL === '1';
const wayland = Boolean(process.env.WAYLAND_DISPLAY);

async function readHeadroom() {
  const meminfo = await readFile('/proc/meminfo', 'utf8');
  const availMiB = Math.floor(Number(meminfo.match(/^MemAvailable:\s+(\d+)/m)?.[1]) / 1024);
  const vramMiB = Math.max(
    ...execFileSync('nvidia-smi', ['--query-gpu=memory.used', '--format=csv,noheader,nounits'], {
      encoding: 'utf8',
      timeout: 2000,
    }).trim().split('\n').map(Number),
  );
  return { availMiB, vramMiB };
}

// 1. Check host memory headroom before launching Chrome
const initialHeadroom = await readHeadroom();
console.log(`Preflight headroom: MemAvailable=${initialHeadroom.availMiB} MiB, VRAM=${initialHeadroom.vramMiB} MiB`);
assert.ok(initialHeadroom.availMiB >= 4096, `Available RAM ${initialHeadroom.availMiB} MiB is below 4096 MiB guard floor`);
assert.ok(initialHeadroom.vramMiB < 4096, `VRAM ${initialHeadroom.vramMiB} MiB exceeds startup threshold`);

// 2. Verify frozen Phase 05.1F.4 + historical 05-2b / 05-2b-1 / 05-2b-2 / 05-2b-3 SHA-256 hashes read-only
const verifyShaGroup = async (baseUrl, items, label) => {
  for (const [file, expectedHash] of items) {
    const actualHash = createHash('sha256').update(await readFile(fileURLToPath(new URL(file, baseUrl)))).digest('hex');
    assert.equal(actualHash, expectedHash, `${label} capture modified: ${file}`);
  }
  console.log(`Verified ${items.length} preserved ${label} captures by SHA-256.`);
};

await verifyShaGroup(
  new URL('../../code-first-phase-05-1/foundation/review/05-1f-4/', import.meta.url),
  [
    ['01-overview.png', 'cd3e9b6fd4369c524a563783a018e18fcb6a7d688667381855be5d8245f172af'],
    ['02-lake-shoreline.png', 'da66e1bd57cd87c26f440b182db61c4d742b77bd692a1eb5cf9d97c193969c37'],
    ['03-cutaway-wall.png', 'f5f74024974c987c1c163d57c2f4fdbcd4de900b947b1ade427a99a3f693985e'],
    ['04-western-desert.png', 'c4e2c035a913a5871d6005c83023da1aa6d1fe989045df4560571e9e9733629f'],
  ],
  'Phase 05.1F.4',
);

await verifyShaGroup(
  new URL('./review/05-2b/', import.meta.url),
  [
    ['01-east-exterior.png', 'fb3110498406aedc7a13f608621593216a4a31b38842a714f97daf24ce37ab81'],
    ['02-elevated-overview.png', '52bf4eca9b8ce3e5cbd9c2dc5f0a0fa93e88a4f1fcb05be2b8ed4dfc39d7a86e'],
    ['03-courtyard-layout.png', 'eeefe03369f315a352c9201196ee0d008a98c284f311ec3b00dce8a79e9a43d5'],
    ['04-east-gateway.png', 'a7d551df8010af4c8381b2bb00e1bdd46ae356e6add1099a8af319bdd8dc2dbd'],
  ],
  'Phase 05.2B',
);

await verifyShaGroup(
  new URL('./review/05-2b-1/', import.meta.url),
  [
    ['01-east-reference-match.png', 'c49534d5e674efd05e2daf87a6346ce487620deb2d4ad21350d93de1cc41c880'],
    ['02-complete-fort.png', '1247e768325c4b3b99303d4149de2bcf03a338186a8c86bf4c37a5a2d75e5441'],
    ['03-palace-facade.png', '27621d0067b6228fc95d66bc055a0e11afbe188c41d9fe8ea2092283dd25ef11'],
    ['04-sandstone-bastion.png', '4ec0dec3986cdc857d84d83426beb210563dab411a2922ae1d5273e787748c6b'],
    ['05-gateway-approach.png', '47220080fbec1d33a1c9470be0fd86975a7635df1de65f8299a7c78a7a140d3d'],
  ],
  'Phase 05.2B.1',
);

await verifyShaGroup(
  new URL('./review/05-2b-2/', import.meta.url),
  [
    ['01-east-reference-match.png', 'fa48a734f639cc37a2e87bc2b34cbe849059c2cc2738f04bd39b34a80b9de1df'],
    ['02-complete-fort.png', '9e75968d1ba8a26ce782c24278911a996cb7f24e230b8221b65386d4edc07ce3'],
    ['03-palace-facade.png', '3a6a41c8770f98c38cb837396c2fb48d99b405bcfff77bd4f7c4ccde3307c132'],
    ['04-sandstone-bastion.png', 'df8be3cf5dfbad17fc668502ed0e17204cd75a92ce4e1edf4fd4eb6cca0c11d8'],
    ['05-gateway-approach.png', '0d905d1af669e924ba1887d936b1d251ea71d8db44dbd69b79996ac79c987314'],
    ['before-vs-after-comparison.png', 'a2f1ba449028144bd6436fcfa392738b516d357e8c86cc615e07eb3e337060c1'],
  ],
  'Phase 05.2B.2',
);

await verifyShaGroup(
  new URL('./review/05-2b-3/', import.meta.url),
  [
    ['01-east-reference-match.png', '37d8d0f615681c54cf4be398e4dd981a78ef6bff4a0ff39c8c674d2431923e2c'],
    ['02-complete-fort.png', '835ff5433bc57318fc7329e364d68311c82a98c6af694f907616e2c08ba61ef3'],
    ['03-palace-facade.png', '3b2d76a5e0a5be9f0d2e0f283d6bdfb95d09895d9843ee63303a8d31304f6d84'],
    ['04-sandstone-bastion.png', '0e3c1751e631240826504ff816d135e12d890cf2a5e5b541518fb18fa031e9b4'],
    ['05-gateway-approach.png', '285b693bbf4fdb4d30877df52bb025ec4fc481bc51d610cff0828234ed7c56c6'],
    ['before-vs-after-comparison.png', '69a0ceb1151269463abc2cb64d6d335ecc1b38a5dc64cc0228544162f8f71d15'],
  ],
  'Phase 05.2B.3',
);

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

  // Primary root URL check: http://127.0.0.1:4074/ MUST load Phase 05.2B.4
  await page.goto(rootUrl);
  await waitReady(page);
  const canvas = page.locator('#fort-canvas');
  const stats = await canvas.evaluate((el) => ({ ...el.dataset, w: el.width, h: el.height }));
  console.log('Root (05.2B.4) WebGL2 frame stats:', JSON.stringify(stats));

  assert.equal(stats.variant, 'realism', 'Root URL must open realism variant, not blockout');
  assert.equal(stats.materials, '05-2b-4', 'Root URL must select 05-2b-4 material tier');
  assert.match(stats.webgl, /WebGL 2\.0/);
  assert.equal(stats.w, 1280);
  assert.equal(stats.h, 720);
  assert.ok(Number(stats.textures) <= 24, `Resident textures ${stats.textures} > 24`);
  assert.ok(Number(stats.fortTriangles) <= 200000, `Fort triangles ${stats.fortTriangles} > 200000`);
  assert.ok(Number(stats.fortCalls) <= 40, `Fort draw calls ${stats.fortCalls} > 40`);
  assert.equal(Number(stats.bastions), 37);

  // Orbit, zoom, pan, and Home reset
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

  // Capture 6 required 1280x720 DPR 1 screenshots exclusively under review/05-2b-4/
  const outDir = new URL('./review/05-2b-4/', import.meta.url);
  await mkdir(outDir, { recursive: true });
  const views = [
    ['frontalEntrance', '1', '01-full-frontal-entrance.png'],
    ['widePanorama', '2', '02-wide-exterior-panorama.png'],
    ['leftEntrance', '3', '03-left-entrance-inspection.png'],
    ['rightEntrance', '4', '04-right-entrance-inspection.png'],
    ['gatewayCloseup', '5', '05-gateway-material-closeup.png'],
    ['completeFort', '6', '06-complete-fort.png'],
  ];
  const hashes = new Set();
  for (const [view, key, file] of views) {
    if (view !== 'frontalEntrance') {
      await canvas.focus();
      await cameraAfter(page, () => page.keyboard.press(key));
      await canvas.evaluate((el) => el.blur());
    }
    assert.equal(await canvas.getAttribute('data-view'), view);
    const viewStats = await canvas.evaluate((el) => ({ ...el.dataset }));
    const png = await page.screenshot({ scale: 'css' });
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1280, 720]);
    assert.ok(png.length > 50000, `Screenshot ${file} unexpectedly small`);
    const dest = fileURLToPath(new URL(file, outDir));
    await writeFile(dest + '.tmp', png);
    await rename(dest + '.tmp', dest);
    hashes.add(createHash('sha256').update(png).digest('hex'));
    console.log(`Captured 05-2b-4/${file} | calls=${viewStats.calls} tris=${viewStats.triangles} fortTris=${viewStats.fortTriangles} tex=${viewStats.textures}`);
  }
  assert.equal(hashes.size, 6, 'Expected 6 distinct captures');

  // Optional 1920x1080 DPR 1 capture if available RAM >= 5 GiB
  const hiresHeadroom = await readHeadroom();
  if (hiresHeadroom.availMiB >= 5120 && hiresHeadroom.vramMiB < 3800) {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await canvas.focus();
    await cameraAfter(page, () => page.keyboard.press('1'));
    await canvas.evaluate((el) => el.blur());
    await page.waitForFunction(() => {
      const c = document.querySelector('#fort-canvas');
      return c && c.width === 1920 && c.height === 1080;
    });
    const png = await page.screenshot({ scale: 'css' });
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1920, 1080]);
    const dest = fileURLToPath(new URL('07-entrance-high-resolution.png', outDir));
    await writeFile(dest + '.tmp', png);
    await rename(dest + '.tmp', dest);
    console.log(`Captured 05-2b-4/07-entrance-high-resolution.png (1920x1080, RAM=${hiresHeadroom.availMiB} MiB)`);
    await page.setViewportSize(viewport);
  } else {
    console.log(`Skipped optional 1920x1080 capture: MemAvailable=${hiresHeadroom.availMiB} MiB (< 5120 MiB) or VRAM=${hiresHeadroom.vramMiB} MiB.`);
  }

  // Verify explicit variant selectors & historical geometry/material regression preservation
  const matrix = [
    ['?variant=realism&materials=rich', 'realism', '05-2b-4', 'frontalEntrance', 22, null],
    ['?view=gatewayCloseup', 'realism', '05-2b-4', 'gatewayCloseup', 22, null],
    ['?variant=realism&materials=05-2b-3', 'realism', '05-2b-3', 'eastMatch', 22, 121272],
    ['?variant=realism&materials=05-2b-2', 'realism', '05-2b-2', 'eastMatch', 22, 121272],
    ['?variant=realism', 'realism', '05-2b-1', 'eastMatch', 10, 121272],
    ['?variant=blockout', 'blockout', 'blockout', 'east', 1, 8638],
  ];
  for (const [query, expectedVariant, expectedMaterials, expectedView, maxTex, exactFortTris] of matrix) {
    await page.goto(rootUrl + query);
    await waitReady(page);
    const mStats = await canvas.evaluate((el) => ({ ...el.dataset }));
    assert.equal(mStats.variant, expectedVariant, `${query}: variant mismatch`);
    assert.equal(mStats.materials, expectedMaterials, `${query}: materials mismatch`);
    assert.equal(mStats.view, expectedView, `${query}: view mismatch`);
    assert.ok(Number(mStats.textures) <= maxTex, `${query}: textures ${mStats.textures} > ${maxTex}`);
    if (exactFortTris !== null) {
      assert.equal(Number(mStats.fortTriangles), exactFortTris, `${query}: historical fortTriangles drifted`);
    }
    console.log(`Verified ${query} -> variant=${mStats.variant} materials=${mStats.materials} view=${mStats.view} tex=${mStats.textures} fortTris=${mStats.fortTriangles}`);
  }

  assert.deepEqual(errors, [], `Console/page errors: ${errors.join('; ')}`);
  assert.deepEqual(assetErrors, [], `HTTP errors: ${assetErrors.join('; ')}`);
  await page.context().close();
} finally {
  await browser.close();
}
