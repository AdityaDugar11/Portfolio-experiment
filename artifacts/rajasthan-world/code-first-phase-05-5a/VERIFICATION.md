# Phase 05.5A verification

Checks ran sequentially on Fedora with the RTX 5060 Laptop GPU. The original project guards applied the Vite, TypeScript and Chrome memory limits. Preview servers and the verification browser were stopped after the run.

## Scoped TypeScript

`python3 artifacts/rajasthan-world/code-first-phase-05-5a/run-guarded.py typecheck` passed with no diagnostics. The scope peak was 239.5 MiB.

## Guarded build

`python3 artifacts/rajasthan-world/code-first-phase-05-5a/run-guarded.py build` passed in 1.18 s. The isolated JS bundle was 718.00 kB minified, 197.13 kB gzip. Vite emitted its chunk-size advisory. Build scope peak was 299.4 MiB.

## Hardware Chrome and WebGL2

`PHASE055A_WRITE_REVIEW=1 python3 artifacts/rajasthan-world/code-first-phase-05-5a/run-guarded.py verify` passed in Chrome 158.0.8127.88 on Wayland with the existing Playwright installation. The run used the guarded regional 05.3D, standalone 05.4D and 05.5A servers on ports 4077, 4081 and 4082. The context reported WebGL2 on ANGLE and the NVIDIA GeForce RTX 5060 Laptop GPU. The verification checked no stationary redraws, graphics-context loss, disposal and reload.

On this host the verifier used `WAYLAND_DISPLAY=wayland-0` and `PLAYWRIGHT_MODULE=/home/adityadugar/.local/lib/node_modules/omniroute/node_modules/playwright`. The preview command and controls are recorded in [PROGRESS.md](PROGRESS.md).

## Browser console and resources

All requested resources loaded. The final run reported no unexpected HTTP, request, JavaScript or console errors. Shader-source hooks observed the 05.4D ashlar RGB path with normal and roughness samplers, local-metre weathering in the integrated stone shader, the rock normal blend, and Junagarh R2's existing close and course material response. The [frontal render](review/frontal.jpg) and [masonry crop](review/masonry.jpg) show actual visible stone detail.

## Anchor and framing validation

The verifier checked both X/Z anchor pairs directly against committed Chapter 01 and 02 data at each tested scale. The north-up view places Mehrangarh south and west of Junagarh. All three candidate shots used exactly the same camera, target, 44° FOV and 1440 × 960 desktop buffer. The historical and new full-map overview pose and FOV also match. The integrated frontal comparison matched standalone position, target and FOV after reversing the 170× display transform to native coordinates. [North-up capture](review/north.jpg) · [Scale comparison](review/scale-comparison.jpg) · [Matched frontage](review/architectural-comparison.jpg)

## Terrain and approach inspection

At 170×, the regional roof grew from 282,337 to 443,925 triangles with 68,282 changed height samples in two tiles. The largest added elevation is 20.74 regional scene units. A sample of vertices along the modeled crest and garden boundary differs from the standalone hill by a mean of 0.55 native m and a maximum of 5.26 m near the western garden edge. These are terrain-height comparisons at discrete points. The bridge-center grade lands about 0.12 native m below the stone deck. The junction shows a visible road-to-stone lip at ground level. The elevated and ground captures show one continuous terrain roof around the ridge, with pale soil recurring toward the plain and native rock at the wall foot. No exposed rectangular patch or doubled ground appeared in the inspection views. The wide shots still show a strong dark rock shoulder. The road grades, visible as light branches in the aerial views, are scenic and unsurveyed. [Regional close-up](review/close.jpg) · [Mountain side](review/mountain.jpg) · [Bridge contact](review/approach.jpg) · [Jai Pol](review/jai.jpg)

## Combined rendering cost

Draw calls, submitted triangles, and texture counts are the renderer's visible-frame counters. Hardware GPU time comes from non-disjoint WebGL timer queries. The new measurements use 18 timed frames after two warmup frames per sampled pose. The historical regional viewer exposes 12 sample timings through its own render loop. The earlier 05.4D benchmark is a separate standalone run. Its figures and this run's matched screenshot are both shown to distinguish camera and workload.

