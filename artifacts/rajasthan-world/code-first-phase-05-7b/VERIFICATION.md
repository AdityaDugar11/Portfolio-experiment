# Phase 05.7B verification

## Guarded commands

From the repository root, run each preview in its own terminal. The 05.7A server is the comparison source, and the 05.7B verifier writes only to the new review directory.

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-7a/run-guarded.py preview
python3 artifacts/rajasthan-world/code-first-phase-05-7b/run-guarded.py preview
```

Run checks sequentially with the Fedora desktop Wayland environment exported.

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-7b/run-guarded.py typecheck
python3 artifacts/rajasthan-world/code-first-phase-05-7b/run-guarded.py build
python3 artifacts/rajasthan-world/code-first-phase-05-7b/run-guarded.py verify
python3 artifacts/rajasthan-world/code-first-phase-05-7b/make-review.py
git diff --check
```

The optional `--fort-reference` and `--atlas-reference` parameters produce a private sheet in the phase's ignored directory. The captioned sheets use complete hardware screenshots resized to fit. The full-map before-and-after comparison uses plain renders at the same pose and exposure.

## Browser and measurement method

Desktop Chrome uses ANGLE WebGL 2 on the owner's NVIDIA RTX 5060 Laptop GPU. The two desktop camera sweeps use 1440 × 960 at DPR 1. Camera position, target, field of view and exposure are compared to the live 05.7A scene. A projected rectangle uses actual mesh vertices. The highlighted mask separately counts visible architectural pixels with the atlas roof present and temporarily hidden. The terrain area sums the X/Z area of roof triangles with a mean blend weight of at least 0.05. This covers the active adaptation, including its feather.

The first valid frame excludes browser navigation time and includes scene setup, download and processing delays, compilation and first submission. Browser timing separates Kumbhalgarh's parallel image fetch and decode critical paths. With the inherited 05.7A loader, Resource Timing directly measures HTTP response delivery and the app logs the combined photo-loading phase. Browser image decode in that loader has no separate timing. The 05.7B shader wait explicitly awaits compilation. CPU time in the WebGL buffer and texture upload calls estimates submission overhead. That measurement does not separate the GPU copy, driver compilation and compositing intervals.

Each warmed GPU result uses 18 valid disjoint timer queries after two warming frames. CPU frame samples time preparation and submission. Resident textures are reported by Three.js. Decoded allocations are estimated from WebGL texture levels excluding framebuffer attachments and driver overhead. Encoded asset bytes come from browser response sizes for images and binary assets. Physical mobile behavior and sustained frame rate are outside the emulation data.

## Protected files

Before tests, the phase recorded SHA-256 hashes for 1,414 tracked files and original reference paths, with the five authorized continuity and specification edits excluded. Its sorted manifest digest is `22f1f021fc038bcc7849144ee649cc5858275ca3574fdfec3190f823c34b97c5`. The browser test reads 05.7A through a protected local preview and intercepts only the test session's module response. It reads 05.6C geometry and UV evidence directly. Legacy screenshot-writing scripts are excluded from this run. The after-test manifest is checked against the same SHA-256 values.

## Matched wide performance

| Same hardware, camera, exposure and output | Phase 05.7A | Phase 05.7B · 208× |
| --- | ---: | ---: |
| Submitted triangles | 1,739,296 | 1,407,844 |
| Draw calls | 159 | 146 |
| Resident textures | 63 | 49 |
| Estimated decoded allocation | 486.33 MiB | 412.66 MiB |
| Encoded images and binary assets | 53.07 MB | 50.26 MB |
| Warm GPU median / p95 | 3.46 / 4.73 ms | 3.58 / 5.55 ms |
| Warm CPU median / p95 | 1.70 / 2.20 ms | 1.65 / 2.10 ms |
| Time to first valid draw | 11.24 s | 7.13 s |

The matched first-frame time decreased by 37%. The 05.5A two-fort result of 6.14 s is historical. The matched A/B result above uses a fresh 05.7A browser render in the same guarded run. Timer-query p95 varies with workstation scheduling and should be interpreted with the raw samples.

In 05.7A the native Aravalli sample cost 1.21 s and regional roof integration cost 2.50 s. That path then generated the dense full site, foliage and outcrops. The overview in 05.7B builds its roof in 0.74 s and its Kumbhalgarh geometry in 0.94 s. It fetches just the seven required Kumbhalgarh albedos, with a slowest fetch and blob response of 21 ms and a slowest explicit decode of 230 ms. These stages run alongside foundation work. Its explicit shader warmup took 46 ms. Browser CPU time inside first-frame texture upload calls was 1535 ms in 05.7A and 883 ms in 05.7B. Buffer upload call time was 35 ms and 23 ms. The near profile still incurs the original geometry and full photo material costs, with a measured first frame of 12.26 s during the profile handoff.

The final guarded browser scope peaked at **1202.6 MiB**, and available host RAM stayed at or above 5,352 MiB. Whole-device VRAM sampled at up to 3,152 MiB. The verifier retained the 1,152 MiB memory-high threshold, 1,536 MiB hard cap, 5,120 MiB host RAM floor and 180 s timeout. One exploratory candidate run spent substantially longer during first submission while above the soft threshold. Decoded regional albedos are now capped at 1,024 px and the final suite restarts Chrome between the regional sweep, profile handoff and mobile checks to limit retained diagnostic allocations.

Pixel 7 emulation used a 412 × 839 CSS viewport and 618 × 1258 render pixels at 1.5 DPR. Its medium regional view submitted 1,318,523 triangles and 122 calls at 2.59 / 7.50 ms GPU median / p95.

## Checks and outcomes

The scoped typecheck and production build passed. Vite reported its standard chunk-size warning. Hardware Chrome 158.0.8127.88 reported `ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5060 Laptop GPU/PCIe/SSE2, OpenGL ES 3.2)`. The guarded browser verification passed for all inspection presets, three candidate scales, desktop orbit and reset, a complete regional-to-native navigation, both entrances, mobile touch orbit and reset, simulated graphics context loss and recovery, and WebGL denial. Browser and texture error lists were empty.

All nine native architecture groups matched the 05.6C hash records for structure and UVs, plus native bounds and mesh and vertex counts. The native route declared all 21 source photo textures across the seven accepted families. Junagarh R2 and Mehrangarh 170× kept their placement, comparison camera, R2 metadata and Mehrangarh UV evidence. Both dedicated regression screenshots were byte-identical to the protected 05.7A hardware captures produced during this run. All 1,414 protected file hashes matched before and after. Both production pages, frozen terrain, original references and historical review assets are covered by that check.

[Raw measurements](review/measurements.json) · [Full-map match](review/full-map-before-after.jpg) · [Mobile emulation](review/mobile-comparison.jpg)
