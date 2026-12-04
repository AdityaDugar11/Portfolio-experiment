# Phase 05.4B verification

## Scoped TypeScript

`./node_modules/.bin/tsc --noEmit -p artifacts/rajasthan-world/code-first-phase-05-4b/tsconfig.json` exited 0 on the final implementation.

## Guarded build

`python3 artifacts/rajasthan-world/code-first-phase-05-4b/run-guarded.py build` exited 0. Vite emitted its standard warning for the entry chunk exceeding 500 kB. The build output is isolated in the phase's ignored `dist/`.

## Hardware Chrome and matched framing

With the original guarded 05.4A preview on port 4078 and the 05.4B preview on 4079, the following exited 0.

```sh
WAYLAND_DISPLAY=wayland-0 PHASE054B_WRITE_REVIEW=1 \
  python3 artifacts/rajasthan-world/code-first-phase-05-4b/run-guarded.py verify
```

Chrome 158.0.8127.88 rendered hardware WebGL2 through ANGLE on an NVIDIA GeForce RTX 5060 Laptop GPU. The harness assigned matching eye, target, field of view, viewport, and drawing-buffer size to both scenes. It inserted the camera presets in the historical module's browser response. The historical scene's lighting, geometry, materials, source files and archived captures were preserved. The archived overview also reproduced the recorded historical counts of 764,452 triangles, 22 calls and 10 textures.

The verifier checked the submitted GLSL for RGB-preserving normalization and the same UV warp in albedo, normal and roughness sampling. The browser exercised slow and fast wheel zoom, reverse input, reset, idle drawing, context loss, disposal, and the no-WebGL fallback. It also exercised reduced-motion mode, touch orbit and reset in emulated Pixel 7 Chrome at 390 × 844 CSS pixels. Desktop captures used 1440 × 960. Mobile used a 585 × 1266 drawing buffer. The final run recorded zero unexpected browser or network errors.

## Visual inspection

The [matched comparison](review/matched-comparison.jpg) shows darker red-brown defense stone, deeper separation of sunlit and shaded wall planes, a more golden court, larger recessed openings, a layered portal and continuous textured vault. Mortar and relief remain visible in the close shots. The fractured height field replaced detached polygonal outcrops, and the walls' lower edges and bastion cores extend below the slope. Leaf sprays replace the previous rounded meshes.

The final blue-grey sky, local haze and warm directional light follow the appearance guidance approximately. The framing follows the actual site's asymmetry. The lower slopes remain procedural, some wall-to-rock edges remain jagged at inspection distance, and dense urban surroundings and carved iconography are outside this reconstruction. Mobile coverage is emulated.

## Performance and resource use

| Matched pose | 05.4A triangles / draws / textures | 05.4B triangles / draws / textures | 05.4A GPU median / p95 | 05.4B GPU median / p95 |
| --- | --- | --- | --- | --- |
| Elevated frontage | 764,452 / 22 / 10 | 558,776 / 23 / 11 | 1.26 / 3.40 ms | 2.08 / 2.28 ms |
| Elevated northeast | 764,452 / 22 / 10 | 558,776 / 23 / 11 | 1.34 / 1.45 ms | 2.14 / 2.17 ms |
| Cliff and wall contact | 763,900 / 19 / 10 | 557,344 / 18 / 11 | 1.02 / 1.10 ms | 1.48 / 2.22 ms |
| Defensive masonry | 763,900 / 19 / 10 | 557,344 / 18 / 11 | 1.16 / 1.30 ms | 1.69 / 1.73 ms |
| Palace court | 764,452 / 22 / 10 | 558,776 / 23 / 11 | 1.22 / 1.34 ms | 2.54 / 2.92 ms |
| Jai Pol threshold | 764,452 / 22 / 10 | 558,776 / 23 / 11 | 0.97 / 1.52 ms | 1.71 / 1.84 ms |
| Mobile emulation | 764,452 / 22 / 10 | 558,776 / 23 / 11 | 0.72 / 1.72 ms | 1.09 / 1.51 ms |

The elevated frontage submits 26.9% fewer triangles. Shallow ornamental arches omit hidden closing faces and minor jalis use fewer elements. Clustered foliage stays in one instanced batch. The frontage gains one draw and the new RGB repair scan uses one additional texture. Its 2048² RGBA8 mip chain would occupy about 21.3 MiB. The shader uses extra colour, material, and triplanar roughness samples, which increase fragment cost despite the lower triangle count. GPU timing uses 12 warmed WebGL elapsed queries per pose and excludes the initial shadow pass and display compositing. The 05.4B initial render from module start was 1.99 s desktop and 1.95 s in emulation. [Raw CPU and GPU measurements](review/measurements.json)

| Guarded run | Minimum host RAM available | Peak scope RAM | Peak sampled whole-device VRAM |
| --- | ---: | ---: | ---: |
| 05.4B build | 8,191 MiB | 217.0 MiB | 2,135 MiB |
| 05.4A/B matched verification | 7,268 MiB | 595.2 MiB | 2,536 MiB |
| Junagarh R2 regression | 6,960 MiB | 895.5 MiB | 2,712 MiB |
| Frozen terrain and standalone history regression | 7,091 MiB | 669.7 MiB | 2,803 MiB |

Guarded build and browser jobs ran sequentially. Device VRAM covers the whole GPU during polling, including other desktop GPU use. Exact per-scene allocation is unavailable.

## Protected baselines

- Clean `main` was verified at `5632b47` before work. HEAD remained at that commit after verification.
- Original guarded `code-first-phase-05-3d/run-guarded.py verify-r2` exited 0 on hardware Chrome with capture writing disabled.
- Original guarded `code-first-phase-05-3a/run-guarded.py verify-baselines` passed on retry, including saved terrain and historic captures checked by SHA-256. The first attempt lost the 4074 listener. Relaunching only the two required historical listeners allowed the frozen and standalone checks to complete. Historical test exports stayed in scratch.
- Matching the two scene sources verified the anchor, crest, western enclosure, approach paths, gate placement data, principal palace ranges, and court paving positions. `git diff --check` and a diff against `5632b47` excluding the five updated governance documents passed. The 267 tracked historical review files, 05.4A preview, Junagarh, frozen terrain, original assets, production pages and dependencies retain their committed contents.
- Task-owned listeners were stopped after verification.