| Hardware capture | Triangles | Draw calls | Resident textures | Median GPU ms | p95 GPU ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 05.3D regional map baseline | 641,728 | 54 | 32 | 2.44 | 2.82 |
| 05.5A full regional map | 1,168,130 | 87 | 42 | 2.76 | 6.84 |
| Both forts · 135× | 1,127,030 | 81 | 42 | 3.13 | 4.91 |
| Both forts · 170× | 1,123,878 | 81 | 42 | 3.11 | 4.81 |
| Both forts · 205× | 1,092,148 | 81 | 42 | 3.11 | 5.30 |
| 05.5A frontal | 1,183,466 | 55 | 42 | 2.43 | 2.94 |
| 05.5A ground approach | 1,173,646 | 50 | 42 | 1.64 | 2.65 |
| 05.5A emulated mobile frontal | 1,204,151 | 52 | 42 | 1.53 | 2.54 |
| 05.4D standalone matched capture in this run | 767,032 | 36 | 11 | — | — |
| 05.4D earlier standalone benchmark | 767,284 | 37 | 11 | 2.29 | 3.33 |

The combined overview submits 526,402 more triangles, 33 more draws and ten more resident textures than the 05.3D map. It includes both complete fort exteriors, the locally refined roof, the native ledges and trees, and the existing regional environment. The far views leave out Mehrangarh's fine ground scrub, and regional vegetation retains camera-based detail and culling. The different candidate counts reflect the sampled roof and view frustum. The transient wide-map p95 increased more than its median. The final desktop run measured 0.90 ms median / 1.40 ms p95 CPU preparation and submission for that view, and 1.10 / 1.70 ms for the frontal view. The 170× desktop session's startup through first render was 5.27 s. [Machine-readable samples](review/measurements.json)

## RAM and VRAM

The values below are machine-wide snapshots. Other running applications contribute to them. Chrome, Playwright and test processes together peaked at 1,075.6 MiB in the verification scope. The guard observed a minimum of 6,992 MiB available system RAM and a peak of 3,437 MiB total NVIDIA VRAM use during the final run.

| Stage | Available system RAM MiB | Total NVIDIA VRAM used MiB |
| --- | ---: | ---: |
| Empty verification browser | 8,147 | 2,755 |
| Historical regional map | 7,605 | 3,311 |
| Combined two-fort view | 7,282 | 3,395 |
| Combined frontal | 7,179 | 3,437 |

## Mobile emulation

Playwright's iPhone 13 profile exercised the real hardware Chrome WebGL2 pipeline with a mobile viewport. The canvas backing was 585 × 996 at DPR 1.5. Both selects were visible, and the wide and frontal presets rendered. The full map fits the portrait viewport. The tighter frontal crop prioritizes the gateway and middle palace ranges and cuts into the far edges. No physical mobile hardware was tested. [Mobile wide](review/mobile-overview.jpg) · [Mobile frontal](review/mobile-frontal.jpg)

## Frozen terrain regression

`python3 artifacts/rajasthan-world/code-first-phase-05-3a/run-guarded.py verify-baselines` passed with the protected terrain and Junagarh standalone services on 4073 and 4074. The original check verified the four frozen Phase 05.1F.4 captures by SHA-256 and ran the historical Junagarh checks in scratch storage.

## Junagarh R2 regression

`PHASE053D_WRITE_R2=0 python3 artifacts/rajasthan-world/code-first-phase-05-3d/run-guarded.py verify-r2` passed across the guarded 4074–4077 services. It checked matched masonry, shader features, retained R1 geometry, resource-stable scale switching and disposal. The combined preview also compiled the R2 shader and verified both its unchanged anchor and the same 153,618 model triangles.

## Historical previews and production file integrity

`git diff --exit-code d0636db -- .` with exclusions for the five changed continuity and world-spec records reported no protected tracked differences. The only new non-ignored paths belong to the isolated 05.5A folder. The check covers production code and assets, frozen caches, original imagery, Junagarh R2 and historical integrations, and standalone 05.4A–D source and captures. `git diff --check` passed. HEAD remains at the verified starting commit.

## Visual evidence

The final hardware captures were inspected at regional, architectural, terrain, close-range and mobile scales. Contact sheets contain the captured frames resized for comparison. No supplied owner image is included. [Regional contact sheet](review/regional-contact-sheet.jpg) · [Scale comparison](review/scale-comparison.jpg) · [Standalone comparison](review/architectural-comparison.jpg)
