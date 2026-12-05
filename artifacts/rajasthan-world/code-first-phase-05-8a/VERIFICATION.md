# 05.8A verification

## Run

From the repository root:

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-8a/run-guarded.py typecheck
python3 artifacts/rajasthan-world/code-first-phase-05-8a/run-guarded.py build
python3 artifacts/rajasthan-world/code-first-phase-05-8a/run-guarded.py preview
python3 artifacts/rajasthan-world/code-first-phase-05-8a/run-guarded.py verify
python3 artifacts/rajasthan-world/code-first-phase-05-8a/make-review.py
```

The verifier uses the isolated preview at `http://127.0.0.1:4090/`. It writes raw frames and its JSON in the Git-ignored `private-review/frames/` directory. The review script uses those frames to produce the public set. Its optional `--reference` writes an owner-only comparison.

## Geometry, materials and renderer

The hardware check validates finite position, normal and UV buffers, in-range triangle indices, recorded native bounds, the four ordered terrace heights and the unchanged canonical anchor. It checks sRGB albedo, non-colour normal and roughness textures, required packed AO, mipmaps, anisotropy and material metalness. It observes shader linking, browser errors, texture requests and a valid rendered frame for every preset. The private comparison captures the same live scene without a reference-image background.

## Interaction and cleanup

Desktop Chrome checks preset selection, idle redraw, mouse orbit and reset. Pixel 7 touch emulation checks the default vertical framing, capped DPR, orbit, touch reset, forced WebGL context loss and restoration. The verifier then disposes the preview and confirms that its resource set and observed non-framebuffer texture allocations are empty. Physical mobile performance and other GPUs were outside the browser run.

## Captures and measurements

Guarded scoped TypeScript, production bundle and Chrome hardware verification passed. Vite reported its standard main-chunk-size warning. The RTX 5060 Laptop GPU backed both the desktop and emulated sessions.

| Metric | Desktop hero | Pixel 7 emulation |
| --- | ---: | ---: |
| Submitted triangles | 1,084,596 | 1,044,832 |
| Draw calls | 54 | 42 |
| Resident textures | 23 | 23 |
| Decoded texture estimate, MiB | 112.33 | 112.33 |
| Encoded compatible image assets, MiB | 5.80 | 5.80 |
| First valid draw, s | 2.23 | 1.94 |
| Warm GPU median, ms | 1.15 | 0.76 |
| Warm GPU p95, ms | 1.61 | 2.87 |

The verification scope peaked at 550.6 MiB. Minimum available host RAM was 6,275 MiB. Machine-wide NVIDIA memory peaked at 3,231 MiB. The pre/post SHA-256 audit matched all 1,549 protected paths, including the production routes, frozen world, historical phases, originals and private references.

- [Hardware captures](review/contact-sheet.jpg)
- [Outer gates and the inner Ganesh Pol threshold](review/entrance-candidates.jpg)
- [Mobile hardware emulation](review/mobile.jpg)
- [Raw measurement summary](review/measurements.json)

## Changed files in this phase

Preview and tooling — `.gitignore`, `architecture.ts`, `environment.ts`, `index.html`, `make-review.py`, `preview.ts`, `run-guarded.py`, `site.ts`, `tsconfig.json`, `verify.mjs`, `vite.config.mts`.

Documentation — `ARCHITECTURE.md`, `ASSET_LICENSES.md`, `MATERIALS.md`, `PROGRESS.md`, `REFERENCE_RESEARCH.md`, `VERIFICATION.md`.

Evidence under `review/` — `approach.jpg`, `chhatri-detail.jpg`, `contact-sheet.jpg`, `courtyard.jpg`, `defensive-walls.jpg`, `elevated-frontal.jpg`, `entrance-candidates.jpg`, `ganesh-pol.jpg`, `hero.jpg`, `hillside-lake.jpg`, `jaleb-chowk.jpg`, `jharokha-detail.jpg`, `masonry.jpg`, `measurements.json`, `mobile.jpg`, `overview.jpg`, `palace-facade.jpg`, `rear-overview.jpg`.
