# Phase 05.6A verification

Final run on 5 December 2026. Commands were run from the repository root.

## Scoped TypeScript

`./node_modules/.bin/tsc --noEmit -p artifacts/rajasthan-world/code-first-phase-05-6a/tsconfig.json` exited 0.

## Guarded build

`python3 artifacts/rajasthan-world/code-first-phase-05-6a/run-guarded.py build` exited 0. Vite 6.4.5 reported 847 ms and a 538.41 kB JavaScript chunk, 142.06 kB gzip. The HTML was 1.66 kB. Vite emitted its standard warning for a JavaScript chunk larger than 500 kB.

## Guarded preview

`python3 artifacts/rajasthan-world/code-first-phase-05-6a/run-guarded.py preview` reached Vite ready in 86 ms and served `http://127.0.0.1:4083/`. The runner's explicit `stop` exited 0 after checks. The running preview service terminated on SIGTERM, which the inherited guard reports as 143.

## Hardware browser verification

`WAYLAND_DISPLAY=wayland-0 python3 artifacts/rajasthan-world/code-first-phase-05-6a/run-guarded.py verify` exited 0. Chrome 158.0.8127.88 used ANGLE WebGL2 on the NVIDIA GeForce RTX 5060 Laptop GPU. The verifier used the existing Playwright installation. It observed successful initialization, all 14 presets, zero unexpected console, resource or browser errors, orbit, bidirectional zoom, reset, stable idle rendering, and working WebGL denial messaging. A forced context loss and restoration rendered again, followed by explicit disposal to zero resident geometries and textures. At a 2,300 × 1,630 CSS viewport, the drawing buffer was capped at 1,710 × 1,212.

Pixel 7 emulation exercised portrait framing, touch orbit, reset and the reduced-motion preference. The final reset assertion used browser click activation after the touch drag. A prior immediate synthetic tap after the drag timed out. Physical mobile hardware and touch activation of the reset button were unverified. Mobile capture backing was 619 × 1,258 at DPR 1.5.

The browser compared the exact canonical anchor JSON, repeated deterministic site samples and vegetation counts between desktop and mobile, checked sampled wall footings against the rendered ground, and checked the relative approach, terrace and summit heights. The minimum sampled wall-toe overlap was 1.89 m. This sampling and the rendered views cover contact at the inspected locations. Buried geometry and every point along the remote wall were outside exhaustive collision testing. [Hardware contact sheet](review/contact-sheet.jpg) · [Wall alignment](review/wall-alignment.jpg)

## Performance

Warmed samples are GPU elapsed queries around `renderer.render`, with four warmup draws and 20 valid samples per measured view. The measurements exclude the cached shadow build, browser composition and input-to-display latency. Startup is navigation through the first submitted browser render, at 2.48 s desktop and 2.65 s in mobile emulation.

| View | Triangles | Draws | Resident geometries | Resident textures | GPU median | GPU p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hero | 1,139,418 | 61 | 64 | 14 | 1.12 ms | 1.32 ms |
| Full site | 1,141,242 | 67 | 67 | 14 | 1.03 ms | 1.08 ms |
| Ram Pol | 1,137,354 | 52 | 67 | 14 | 0.91 ms | 1.10 ms |
| Summit palaces | 1,128,174 | 36 | 67 | 14 | 1.06 ms | 1.12 ms |
| Mobile entrance · emulated | 1,105,498 | 36 | 64 | 14 | 0.78 ms | 1.70 ms |

Desktop captures used 1,440 × 960 at DPR 1. The hero submits 14% more triangles than the provisional one-million target. The terrain is one continuous surface mesh, and the two canopy instance levels span a larger footprint than the hero frustum. This keeps draw calls down and keeps the slopes populated during reverse inspection. Region-level aggregation would need separate LOD work. Fourteen textures were resident. The thirteen 512 × 512 maps would consume about 17.3 MiB as RGBA8 with full mip chains. The 2,048-square shadow target and driver allocations are outside that estimate.

| Guarded profile | Minimum available host RAM | Peak task-scope RAM | Peak sampled total VRAM |
| --- | ---: | ---: | ---: |
| Build | 7,551 MiB | 206.6 MiB | 1,718 MiB |
| Preview | 6,749 MiB | 71.6 MiB | 2,193 MiB |
| Kumbhalgarh browser | 6,759 MiB | 609.7 MiB | 2,234 MiB |
| Frozen baseline | 6,559 MiB | 782.4 MiB | 2,596 MiB |
| Junagarh R2 | 6,329 MiB | 875.0 MiB | 2,289 MiB |
| Mehrangarh standalone | 6,629 MiB | 612.9 MiB | 2,105 MiB |
| Mehrangarh regional | 6,154 MiB | 1,122.0 MiB | 2,395 MiB |

The guard samples VRAM for the entire device. The differences between guard profiles reflect separate time windows and concurrent device activity. No exclusive VRAM or FPS figure was inferred. [Raw render timings, buffer settings and guard measurements](review/measurements.json)

## Frozen terrain regression

`python3 artifacts/rajasthan-world/code-first-phase-05-3a/run-guarded.py verify-baselines` exited 0. The original workflow checked the frozen terrain and historical Junagarh with scratch captures.

## Junagarh R2 regression

`python3 artifacts/rajasthan-world/code-first-phase-05-3d/run-guarded.py verify-r2` exited 0. Matched renders, R1 geometry, R2 material features, scale switching and disposal passed.

## Mehrangarh 05.4D regression

`python3 artifacts/rajasthan-world/code-first-phase-05-4d/run-guarded.py verify` exited 0 with the historical 05.4C and 05.4D guarded previews. The original verifier exercised the architectural presets, GPU timings, touch emulation and the matched historical view.

## Mehrangarh 05.5A regression

`python3 artifacts/rajasthan-world/code-first-phase-05-5a/run-guarded.py verify` exited 0 with Junagarh R2, the 05.4D native preview and the 05.5A regional preview. The original verifier exercised the regional comparison, 170× integration path, settled rendering and historical anchors. Historical capture-writing flags were unset for both Mehrangarh checks and Junagarh R2. All verification Chrome and preview processes launched for the phase were stopped. The preview ports were checked for listeners after shutdown.

## Visual inspection

The 14 captures and render-only sheet were inspected. The comparison with the actual owner attachment is in the local ignored directory. The ascending and returning walls, paired bastions and summit silhouette read from the intended angles. The landscape is greener than the initial render, with visible distant tree clusters, and still lacks the reference's dense nearby foliage and convincing layered geology. The gate and summit retain restrained, simplified silhouettes compared with the supplied image. Some far surfaces reveal sparse terrain sampling and repetitive materials. The technical pass supports inspection, with visual quality still below the reference target. [Hero](review/hero.jpg) · [Private composition](private-review/matched-comparison.jpg) · [Private silhouette](private-review/silhouette-comparison.jpg) · [Private masonry](private-review/material-comparison.jpg)

## Protected scope and repository checks

`git diff --check` exited 0. The diff against the starting commit with the five permitted Page 02 and continuity paths excluded was empty. New public files were confined to the isolated phase. The owner comparison folder passed `git check-ignore`. Local and remote `main` remained at `698757a5b41cf0d275797eefd182cc63d266510d`. The ending working tree contains the new phase and five tracked documentation edits.
