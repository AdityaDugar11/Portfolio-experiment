# Phase 05.6C verification

Run on 5 December 2026 from the repository root, using the existing Fedora guard and hardware Chrome 158.0.8127.88 via Wayland. The RTX 5060 Laptop GPU was the reported ANGLE WebGL2 renderer. The guard continues to enforce a 512 MiB preview hard cap, 1,536 MiB verification hard cap, at least 5,120 MiB available host RAM for the browser and a 180-second verification timeout.

## Scoped TypeScript

`./node_modules/.bin/tsc --noEmit -p artifacts/rajasthan-world/code-first-phase-05-6c/tsconfig.json` exited 0.

## Guarded build

`python3 artifacts/rajasthan-world/code-first-phase-05-6c/run-guarded.py build` exited 0. Vite reported 906 ms and 570.93 kB JavaScript for the preview and shared chunk (154.95 kB gzip). The separate diagnostic chunk is 2.26 kB. Vite emitted its standard shared-chunk size warning.

## Guarded preview

`python3 artifacts/rajasthan-world/code-first-phase-05-6c/run-guarded.py preview` reached ready on port 4085. The script exited after an explicit stop. The guard records the service's SIGTERM exit as 143 and the stop command returned 0. No 05.6C preview services remained.

## Controlled PBR diagnostic

`PHASE056C_DIAGNOSTIC=1 WAYLAND_DISPLAY=wayland-0 python3 artifacts/rajasthan-world/code-first-phase-05-6c/run-guarded.py verify` exited 0. All three material branches rendered identical seven-part geometry with matching optical settings. The refined repeat improved the visibility of the scanned courses over the source-scale candidate. The downsampled 1K normal was retained after fixed-geometry comparison with the 2K normal at close range. [Diagnostic sheet](review/material-diagnostic.jpg) · [Calibration and resource samples](review/diagnostic/calibration.json) · [Normal-resolution comparison](review/normal-resolution.jpg)

## Hardware browser and texture lifecycle

`PHASE056C_BASELINE_URL=http://127.0.0.1:4084/ WAYLAND_DISPLAY=wayland-0 python3 artifacts/rajasthan-world/code-first-phase-05-6c/run-guarded.py verify` exited 0. The browser exercised every original desktop and mobile pose, six supplementary inspection poses, zoom and reverse zoom, orbit and reset, resize bounds, idle drawing, reduced motion, hardware context loss and recovery, disposal and WebGL denial. It asserted successful load of all 21 PBR maps, colour-space tagging, mip filters, bounded anisotropy and zero unexpected console, network or runtime errors. Geometries and textures both returned to zero after explicit disposal.

Pixel 7 emulation used a 619 × 1,258 backing buffer at DPR 1.5. The test sent real browser touch events to orbit and to release within the Reset control, verified the touch pointer type and asserted restoration of the camera. Physical mobile was outside the test. [Portrait evidence](review/comparisons/mobile.jpg)

## Structural preservation

The preservation check hashes positions, triangle indices, object transforms and instance matrices/colours for 13 root groups, including areas out of camera view. Roots match in bounds, counts and SHA-256. The geographic anchor, authored wall centerlines, wall footing checks, sampled site elevations and forest counts match. Original baseline and refined scene poses match eye, target, lens, viewport, exposure and DPR, with equal submitted triangle and draw counts in every paired capture. The independent archived 05.6B render also matched the fixed pose, anchor and triangle count.

The circular mapping closed 140 wrapped sides. The largest sampled seam residual was 3.6e-06 of one tile, and the largest local U scale adjustment was 6.6%. The UV depth pass mapped 22,656 collapsed stone quads. Changes affected the defensive surfaces, gate, stepped courts, palace and temple details. Site, terrain, and foliage UV digests stayed identical.

[Raw transforms, bounds, geometry, UV digests and measured poses](review/measurements.json) · [Circumferential bastion inspection](review/comparisons/bastions.jpg)

## Performance and texture budget

The same-session 05.6B baseline was rebuilt from the original factories and PBR generator with the same camera and light. Chromium captured 20 warmed elapsed GPU queries per performance sample after four warmup draws. Dynamic shadow regeneration and presentation are outside the timed draw. Frame intervals include browser scheduling and GPU-query polling. They do not describe FPS or end-to-end frame latency.

