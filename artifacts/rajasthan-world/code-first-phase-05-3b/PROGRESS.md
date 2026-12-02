# Phase 05.3B — Junagarh landmark scale and masonry repair

[Live 05.3B preview](http://127.0.0.1:4075/) · [Historical 05.3A preview](http://127.0.0.1:4075/?revision=05.3a)

## Landmark scale

The provisional default is **3.5×** Phase 05.3A. The five scale captures use the same full-map camera pose, lighting and 1920 × 1080 drawing buffer. The 3.5× silhouette reads clearly alongside the dunes and ridges and leaves a wider band of surrounding terrain than 4×. The scale picker also supports 1.0×, 2.5×, 3.0× and 4.0×. The revision retains the position (−67.03571, 6.484719, −168.64825) and +X entrance direction. Scale applies equally to width, depth and height. [Matched scale sheet](review/10-matched-scales.png) · [Full map](review/01-wide.png)

## What caused the gaps

The curtain was built from tapered runs cut perpendicular to their own axes. At a bend near a bastion, the inside endpoints overlapped while the outside plinth, battered wall face and upper collar diverged. The original end caps also faced into the wall, so backface culling exposed the missing masonry. The low end of the ascending ramp began one local unit from the east drum centre, near the drum's tapered face. The lower ramp plinth also lacked a shoulder between its wider base and narrower wall. The southwest joint has the clearest matched browser evidence. [Before and after](review/11-matched-joint-and-foundation.png)

## Repairs

- Adjacent curtain runs now meet at a shared miter at each wall-profile offset. The miter spans the base strip, battered wall, cornice and parapet. Identical shared profiles omit internal caps, and exposed ends have outward winding. The east gate opening and the stepped architecture retain their geometry.
- The lower ramp starts inside the flanking bastion based on its actual centre and radius. A stone ledge closes the exposed plinth shoulder. The fort keeps its 37 bastions, 20 chhatris, 28 jharokhas, and V5 materials. The builders apply the repair through an opt-in flag. Existing standalone variant calls retain their default behavior.
- The grade, preset cameras, tree clearance, road routing and local shadow coverage follow the selected scale. The grade runs below the original paving slab tops and feathers into the frozen terrain. The road connects to the existing raster traces. The existing terrain shader uses its own grain to blend stone dust into the yard and apron shoulders.
- Uniform world transforms supply original local coordinates to the V5 shaders. UVs and their material repeats, roughness maps, normal strength and sampling settings retain their authored values. Fort-relative shader distance tests and near-shadow dimensions follow the uniform scale. The view keeps one renderer and switches between the existing 1K map and 2K district shadow map.

## Review evidence

| View | Browser capture |
| --- | --- |
| Five matched scale options | [Scale sheet](review/10-matched-scales.png) |
| Selected full Rajasthan map | [Full map](review/01-wide.png) |
| Elevated placement and connecting roads | [Elevated overview](review/02-placement.png) |
| East entry | [Approach](review/04-approach.png) · [Front entrance](review/05-entrance.png) |
| Southwest joint and footing | [Matched before/after](review/11-matched-joint-and-foundation.png) |
| Rear and side perimeter | [Rear](review/07-rear.png) · [North side](review/detail-side.png) · [Exterior panorama](review/03-panorama.png) |
| Courtyard and contact | [Courtyard](review/detail-courtyard.png) · [Foundation](review/06-foundation.png) |
| Mobile controls | [Emulated device capture](review/09-mobile-controls.png) |

## Files

- Shared fort builders [junagarh-realism.ts](../code-first-phase-05-2/junagarh/junagarh-realism.ts) and [junagarh-v4-parts.ts](../code-first-phase-05-2/junagarh/junagarh-v4-parts.ts) add the opt-in masonry changes.
- The shared integration entry [index.html](../code-first-phase-05-3a/index.html), [preview.ts](../code-first-phase-05-3a/preview.ts), [site.ts](../code-first-phase-05-3a/site.ts) and [vite.config.mts](../code-first-phase-05-3a/vite.config.mts) handle revision selection, scale controls, cameras, rendering and site contact.
- [verify-integration.mjs](../code-first-phase-05-3a/verify-integration.mjs) adds B checks to the original guarded browser runner. New phase files are [presentation.ts](presentation.ts), [make-review.py](make-review.py), [PROGRESS.md](PROGRESS.md) and the material under `review/`, including [measurements.json](review/measurements.json).

## Limitations and owner review

Junagarh and the local road bypass are diorama-scale. The original courtyard paving outlines remain legible from above even with a more subdued shoulder. The complete fort remains resident at every distance. Mobile interaction was tested in Chrome emulation. Visual review covers landmark prominence, wall continuity and the surrounding terrain. The scope remains Phase 05.3B.

## Measurements and verification

Chrome hardware WebGL 2 on the NVIDIA RTX 5060 Laptop GPU. CPU submission measures the renderer call, GPU medians come from WebGL timer queries, and interactive FPS counts frames during two-second sweeps. Timings compare the two revisions rerun on the same machine. The resource guard measures whole-device VRAM.

| Measurement | 05.3A | 05.3B |
| --- | ---: | ---: |
| Map triangles | 643,822 | 641,092 |
| Map draw calls / resident textures | 53 / 32 | 53 / 32 |
| Exterior panorama triangles / calls | 372,728 / 34 | 442,083 / 42 |
| Foundation triangles / calls | 315,600 / 35 | 337,536 / 39 |
| Map CPU submission median | 0.30 ms | 0.30 ms |
| Map GPU median | 2.93 ms | 2.57 ms |
| Exterior panorama CPU submission / GPU median | 0.20 / 2.38 ms | 0.30 / 2.40 ms |
| Entrance CPU submission / GPU median | 0.20 / 1.90 ms | 0.20 / 2.17 ms |
| Interactive FPS across three sweeps | 236.7–239.2 | 238.4–239.3 |
| Stationary redraws | 0 | 0 |
| Matched map drawing buffer | 1920 × 1080 | 1920 × 1080 |

The 05.3B close joint view submitted **280,769 triangles**, **33 calls** and **32 textures**. At 3.5×, the grade adjusts 3,481 roof vertices and clears 58 vegetation instances along the precinct and roads. Maximum cut was 2.7578 atlas units and maximum fill was 2.7317. The grade rays through curtain, apron and portal samples were within 0.000001 atlas units of the contact datum. Fort geometry submits 154,134 triangles after the shared-profile caps are removed and the ramp shoulder added.

- TypeScript and the guarded Vite production build exited 0. The 671.23 kB build (174.83 kB gzip) emitted the standard chunk-size warning. The build scope peaked at 304.7 MiB RAM.
- The guarded 05.3B Chrome verifier exited 0. All five scales stayed in the combined geometry and texture budgets. Matched pose, orbit, pan, zoom, keyboard and touch reset, DPI resizing, WebGL fallback and zero stationary redraw checks passed. Normal pages recorded zero console, page or HTTP errors. During the run, available system RAM stayed at or above **6,477 MiB**, the Chrome scope peaked at **799.0 MiB**, and system VRAM peaked at **3,679 MiB** from **2,958 MiB** at startup. The drawing buffer remained capped at 2560 × 1440.
- The guarded 05.3A regression passed against the historical route and matched both original source camera poses. The frozen foundation verifier and six standalone fort verifiers subsequently exited 0. Scratch copies held verifier-generated outputs. All 105 repository review images matched their existing Git blobs.
- Git checked the main portfolio, pages, navigation, audio, frozen landscape and protected captures against checkpoint `6149194`. The source changes are local and uncommitted.

**Technical verdict: PASS**  
**Visual verdict: AWAITING OWNER REVIEW**
