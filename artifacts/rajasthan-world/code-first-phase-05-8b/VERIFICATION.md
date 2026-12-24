# Phase 05.8B verification

## Checks and browser evidence

From the repository root, use the guarded runner in this phase with the typecheck, build, preview and verify subcommands. Start the preview in its own terminal on port 4091 before the verification command. The build passed with Vite’s main-chunk-size warning. The compiled main chunk is 592.8 kB, about 160.3 kB gzip.

Obscura loaded the local preview with private networking enabled, reported WebGL 2 unavailable, and displayed the fallback. The required actual browser checks and evidence ran in Chrome 158.0.8127.88 on the RTX 5060 Laptop GPU with WebGL 2. The verifier recorded zero console, shader, image or network failures. It checked valid geometry attributes and indices, resource disposal and context restoration, texture channels, all 22 presets, desktop idle and orbit/reset, and Pixel 7 emulated touch, reset and context recovery. Mobile numbers describe desktop hardware in an emulated viewport.

Nine wall runs meet 13 sockets. All samples buried the footing by at least 1.09 m, and each wall walkway remains above sampled terrain. The browser cast a downward ray at all 13 sockets, measured all five stair and approach landings, and passed a sight ray through Suraj Pol, Chand Pol, both Singh thresholds and Ganesh Pol. These checks cover sampled positions; the hardware captures show the exterior construction from several angles.

[Fixed-camera hero](review/hero-before-after.jpg) · [Junction evidence](review/wall-junction-before-after.jpg) · [Hardware contact sheet](review/contact-sheet.jpg) · [Raw measurements](review/measurements.json)

## Performance

| Metric | Archived 05.8A desktop | 05.8B desktop | 05.8B Pixel 7 emulation |
| --- | ---: | ---: | ---: |
| Submitted triangles | 1,084,596 | 844,440 | 789,384 |
| Draw calls | 54 | 65 | 44 |
| Resident textures | 23 | 21 | 20 |
| Decoded textures, MiB estimate | 112.33 | 104.67 | 104.33 |
| Encoded images, MiB | 5.80 | 5.80 | 5.80 |
| First valid render, s | 2.23 | 1.99 | 1.88 |
| GPU median, ms | 1.15 | 1.18 | 0.60 |
| GPU p95, ms | 1.61 | 1.44 | 1.04 |

GPU timings use 18 warm elapsed-time queries per profile. Decoded texture storage excludes framebuffer attachments. The guard peaked at 550.6 MiB, with a minimum host available RAM of 7,676 MiB and machine-wide NVIDIA memory peaking at 2,309 MiB. The additional painted motif is a generated 256² texture. Geometry remains batched by material with instanced woodland.

## Protection and changed files

All 1,602 protected source files and reference paths matched before and after the run. The manifest digest is `8051ad495a5ab592113176e7ead0732129fdcbcbff38aabf3807ae67b5719d06`. This includes the frozen terrain and anchors, accepted Kumbhalgarh, both entrance variants, production routes and historical review artifacts. Git whitespace checks passed. Local and remote main were at `35a7a2c0ebc0ba93cf9325191c888e16003a7f5f` and the phase changes are local. The task’s temporary preview and browser processes were closed after capture.

Preview and tooling — `.gitignore`, `architecture.ts`, `connections.ts`, `environment.ts`, `index.html`, `make-review.py`, `masonry.ts`, `materials.ts`, `preview.ts`, `run-guarded.py`, `site.ts`, `tsconfig.json`, `verify.mjs`, `vite.config.mts`.

Documentation — `ARCHITECTURE.md`, `ASSET_LICENSES.md`, `CONNECTIVITY.md`, `MATERIALS.md`, `PROGRESS.md`, `REFERENCE_RESEARCH.md`, `VERIFICATION.md`, `VISUAL_DIAGNOSIS.md`.

Evidence under review/ — `architectural-diagnosis.jpg`, `architectural-massing.jpg`, `chand-pol.jpg`, `chhatri-detail.jpg`, `contact-sheet.jpg`, `defensive-wall-overview.jpg`, `elevated-frontal.jpg`, `full-palace-overview.jpg`, `ganesh-pol.jpg`, `geological-detail.jpg`, `hero-before-after.jpg`, `hillside-lake.jpg`, `jaleb-chowk.jpg`, `jharokha-detail.jpg`, `lake-facing-facade.jpg`, `masonry.jpg`, `measurements.json`, `mobile.jpg`, `private-court.jpg`, `rear-overview.jpg`, `reference-comparable-hero.jpg`, `suraj-pol.jpg`, `wall-connectivity-diagnostics.jpg`, `wall-junction-before-after.jpg`.

Continuity edits — `docs/PAGE_02_WORLD_SPEC.md`, `docs/continuity/CURRENT_STATE.md`, `docs/continuity/DECISION_LOG.md`, `docs/continuity/HANDOVER.md`, `docs/continuity/ROADMAP.md`.

The owner’s three-way comparison and raw hardware captures are available under the Git-ignored private-review directory.
