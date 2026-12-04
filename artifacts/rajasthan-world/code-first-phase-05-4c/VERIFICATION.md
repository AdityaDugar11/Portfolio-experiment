# Phase 05.4C verification

## Scoped TypeScript

`./node_modules/.bin/tsc --noEmit -p artifacts/rajasthan-world/code-first-phase-05-4c/tsconfig.json` exited 0.

## Guarded build

`python3 artifacts/rajasthan-world/code-first-phase-05-4c/run-guarded.py build` exited 0. Vite emitted its standard chunk-size warning. The isolated entry is 545.94 kB, or 144.90 kB gzip.

## Hardware Chrome and mobile emulation

With the original guarded B preview on port 4079 and C on port 4080, the following exited 0.

```sh
WAYLAND_DISPLAY=wayland-0 PHASE054C_WRITE_REVIEW=1 \
  python3 artifacts/rajasthan-world/code-first-phase-05-4c/run-guarded.py verify
```

Chrome 158.0.8127.88 ran hardware WebGL2 through ANGLE on the NVIDIA GeForce RTX 5060 Laptop GPU. The harness exercised all eleven desktop poses, idle rendering, slow and fast zoom with reversal, reset and the drawing buffer cap. It exercised touch orbit, reset and reduced motion in Pixel 7 emulation at 390 × 844 CSS pixels with a 585 × 1266 drawing buffer. Context loss disposal and the denied-WebGL fallback passed. Zero unexpected console, network or runtime errors were reported.

The historical 05.4B hero and 05.4C comparison pose used the same camera eye, target, FOV, 1440 × 960 viewport and drawing buffer, geographic anchor, and exposure of 1.07. The historical page used its committed implementation. The submitted scene shaders retained RGB-preserving sandstone calibration, native coordinates, roughness and normal alignment, and scale-filtered bedding.

## Visual inspection

The hardware images were inspected alongside the owner image and 05.4B. The paired drums, centred portal, lower approach, terraced curtains and open palace-court volume are visible in the resulting actual geometry. The gatehouse has modelled timber boards, recessed pointed arch orders and its own supported gallery. The foreground gate's placement and the frontage widths are native-scale interpretations. The target photograph's larger upper enclosure, subtler and more irregular façade rhythm, more deeply fractured rock, heavier weathering, fuller vegetation and continuous urban landscape remain visible differences. The rear elevation is substantially in shade. The local rock-to-wall intersection is still faceted in places. [Capture index](PROGRESS.md#preview-and-visual-evidence) · [Matched sheet](review/matched-comparison.jpg)

## Performance and resource use

| View | Triangles | Draws | Resident textures | Median GPU | GPU p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 05.4B historic hero, archived run | 558,776 | 23 | 11 | 2.08 ms | 2.28 ms |
| 05.4B historic hero, this matched run | 558,776 | 23 | 11 | 2.44 ms | 3.14 ms |
| 05.4C at the 05.4B camera | 695,670 | 34 | 12 | 2.33 ms | 4.41 ms |
| 05.4C frontal hero | 695,670 | 34 | 12 | 2.51 ms | 4.92 ms |
| 05.4C ground-level entrance | 694,238 | 29 | 12 | 2.36 ms | 3.59 ms |
| 05.4C courtyard | 692,462 | 27 | 12 | 2.91 ms | 4.09 ms |
| 05.4C emulated mobile | 694,238 | 29 | 12 | 1.33 ms | 2.18 ms |

The matched view submits 24.5% more triangles and eleven more draws, consistent with additional masonry, deeper galleries and door details, a denser rock mesh, and instanced distant blocks. The context submits 65,520 triangles in one draw. The additional resident texture is the reused 1K timber diffuse. The matched median is slightly lower than the same-run 05.4B result, with a higher p95 and a higher median than the historical 05.4B run. The sample does not establish a GPU speedup. Each timing uses 12 warmed WebGL GPU elapsed queries and excludes first shadow rendering and display compositing. C's first render from module start took 2.81 s desktop and 2.69 s in emulation. [Raw browser measurements](review/measurements.json)

| Guarded job | Minimum host RAM available | Peak task-scope RAM | Peak sampled whole-device VRAM |
| --- | ---: | ---: | ---: |
| 05.4C build | 8,180 MiB | 215.7 MiB | 2,859 MiB |
| Matched hardware verification | 7,386 MiB | 606.0 MiB | 3,316 MiB |
| Junagarh R2 regression | 7,095 MiB | 889.0 MiB | 3,434 MiB |
| Frozen terrain and standalone history | 7,278 MiB | 732.3 MiB | 3,539 MiB |

GPU memory covers the whole device including other desktop GPU use. Guarded build and browser jobs ran sequentially.

## Protected terrain and Junagarh regressions

- `WAYLAND_DISPLAY=wayland-0 PHASE053D_WRITE_R2=0 python3 artifacts/rajasthan-world/code-first-phase-05-3d/run-guarded.py verify-r2` exited 0. The original R2 hardware verifier passed matched masonry renders, shader checks, historical geometry integrity, scale switching and disposal.
- `WAYLAND_DISPLAY=wayland-0 python3 artifacts/rajasthan-world/code-first-phase-05-3a/run-guarded.py verify-baselines` exited 0. Frozen terrain and historical standalone captures passed their existing SHA-256 checks. Historical exports went to scratch.
- A scoped source comparison confirmed the geographic anchor, crest and western enclosure arrays and original documented approach and gate data match 05.4B.

## Historical previews and production integrity

`git diff --check` passed. A tracked diff against `3c0ccb2` excluding only the world specification and four continuity documents was empty. It covers both historical Mehrangarh implementations, all 289 tracked historical review files, Junagarh R2, frozen regional terrain, other forts, production pages, and original assets. All 16 new image evidence files decoded successfully. The private owner-image comparison is Git-ignored. Task-owned listeners were stopped and HEAD remains at `3c0ccb2`.
