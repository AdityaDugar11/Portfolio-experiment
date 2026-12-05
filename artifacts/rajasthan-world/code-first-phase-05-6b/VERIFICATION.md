# Phase 05.6B verification

Final hardware verification used Chrome 158.0.8127.88 with ANGLE hardware WebGL2 on an RTX 5060 Laptop GPU, the existing Playwright installation and Wayland. Commands below were run from the repository root. Date: 5 December 2026.

## Scoped TypeScript

`./node_modules/.bin/tsc --noEmit -p artifacts/rajasthan-world/code-first-phase-05-6b/tsconfig.json` exited 0.

## Guarded build

`python3 artifacts/rajasthan-world/code-first-phase-05-6b/run-guarded.py build` exited 0. Vite 6.4.5 built the two entries in 1.51 s. The preview loads 554.58 kB of JavaScript across its entry and shared module, or 149.22 kB gzip. The separate diagnostic chunk adds 6.20 kB JS or 3.03 kB gzip when opened.

## Guarded preview

`python3 artifacts/rajasthan-world/code-first-phase-05-6b/run-guarded.py preview` served `http://127.0.0.1:4084/`. The archived preview was served by its original guard on port 4083 during the final read-only comparison. The preview stop commands exited 0. The guard reported service termination on SIGTERM as 143.

## Checkpoint A · architectural render

`PHASE056B_SMOKE=1 WAYLAND_DISPLAY=wayland-0 python3 artifacts/rajasthan-world/code-first-phase-05-6b/run-guarded.py verify` exited 0 after aligning the new battered wall widths with the footing sample points. The hardware contact sheet was inspected before the material change. The foreground changed from a shallow portal between short cylinders to a stepped, taller gateway with an upper gallery and flanking taluses. The first camera placed the gateway too low, so the calibrated cinematic lens shifted the relationship of the gate to the summit. The exact 05.6A view remained available as another preset. [Checkpoint A](review/checkpoint-a/architecture.jpg)

## Checkpoint B · material diagnostic

`PHASE056B_DIAGNOSTIC=1 WAYLAND_DISPLAY=wayland-0 python3 artifacts/rajasthan-world/code-first-phase-05-6b/run-guarded.py verify` exited 0. Hardware rendered all nine combinations with fixed geometry, light, camera and exposure within each distance. The five specimens show flat rubble, a battered drum, dressed arch, palace lime finish and exposed rock. The 21-course candidate improved coursing but made the mortar too prominent at close range. The selected 26-course version reduced the contrast and width of joints and continued to read as stone in the medium facade views. Individual joints resolve less clearly in the hero-equivalent samples. The early rock specimen rendered black due to a missing vertex colour attribute. The evidence linked here is from the corrected diagnostic. [Material contact sheet](review/material-diagnostic.jpg) · [Diagnostic camera calibration](review/diagnostic/calibration.json)

## Checkpoint C · environment

The hardware smoke check rendered all six checkpoint poses after the new geology and planting. Inspection exposed overly sparse foliage directly below the gate, a compressed court read and the inherited lower road cutting across the new staircase landscape. The final pass added seeded understory clusters and bedrock beside the stair, adjusted the axial pose, and confined the winding lower road to the documented Ram Pol view. The documented preset restores the original approach grade with a small local terrain patch. Triplanar sampling reduces streaks on steep cuts. [Terrain inspection](review/terrain.jpg) · [Woodland inspection](review/forest.jpg)

## Checkpoint D · hardware browser

`PHASE056B_BASELINE_URL=http://127.0.0.1:4083/ WAYLAND_DISPLAY=wayland-0 python3 artifacts/rajasthan-world/code-first-phase-05-6b/run-guarded.py verify` exited 0. The final verifier rendered 19 presets with no unexpected browser, console or resource errors. It exercised orbit, zoom in both directions, reset, idle drawing, capped resize, context-loss recovery, explicit disposal and WebGL denial fallback. After disposal, renderer counters showed zero geometries and textures. Repeated setup across desktop and mobile agreed on deterministic site data and vegetation. The minimum sampled F1 and precinct wall toe overlap was 2.2 m. The anchor matched the canonical JSON.

The Pixel 7 emulation checked portrait framing, reduced motion and touch orbit. Touch activation of Reset used a browser-input contact at the actual button, observed a touch pointer release on it, and restored the exact pre-orbit eye position. The implementation handles a touch release within the button and preserves click activation for mouse and keyboard. Physical mobile hardware remains untested. The two emulated captures used a 619 × 1,258 buffer at DPR 1.5. A desktop 2,300 × 1,630 CSS resize capped the drawing buffer at 1,710 × 1,212.

## Cameras and visual evidence

The fixed comparison uses eye `[207,133,257]`, target `[148,107,162]`, 43° vertical FOV and 1,440 × 960 at DPR 1 for both scenes. The baseline uses its 1.10 exposure and the reconstruction its 1.13 exposure. The owner image has no known camera data. The cinematic pose uses eye `[260,139.4,320]`, target `[118,88.4,131]`, 36.4° vertical FOV and exposure 1.13. The latter provides an axial composition for visual comparison, with individual frame proportions intact. Every 05.6B capture records pose and buffer information in the raw measurements.

The final entrance and wall depth, additional middle terraces, occupied skyline, stone scale and more varied canopies are visible at the fixed camera. The supplied image still has greater palace breadth and ornament, denser and less regular forest cover, more varied geological forms and more natural tonal separation. The side and rear captures include the site geometry and show the simplified backs of summit ranges. The contact sheet and dedicated comparisons document a substantial reconstruction with remaining visual limitations.

