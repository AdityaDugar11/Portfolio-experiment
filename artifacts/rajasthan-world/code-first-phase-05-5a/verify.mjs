import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE ||
  resolve(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const review = fileURLToPath(new URL('./review/', import.meta.url));
const wayland = Boolean(process.env.WAYLAND_DISPLAY);
const write = process.env.PHASE055A_WRITE_REVIEW === '1';
const smoke = process.env.PHASE055A_SMOKE === '1';
const root = 'http://127.0.0.1:4082/';
const baseline = 'http://127.0.0.1:4077/';
const native = 'http://127.0.0.1:4081/';
const desktop = { viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 };
const anchors = JSON.parse(await readFile(new URL('../code-first-phase-05-1/foundation/data/anchors.json', import.meta.url)));
const errors = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: !wayland,
  args: wayland ? ['--ozone-platform=wayland'] : [],
  timeout: 12000,
});
const result = { chrome: browser.version(), memory: {}, desktop: {}, scale: {}, checks: {} };
if (write) await mkdir(review, { recursive: true });

function memory() {
  const mem = Number(execFileSync('awk', ['/MemAvailable/ {print $2}', '/proc/meminfo'], { encoding: 'utf8' })) / 1024;
  const vram = execFileSync('nvidia-smi', ['--query-gpu=memory.used,memory.total', '--format=csv,noheader,nounits'],
    { encoding: 'utf8' }).trim().split(',').map(Number);
  return { availableSystemRamMiB: Math.round(mem), totalNvidiaVramUsedMiB: vram[0], totalNvidiaVramMiB: vram[1] };
}
function stats(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return { median: sorted[Math.floor(values.length / 2)], p95: sorted[Math.ceil(values.length * .95) - 1] };
}
async function watched(options) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(12000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (entry) => { if (entry.type() === 'error') errors.push(entry.text()); });
  page.on('response', (response) => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  page.on('requestfailed', (request) => {
    if (request.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(request.url() + ' ' + request.failure()?.errorText);
  });
  await page.addInitScript(() => {
    const source = WebGL2RenderingContext.prototype.shaderSource;
    const seen = { ashlar: false, nativeWeather: false, regionalRock: false, junagarhR2: false };
    window.shaderEvidence = seen;
    WebGL2RenderingContext.prototype.shaderSource = function (shader, text) {
      seen.ashlar ||= text.includes('uniform float damp') && text.includes('diffuseColor *= sampledDiffuseColor') &&
        text.includes('normalMap, vNormalMapUv') && text.includes('roughnessMap, vRoughnessMapUv');
      seen.nativeWeather ||= text.includes('vFortStone=transformed;');
      seen.regionalRock ||= text.includes('rockTint *= clamp(scan') && text.includes('textureGrad(stoneNormal, mehrUV.zy');
      seen.junagarhR2 ||= text.includes('jCourseLuma / 0.303') && text.includes('jDetLuma / 0.164');
      return source.call(this, shader, text);
    };
  });
  return page;
}
async function state(page, canvas = '#terrain') {
  return page.locator(canvas).evaluate((e) => ({ ...e.dataset, width: e.width, height: e.height }));
}
async function ready(page, url, canvas = '#terrain') {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 41000 });
  assert.equal(await page.locator('body').getAttribute('data-state'), 'ready', await page.locator('#status').textContent());
  const sample = await state(page, canvas);
  assert.match(sample.renderer, /NVIDIA.*5060/i);
  return sample;
}
async function capture(page, name, showPanel = false) {
  if (write) await page.screenshot({ path: resolve(review, name + '.jpg'), quality: 95,
    style: showPanel ? '' : '#panel { visibility: hidden; }' });
}
async function measure(page) {
  const timing = await page.evaluate(() => window.regionalTest.measure());
  assert.ok(timing.elapsed.length >= 15, `Only ${timing.elapsed.length} valid GPU timings`);
  return { cpuMs: stats(timing.cpu), gpuMs: stats(timing.elapsed), samples: timing.elapsed.length };
}
async function measureHistorical(page) {
  const elapsed = [];
  for (let i = 0; i < 14; i++) {
    const before = Number((await state(page)).gpuSamples ?? 0);
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await page.waitForFunction((sample) =>
      Number(document.querySelector('#terrain').dataset.gpuSamples) > sample, before);
    if (i > 1) elapsed.push(Number((await state(page)).gpuFrameMs));
  }
  return { gpuMs: stats(elapsed), samples: elapsed.length };
}
function matchPlacement(sample, scale) {
  const p = JSON.parse(sample.placement);
  assert.equal(p.multiplier, scale);
  assert.equal(p.heading, '+X east, -Z north');
  for (const [i, origin] of [p.junOrigin, p.mehrOrigin].entries()) {
    assert.equal(origin[0], anchors.chapters[i].foundation_xyz_km[0]);
    assert.equal(origin[2], anchors.chapters[i].foundation_xyz_km[2]);
  }
  assert.equal(p.junR2.masonry, 'r2');
  assert.ok(p.junR2.beltEdits > 0);
  assert.ok(Math.abs(p.bridgeLandingGapM) < 2, JSON.stringify(p));
  assert.ok(p.refinedTiles >= 1 && p.refinedTiles <= 4);
  assert.ok(p.modifiedVertices > 1000 && p.maxLift > 10);
  assert.ok(p.crestSampleMeanErrorM < 4 && p.crestSampleMaxErrorM < 25, JSON.stringify(p));
  assert.equal(sample.webgl2, 'true');
  assert.ok(+sample.calls > 30 && +sample.calls < 250 && +sample.triangles < 3_000_000);
  return p;
}

