# Phase 05.7C verification

## Commands and results

Start both previews in separate terminals from the repository root. The 05.7B browser is a read-only reference. The phase guard runs hardware tests sequentially and writes screenshots only to 05.7C.

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-7b/run-guarded.py preview
python3 artifacts/rajasthan-world/code-first-phase-05-7c/run-guarded.py preview
```

| Check | Result |
| --- | --- |
| `python3 artifacts/rajasthan-world/code-first-phase-05-7c/run-guarded.py typecheck` | Passed. |
| `python3 artifacts/rajasthan-world/code-first-phase-05-7c/run-guarded.py build` | Passed. Vite reported the chunk-size warning. |
| `python3 artifacts/rajasthan-world/code-first-phase-05-7c/run-guarded.py verify` | Passed on the RTX 5060 Laptop GPU in Chrome WebGL 2 through ANGLE. |
| `python3 artifacts/rajasthan-world/code-first-phase-05-7c/make-review.py` | Matched sheets generated from full browser captures. Optional reference flags produce only an ignored local sheet. |
| `git diff --check` and protected checkpoint comparison | Passed. |

The browser suite checks every inherited preset, A–E diagnostic rendering, fitted material views, vertex and UV integrity, exact placement and 208× regional scale, desktop drag and reset, touch orbit and reset in Pixel 7 emulation, both entrances, and graphics-context release and recovery. The browser and texture error lists were empty. The fitted probes run only in the test session. The approach comparison uses the same named preset as the supplied screenshot at 1440 × 814 to closely match its aspect ratio. The full map and regional desktop comparisons use 1440 × 960 at DPR 1.

## Protected evidence

The nine native architecture groups match the 05.6C mesh, UV and bound evidence. Complete native and regional Kumbhalgarh geometry, roof attributes and indices, and atlas vegetation digests also match live 05.7B. The Junagarh, Mehrangarh and isolated protected-world screenshots are byte-identical. In the isolated render, the same six Kumbhalgarh architectural slots are temporarily omitted in both versions to check the surrounding presentation. Every comparison uses matched camera, exposure and framebuffer dimensions.

The before-and-after SHA-256 manifest covers 1,471 protected repository and original reference paths, with a sorted aggregate digest of `481cba03fc7723b0f9c3c8db6359b2a262a876f02d86cddd7a12ae8274cd7a55`. Both production pages, earlier phases, source scans, measurements and historical screenshots are included. The five authorized world-specification and continuity files are excluded. The test attaches to live baseline renders and avoids historical capture generators.

The resource assertions confirm five shared colour, normal and ARM textures for the six architecture slots, with correct mipmaps and wrapping, matched repeats, bounded anisotropy, sRGB colour and non-colour data. Packed AO is present only on rubble and paving and uses the same maps as roughness. The 32 × 32 orientation control recorded 2.22 mean levels of difference for the correctly reversed bitmap rows and 8.31 if treated as already aligned, consistent with the regional preflip and native upload flip. On context loss the preview completed its registered release and returned to a ready state on reload.

## Comparable hardware performance

| 208× full map, same hardware and camera | 05.7B | 05.7C |
| --- | ---: | ---: |
| Submitted triangles | 1,407,844 | 1,407,844 |
| Draw calls | 146 | 146 |
| Geometry objects in renderer | 133 | 133 |
| Resident textures | 49 | 59 |
| Estimated decoded texture storage | 412.66 MiB | 425.99 MiB |
| Encoded images and binary assets | 50.26 MB | 52.29 MB |
| Warm GPU median / p95 | 3.19 / 3.67 ms | 3.05 / 4.25 ms |
| Warm CPU median / p95 | 1.15 / 2.00 ms | 1.35 / 2.30 ms |
| First valid regional draw | 7.18 s | 7.46 s |

The ten 512² normal and ARM textures add 13.33 MiB of estimated decoded storage. Their download and decode overlap the existing foundation work. The native profile retains the existing high-detail scan sizes, with first draw measured at 10.05 s and 10.62 s in the corresponding approach captures. The guarded run peaked at 1,178.0 MiB in its task scope, with at least 5,894 MiB available host RAM and a 3,071 MiB sampled device-wide VRAM peak.

The warmed GPU times use 18 WebGL timer-query measurements after two warming frames. CPU figures include render preparation and submission. Asset totals come from Resource Timing and the estimated storage from WebGL texture allocations excluding render targets and driver overhead. Pixel 7 emulation used a 412 × 839 CSS viewport and a 618 × 1258 drawing buffer at DPR 1.5. The test covers Chrome emulation. Physical mobile performance and sustained frame rate remain outside these measurements.

[Raw measurements](review/measurements.json) · [Full-map comparison](review/full-map-before-after.jpg) · [Chrome emulation](review/mobile-comparison.jpg)
