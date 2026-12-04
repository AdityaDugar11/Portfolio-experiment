# Phase 05.4A verification

## Scoped TypeScript

`./node_modules/.bin/tsc --noEmit -p artifacts/rajasthan-world/code-first-phase-05-4a/tsconfig.json` exited 0 on final source. An initial pass surfaced tuple and WebGL2 context types, corrected before rendering.

## Guarded build

`python3 artifacts/rajasthan-world/code-first-phase-05-4a/run-guarded.py build` exited 0. Vite built the isolated target in 824 ms. The entry is 534.10 kB, or 139.90 kB gzip. Vite emitted its standard chunk-size warning. The output is in the isolated, ignored `dist/`.

## Hardware Chrome and mobile emulation

With the guarded preview on port 4078, `WAYLAND_DISPLAY=wayland-0 PHASE054A_WRITE_REVIEW=1 python3 artifacts/rajasthan-world/code-first-phase-05-4a/run-guarded.py verify` exited 0. Chrome 158.0.8127.88 used WebGL2 on an NVIDIA GeForce RTX 5060 Laptop GPU through ANGLE. The final run reported zero unexpected browser, network or shader errors. Earlier inspection runs exposed a favicon 404 and a stopped preview listener. The favicon entry and combined guarded preview/verification run resolved them.

- Tested all eight fixed desktop poses, slow and fast zoom with reverse input, reset, idle redraw behavior, texture and geometry residency across poses, and a 1920 × 1200 capped buffer at 2560 × 1600 CSS pixels.
- Tested emulated Pixel 7 touch input, reset and reduced motion at 390 × 844 CSS pixels. The captured buffer was 585 × 1266. The same desktop hardware drove the emulation.
- Tested deliberate context loss, disposal and the no-WebGL fallback. The verifier inspected the browser-submitted GLSL for metre-scale coordinates, calibrated linear albedo, derivative-filtered courses and sampled normal detail.

## Visual evidence

The [contact sheet](review/contact-sheet.jpg) and [individual captures](PROGRESS.md#review-the-exterior) document the final hardware render. The northeast overview approximates the Rajasthan Tourism aerial's viewing direction and relative ordering of the upper northern mass, exposed east works and long southern ridge. The [north-up frame](review/plan.jpg) makes the upper and lower outlines independently reviewable.

The [close-up](review/masonry.png) shows horizontal beds, staggered joins and stone-face relief on a curved drum. The neighboring wall retains courses and a projecting string course. On the central drum, a 240 × 370 px crop starting at (450, 255) measured 11.04 grayscale levels of high-pass standard deviation after subtraction of a 3 px Gaussian blur. This describes visible local variation in the final screenshot. It is not a before/after improvement percentage or an accuracy measurement.

The rock slope, buttressed foundations, ascent and palace courts are visually readable at inspection distance. The outcrops and scrub remain simplified, and some masonry-to-rock interfaces are abrupt under close inspection. The elevation datum, gate placements, roof details, and historic footprint are approximations. Physical mobile and long-run thermal performance remain unmeasured.

## Residency and timing

| View | Canvas pixels | Triangles | Draws | CPU submit median / p95 | GPU elapsed median / p95 |
| --- | --- | ---: | ---: | ---: | ---: |
| Elevated northeast | 1440 × 960 | 764,452 | 22 | 0.30 / 0.40 ms | 1.42 / 2.54 ms |
| Rocky foundations | 1440 × 960 | 763,900 | 19 | 0.10 / 0.40 ms | 1.04 / 1.79 ms |
| Palace court | 1440 × 960 | 764,452 | 22 | 0.20 / 0.20 ms | 1.41 / 2.23 ms |
| Masonry close-up | 1440 × 960 | 763,900 | 19 | 0.10 / 0.20 ms | 1.18 / 1.40 ms |
| Mobile emulation | 585 × 1266 | 764,452 | 22 | 0.20 / 0.40 ms | 0.81 / 1.18 ms |

The renderer reported 22 resident geometries and 10 resident textures across every pose. The texture count comprises nine 1024² source maps and one 2048² shadow texture. Nine uncompressed RGBA8 source maps with full mip chains would occupy approximately 48 MiB. Three.js provides a residency count and does not expose exact device allocation bytes. Twelve warmed renders per pose were sampled using `performance.now()` around submission and `EXT_disjoint_timer_query_webgl2` for GPU time. Timing omits the one-time shadow render and does not include display compositing. First render after starting the preview module took 2.33 s desktop and 1.85 s in mobile emulation. [Raw measurements](review/measurements.json)

| Guarded profile | Minimum host RAM available | Peak task-scope RAM | Peak whole-device VRAM during polling |
| --- | ---: | ---: | ---: |
| Mehrangarh build | 8,007 MiB | 211.8 MiB | 2,234 MiB |
| Mehrangarh Chrome verification | 7,129 MiB | 562.3 MiB | 2,572 MiB |
| Junagarh R2 regression | 6,830 MiB | 786.9 MiB | 2,781 MiB |
| Frozen terrain and standalone history regression | 6,961 MiB | 750.7 MiB | 2,852 MiB |

Guarded build and browser verification jobs ran sequentially. Each profile used the existing Fedora user scopes and pressure guard. The VRAM column covers the whole GPU during the scope's sampled run. It cannot attribute GPU memory to a specific scene.

## Protected baselines

| Check | Result |
| --- | --- |
| Initial checkout | `git status --short --branch` showed clean `main`. `git rev-parse --short HEAD` returned `9b3e26b`. |
| Accepted Junagarh R2 | Original guarded `code-first-phase-05-3d/run-guarded.py verify-r2` exited 0 on hardware Chrome with capture writing disabled. Its historical shader, geometry, matched poses, scale switching and disposal checks passed. |
| Frozen terrain and standalone Junagarh | Original guarded `code-first-phase-05-3a/run-guarded.py verify-baselines` exited 0. The existing frozen captures passed their checksum checks. Six original standalone Junagarh scripts ran in order and their capture output stayed in scratch. |
| Git integrity | `git diff --check` and the diff against `9b3e26b` excluding only the five governance documents returned 0 for tracked files. This covers the original assets, dependency files, production pages, terrain and anchor data, and all 256 tracked historical review files. |

Task-owned listeners on ports 4073–4078 were stopped after verification. The checkout remains at `9b3e26b`.