try {
  result.memory.emptyBrowser = memory();
  const page = await watched(desktop);
  if (!smoke) {
    result.desktop.baseline = await ready(page, baseline + '?view=wide&scale=2.5&dpr=1');
    result.desktop.baseline.timing = await measureHistorical(page);
    result.memory.historicalMap = memory();
    await capture(page, 'regional-baseline-053d');
  }
  let framing;
  if (!smoke) for (const scale of [135, 205, 170]) {
    // Navigate to the same camera to keep terrain, target, lens, DPR and viewport fixed.
    const sample = await ready(page, root + `?verify=1&view=both&scale=${scale}`);
    const placement = matchPlacement(sample, scale);
    framing ??= sample.camera;
    assert.equal(sample.camera, framing);
    result.scale[scale] = { ...sample, placement, timing: await measure(page) };
    await capture(page, 'scale-' + scale);
  } else await ready(page, root + '?verify=1&view=both');
  result.checks.shader = await page.evaluate(() => window.shaderEvidence);
  assert.ok(Object.values(result.checks.shader).every(Boolean), JSON.stringify(result.checks.shader));
  result.memory.combinedBoth = memory();

  const chosenViews = ['wide', 'close', 'frontal', 'mountain', 'approach', 'jai', 'north', 'masonry'];
  for (const view of chosenViews) {
    await page.locator('#views').selectOption(view);
    await page.waitForFunction((view) => document.querySelector('#terrain').dataset.view === view, view);
    const sample = await state(page);
    assert.ok(+sample.textures >= 40);
    result.desktop[view] = { ...sample, timing: !smoke && ['wide', 'frontal', 'approach'].includes(view) ? await measure(page) : null };
    if (view === 'frontal') result.memory.combinedFrontal = memory();
    await capture(page, view);
  }
  const idle = await state(page);
  await page.waitForTimeout(180);
  assert.equal((await state(page)).frames, idle.frames);
  result.checks.noIdleRedraw = true;

  if (!smoke) {
    await page.evaluate(() => window.regionalTest.lose());
    await page.waitForFunction(() => document.querySelector('#terrain').dataset.released === 'true');
    assert.equal(await page.locator('body').getAttribute('data-state'), 'error');
    assert.equal(await page.locator('#recovery').isVisible(), true);
    const errorCount = errors.length;
    await Promise.all([
      page.waitForEvent('domcontentloaded', { timeout: 15000 }),
      page.locator('#recovery').click(),
    ]);
    await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 41000 });
    assert.equal(await page.locator('body').getAttribute('data-state'), 'ready', await page.locator('#status').textContent());
    assert.match((await state(page)).renderer, /NVIDIA.*5060/i);
    // Chrome may log its own expected context-loss warning at error level.
    const recoveryErrors = errors.splice(errorCount);
    errors.push(...recoveryErrors.filter((text) => !/context lost/i.test(text)));
    result.checks.contextReload = true;
  }
  await page.context().close();

  if (!smoke) {
    const standalone = await watched(desktop);
    result.desktop.standalone = await ready(standalone, native + '?view=hero&verify=1', '#scene');
    const localPose = JSON.parse(result.desktop.standalone.camera);
    const [eye, target, fov] = JSON.parse(result.desktop.frontal.camera);
    const o = JSON.parse(result.desktop.frontal.placement).mehrOrigin;
    for (const [i, points] of [eye, target].entries()) {
      for (let j = 0; j < 3; j++) assert.ok(Math.abs((points[j] - o[j]) / .17 - localPose[i][j]) < .001);
    }
    assert.equal(fov, localPose[2]);
    await capture(standalone, 'standalone-054d-frontal');
    await standalone.context().close();

    const mobile = await watched(devices['iPhone 13']);
    result.mobile = await ready(mobile, root + '?view=wide&verify=1');
    assert.equal(result.mobile.effectiveDpr, '1.5');
    assert.equal(await mobile.locator('#views').isVisible(), true);
    await capture(mobile, 'mobile-overview', true);
    await mobile.locator('#views').selectOption('frontal');
    await mobile.waitForFunction(() => document.querySelector('#terrain').dataset.view === 'frontal');
    result.mobileFrontal = { ...await state(mobile), timing: await measure(mobile) };
    await capture(mobile, 'mobile-frontal', true);
    await mobile.context().close();
  }
  assert.deepEqual(errors, []);
  result.checks.consoleAndResources = 'No unexpected browser, HTTP or console errors';
  if (write) await writeFile(resolve(review, 'measurements.json'), JSON.stringify(result, null, 2) + '\n');
  const compact = group => Object.fromEntries(Object.entries(group).map(([key, s]) =>
    [key, { triangles: s.triangles, calls: s.calls, textures: s.textures, timing: s.timing }]));
  console.log(JSON.stringify({ chrome: result.chrome, desktop: compact(result.desktop), scale: compact(result.scale),
    memory: result.memory, checks: result.checks }, null, 2));
} finally {
  await browser.close();
}
