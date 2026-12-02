import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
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

// 1. Restore >= 5120 MiB available host RAM preflight requirement
const initialHeadroom = await readHeadroom();
console.log(`Preflight headroom: MemAvailable=${initialHeadroom.availMiB} MiB, VRAM=${initialHeadroom.vramMiB} MiB`);
assert.ok(initialHeadroom.availMiB >= 5120, `Available RAM ${initialHeadroom.availMiB} MiB is below 5120 MiB checkpoint floor`);
assert.ok(initialHeadroom.vramMiB < 4096, `VRAM ${initialHeadroom.vramMiB} MiB exceeds startup threshold`);

// 2. Verify all frozen & historical review screenshots read-only by SHA-256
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

await verifyShaGroup(
  new URL('./review/05-2b-4/', import.meta.url),
  [
    ['01-full-frontal-entrance.png', '5b6d93ec96952e4f213ac212bcc43122187b11b0164bbd64aa3dc8af3d122966'],
    ['02-wide-exterior-panorama.png', '043cce0fe2fd90e4e3d93966dc66a5fad4525c9f5aa3133c7ad440e5335dae60'],
    ['03-left-entrance-inspection.png', 'a0d0d4710422e5264cebee085f37425bf0118e18336ed2e7cfca680b1831373b'],
    ['04-right-entrance-inspection.png', '4a693773f1a51a0586b7f0b5c26a853ea9b7cebcf77d89505178079b55490ecd'],
    ['05-gateway-material-closeup.png', '04c5a60e0505606b309df1167ee335947a191c4aebde739b3f98d2736053ad91'],
    ['06-complete-fort.png', '526138e0d39496d730627b3a24d8b5d5ba6f6e3f3f195bc3d050ba9bce5a1b4e'],
  ],
  'Phase 05.2B.4',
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
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 400) assetErrors.push(`${res.status()} ${res.url()}`);
  });

  // A. Root URL verification (http://127.0.0.1:4074/)
  await page.goto(rootUrl);
  await waitReady(page);
  const canvas = page.locator('#fort-canvas');
  const rootStats = await canvas.evaluate((el) => {
    const gl = el.getContext('webgl2');
    const ext = gl?.getExtension('EXT_texture_filter_anisotropic');
    const maxAniso = ext ? gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1;
    const rect = el.getBoundingClientRect();
    return {
      ...el.dataset,
      w: el.width,
      h: el.height,
      cssW: Math.round(rect.width),
      cssH: Math.round(rect.height),
      maxAniso,
    };
  });
  console.log('Root (05.2B.5) stats:', JSON.stringify(rootStats));
  assert.equal(rootStats.variant, 'realism');
  assert.equal(rootStats.materials, '05-2b-5');
  assert.equal(rootStats.quality, 'balanced');
  assert.equal(rootStats.w, 1920);
  assert.equal(rootStats.h, 1080);
  assert.ok(rootStats.w <= 2560 && rootStats.h <= 1440);
  assert.ok(Number(rootStats.fortTriangles) === 154224 && Number(rootStats.fortTriangles) <= 200000);
  assert.ok(Number(rootStats.fortCalls) <= 40);
  assert.ok(Number(rootStats.textures) <= 24);
  assert.equal(Number(rootStats.bastions), 37);

  // Verify idle frame stability (no continuous rendering when camera is stationary)
  const idleFrames0 = Number(await canvas.getAttribute('data-frames'));
  await page.waitForTimeout(200);
  const idleFrames1 = Number(await canvas.getAttribute('data-frames'));
  assert.equal(idleFrames1, idleFrames0, 'Expected zero idle redraws while stationary');

  // B. Capture 4 controlled V5 screenshots (1280x720 CSS viewport, 1920x1080 internal buffer @ 1.5x DPR)
  // AND 4 matching V4 screenshots in temporary memory (not overwriting review/05-2b-4/) for exact comparison sheet!
  const outDir = new URL('./review/05-2b-5/', import.meta.url);
  await mkdir(outDir, { recursive: true });
  const comparisonViews = [
    ['completeFort', '6', '01-distant-complete-fort.png'],
    ['widePanorama', '2', '02-medium-exterior-panorama.png'],
    ['frontalEntrance', '1', '03-frontal-entrance.png'],
    ['gatewayCloseup', '5', '04-gateway-closeup.png'],
  ];

  const v5Buffers = [];
  const hashes = new Set();
  for (const [view, key, file] of comparisonViews) {
    if ((await canvas.getAttribute('data-view')) !== view) {
      await canvas.focus();
      await cameraAfter(page, () => page.keyboard.press(key));
      await canvas.evaluate((el) => el.blur());
    }
    assert.equal(await canvas.getAttribute('data-view'), view);
    const vStats = await canvas.evaluate((el) => ({ ...el.dataset, w: el.width, h: el.height }));
    const png = await page.screenshot({ scale: 'css' });
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1280, 720]);
    const dest = fileURLToPath(new URL(file, outDir));
    await writeFile(dest + '.tmp', png);
    await rename(dest + '.tmp', dest);
    v5Buffers.push({ file, view, png });
    hashes.add(createHash('sha256').update(png).digest('hex'));
    console.log(`Captured 05-2b-5/${file} | buf=${vStats.w}x${vStats.h} dpr=${vStats.effectiveDpr} renderMs=${vStats.renderMs} calls=${vStats.calls} tris=${vStats.triangles} tex=${vStats.textures}`);
  }
  assert.equal(hashes.size, 4, 'Expected 4 distinct V5 captures');

  // Continuous orbit + zoom sweep from completeFort toward gateway + Home reset check
  await canvas.focus();
  await cameraAfter(page, () => page.keyboard.press('6'));
  await page.mouse.move(640, 360);
  const sweepStart = performance.now();
  await cameraAfter(page, async () => {
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(740, 410, { steps: 8 });
    await page.mouse.up({ button: 'left' });
  });
  for (let i = 0; i < 6; i++) {
    await cameraAfter(page, () => page.mouse.wheel(0, -160));
  }
  await cameraAfter(page, async () => {
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(600, 345, { steps: 5 });
    await page.mouse.up({ button: 'right' });
  });
  const sweepStats = await canvas.evaluate((el) => ({ frames: el.dataset.frames, renderMs: el.dataset.renderMs }));
  await cameraAfter(page, () => page.keyboard.press('Home'));
  assert.equal(await canvas.getAttribute('data-view'), 'frontalEntrance');
  await canvas.evaluate((el) => el.blur());
  console.log(`Passed live orbit/zoom/pan/Home reset (${Math.round(performance.now() - sweepStart)}ms, last renderMs=${sweepStats.renderMs}).`);

  // Optional 1920x1080 capture (caps cleanly at 2560x1440 backing buffer)
  const hiresHeadroom = await readHeadroom();
  if (hiresHeadroom.availMiB >= 5120 && hiresHeadroom.vramMiB < 3800) {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await canvas.focus();
    await cameraAfter(page, () => page.keyboard.press('6'));
    await canvas.evaluate((el) => el.blur());
    await page.waitForFunction(() => {
      const c = document.querySelector('#fort-canvas');
      return c && c.width === 2560 && c.height === 1440;
    });
    const hStats = await canvas.evaluate((el) => ({ ...el.dataset, w: el.width, h: el.height }));
    const png = await page.screenshot({ scale: 'css' });
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1920, 1080]);
    const dest = fileURLToPath(new URL('06-high-resolution-complete-fort.png', outDir));
    await writeFile(dest + '.tmp', png);
    await rename(dest + '.tmp', dest);
    console.log(`Captured 05-2b-5/06-high-resolution-complete-fort.png (1920x1080 CSS -> buf=${hStats.w}x${hStats.h} dpr=${hStats.effectiveDpr} renderMs=${hStats.renderMs})`);
    await page.setViewportSize(viewport);
  }

  // C. Evaluate DPR / quality tiers on 1280x720 viewport + record frame times
  for (const query of ['?dpr=1', '?dpr=1.25', '?dpr=1.5', '?dpr=2', '?quality=high', '?mipBias=0']) {
    await page.goto(rootUrl + query);
    await waitReady(page);
    await canvas.focus();
    await cameraAfter(page, () => page.keyboard.press('6'));
    await canvas.evaluate((el) => el.blur());
    const qStats = await canvas.evaluate((el) => ({ ...el.dataset, w: el.width, h: el.height }));
    assert.ok(qStats.w <= 2560 && qStats.h <= 1440, `${query} exceeded 2560x1440 ceiling: ${qStats.w}x${qStats.h}`);
    console.log(`Quality check ${query} -> buf=${qStats.w}x${qStats.h} effDpr=${qStats.effectiveDpr} renderMs=${qStats.renderMs}`);
  }

  // D. Capture matched-camera V4 comparison buffers in temp dir & assemble 05-before-vs-after-distance-comparison.png
  const v4TempDir = join(tmpdir(), 'junagarh-v5-compare');
  await mkdir(v4TempDir, { recursive: true });
  await page.goto(rootUrl + '?variant=realism&materials=05-2b-4');
  await waitReady(page);
  const v4Init = await canvas.evaluate((el) => ({ ...el.dataset, w: el.width, h: el.height }));
  assert.equal(v4Init.materials, '05-2b-4');
  assert.equal(v4Init.w, 1280);
  assert.equal(v4Init.h, 720);
  for (const [view, key, file] of comparisonViews) {
    if ((await canvas.getAttribute('data-view')) !== view) {
      await canvas.focus();
      await cameraAfter(page, () => page.keyboard.press(key));
      await canvas.evaluate((el) => el.blur());
    }
    const png = await page.screenshot({ scale: 'css' });
    await writeFile(join(v4TempDir, file), png);
  }
  const compDest = fileURLToPath(new URL('05-before-vs-after-distance-comparison.png', outDir));
  const outDirFs = fileURLToPath(outDir);
  execFileSync('python3', ['-c', `
from pathlib import Path
from PIL import Image, ImageDraw
v4_dir = Path(${JSON.stringify(v4TempDir)})
v5_dir = Path(${JSON.stringify(outDirFs)})
rows = [
    ('01-distant-complete-fort.png', 'Distant Complete Fort (1280x720 view: V4 1280x720 buf vs V5 1920x1080 buf @ 1.5x DPR)'),
    ('02-medium-exterior-panorama.png', 'Medium Exterior Panorama (V4 vs V5 multi-scale sandstone & 1.5x DPR)'),
    ('03-frontal-entrance.png', 'Frontal Entrance (V4 vs V5 ashlar masonry & blotch equalization)'),
    ('04-gateway-closeup.png', 'Gateway Material Close-up (V4 vs V5 multi-scale detail)'),
]
cw, ch, bar = 640, 360, 26
sheet = Image.new('RGB', (cw * 2, (ch + bar) * len(rows) + 28), (22, 16, 14))
draw = ImageDraw.Draw(sheet)
draw.text((14, 7), 'BEFORE: Phase 05.2B.4 (?variant=realism&materials=05-2b-4, 1x DPR)', fill=(242, 232, 214))
draw.text((cw + 14, 7), 'AFTER: Phase 05.2B.5 (Root default -> 05-2b-5, 1.5x DPR + multi-scale detail)', fill=(242, 232, 214))
for idx, (fname, label) in enumerate(rows):
    y = 28 + idx * (ch + bar)
    draw.rectangle((0, y, cw * 2, y + bar), fill=(38, 28, 23))
    draw.text((14, y + 6), label, fill=(248, 238, 220))
    im4 = Image.open(v4_dir / fname).convert('RGB').resize((cw, ch), Image.Resampling.LANCZOS)
    im5 = Image.open(v5_dir / fname).convert('RGB').resize((cw, ch), Image.Resampling.LANCZOS)
    sheet.paste(im4, (0, y + bar))
    sheet.paste(im5, (cw, y + bar))
sheet.save(${JSON.stringify(compDest + '.tmp')}, format='PNG', optimize=True)
Path(${JSON.stringify(compDest + '.tmp')}).replace(Path(${JSON.stringify(compDest)}))
`]);
  await rm(v4TempDir, { recursive: true, force: true });
  await rm(fileURLToPath(new URL('tmp-v4-compare', outDir)), { recursive: true, force: true });
  console.log('Generated 05-2b-5/05-before-vs-after-distance-comparison.png against matched-camera V4.');

  // E. Historical variants & ceiling check on HiDPI context (deviceScaleFactor: 2)
  const matrix = [
    ['?variant=realism&materials=rich', 'realism', '05-2b-5', 'frontalEntrance', 1920, 1080, 22, 154224],
    ['?variant=realism&materials=05-2b-4', 'realism', '05-2b-4', 'frontalEntrance', 1280, 720, 22, 154224],
    ['?variant=realism&materials=05-2b-3', 'realism', '05-2b-3', 'eastMatch', 1280, 720, 22, 121272],
    ['?variant=realism&materials=05-2b-2', 'realism', '05-2b-2', 'eastMatch', 1280, 720, 22, 121272],
    ['?variant=realism', 'realism', '05-2b-1', 'eastMatch', 1280, 720, 10, 121272],
    ['?variant=blockout', 'blockout', 'blockout', 'east', 1280, 720, 1, 8638],
  ];
  for (const [query, expectedVariant, expectedMaterials, expectedView, expW, expH, maxTex, exactFortTris] of matrix) {
    await page.goto(rootUrl + query);
    await waitReady(page);
    const mStats = await canvas.evaluate((el) => ({ ...el.dataset, w: el.width, h: el.height }));
    assert.equal(mStats.variant, expectedVariant, `${query}: variant`);
    assert.equal(mStats.materials, expectedMaterials, `${query}: materials`);
    assert.equal(mStats.view, expectedView, `${query}: view`);
    assert.equal(mStats.w, expW, `${query}: bufW`);
    assert.equal(mStats.h, expH, `${query}: bufH`);
    assert.ok(Number(mStats.textures) <= maxTex, `${query}: textures ${mStats.textures} > ${maxTex}`);
    assert.equal(Number(mStats.fortTriangles), exactFortTris, `${query}: fortTriangles`);
    console.log(`Verified ${query} -> materials=${mStats.materials} buf=${mStats.w}x${mStats.h} tex=${mStats.textures} fortTris=${mStats.fortTriangles}`);
  }
  await ctx.close();

  // F. HiDPI context (deviceScaleFactor: 2 on 1280x720 and 1920x1080) ceiling verification
  const hiCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  const hiPage = await hiCtx.newPage();
  hiPage.on('pageerror', (err) => errors.push(err.message));
  await hiPage.goto(rootUrl);
  await waitReady(hiPage);
  const hiStats = await hiPage.locator('#fort-canvas').evaluate((el) => ({ ...el.dataset, w: el.width, h: el.height }));
  assert.equal(hiStats.w, 2560, 'HiDPI 1920x1080x2 must cap cleanly at 2560');
  assert.equal(hiStats.h, 1440, 'HiDPI 1920x1080x2 must cap cleanly at 1440');
  console.log(`Verified HiDPI 1920x1080@2x ceiling cap -> buf=${hiStats.w}x${hiStats.h} effDpr=${hiStats.effectiveDpr}`);
  await hiCtx.close();

  assert.deepEqual(errors, [], `Console/page errors: ${errors.join('; ')}`);
  assert.deepEqual(assetErrors, [], `HTTP errors: ${assetErrors.join('; ')}`);
} finally {
  await browser.close();
}
