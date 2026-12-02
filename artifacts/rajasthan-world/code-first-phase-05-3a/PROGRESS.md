# Phase 05.3A — Rajasthan World and Junagarh Fort integration

[Live local preview](http://127.0.0.1:4075/) · [Matched baseline comparison](review/08-matched-comparison.png) · [Browser measurements](review/measurements.json)

**Technical verdict: PASS**  
**Visual verdict: AWAITING OWNER REVIEW**

## Architectural findings

- The Phase 05.1F.4 preview uses projected LCC positions with X east, Y up and Z south. One horizontal unit represents 1 km, and the terrain cache uses 28× vertical exaggeration. The frozen roof has 282,337 triangles across indexed tiles with shared vertex attributes. The regional roads and vegetation ground cover are shader masks. Water and vegetation have separate geometry. The west dunes, Aravallis, shoreline meshes, studio cutaway and ten chapter anchors all come from this baseline. [Frozen progress](../code-first-phase-05-1/PROGRESS.md) · [Frozen data and credits](../code-first-phase-05-1/README.md)
- Junagarh V5 reuses V4 architecture in a local frame with matching axes and one unit per 10 m. Its outer East portal faces +X at local Z = −5. The courtyard slabs and the forecourt sit across Y ≈ 0, while masonry extends below the ground datum. The complete built envelope, including the approach enclosure and ornaments, is **38.072 × 43.845** units in plan and reaches **3.970** units above its origin. The standalone preview adds its own flat inspection ground, short-range fog, eastward sun and 2K shadow map. [Fort architecture](../code-first-phase-05-2/junagarh/ARCHITECTURE.md) · [V5 progress](../code-first-phase-05-2/junagarh/PROGRESS.md)
- At geographic scale the curtain footprint would project to roughly 0.4 × 0.5 px in the frozen overview. The earlier 2.4-unit reserve and the vegetation and dune clearances are smaller than the presentation-scale model. The frozen road raster also branches through the future curtain footprint. Placement at review scale therefore needs grading, vegetation clearance and a road tie-in in the integration variant.

## Placement and ground contact

- The new viewer imports the frozen terrain, terrain material, water and vegetation builders directly. It loads the V5 fort once in the same Three.js scene and WebGL 2 renderer. The frozen camera fit, cutaway wall treatment and studio floor are carried into the new viewer from the inline preview code.
- The Chapter 01 ground ray placed the fort at **(−67.03571, 6.484719, −168.64825)**. The model uses **uniform scale 1.0** and **yaw 0°** in atlas space. This is a **100× horizontal presentation enlargement** relative to the projected geographic footprint. The fort keeps its local proportions and its east-facing entrance points toward the existing eastern road.
- The integration grades 350 roof vertices toward Y = **6.477719** under the curtain, bastions, courtyards and outer apron. The grade blends into untouched elevations over nine atlas units, with a **1.5906** unit maximum cut and **1.4459** maximum fill. The existing roof topology and shared seams are kept. Ray checks along the curtain, at paving corners and through the portal measured a maximum **0.000326** unit deviation from the contact grade.
- The original paver thickness, doorway floor and ramp remain embedded in the graded terrain. A local compacted-earth connection meets the East apron around **(−46.44, −173.65)** and rejoins the original road near **(−42, −174)**. The local bypass reconnects the interrupted raster segments around the footprint, with a west/south branch and a north connection. Three cached vegetation instances are excluded from rendering along the footprint or tie-ins. Nearby retained plants follow the changed grade.

## Shared rendering

The preview uses the frozen terrain sun direction, ACES Filmic tone mapping, sRGB output and exposure 0.98. The sun is set to 2.70 and a cooler 0.95 east sky fill plus a warmer hemisphere ground reflection lift the shaded gate. Both the fort and landscape receive those lights. A single PCF soft shadow map switches from the frozen 1024² atlas coverage to 2048² coverage over the fort district, using the same sun direction. The atlas keeps its studio backdrop. Gentle distance haze blends in for fort-scale views, with local walls and materials outside the haze band.

The V5 material programs retain their mipmapping, up to 16× anisotropic filtering, photographic detail layers, normal maps and distance thresholds. The integration supplies fort-local position and distance coordinates so the portico and paving shaders keep their authored weathering and edge masks after world translation. The viewer holds one set of the source assets and 32 resident WebGL textures, including its shadow map. Canvas resolution adapts to the viewport, effective DPR is at most 2, and the drawing buffer ceiling is 2560 × 1440. The renderer stays idle while the camera is stationary.

## Camera evidence

Use the picker or keys **1–7** to switch presets. Drag to orbit, right-drag or use the arrow keys to pan, and scroll to zoom. The Reset button and **Home** restore the selected preset. On touch screens, drag with one finger to orbit or use two fingers to pan and zoom.

| Camera | Screenshot | Draw calls | Submitted triangles |
| --- | --- | ---: | ---: |
| 1 · Extreme-wide landscape | [01-wide.png](review/01-wide.png) | 53 | 643,822 |
| 2 · Elevated fort and roads | [02-placement.png](review/02-placement.png) | 35 | 377,571 |
| 3 · Exterior panorama | [03-panorama.png](review/03-panorama.png) | 34 | 372,728 |
| 4 · Ground-level approach | [04-approach.png](review/04-approach.png) | 35 | 438,305 |
| 5 · Frontal entrance | [05-entrance.png](review/05-entrance.png) | 33 | 437,677 |
| 6 · Foundation and grade | [06-foundation.png](review/06-foundation.png) | 35 | 315,600 |
| 7 · Rear and side | [07-rear.png](review/07-rear.png) | 50 | 450,567 |

The seven desktop captures are 1280 × 720 at a 1920 × 1080 drawing buffer. The [comparison](review/08-matched-comparison.png) pairs the original landscape and integrated world at the same camera and DPR, then pairs the V5 standalone fort and integrated world at the same fort-relative camera and DPR. The [mobile screenshot](review/09-mobile-controls.png) shows the touch controls and entrance approach at 390 × 844 CSS pixels.

## Scope and provenance

Git verified every tracked path against `153e735d11cf0254c28522c91bc52ea35c2fa3a7`, including the main portfolio, Page 01, Page 02, navigation, audio, both phase baselines, all fort variants, source assets and the existing verifiers. All **96** historical review images matched their committed Git blobs byte for byte. Historical verifier output went to a temporary copy using the original scripts. The Phase 05.3A work is local in the working tree.

The phase cost **₹0** and reuses the existing asset and attribution records. Regional source credits include Copernicus DEM, ESA WorldCover and modified Copernicus Sentinel data, Natural Earth and Wikidata. Fort plan reference credits include © OpenStreetMap contributors (ODbL). The photographic PBR maps retain their individual Poly Haven CC0 1.0 records. [Landscape credits](../code-first-phase-05-1/README.md) · [Fort references](../code-first-phase-05-2/junagarh/REFERENCES.md) · [Material inventory](../research/junagarh/materials/inventory.json)

## Files created

- [index.html](index.html) and [preview.ts](preview.ts) provide the independent interactive viewer.
- [foundation-stage.ts](foundation-stage.ts) contains the frozen overview framing and stage treatments used by this viewer.
- [site.ts](site.ts) handles the runtime grade, road and vegetation integration and V5 material coordinates.
- [vite.config.mts](vite.config.mts) and [tsconfig.json](tsconfig.json) provide the standalone build and preview.
- [run-guarded.py](run-guarded.py) and [verify-integration.mjs](verify-integration.mjs) reuse the existing resource guard and run the integration checks.
- [PROGRESS.md](PROGRESS.md), the nine PNGs linked above and [review/measurements.json](review/measurements.json) are the handoff material.

## Verification

- **TypeScript:** `./node_modules/.bin/tsc --noEmit -p artifacts/rajasthan-world/code-first-phase-05-3a/tsconfig.json` exited 0.
- **Guarded production build:** `python3 artifacts/rajasthan-world/code-first-phase-05-3a/run-guarded.py build` exited 0. Vite built 37 modules in 961 ms with a 667.92 kB entry bundle (173.38 kB gzip) and its standard size warning.
- **Guarded combined-world browser check:** `PHASE053A_WRITE_REVIEW=1 PHASE053A_COMPARE_BASELINES=1 python3 artifacts/rajasthan-world/code-first-phase-05-3a/run-guarded.py verify` exited 0 under Wayland. Chrome 158.0.8127.88 on RTX 5060 Laptop GPU passed all seven cameras, orbit, pan, wheel zoom, keyboard controls, reset, touch orbit, two-finger pan and pinch, touch reset, WebGL-disabled fallback and stationary rendering. The normal pages logged zero console, page or HTTP errors.
- **Resolution:** Standard 1280 × 720, DPR 1.25 at 1600 × 900, balanced 1920 × 1080 and high 2560 × 1440. A 1920 × 1080 @ 2× viewport capped at 2560 × 1440 and resized to 2000 × 1280 at 1000 × 640 @ 2×. Emulated mobile at 390 × 844 @ 3× used 665 × 1440.
- **Historical regression:** `python3 artifacts/rajasthan-world/code-first-phase-05-3a/run-guarded.py verify-baselines` exited 0. The frozen environment verifier and six original Junagarh verifiers ran sequentially under the existing guard, sampling the original servers. The guarded build and browser tests used the original memory limits and monitoring logic. The integration browser check also enforced the previous V5 verification floor of 5,120 MiB available RAM.
- **Protection:** `git diff --exit-code 153e735d11cf0254c28522c91bc52ea35c2fa3a7 -- .` exited 0. Phase 05.1 files also match the frozen `e8984e51` commit, and the V4 geometry and data files match `f604742`.

## Resource measurements

| Guarded run | Minimum available host RAM | Peak system NVIDIA VRAM | Peak RAM in guarded scope |
| --- | ---: | ---: | ---: |
| Final production build | 6,943 MiB | 2,190 MiB | 321.0 MiB |
| Combined-world Chrome verification | 6,563 MiB | 2,874 MiB | 697.5 MiB |
| Historical Chrome regression | 6,516 MiB | 3,058 MiB | 672.4 MiB |

The combined-world browser run started with **2,187 MiB** of system VRAM in use. The reported VRAM measures the whole device. The scene holds 32 textures, including the V5 fort's 21 maps estimated at **256 MiB** decoded with mipmaps. The desktop overview submits 643,822 triangles and 53 calls within the combined budgets of 654,224 and 56. The renderer submitted zero redraws during the idle test.

Two-second camera sweeps at 1280 × 720 CSS with a 1920 × 1080 drawing buffer measured the following. CPU submission covers the main-thread `renderer.render()` call. GPU times are asynchronous WebGL timer queries. Interactive FPS counts rendered frames during the active sweeps.

| Camera | CPU submit median / p95 | GPU median / p95 | Measured interactive FPS |
| --- | ---: | ---: | ---: |
| Landscape | 0.30 / 0.40 ms | 2.65 / 3.87 ms | 239.4 |
| Exterior panorama | 0.20 / 0.30 ms | 2.19 / 2.64 ms | 239.2 |
| Frontal entrance | 0.20 / 0.30 ms | 2.03 / 3.23 ms | 238.2 |

## Remaining limitations and review

- The fort and the connecting road layout use diorama scale. The approach is a presentation-scale connection into the frozen regional road raster. The existing planar paving boundaries remain visible from above.
- The cold first WebGL submission took about 1.14 seconds with shader setup and the initial shadow bake. The fort uses one full-detail model at all viewing distances. Timings describe this RTX 5060 desktop browser session, with mobile interaction verified through emulation.
- Visual approval remains with the owner. Review the shared lighting, footprint scale, road placement and terrain contact using the [live preview](http://127.0.0.1:4075/) and [comparison](review/08-matched-comparison.png).

The guarded preview is listening on `127.0.0.1:4075`. If needed, start it from the repository root with `python3 artifacts/rajasthan-world/code-first-phase-05-3a/run-guarded.py preview`. For comparison or historical verification, first run the frozen environment and standalone fort preview commands on ports 4073 and 4074 using their respective guard scripts. Review capture writes are opt-in and land under this phase's `review/` directory.
