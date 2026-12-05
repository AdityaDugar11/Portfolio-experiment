# Phase 05.7A verification

## Reproduce the hardware suite

Use one guarded browser run at a time. Start each of these previews in its own terminal from the repository root. The verifier compares them sequentially in one browser.

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-5a/run-guarded.py preview
python3 artifacts/rajasthan-world/code-first-phase-05-6c/run-guarded.py preview
python3 artifacts/rajasthan-world/code-first-phase-05-7a/run-guarded.py preview
```

In a separate terminal with the Fedora desktop's Wayland environment exported:

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-7a/run-guarded.py typecheck
python3 artifacts/rajasthan-world/code-first-phase-05-7a/run-guarded.py build
python3 artifacts/rajasthan-world/code-first-phase-05-7a/run-guarded.py verify
python3 artifacts/rajasthan-world/code-first-phase-05-7a/make-review.py
git diff --check
```

The last script uses Pillow to put solid captions around complete browser screenshots. The separate local reference sheet uses the optional `--fort-reference` and `--atlas-reference` flags. Its directory is Git-ignored.

## Browser methodology

Hardware Chrome through ANGLE and NVIDIA RTX 5060 Laptop GPU used WebGL 2. Desktop sizing is 1440 × 960 at DPR 1. The mobile observations come from Chrome Pixel 7 portrait emulation on the same laptop. Matched wide measurements use each page's `wide` camera, confirmed numerically equal. The three-candidate study uses a single fixed camera with consistent lighting. The matched architecture uses the 05.6C hero camera transformed from its native metre basis into the atlas. Its field of view and exposure are explicitly compared.

GPU elapsed queries wrap individual requested renders. The first two draws warm up each view and the subsequent 18 valid timer queries supply medians and p95. CPU times measure application render preparation and submission. Desktop first render is the interval from preview initialization through the first valid application draw. It includes development-server asset loading and compilation and varies with caches and machine load. Resident texture counts come from Three.js. Estimated decoded storage uses observed WebGL 2 texture allocations and level sizes, excluding framebuffer attachments, browser decoder workspace and driver overhead. The encoded image and binary response counts come from Resource Timing. Geometry and draw totals use Three.js submission counters; warm GPU timings cannot establish stable FPS.

## Integrity

The tracked diff was compared to `c0ef765b0081b67d50923cb230d18aa390d1aef2`. Only the five continuity/specification files differ among the tracked paths. The isolated phase and its review are new. Historical renders, both production pages, original assets, geographic projection and frozen terrain and anchor files match their checkpoint blobs. The frozen input SHA-256 values are recorded below.

| Frozen source | SHA-256 |
| --- | --- |
| `anchors.json` | `51eab5770c9688fb7bf1ff8f6fce828ade6e50ff6f94c79a97984cee6e0130d4` |
| `terrain.bin` | `7b5b905feba60d264942a680b2c81e5c6f43bcdc93899f0b4ef91daba97bc1e6` |
| `aravalli.bin` | `306167fa820b2b7dc1913a43bc555224e473aa11898a4f7bfba2583ecf16000a` |

Junagarh's anchor, R2 evidence and model triangle count match the two-fort baseline. Mehrangarh keeps its anchor, native UV evidence and 170× regional scale. The matched frontage screenshots are byte-identical. In the two-northern-forts camera, the Kumbhalgarh changes enter the bottom-left edge of the frame, clear of both protected exteriors. The Kumbhalgarh SHA-256 mesh and UV digests, native transforms, bounds and vertex counts match 05.6C for the nine architecture groups, including both entrances. Those groups carry forward the accepted 05.6B structure.

The full hardware run covers the three scales, all required inspection categories, desktop orbit and reset, demand-render idling, induced context loss and reload, WebGL denial, reduced-motion mobile emulation, touch orbit and touch reset. It checks browser errors and unsuccessful asset responses. Raw samples, camera poses, allocation estimates and terrain contact samples are in [measurements.json](review/measurements.json).

## Guarded command results