[Public contact sheet](review/contact-sheet.jpg) · [Fixed phase camera](review/fixed-camera-comparison.jpg) · [Private three-way owner comparison](private-review/three-way-comparison.jpg) · [Wall alignment](review/wall-alignment.jpg)

## Performance

The original baseline was rerun with the same hardware, viewport, eye, target and FOV as 05.6B matched. Exposure and scene lighting are each phase's archived or selected setting. The measurements used four warmup draws and 20 valid elapsed GPU timer queries per view around `renderer.render`. Cached shadow regeneration, browser compositing and input/display latency are outside the sample. GPU timer results do not establish FPS or production frame time.

| View | Triangles | Draws | Resident geometries | Textures | GPU median | GPU p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 05.6A hero · rerun | 1,139,418 | 61 | 64 | 14 | 1.16 ms | 1.37 ms |
| 05.6B matched camera | 1,563,578 | 70 | 76 | 15 | 1.88 ms | 2.02 ms |
| 05.6B cinematic hero | 1,565,898 | 75 | 76 | 15 | 2.03 ms | 2.22 ms |
| 05.6B full site | 1,566,842 | 78 | 94 | 15 | 1.77 ms | 2.12 ms |
| 05.6B frontal entrance | 1,563,578 | 70 | 94 | 15 | 1.83 ms | 2.25 ms |
| 05.6B summit | 1,523,962 | 42 | 94 | 15 | 1.66 ms | 2.03 ms |
| 05.6B mobile entrance · emulated | 1,563,566 | 69 | 76 | 15 | 1.45 ms | 1.77 ms |

At fixed framing, triangle count grew 37.2% and calls grew from 61 to 70. The near terrain and instance groups have wider bounds than the hero camera. The scene contains 13,370 tree instances, 3,314 shrubs and 1,809 rocks. During Checkpoint C, reducing branch sides, leaf cards and redundant rock instances lowered submitted hero counts from about 1.98 million to about 1.57 million. The remaining additional geometry represents the revised terrain, layered entrance and courts and the denser seasonal landscape.

The 15 generated textures include nine 1,024-square channels, five 512-square maps and a 256-square leaf texture. Estimated RGBA8 mip-chain footprint is 55.0 MiB. The separate 3,072-square shadow map and driver allocations are excluded.

Desktop first render took 4.86 s, compared with 2.05 s for the same-session 05.6A rerun. Mobile emulation took 5.05 s. These include module and scene initialization, texture generation and the first shadow draw. For the cinematic hero, CPU submission median and p95 were 0.50 and 0.70 ms. Verification draw intervals were 33.30 and 33.40 ms and include scheduling and timer polling. They are measurement-loop intervals. [Raw measurements](review/measurements.json)

## Protected regression runs

Protected baseline outcomes are recorded individually below. Historical capture-writing flags were unset. The frozen verifier used its original scratch-copy workflow.

### Frozen terrain and historical Junagarh

`python3 artifacts/rajasthan-world/code-first-phase-05-3a/run-guarded.py verify-baselines` exited 0.

### Junagarh R2

`python3 artifacts/rajasthan-world/code-first-phase-05-3d/run-guarded.py verify-r2` exited 0.

### Mehrangarh standalone

`python3 artifacts/rajasthan-world/code-first-phase-05-4d/run-guarded.py verify` exited 0.

### Mehrangarh regional at 170×

`python3 artifacts/rajasthan-world/code-first-phase-05-5a/run-guarded.py verify` exited 0.

### Kumbhalgarh 05.6A

The read-only 4083 hardware rerun checked the archived camera, exact canonical anchor, GPU timing and disposal inside the 05.6B verifier. This check exited 0 and had no capture write path.

## Guarded memory

| Scope | Minimum available host RAM | Peak task-scope RAM | Peak sampled device VRAM |
| --- | ---: | ---: | ---: |
| Build | 6,746 MiB | 238.7 MiB | 2,347 MiB |
| Diagnostic-run preview | 6,506 MiB | 80.8 MiB | 2,424 MiB |
| Archived preview | 6,055 MiB | 68.5 MiB | 3,132 MiB |
| Full hardware verifier | 6,050 MiB | 672.1 MiB | 3,139 MiB |
| Material diagnostic | 6,522 MiB | 375.6 MiB | 2,413 MiB |
| Frozen baseline | 6,087 MiB | 723.2 MiB | 3,180 MiB |
| Junagarh R2 | 5,704 MiB | 794.2 MiB | 2,984 MiB |
| Mehrangarh 05.4D | 6,747 MiB | 618.9 MiB | 2,706 MiB |
| Mehrangarh 05.5A | 6,349 MiB | 1,067.5 MiB | 3,010 MiB |

The VRAM samples describe total device usage, including other applications and concurrently served lightweight previews. They do not estimate exclusive scene allocations.

## Git and process cleanup

`git diff --check` exited 0. Excluding the five Page 02 and continuity edits, tracked content matched `02793cf8dc1d2fe050d73c3c18f5daecd288e60d`. The new public paths were confined to the isolated phase. The private sheets passed `git check-ignore`. Both local and remote `main` ended at the same verified checkpoint. All Chrome instances and preview services started for this phase were closed. No listeners remained on the used preview ports.