| Fixed framing | Triangles | Draws | Resident textures | Median GPU | GPU p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 05.6B matched | 1,563,578 | 70 | 15 | 1.46 ms | 1.67 ms |
| 05.6C matched | 1,563,578 | 70 | 23 | 1.77 ms | 1.94 ms |
| 05.6B cinematic hero | 1,565,898 | 75 | 15 | 1.62 ms | 1.73 ms |
| 05.6C cinematic hero | 1,565,898 | 75 | 23 | 2.16 ms | 2.33 ms |
| 05.6B mobile entrance · emulated | 1,563,566 | 69 | 15 | 1.01 ms | 1.36 ms |
| 05.6C mobile entrance · emulated | 1,563,566 | 69 | 23 | 1.32 ms | 1.53 ms |

Desktop first render took 4.23 s for 05.6B and 3.73 s for 05.6C. Mobile emulation took 4.95 s and 3.37 s. The local PBR images were ready in 28 ms desktop and 26 ms in emulation. At the fixed pose, median CPU submission was 0.30 ms and the median measurement-loop draw interval was 8.40 ms.

The 21 WebP files total 6.06 MB. Selected new downloads totaled 15.02 MB, plus 6.10 MB of comparison previews. The estimated decoded mip chains grew from 55.0 MiB to 112.3 MiB. The overhead supports independent photographic normal and roughness channels for seven distinct sets. The tested wall normal downsample removed 16 MiB from the initial design.

| Scope | Minimum available host RAM | Peak task-scope RAM | Peak sampled device VRAM |
| --- | ---: | ---: | ---: |
| Build | 7,665 MiB | 315.1 MiB | 2,369 MiB |
| Preview | 6,647 MiB | 87.3 MiB | 2,967 MiB |
| Material diagnostic | 7,149 MiB | 455.7 MiB | 2,638 MiB |
| Hardware browser | 6,650 MiB | 682.8 MiB | 2,977 MiB |
| Frozen terrain | 7,050 MiB | 690.3 MiB | 3,113 MiB |
| Junagarh R2 | 6,603 MiB | 820.4 MiB | 3,036 MiB |
| Mehrangarh standalone | 7,093 MiB | 616.6 MiB | 2,812 MiB |
| Mehrangarh regional | 6,142 MiB | 1,071.0 MiB | 3,221 MiB |

Device VRAM is machine-wide sampled usage. The mip-chain estimate assumes uncompressed RGBA8 and excludes the 3,072-square shadow render target, driver allocations and browser decode overhead. It differs from encoded transfer size. [Raw render, texture and process samples](review/measurements.json)

## Frozen terrain and historical Junagarh

`python3 artifacts/rajasthan-world/code-first-phase-05-3a/run-guarded.py verify-baselines` exited 0. Historical terrain and Junagarh captures used the existing scratch workflow.

## Junagarh R2

`python3 artifacts/rajasthan-world/code-first-phase-05-3d/run-guarded.py verify-r2` exited 0.

## Mehrangarh 05.4D

`python3 artifacts/rajasthan-world/code-first-phase-05-4d/run-guarded.py verify` exited 0.

## Mehrangarh 05.5A

`python3 artifacts/rajasthan-world/code-first-phase-05-5a/run-guarded.py verify` exited 0 on the approved 170× regional baseline. Historical capture-writing flags were unset across the regressions.

## 05.6B archive

The independent original 05.6B preview was sampled read-only. Initialization, matching camera state, canonical anchor, timing, identical geometry counts and disposal passed inside the 05.6C verifier. Its previously running preview was inadvertently stopped by an initial copied launcher and immediately restored under its existing guard on port 4084. The launcher was corrected, and that pre-existing workspace service was left running. The 05.6C and temporary baseline processes were stopped after verification.

## Git and review

The owner reference and private comparison are excluded by the phase ignore rule. `git diff --check` exited 0. Excluding the five relevant documentation paths, the tracked diff against `a48f710e5ee136a16b375421bc5bd77b938efec7` is empty. The local and remote branch tips still match that checkpoint. The phase directory contains the renderer, photographic texture derivatives, documentation and review evidence.

The actual hardware renders were inspected. The stronger improvement is seen on the rubble walls and worn trim at close and medium range. Distant joints become subpixel. The protected terrain forms and forestry remain visibly simpler than the owner image, and the selected scan is a licensed analogue. [Matched elevated hero](review/comparisons/hero.jpg) · [Owner reference comparison](private-review/three-way-comparison.jpg) · [Review index](PROGRESS.md)
