import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const source = fileURLToPath(new URL('../code-first-phase-05-8b/architecture.ts', import.meta.url));
const compiled = await build({
  entryPoints: [source],
  write: false,
  bundle: true,
  format: 'esm',
  platform: 'node',
  plugins: [{
    name: 'expose-original-gateway',
    setup(context) {
      context.onLoad({ filter: /code-first-phase-05-8b\/architecture\.ts$/ }, async ({path}) => ({
        contents: await readFile(path, 'utf8') + '\nexport { surajPol };',
        loader: 'ts',
      }));
    },
  }],
});
const { surajPol } = await import('data:text/javascript;base64,' + Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const matte = new THREE.MeshStandardMaterial({ name: 'comparison clay', color: 0xbab0a3, roughness: 0.88 });
const materials = new Proxy({}, { get: () => matte });
const gateway = surajPol().finish(materials, 'archived_suraj_pol');

// Node has Blob but lacks the asynchronous FileReader used by GLTFExporter.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};
const binary = await new GLTFExporter().parseAsync(gateway, { binary: true });
await writeFile(new URL('evidence/phase-05-8b-gate.glb', import.meta.url), new Uint8Array(binary));
