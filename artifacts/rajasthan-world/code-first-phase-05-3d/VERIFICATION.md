# Phase 05.3D verification

## 05.3D-R2 masonry restoration

### Render diagnosis

The [checkpoint sheet](review/r2/checkpoint-diagnosis.jpg) uses live renders from standalone V4 and V5, the 05.3A and 05.3B integration modes, 05.3C and committed R1's material path. Native lighting darkens the east face in 05.3A/B and warms it in 05.3C/R1. With lighting matched, V5 is the first checkpoint with degraded definition. The grayscale high-pass standard deviation in the same 185 × 180 bastion patch fell from 3.89 in V4 to 2.26 in V5 and stayed at 2.26 through R1. R2 measures 5.96 in the same patch. The value uses a 3 px Gaussian low-pass subtraction and describes local contrast in this view.

Chrome's submitted GLSL showed that V5's map and normal replacements operated on unexpanded Three.js includes. The diffuse base mip bias and both added tangent-space normal layers were absent. V5 also applied red stone equalization at close range. Its old luma divisors placed 44.3% of fine-cut course pixels and over 99.9% of buff detail pixels at the low clamp after sRGB decoding. R2 restores the existing samples, uses linear-map mean luminance for the overlay references, and fades the equalizer in between the existing 34 and 68 native-unit thresholds. The red shader also reuses the V3 colour calibration for the same photo source. UVs, texture repeats, roughness and AO maps, base normal strength, vertex colours and the coordinate rebasing are preserved.

### Matched hardware captures

The 1280 × 720 comparison uses an identical fort-relative camera position, target, FOV, display resolution, ACES exposure and daylight. The harness sets a common directional and hemisphere light and disables shadow maps for these material comparisons. The individual scenes keep their own backgrounds and ground. The [five-view sheet](review/r2/matched-v5-r1-r2.jpg) shows stronger courses across the bastion, curtain, cap and adjacent parapets. The original buff gateway remains visibly distinct. The [switch sheet](review/r2/regional-local-switch.jpg) includes normal preview lighting on the regional map and native entrance plus matched close inspection at 1× and 2.5×. Inspected connections showed no new colour breaks on the same stone. At map-wide distance individual courses become subpixel. Physical mobile and an R2 GPU frame-time profile were outside this check.

### Commands and results

Commands ran from the repository root with `D=artifacts/rajasthan-world`. The matched verifier uses guarded previews on ports 4074–4077.

| Check | Command and result |
| --- | --- |
| Scoped TypeScript | `./node_modules/.bin/tsc --noEmit -p "$D/code-first-phase-05-3d/tsconfig.json"` exited 0. |
| Guarded build | `python3 "$D/code-first-phase-05-3d/run-guarded.py" build` exited 0. Vite emitted the standard chunk-size warning. |
| Guarded R2 hardware Chrome | `WAYLAND_DISPLAY=wayland-0 PHASE053D_WRITE_R2=1 python3 "$D/code-first-phase-05-3d/run-guarded.py" verify-r2` exited 0. Chrome 158.0.8127.88 on NVIDIA RTX 5060. The shader features compiled, the R1/R2 geometry and active instance bytes matched, and three scale round trips held at 48 geometries and 32 regional / 36 local textures. Idle redraw and disposal checks passed. Browser scope peaked at 1,047.9 MiB with 7,204 MiB minimum host RAM available and 3,246 MiB peak whole-device VRAM. An initial run stopped at an expired 4075 preview and passed after relaunch. [Raw measurements](review/r2/measurements.json) |
| R1 entrance and 05.3C regressions | Respective guarded `verify` profiles exited 0 with capture writes disabled. |
| 05.3A and 05.3B integration regressions | Guarded 05.3A `verify` with `PHASE053A_COMPARE_BASELINES=1` and 05.3B `verify` with `PHASE053B=1` both exited 0. The 05.3A attempts before the pass hit a missing 4073 source preview and a transient Chrome context closure. |
| Standalone V5 regression | The original V5 verifier exited 0 under the guard from a scratch copy of the historical review tree. It verified older captures, variants, DPR bounds and camera controls. Its fixture captures were written to scratch. |
| Protected paths and existing captures | `git diff --check` and scoped Git diffs against `78b05e4` passed. All 207 tracked historical review images retain their committed contents. |

