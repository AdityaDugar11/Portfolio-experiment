import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || resolve(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const output = fileURLToPath(new URL('./review/r2/', import.meta.url));
const capture = process.env.PHASE053D_WRITE_R2 === '1';
if (capture) await mkdir(output, { recursive: true });
const views = {
  entrance: [[26.8, .88, -5], [13.6, 1.22, -5], 39],
  bastion: [[20.7, 1.45, -1.60], [15.5, .92, -1.6], 38],
  joint: [[-15.5, 1.65, 22.3], [-13.2, .63, 19.15], 38],
  palace: [[14, 6, 31.8], [0, 1.4, 14], 42],
  panorama: [[41.5, 26.5, 33], [0, .8, 0], 34],
};
const checkpoints = {
  v4: [4074, 'materials=05-2b-4'],
  v5: [4074, 'materials=05-2b-5'],
  a: [4075, 'revision=05.3a'],
  b: [4075, 'scale=1'],
  c: [4076, 'scale=1'],
  r1: [4077, 'scale=1&masonry=r1'],
  r2: [4077, 'scale=1'],
};
const wayland = Boolean(process.env.WAYLAND_DISPLAY);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: !wayland, args: wayland ? ['--ozone-platform=wayland'] : [] });
const results = { chrome: browser.version(), viewport: [1280, 720], poses: views, samples: {}, switches: {} };
const errors = [];
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
page.on('pageerror', error => errors.push(error.message));
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
page.on('requestfailed', request => {
  if (request.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(request.url());
});
await page.addInitScript(() => {
  const seen = new Map();
  const gl = WebGL2RenderingContext.prototype;
  const source = gl.shaderSource;
  gl.shaderSource = function(shader, code) {
    if (code.includes('vRealWorldPos') && code.includes('diffuseColor.rgb *= vec3(')) {
      const key = code.split('\n').find(line => line.includes('diffuseColor.rgb *= vec3('))?.trim();
      if (!seen.has(key)) seen.set(key, {
        key, close: code.includes('jCloseFade'), normalDetail: code.includes('jNormClose'),
        normalCourse: code.includes('jNormCourseMask'), baseMipBias: /sampledDiffuseColor = texture2D\( map, vMapUv,/.test(code),
        course: code.includes('jCourseFactor'), equalized: code.includes('equalizedTone'),
        linearCourse: code.includes('jCourseLuma / 0.303'), linearDetail: code.includes('jDetLuma / 0.164'),
        distanceEqualized: code.includes('0.640 * smoothstep'),
        normalized: code.split('\n').find(line => line.includes('float jViewDist')),
      });
    }
    return source.call(this, shader, code);
  };
  window.masonryShaderEvidence = () => [...seen.values()];
});

const comparisonPose = (standalone) => `
  const pose = window.reviewPose;
  if (pose) {
    const [position, target, fov] = pose;
    const origin = ${standalone ? 'fort.group.position' : 'materialOrigin'};
    const scale = ${standalone ? '1' : 'materialScale.value'};
    camera.position.fromArray(position).multiplyScalar(scale).add(origin);
    const focus = new T.Vector3().fromArray(target).multiplyScalar(scale).add(origin);
    camera.lookAt(focus);
    camera.fov = fov;
    camera.near = .3 * scale;
    camera.far = 450 * scale;
    camera.updateProjectionMatrix();
    window.reviewCamera = {
      position: camera.position.clone().sub(origin).divideScalar(scale).toArray(),
      target: focus.clone().sub(origin).divideScalar(scale).toArray(), fov, scale,
    };
    if (window.reviewLight) {
      sun.target.position.copy(origin);
      sun.position.set(46, 36, 20).multiplyScalar(scale).add(origin);
      sun.color.set('#fff3e0');
      sun.intensity = 3.05;
      const hemi = scene.children.find((child) => child.isHemisphereLight);
      hemi.color.set('#dceaf7');
      hemi.groundColor.set('#a1866e');
      hemi.intensity = .86;
      ${standalone ? '' : 'skyFill.intensity = 0;'}
      gpu.toneMappingExposure = 1;
      gpu.shadowMap.enabled = false;
    }
  }
`;

// Match the inspection parameters in the test browser only.
await page.route(/\/preview\.ts(?:\?.*)?$/, async (route) => {
  const response = await route.fetch();
  let body = await response.text();
  const standalone = body.includes('const resetView = () =>');
  const world = body.includes('async function changeView(next)');
  if (standalone || world) {
    assert.ok(body.includes('gpu.render(scene, camera);'));
    body = body.replace('gpu.render(scene, camera);', comparisonPose(standalone) + 'gpu.render(scene, camera);');
    body = body.replace('document.body.dataset.state = "ready";', `
      window.reviewDraw = (pose, matched) => {
        window.reviewPose = pose;
        window.reviewLight = matched;
        draw();
        return window.reviewCamera;
      };
      window.reviewGeometry = () => {
        let hash = 2166136261;
        const update = (attribute, length = attribute.array.length) => {
          const array = attribute.array;
          const bytes = new Uint8Array(array.buffer, array.byteOffset, length * array.BYTES_PER_ELEMENT);
          for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619);
        };
        fort.group.traverse(child => {
          if (!child.geometry) return;
          for (const attribute of Object.values(child.geometry.attributes)) update(attribute);
          update(child.geometry.index);
          if (child.instanceMatrix) update(child.instanceMatrix, child.count * 16);
        });
        return hash >>> 0;
      };
      document.body.dataset.state = "ready";
    `);
    assert.ok(body.includes('window.reviewDraw'));
  }
  await route.fulfill({ response, body });
});

const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const canvas = page.locator('canvas');
const snapshot = () => canvas.evaluate(e => ({ ...e.dataset, width: e.width, height: e.height }));

async function open(port, query, view = 'entrance') {
  await page.goto('http://127.0.0.1:' + port + '/?' + query + '&view=' + view + '&dpr=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 32000 });
  assert.equal(await page.locator('body').getAttribute('data-state'), 'ready', await page.locator('#status').textContent());
  const meta = await snapshot();
  assert.match(meta.renderer, /NVIDIA.*5060/i);
  assert.deepEqual([meta.width, meta.height], results.viewport);
  return meta;
}

async function save(name) {
  await settle();
  if (capture) await page.screenshot({
    path: resolve(output, name + '.jpg'), type: 'jpeg', quality: 96,
    style: 'header, #panel, #hud { visibility: hidden }',
  });
}

async function draw(pose, matched) {
  const camera = await page.evaluate(([pose, matched]) => window.reviewDraw(pose, matched), [pose, matched]);
  for (const [values, expected] of [[camera.position, pose[0]], [camera.target, pose[1]]]) {
    for (const [i, value] of values.entries()) assert.ok(Math.abs(value - expected[i]) < 1e-8);
  }
  assert.equal(camera.fov, pose[2]);
  return camera;
}

async function choose(view) {
  const previous = +(await snapshot()).frames;
  await page.locator('#views').selectOption(view);
  await page.waitForFunction(([view, previous]) => {
    const { dataset } = document.querySelector('#terrain');
    return dataset.view === view && +dataset.frames > previous;
  }, [view, previous]);
  return snapshot();
}

const redShader = shaders => shaders.find(shader => shader.course);

try {
  for (const [name, [port, query]] of Object.entries(checkpoints)) {
    const meta = await open(port, query);
    const diagnosis = ['v4', 'a', 'b', 'c'].includes(name);
    await draw(views.bastion, false);
    await save(name + '-bastion-native');
    for (const [view, pose] of Object.entries(views)) {
      if (diagnosis && !['bastion', 'joint'].includes(view)) continue;
      await draw(pose, true);
      await save(name + '-' + view);
    }
    const shaders = await page.evaluate(() => window.masonryShaderEvidence());
    const red = redShader(shaders);
    if (name !== 'v4') {
      assert.ok(red?.close && red.equalized);
      for (const key of ['normalCourse', 'normalDetail', 'baseMipBias', 'linearCourse', 'linearDetail', 'distanceEqualized']) {
        assert.equal(red[key], name === 'r2', name + ' ' + key);
      }
      if (name === 'r2') assert.match(red.normalized, /uFortOrigin.*uFortScale/);
    }
    const geometry = port === 4077 ? await page.evaluate(() => window.reviewGeometry()) : undefined;
    results.samples[name] = { meta, shaders, geometry };
    console.log('Captured ' + name + ' on ' + meta.renderer);
  }

  const { r1, r2 } = results.samples;
  assert.equal(r1.geometry, r2.geometry);
  assert.equal(r2.meta.masonry, 'r2');
  for (const key of ['camera', 'fov', 'entranceSource', 'model', 'fortBounds', 'fortTriangles', 'fortDrawCalls',
    'fortTextures', 'textures', 'siteOrigin', 'fortOrigin', 'localContactError']) {
    assert.equal(r1.meta[key], r2.meta[key], key);
  }

  for (const version of ['r1', 'r2']) {
    const query = 'scale=2.5' + (version === 'r1' ? '&masonry=r1' : '');
    const overview = await open(4077, query, 'wide');
    assert.equal(overview.representation, 'regional');
    assert.equal(overview.activeScale, '2.5');
    await save(version + '-regional-overview');
    const local = await choose('entrance');
    assert.equal(local.representation, 'local');
    assert.equal(local.activeScale, '1');
    await save(version + '-local-entrance');
    const rounds = [];
    for (let i = 0; i < 3; i++) {
      const regional = await choose('wide');
      const current = await choose('entrance');
      rounds.push([regional.geometries, current.geometries, regional.textures, current.textures]);
      assert.equal(regional.activeScale, '2.5');
      assert.equal(current.activeScale, '1');
      assert.equal(current.fortOrigin, '0,0,0');
      assert.equal(regional.fortOrigin, overview.siteOrigin);
    }
    assert.deepEqual(rounds[0], rounds[2]);
    await draw(views.bastion, true);
    await save(version + '-switch-local');
    await choose('wide');
    const regionalCamera = await draw(views.bastion, true);
    await save(version + '-switch-regional');
    assert.equal(regionalCamera.scale, 2.5);
    const idle = await snapshot();
    await page.waitForTimeout(300);
    assert.equal((await snapshot()).frames, idle.frames);
    assert.deepEqual(await canvas.evaluate(element => {
      window.dispatchEvent(new PageTransitionEvent('pagehide'));
      return [element.dataset.released, element.getContext('webgl2').isContextLost()];
    }), ['true', true]);
    results.switches[version] = { overview, local, rounds, regionalCamera };
  }
  assert.deepEqual(results.switches.r1.rounds, results.switches.r2.rounds);
  assert.deepEqual(errors, []);
  if (capture) await writeFile(resolve(output, 'measurements.json'), JSON.stringify(results, null, 2) + '\n');
  console.log('Matched masonry renders and shader features, unchanged R1 geometry, stable scale switching and disposal.');
} finally {
  await browser.close();
}