| Command from the repository root | Result |
| --- | --- |
| `python3 artifacts/rajasthan-world/code-first-phase-05-7a/run-guarded.py typecheck` | Passed scoped TypeScript checks. |
| `python3 artifacts/rajasthan-world/code-first-phase-05-7a/run-guarded.py build` | Built the isolated production bundle. Vite reported its chunk-size warning. |
| `python3 artifacts/rajasthan-world/code-first-phase-05-7a/run-guarded.py verify` | Passed the hardware, camera, integrity and interaction checks above. |
| `python3 artifacts/rajasthan-world/code-first-phase-05-3a/run-guarded.py verify-baselines` | Passed the frozen terrain and Junagarh baseline checks. |
| `python3 artifacts/rajasthan-world/code-first-phase-05-3d/run-guarded.py verify-r2` | Passed R2 appearance and shader checks against its protected geometry. |
| `python3 artifacts/rajasthan-world/code-first-phase-05-4d/run-guarded.py verify` | Passed the standalone Mehrangarh hardware workflow. |
| `python3 artifacts/rajasthan-world/code-first-phase-05-5a/run-guarded.py verify` | Passed the 170× regional Mehrangarh integration checks. |
| `PHASE056B_SMOKE=1 python3 artifacts/rajasthan-world/code-first-phase-05-6b/run-guarded.py verify` | Passed the read-only 05.6B architecture and camera smoke check. |
| `PHASE056C_SMOKE=1 python3 artifacts/rajasthan-world/code-first-phase-05-6c/run-guarded.py verify` | Passed the 05.6C material and camera smoke check. Its smoke mode rewrote six archive JPEGs. The six were restored from the starting checkpoint and checked byte for byte. |
| `git diff --check` and checkpoint diff limited to the five allowed records | Passed. Private copies and sheets resolve to the intended Git ignore rules. |

## Measured performance

| Matched wide camera | Phase 05.5A · two forts | Phase 05.7A · three forts |
| --- | ---: | ---: |
| Submitted triangles | 1,168,130 | 1,739,296 |
| Draw calls | 87 | 159 |
| Resident Three.js textures | 42 | 63 |
| Estimated decoded texture allocation | 375.33 MiB | 486.33 MiB |
| Encoded images | 38.93 MB | 45.01 MB |
| Encoded images and binary assets | 46.99 MB | 53.07 MB |
| GPU median / p95 | 2.75 / 7.71 ms | 3.28 / 4.63 ms |
| CPU submission median / p95 | 1.00 / 2.10 ms | 1.80 / 3.10 ms |
| First valid desktop draw | 6.14 s | 10.19 s |

Chrome 158.0.8127.88 reported `ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5060 Laptop GPU/PCIe/SSE2, OpenGL ES 3.2)`. The GPU sample sets contained 18 valid queries each. The desktop elevated Kumbhalgarh view submitted 1,592,124 triangles and 103 draws with 3.39 / 4.79 ms median / p95 GPU time. Portrait emulation used a 412 × 839 CSS viewport and a 618 × 1258 drawing buffer at 1.5 DPR. The elevated portrait view submitted 1,984,723 triangles and 122 draws with 2.47 / 3.85 ms median / p95 GPU time. Physical mobile hardware and sustained interaction rates require separate testing.

The browser and verifier peaked at 1084.8 MiB within the task's scope. The minimum available host RAM was 6,511 MiB and the observed whole-GPU VRAM peak was 3,301 MiB. The scope retained the inherited 1,152 MiB memory-high threshold, 1,536 MiB hard limit, disabled swap and a 180-second verification limit. The phase also maintained the inherited GPU thresholds and a 5,120 MiB verification RAM floor.

### Cost of the integration

Turning off the Kumbhalgarh scene root while keeping the adapted roof in the exact same wide view reduced submissions to 1,307,358 triangles and 87 calls. Together the Kumbhalgarh structure, stones and vegetation account for 431,938 triangles and 72 calls of the wide-view increase. The adapted roof and associated vegetation edits account for the remaining net 139,228 submitted triangles at that camera. This isolates submission costs. Driver timing differences for a hidden root also vary with frame scheduling and batching.

The combined scene adds 6.08 MB of encoded imagery and 111 MiB of estimated decoded allocation. The terrain shader reuses the rock and soil textures used by the fort. It introduces no separate set of scanned images. Startup still pays for the native site sampling, shared-edge roof refinement and initial geometry upload. The early dense adapter exceeded the soft memory threshold during initial rendering. The current version uses five subdivision passes, retains fine sampling near the central terraces and keeps a coarser roof away from the wall centerlines. The complete exterior and both entrance variants remain inspectable. Additional atlas-scale LOD and earlier texture residency controls belong to later performance work if the owner expands the regional viewer.
