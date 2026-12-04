# Phase 05.4D verification

## Scoped TypeScript

`./node_modules/.bin/tsc --noEmit -p artifacts/rajasthan-world/code-first-phase-05-4d/tsconfig.json` exited 0 on the final implementation.

## Guarded build

`python3 artifacts/rajasthan-world/code-first-phase-05-4d/run-guarded.py build` exited 0. Vite reported the standard chunk-size warning. The isolated entry is 551.49 kB, or 146.81 kB gzip.

## Material diagnosis and diagnostic checks

The original 1K Red Sandstone Wall scan contains rectangular stones and mortar at close range. The 2K Sandstone Blocks 04 repair colour map contains smoother surfaces. At broader framing the source's joint network largely averages out in the mip chain. The both-channel RGB normalization, gentler RGB response and sparse vertical joints in C left insufficient structure at that footprint, while the shader's procedural bedding and streaks remained visible. The original solid-colour pale, carving and roof-cap materials also contributed to flat details. The reproduced C result retained more close-up joint detail than the owner hero suggested. The textures were loaded and the runtime reported no errors, so loading failure was ruled out.

The diagnostic compared standard PBR from C's original maps, C's unchanged committed custom shader, and D's candidate on the same flat masonry, tapered drum and rock geometry. Light, exposure and camera were shared inside each comparison distance. The final three captures were rendered after atlas tuning. The sampled vertical panel spans were 5.5 m, 23 m and 96 m. The atlas colour map is sRGB. Its normal and roughness maps use untagged linear data, with mipmaps and 8× anisotropy. The C diagnosis found no evidence of a broken cache or a colour-space flag mismatch. D uses separate explicit shader cache keys for ashlar and carved surfaces. It removes the legacy bedding multiplier and uses the same 10.4 m by 5.6 m surface transform for all atlas channels. Its cylinder mapping uses each ring's arc length and keeps the longitudinal seam off the centre of the frontal cylinder views.

A 300 × 173 px sample from the top row of each diagnostic column provides a scale check. The following values are grayscale high-pass standard deviations after subtracting a 2.5 px Gaussian blur. They quantify local picture variation in these samples.

| Diagnostic distance | Raw scan PBR | 05.4C | 05.4D |
| --- | ---: | ---: | ---: |
| Close | 10.60 | 7.73 | 7.53 |
| Medium | 7.31 | 5.81 | 9.36 |
| Hero-equivalent | 3.61 | 3.74 | 7.81 |

At close range C's scan retains natural surface grain and D's alternate geometry reads as irregular blocks with chipped mortar. At medium and hero distances D retains more visible individual courses on flat and curved samples. Very far blocks remain subpixel. The standalone guard's `diagnostic` command exited 0. [Close](review/diagnostic-close.jpg) · [Medium](review/diagnostic-medium.jpg) · [Hero-equivalent](review/diagnostic-hero.jpg) · [Raw diagnostics](review/diagnostic.json)

## Hardware Chrome and mobile emulation

With the unchanged guarded 05.4C preview on port 4080 and the D preview on port 4081, the following runs exited 0.

```sh
WAYLAND_DISPLAY=wayland-0 python3 artifacts/rajasthan-world/code-first-phase-05-4d/run-guarded.py diagnostic
WAYLAND_DISPLAY=wayland-0 PHASE054D_WRITE_REVIEW=1 python3 artifacts/rajasthan-world/code-first-phase-05-4d/run-guarded.py verify
```

This workstation used the existing Playwright install through `PLAYWRIGHT_MODULE=/home/adityadugar/.local/lib/node_modules/omniroute/node_modules/playwright`. The default archived Playwright module path was unavailable at first.

Chrome 158.0.8127.88 used hardware WebGL2 through ANGLE on the RTX 5060. The matched C hero and D comparison shared camera eye, target, FOV, 1440 × 960 drawing buffer, anchor and exposure 1.07. The D browser check covered 15 desktop views, slow and fast reverse zoom, reset, idle draw, drawing buffer limit, texture and shader readiness, context-loss disposal and WebGL denial. Emulated Pixel 7 touch orbit, reset and reduced motion passed at 390 × 844 CSS pixels with a 585 × 1266 drawing buffer. Unexpected console, network and runtime errors were zero. The source check found no retained settlement generator or draw path. [Raw render measurements](review/measurements.json)

