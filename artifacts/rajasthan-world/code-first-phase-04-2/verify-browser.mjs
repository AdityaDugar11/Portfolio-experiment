import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { homedir } from 'node:os';

const require = createRequire(import.meta.url);
const runtime = join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? runtime);
const origin = 'http://127.0.0.1:4072/';
const review = fileURLToPath(new URL('./review', import.meta.url));
await mkdir(review, { recursive: true });
const chrome = { executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' };
const browser = await chromium.launch({
  ...chrome, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const errors = [];
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  function watch(target) {
    target.on('pageerror', (error) => errors.push(error.message));
    target.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text());
    });
    target.on('response', (response) => {
      if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
      if (/\/references\/|\/review\//.test(response.url())) errors.push('Unexpected review image request ' + response.url());
    });
  }
  watch(page);
  const canvas = page.locator('canvas');
  const captures = [
    ['exterior', 1400, 664, '01-exterior-render.png'],
    ['approach', 1200, 900, '02-karan-render.png'],
    ['gateway', 900, 1200, '03-suraj-render.png'],
    ['detail', 1200, 960, '04-sandstone-detail.png'],
  ];
  for (const [view, width, height, file] of captures) {
    await page.setViewportSize({ width, height });
    await page.goto(origin + '?view=' + view);
    await page.locator('body[data-state="ready"]').waitFor({ timeout: 25000 });
    assert.deepEqual(await canvas.evaluate((el) => [el.width, el.height]), [width, height]);
    await canvas.screenshot({ path: join(review, file) });
    console.log(view + ' at ' + width + ' × ' + height);
  }

  await page.mouse.move(720, 400);
  const initial = await canvas.screenshot();
  await page.mouse.wheel(0, -120);
  const zoomed = await canvas.screenshot();
  assert.notDeepEqual(zoomed, initial, 'Wheel zoom changes the live view');
  await page.mouse.wheel(0, 120);
  assert.deepEqual(await canvas.screenshot(), initial, 'Reversing the zoom restores the initial view');
  await page.mouse.down();
  await page.mouse.move(793, 420, { steps: 7 });
  await page.mouse.up();
  assert.notDeepEqual(await canvas.screenshot(), initial, 'Pointer drag changes the live view');

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  watch(mobile);
  await mobile.goto(origin + '?view=gateway');
  await mobile.locator('body[data-state="ready"]').waitFor({ timeout: 25000 });
  await mobile.locator('canvas').screenshot({ path: join(review, '05-mobile-suraj.png') });
  await mobile.goto(origin);
  await mobile.locator('body[data-state="ready"]').waitFor({ timeout: 25000 });
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollHeight), 844);
  await mobile.locator('canvas').screenshot({ path: join(review, '06-mobile-exterior.png') });
  console.log('390 × 844 touch viewport, reduced motion, reversible wheel zoom and pointer orbit');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

const noWebGL = await chromium.launch({ ...chrome, args: ['--disable-webgl'] });
try {
  const page = await noWebGL.newPage();
  await page.goto(origin + '?view=gateway');
  const fallback = page.locator('body[data-state="fallback"] img');
  await fallback.waitFor();
  await page.waitForFunction(() => document.querySelector('img').naturalWidth > 0);
  assert.equal(await page.locator('canvas').isHidden(), true);
  console.log('Static WebGL fallback loaded');
} finally {
  await noWebGL.close();
}