## 05.3D-R1 gateway restoration

Commands ran from the repository root with `D=artifacts/rajasthan-world`.

| Check | Command and result |
| --- | --- |
| Scoped types | `./node_modules/.bin/tsc --noEmit -p "$D/code-first-phase-05-3d/tsconfig.json"` exited 0. |
| Guarded build | `python3 "$D/code-first-phase-05-3d/run-guarded.py" build` exited 0. Standard Vite bundle-size warning. |
| Guarded R1 browser check | `WAYLAND_DISPLAY=wayland-0 PHASE053D_WRITE_REVIEW=1 python3 "$D/code-first-phase-05-3d/run-guarded.py" verify` exited 0. Chrome hardware WebGL on RTX 5060, no errors. |
| Exact RGB comparison | `python3 "$D/code-first-phase-05-3d/review-r1.py"` exited 0. Four identical full frames and identical elevated entrance crop. The full elevated frame differed in 29,082 pixels around retained changes. |
| Historical 05.3C regression | `WAYLAND_DISPLAY=wayland-0 python3 "$D/code-first-phase-05-3c/run-guarded.py" verify` exited 0. Capture writing was disabled. |
| Protected scope | Git comparison against `96204b5` verified prior evidence, V5 builders, original assets, production pages, frozen terrain and the 05.3C district. `git diff --check` exited 0. |

At the matched elevated pose, 05.3C submitted 370,451 triangles and 30 draws. R1 submitted 369,935 triangles and 31 draws. The extra draw separates the original eastern instances from the revised remote ones. Direct local loads used 26 textures in both versions. Three R1 map/local round trips held at 48 resident geometries and 32 map / 36 local textures. The R1 verifier had a 6,870 MiB minimum available RAM, 1,054.3 MiB peak browser-scope RAM and 2,794 MiB peak whole-device VRAM. GPU frame timing and physical mobile performance were outside the scoped R1 comparison. [Browser results](review/r1/measurements.json) · [RGB results](review/r1/pixel-comparison.json)

## Historical 05.3D at `96204b5`

The results below are from the original D checkpoint. Its browser commands refer to the verifier at that commit. The R1 browser command writes directly to `review/r1/`.

## Build and browser

Commands ran from the repository root. `D=artifacts/rajasthan-world`.

| Check | Command | Result |
| --- | --- | --- |
| Initial Git state | `git status --short --branch`, `git rev-parse HEAD origin/main`, `git ls-remote origin refs/heads/main` | Exit 0. Clean `main` at `c282ad8a5b0c458dcb5f08cb811980a09ce30e71`, equal to remote. |
| Scoped TypeScript | `./node_modules/.bin/tsc --noEmit -p "$D/code-first-phase-05-3d/tsconfig.json"` | Exit 0 on final source. An initial return-type inference error in the optional refinement diagnostics was resolved by typing the returned evidence map. |
| Isolated production build | `python3 "$D/code-first-phase-05-3d/run-guarded.py" build` | Exit 0. Vite emitted a 711.57 kB entry chunk (190.70 kB gzip) and the standard large-chunk warning. |
| Hardware Chrome smoke run | `WAYLAND_DISPLAY=wayland-0 PHASE053D_SMOKE=1 python3 "$D/code-first-phase-05-3d/run-guarded.py" verify` | Exit 0. Six browser views inspected before final geometry and shot refinements. |
| Hardware Chrome final comparison | `WAYLAND_DISPLAY=wayland-0 PHASE053D_WRITE_REVIEW=1 python3 "$D/code-first-phase-05-3d/run-guarded.py" verify` | Exit 0. Chrome 158.0.8127.88, hardware WebGL2 on NVIDIA RTX 5060 Laptop GPU. Zero page, shader, console or unexpected HTTP errors. An earlier comparison run was interrupted by a stop signal at the scale-picker check. The completed run separately waited for the navigation URL and ready state. |
| Review sheet generation | `python3 "$D/code-first-phase-05-3d/make-review.py" --entry-photo /tmp/living-signal-053d-reference/entry.jpg --range-photo /tmp/living-signal-053d-reference/street.jpg` | Exit 0. Matched screenshots plus two annotated, individually licensed reference sheets. |