## Visual acceptance review

| Criterion | Observed in the final hardware captures |
| --- | --- |
| Silhouette and central composition | The occupied foreground and top rear court have clearer hierarchy. The reference has a taller, more continuous rear skyline and different widths and setbacks. |
| Monumental gate and foundations | The paired drums, carved surround, gate leaves, gallery and continuous bridge share a single focal assembly. The relief remains less intricate than the reference. The gate is an unnamed local interpretation. |
| Defensive surface and scale | Block edges and joints remain visible in medium views and stay proportionate on the curve. Some repetition remains visible over long faces, and outer retaining walls are simpler than the reference. |
| Palace depth and upper enclosure | Differentiated slits, projecting oriels, changing wings and roof levels replace the continuous arcade. The court is open and enclosed at the rear. Roof detailing and side transitions are still simplified. |
| Geology and vegetation | Angular connected ledges, irregular rock exposure and rooted tree groups are visible. Facets are sharper and foliage thinner than the reference. Some masonry-to-rock contacts remain abrupt. |
| Background and inspectability | Every D view uses the town-free 3D scene. Mobile evidence is emulated. The owner image is only in the private local sheet. |

[Matched composition](review/matched-comparison.jpg) · [Upper silhouette](review/silhouette-comparison.jpg) · [Inspection sheet](review/contact-sheet.jpg)

## Matched performance and resources

| View | Triangles | Draws | Resident textures | Median GPU | GPU p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 05.4C, archived reference measurement | 695,670 | 34 | 12 | 2.33 ms | 4.41 ms |
| 05.4C, rerun in the matched session | 695,670 | 34 | 12 | 2.56 ms | 3.74 ms |
| 05.4D, at the 05.4C hero camera | 767,284 | 37 | 11 | 2.29 ms | 3.33 ms |
| 05.4D, new frontal hero | 767,032 | 36 | 11 | 2.32 ms | 3.56 ms |
| 05.4D, entrance | 765,852 | 32 | 11 | 2.18 ms | 2.52 ms |
| 05.4D, mobile emulation | 765,852 | 32 | 11 | 1.35 ms | 3.57 ms |

The 10.3% triangle increase at the matched view is net of removing the town instances. Details, rock ribs, terrain sampling and tree structure add geometry. The façade and foreground batches share materials. One texture was removed with the old repair-map shader. The three 2048 × 1024 atlas channels would consume about 32 MiB with full RGBA8 mip chains. The seven retained 1K source channels would add about 37.3 MiB under the same assumption. These estimates exclude the shadow map and renderer allocations. Timings are 12 warmed browser GPU queries per view, excluding the first shadow pass and display compositing. First module render took 3.19 s desktop and 2.82 s in emulation. The matched run does not establish a general speedup.

| Guarded profile | Minimum host RAM available | Peak task-scope RAM | Peak sampled total VRAM |
| --- | ---: | ---: | ---: |
| Build | 7,141 MiB | 217.6 MiB | 2,349 MiB |
| Final diagnostic | 6,387 MiB | 440.6 MiB | 2,728 MiB |
| Matched Chrome | 6,393 MiB | 636.7 MiB | 2,736 MiB |
| Junagarh R2 | 5,785 MiB | 859.6 MiB | 2,932 MiB |
| Frozen terrain and standalone history | 6,295 MiB | 727.7 MiB | 3,080 MiB |

The guarded build, diagnostic and browser checks ran sequentially. The reported VRAM covers the entire device.

## Protected terrain and Junagarh regressions

- Original guarded `code-first-phase-05-3d/run-guarded.py verify-r2` exited 0 on hardware, with historical capture writing disabled.
- Original guarded `code-first-phase-05-3a/run-guarded.py verify-baselines` exited 0. The frozen and standalone captures passed their checksum and playback checks. Historical outputs were staged in scratch.
- The anchor, original crest, garden outline, original approach paths and documented gate data were compared with 05.4C and match.

## Historical and production integrity

The tracked diff against `cbc55a8`, excluding the world specification and four continuity documents, is empty. It covers production code, frozen terrain, Junagarh R2, other forts, original assets, earlier Mehrangarh previews and 305 historical review files. `git diff --check` passed. The owner-image sheet was placed in the Git-ignored private review directory. Browser and preview processes started for this work were stopped. HEAD remains at `cbc55a8`.