The final browser verifier checks 15 paired inspection poses including mobile, all five scale choices, local footing contact, six threshold rays at varied heights, anchor and +X face orientation, zero stationary redraws, repeated map/local resource residency, the desktop drawing-buffer ceiling at 2560 × 1440, touch orbit and reset at 390 × 844 CSS pixels (665 × 1440 drawing buffer), lost-context fallback and reload, page-exit disposal, and no-WebGL fallback. The older full regression runs cover orbit, pan, fast and slow zoom, reverse input, keyboard, reset and production-scale composition of the frozen terrain preview. Device verification used hardware Chrome on Fedora with mobile emulation. Physical phones were not tested.

## Historical and integrity checks

| Check | Command | Result |
| --- | --- | --- |
| Historical 05.3C | `WAYLAND_DISPLAY=wayland-0 python3 "$D/code-first-phase-05-3c/run-guarded.py" verify` | Exit 0 with historical capture writing disabled. |
| Historical 05.3A | `WAYLAND_DISPLAY=wayland-0 PHASE053A_COMPARE_BASELINES=1 python3 "$D/code-first-phase-05-3a/run-guarded.py" verify` | Exit 0. Both source camera poses matched. |
| Historical 05.3B | `WAYLAND_DISPLAY=wayland-0 PHASE053B=1 python3 "$D/code-first-phase-05-3a/run-guarded.py" verify` | Exit 0. Five landmark scale paths and historical controls passed. |
| Frozen terrain and standalone Junagarh | `WAYLAND_DISPLAY=wayland-0 python3 "$D/code-first-phase-05-3a/run-guarded.py" verify-baselines` | Retry exit 0. Frozen Foundation and six standalone fort scripts passed. The first attempt exited 1 when its 4074 preview stopped during V5 checks. The service was relaunched under its original guard. Historical capture output from this command went to scratch. |
| Protected files and historical review captures | `git diff --check` and `git diff --exit-code c282ad8 -- .` with exclusions for the shared viewer and the five updated governance files listed in [PROGRESS.md](PROGRESS.md). | Exit 0. Prior preview directories, historical V5 builders, world data, production pages and dependencies remain intact. All 160 tracked historical review images matched the committed baseline. |

The original 4075 listener was present before the task. The task-owned 4073, 4074, 4076 and 4077 preview scopes were stopped using their guard scripts. The 4075 listener was left in place.

## Guard measurements

| Completed profile | Minimum available host RAM | Peak scope RAM | Peak whole-device VRAM |
| --- | ---: | ---: | ---: |
| Phase 05.3D verification | 6,167 MiB | 897.5 MiB | 3,057 MiB |
| Historical Phase 05.3C verification | 6,072 MiB | 736.4 MiB | 2,766 MiB |
| Historical Phase 05.3A verification | 6,022 MiB | 719.5 MiB | 2,817 MiB |
| Historical Phase 05.3B verification | 6,100 MiB | 727.1 MiB | 2,930 MiB |
| Frozen terrain and standalone fort retry | 6,198 MiB | 661.3 MiB | 2,799 MiB |
| Isolated Phase 05.3D release build | 6,454 MiB | 330.1 MiB | 2,103 MiB |

All completed profiles stayed above 5,120 MiB available RAM. The 05.3D browser guard applied that floor on every poll with the inherited VRAM, scope RAM and timeout limits. Heavy tasks ran sequentially. The [browser measurements](review/measurements.json) contain the raw frames, camera and render data. Scoped GPU memory is unavailable; VRAM figures are for the whole device.
