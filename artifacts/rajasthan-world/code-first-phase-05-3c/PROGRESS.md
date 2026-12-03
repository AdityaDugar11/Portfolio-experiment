# Phase 05.3C — Junagarh multi-scale realism and environmental integration

## A. Starting state

`main` and the configured GitHub branch both resolved to `4d35b6624e7ae2e3768be9ab5f2927a51d450058`. The initial working tree was clean. The earlier checkpoints were `61491945f2111f3a8bf268aafa8b9666b8515cac` for integration and `153e735d11cf0254c28522c91bc52ea35c2fa3a7` for V5. Phase 05.3B was awaiting owner visual approval.

Reviewed `AGENTS.md`, `README.md`, the project documentation in `docs/`, the Phase 05.1 frozen environment, Phase 05.2 architecture, material and reference ledgers, the Phase 05.3A integration and Phase 05.3B scale, perimeter, courtyard and entrance evidence. The already-running 4075 server served the two historical routes. Port 4076 was free for the isolated preview.

## B. Diagnosis

| Observation | Confirmed cause and evidence |
| --- | --- |
| Fort prominence and inconsistent local scale | The prior preview submitted the enlarged fort, graded atlas roof, kilometre-scale roads and regional vegetation together. The far and near cameras could all view the atlas cutaway. See the matching [north perimeter](review/match-b-side.png) and [approach](review/match-b-approach.png). |
| Road and paving | The integration shader stamped straight-line segments at widths multiplied with the fort. Original paving consists of real authored mesh rectangles. Ground color, raster-mask edges and these physical edges require different treatment. |
| Blurry grade, grey sky | The previous ground samples regional material coordinates in atlas units. Its near-air code lerps the background to a single horizon color. Neither behavior provides human-scale variation or an actual local sky. |
| Southwest angular band | The paired local diagnostic preserves geometry, normal maps, material parameters, camera and light direction while disabling cast shadow. The angular band largely disappears. A shadow-filter comparison isolates rendering sensitivity. The rounded ring builder computes smooth radial normals and deliberate hard horizontal profile breaks. Exact contributions of the projecting belt and merlons were not isolated. |
| Foundation band and sparse courts | The dark plinth is baked into the V5 mesh/material treatment. Grade samples meet the masonry datum. The mapped enclosure and court voids support some openness. Reference coverage of the north and west connections, roofing and hidden elevations is incomplete. |

## C. Implementation

### Regional and local coordinate frames

The atlas overlay uses east (+X), up (+Y) and south (+Z); plots and roof coordinates use one horizontal unit per kilometre. The authored V4/V5 model uses the same orientation and one unit per 10 metres. The entrance faces +X. The existing anchor sample is approximately `A = (-67.03571, 6.484719, -168.64825)` in the atlas. The frozen foundation generator uses vertical exaggeration `28`; the anchor JSON also records a historical `3.2` value for the earlier Blender coordinates. The two vertical coordinates are different.

For a local point `L = (x,y,z)`, the inspection transform is `P = A + s L`, with inverse `L = (P − A) / s`. The local renderer uses `L` directly and zero fort datum. The floor of the local dataset is two centimetres below datum at representative masonry/paving contacts. The geographic horizontal equivalent uses `A.xz + 0.01 L.xz`, so each atlas display scale `s` renders at `100s` times true horizontal size. The local physical elevation above the model datum is `10 × L.y` metres. Atlas terrain elevation requires the frozen relief treatment and datum; the uniformly scaled overview fort is sized for presentation. The fort is positioned on the same geographic anchor in either representation. Its V5 shader receives the inverse display transform, including for material distance falloffs, so stone and paving retain their authored sampling.

A single camera, renderer and fort group share the same geometry, materials and point-light data. The selector moves the fort between the existing atlas group and an origin-relative district group. It hides the other environment from drawing and shadow work. Local resources are created on first local selection, GPU textures are released when returning to the atlas, and decoded inputs and geometry remain available for repeat visits. Page exit releases owned textures, geometry, instances, shadow maps and the renderer. The generalized viewer is opt-in. The phase has its own Vite entry on port 4076.

A future continuous flight can map the camera position and target to the shared local frame, scale its near/far planes with the active representation and stage the rebase while the fort frames most of the view. Interpolating the distant landmark scale and blending the color of the horizon, sun and fill around that handoff could preserve perceived movement. This checkpoint uses a direct inspection switch.

### Regional scale

The phase preserves the frozen regional terrain, roads, water, vegetation and anchors on disk. The regional builder retains Phase 05.3B's small view-only grade and footprint clearance for the exaggerated model. Phase 05.3C omits the bespoke bypass material overlay in this view and leaves the frozen road raster visible. The selector retains `1×`, `2.5×`, `3×`, `3.5×` and `4×`.

The [matched overview set](#f-visual-evidence) uses one pose, 34° vertical FOV, lighting and 1920 × 1080 drawing buffer. The projected authored bounding box is approximately 213 × 127 px at 2.5×, 256 × 152 at 3× and 299 × 178 at 3.5×. The 2.5× model still reads as a walled fort and leaves the terrain and dune field more visible. At 3× the plan reads more easily, with greater prominence. At 3.5× the fort competes with the landscape. The nearest anchor to Junagarh in this projection is Chapter 02 at about 240 px; Chapters 04 and 10 are only about 10 px apart in this exact view. That pair needs later framing or scale study. These are projected anchor distances and one existing model's bounds. They do not establish footprint clearance for the remaining nine forts.

### Local district

- A seam-free terrain grid is detailed to ±464 m in both horizontal axes. Its corners transition into a coarse plain through the local camera's far range. There are 46,208 terrain triangles. The coarse continuation and distance haze cover the horizon without using the cutaway, studio floor or Aravalli relief. The inner precinct retains a flat construction grade with low undulation outside it.
- Original local shaders blend existing Dry Ground 01 photos and OpenGL normal/roughness maps at two anchored scales. A packed surface mask controls compacted earth, worn road tracks, dust around paving and contact darkening at the walls and building footprints. These effects shade the ground mesh itself. V5 paving, materials and original architectural ledges remain visible.
- A roughly 6 m gateway feed joins a 7.2 m east-side district route through curved turn-ins and graduated shoulders. The shape is a local presentation reconstruction oriented to the gate and informed by the mapped east-side street relationship. Width, surfacing and alignments are provisional.
- Opaque, instanced trees, shrubs and small dry grass clumps follow the rendered terrain. Site clearance considers the entire protected precinct, frontage and roads. Detailed branching crowns occupy the inner 460 m radius. Coarser crowns carry distant silhouettes. Foliage form and grouping are procedural arid-land approximations.
- The local scene uses a pale blue directional sky dome with restrained cloud layers, a warm horizon, aerial perspective and directional sunlight from the southeast. Compared with the regional studio lighting, the fill leaves more of the eastern gate legible. The matched diagnostic keeps the historical lighting direction and intensity. A smaller local shadow footprint and lower cast-shadow intensity reduce the high-contrast band in the inspection presentation. Grazing-angle segmentation can still be seen in the historical-light comparison. The dark plinth is still visible.
- Six downward geometry samples include paving corners, the portal and curtain contacts. Tree placement uses the terrain grid's triangle interpolation and clearance rules. Comparison views show the repaired miter with the geometry and V5 maps unchanged.

### Architectural audit

The [architectural blueprint](../code-first-phase-05-2/junagarh/ARCHITECTURE.md), [reference ledger](../code-first-phase-05-2/junagarh/REFERENCES.md), [primary photograph analysis](../research/junagarh/PRIMARY_EXTERIOR_ANALYSIS.md) and local OSM extract support the outer plan, round bastions, entrance axis, prominent pale portal surround, ascending wall and the southwest courtyard quadrangle. Photography supports overlapping palace ranges, stepped gallery levels, jharokhas and pale roof accents in the visible elevations. Widths, individual heights, the rear facades, the distribution of some bastions and exact portal identity are approximate or unresolved.

Priority for a separate review is to (1) cross-check contiguous east and south palace ranges and their roofline against additional views, (2) verify northern and western linking wings and retain genuine court voids, and (3) corroborate the street-side gate sequence and rear elevations before any doorway work. The aerial view still looks sparse in the north and central courts. Existing massing remains in place.

The ground maps are the checked-in [Dry Ground 01 inventory](../research/junagarh/materials/inventory.json) by Rob Tuytel, CC0 1.0. The JPGs are unmodified. The new site masks, terrain, sky and foliage are original code. The map and fort references retain their original attribution, including © OpenStreetMap contributors (ODbL) for plan context. No additional reference photo is a runtime asset. Cost was ₹0.

## D. Files changed

| File | Purpose |
| --- | --- |
| [index.html](index.html), [preview.ts](preview.ts) | Isolated entry, keyboard/touch controls and local presets. |
| [district.ts](district.ts) | Local scene ownership, sky, terrain contact samples and GPU texture release. |
| [ground.ts](ground.ts) | Compacted-earth road, paving/contact mask, height sampling and photographic ground shading. |
| [vegetation.ts](vegetation.ts) | Deterministic local vegetation, exclusion and height checks, shared opaque instancing. |
| [vite.config.mts](vite.config.mts), [tsconfig.json](tsconfig.json) | Separate Vite root, port, cache and scoped type check. |
| [run-guarded.py](run-guarded.py), [verify.mjs](verify.mjs) | Existing resource guard with the 5,120 MiB verification floor; browser measurements, captures and checks. |
| [make-review.py](make-review.py), [review outputs](#f-visual-evidence) | Record browser output and assemble the side-by-side evidence. |
| [05.3A index](../code-first-phase-05-3a/index.html), [viewer](../code-first-phase-05-3a/preview.ts), [site](../code-first-phase-05-3a/site.ts) | Reuse the historical lifecycle with an opt-in district adapter and mutable inverse coordinates. Default 05.3A/05.3B paths keep their existing presentation and camera behavior. |
| [README.md](../../../README.md), [Page 02 specification](../../../docs/PAGE_02_WORLD_SPEC.md) | Link the continuity records, update the active owner direction and mark older planning as historical. |
| [Project context](../../../docs/continuity/PROJECT_CONTEXT.md), [current state](../../../docs/continuity/CURRENT_STATE.md), [decision log](../../../docs/continuity/DECISION_LOG.md), [handover](../../../docs/continuity/HANDOVER.md), [roadmap](../../../docs/continuity/ROADMAP.md) | Authoritative links, state and decisions, reproducible handover and the approvals required for the remaining work. |
| [PROGRESS.md](PROGRESS.md) | Milestone report and verification record. |

## E. Protected scope

Production Page 01 and Page 02, navigation, audio, original assets, the frozen environment and anchor files, all V5 builders and source assets, chapter content, dependencies and earlier review captures are unchanged. Only the existing opt-in viewer entry and helpers were extended for code reuse. There were no commits, pushes or deployment actions.

## F. Visual evidence

| # | Browser capture |
| --- | --- |
| 01 | [Historical 05.3B full map](review/01-historical-overview.png) |
| 02–04 | [2.5×](review/02-overview-2.5.png) · [3.0×](review/03-overview-3.png) · [3.5×](review/04-overview-3.5.png) |
| 05–06 | [Elevated local fort](review/05-local-placement.png) · [Exterior panorama](review/06-local-panorama.png) |
| 07–08 | [Ground-level approach](review/07-local-approach.png) · [Frontal entrance](review/08-local-entrance.png) |
| 09–10 | [Foundation](review/09-local-foundation.png) · [Masonry joint](review/10-local-joint.png) |
| 11–13 | [Rear and side](review/11-local-rear.png) · [Courtyard contact](review/12-local-courtyard.png) · [North horizon](review/13-local-side.png) |
| 14–15 | [Road and shoulder](review/14-local-road.png) · [Vegetation and wall scale](review/15-local-vegetation.png) |
| 16–17 | [Mobile overview](review/16-mobile-overview.png) · [Mobile approach](review/17a-mobile-approach.png) · [Mobile entrance](review/17b-mobile-entrance.png) |
| 18 | [Matched before/after sheet](review/18-matched-before-after.jpg) |

| Full-resolution pair | Historical 05.3B | 05.3C at the matched pose |
| --- | --- | --- |
| Panorama | [Before](review/match-b-panorama.png) | [After](review/match-c-panorama.png) |
| Approach | [Before](review/match-b-approach.png) | [After](review/match-c-approach.png) |
| Entrance | [Before](review/match-b-entrance.png) | [After](review/match-c-entrance.png) |
| Foundation | [Before](review/match-b-foundation.png) | [After](review/match-c-foundation.png) |
| Joint | [Before](review/match-b-joint.png) | [After](review/match-c-joint.png) |
| Courtyard | [Before](review/match-b-courtyard.png) | [After](review/match-c-courtyard.png) |
| North horizon | [Before](review/match-b-side.png) | [After](review/match-c-side.png) |

[Shadow disabled](review/diagnostic-joint-shadow-off.png) and [historical filter settings](review/diagnostic-joint-historical-filter.png) show the same local joint with fixed pose and lighting direction. For local comparisons the position and target were rebased by subtracting the historical anchor and dividing by 3.5. The verifier compares all six pose coordinates. FOV, viewport and direct lighting are held constant. Local sky, terrain and refined shadow settings are part of the treatment. The new hero inspection and mobile presets have their own framing.

The cutaway disappears in the local views. Road width and material read more clearly around the entrance, and close-range ground retains fine texture. The V5 model still reads as separate volumes at the rear. The near vegetation remains visibly procedural, and the distinct paving perimeter and dark plinth are still identifiable. No screen recording was captured during the bounded hardware verification.

## G. Technical verification

Commands ran from the repository root. In the commands below, `D=artifacts/rajasthan-world`.

| Check | Command | Exit and actual result |
| --- | --- | --- |
| Starting state | `git status --short --branch`, `git rev-parse HEAD origin/main`, `git ls-remote origin refs/heads/main` | 0. Local and remote checkpoint matched. Clean starting tree. |
| TypeScript | `./node_modules/.bin/tsc --noEmit -p "$D/code-first-phase-05-3c/tsconfig.json"` | 0. A first pass rejected the explicit `.mts` config import. The scoped no-emit config now permits it. |
| Guarded isolated release build | `python3 "$D/code-first-phase-05-3c/run-guarded.py" build` | 0. Vite 6.4.5 built the preview. Entry JS 698.75 kB (185.17 kB gzip) with the standard bundle-size warning. |
| Phase 05.3C preview | `python3 "$D/code-first-phase-05-3c/run-guarded.py" preview` | Ready on port 4076. Final stop command exited 0. |
| Guarded Phase 05.3C verification | `WAYLAND_DISPLAY=wayland-0 PHASE053C_WRITE_REVIEW=1 python3 "$D/code-first-phase-05-3c/run-guarded.py" verify` | Final exit 0. Hardware WebGL 2 in Chrome 158.0.8127.88 on the NVIDIA RTX 5060 Laptop GPU. Zero unexpected browser, shader or HTTP errors. An earlier attempt exited 1 after its preview process stopped. It was restarted under the guard and the complete final run passed. |
| Historical 05.3A | `WAYLAND_DISPLAY=wayland-0 PHASE053A_COMPARE_BASELINES=1 python3 "$D/code-first-phase-05-3a/run-guarded.py" verify` | 0. The A route matched both original source poses. |
| Historical 05.3B | `WAYLAND_DISPLAY=wayland-0 PHASE053B=1 python3 "$D/code-first-phase-05-3a/run-guarded.py" verify` | 0. All five scales, fixed poses, connected masonry and world controls passed. Historical capture writing was disabled. |
| Frozen terrain and standalone Junagarh | `WAYLAND_DISPLAY=wayland-0 python3 "$D/code-first-phase-05-3a/run-guarded.py" verify-baselines` | 0. The frozen Foundation verifier and all six standalone fort verifiers passed. Capture writes from historical scripts went to scratch. The task started guarded servers on 4073 and 4074 for this check and stopped them afterwards. |
| Evidence sheet | `python3 "$D/code-first-phase-05-3c/make-review.py"` | 0 after using Pillow's bundled font. All 34 full browser capture links resolve and the sheet uses the matched 1920 × 1080 originals. |
| Protected work and earlier captures | `git diff --check` and `git diff --exit-code 4d35b66 -- .` with exclusions for README, the active world spec and the three shared viewer files listed in D. Also `git diff --exit-code e8984e51 -- "$D/code-first-phase-05-1"`. | 0. A Git diff of the 124 tracked historical review PNG paths also exited 0. All three Dry Ground 01 MD5 sums match the existing inventory. |

The integration verifier checked map and local startup, five scale options, restored map anchor and +X orientation, matched camera coordinates, V5 asset counts, terrain datum and vegetation clearances. In real desktop Chrome it exercised orbit, right-drag and keyboard panning, small and large zoom steps, reverse zoom and reset. Mobile emulation exercised touch orbit, two-finger zoom, touch reset and reduced-motion mode. The desktop resize reached the 2560 × 1440 drawing-buffer ceiling. A 390 × 844 CSS mobile viewport at device DPR 3 used 665 × 1440 pixels internally. The WebGL fallback and forced context loss released the renderer and exposed the manual reload recovery. Automatic in-place restoration is outside this preview's lifecycle. A page-exit event also released owned resources. Four local–regional round trips held geometry residency at 47 and texture residency at 36 local / 32 regional. Both stationary frame-count deltas were zero.

## H. Performance comparison

The matched rows were measured in the same guarded final browser session at 1920 × 1080 internal resolution. Counts are Three.js submitted triangles, draw calls and resident textures at the reference pose. CPU and GPU times use two-second controlled orbit sweeps and report median / p95 in milliseconds. CPU timing measures the renderer submission, separate from vegetation preparation. GPU uses WebGL disjoint timer queries. FPS depends on desktop refresh and scheduling.

### Regional overview

| Revision | Triangles | Calls | Textures | CPU ms | GPU ms | Sweep FPS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 05.3B, 3.5× | 641,092 | 53 | 32 | 0.30 / 0.40 | 2.932 / 3.915 | 239.2 |
| 05.3C, 3.5× | 641,092 | 53 | 32 | 0.30 / 0.50 | 2.864 / 3.620 | 239.5 |

The 05.3C comparison at 2.5× submitted 642,244 triangles and at 3× submitted 641,908. Each used 53 calls and 32 resident textures. All variants stayed within the unchanged regional budgets of 654,224 desktop triangles, 694,224 mobile triangles, 56 calls and 32 textures.

### Local inspection

| View and revision | Triangles | Calls | Textures | CPU ms | GPU ms | Sweep FPS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Panorama, 05.3B | 442,083 | 42 | 32 | 0.20 / 0.30 | 2.299 / 2.819 | 239.3 |
| Panorama, 05.3C | 370,451 | 30 | 36 | 0.20 / 0.40 | 1.477 / 1.729 | 239.1 |
| Entrance, 05.3B | 440,132 | 35 | 32 | 0.20 / 0.40 | 2.022 / 2.730 | 239.2 |
| Entrance, 05.3C | 370,217 | 29 | 36 | 0.20 / 0.30 | 1.265 / 1.617 | 238.2 |

A direct local load used 26 resident textures. A map-first switch kept the previously uploaded regional textures, bringing the local total to 36. The V5 fort's 21 textures are estimated at 256 MiB decoded, including mipmaps. The three 1K district photo maps and one 1K surface mask add approximately 21.33 MiB decoded with mipmaps. Total decoded atlas texture bytes and process-only GPU VRAM were unavailable. Shadow textures, staging and other renderer allocations are excluded from the decoded-asset estimate. Returning to the map drops the four local texture uploads. The district has 128 trees (46 detailed), 208 shrubs and 191 grass clumps. Tree mesh heights range from 2.87 to 6.37 m against the authored 12.6 m reference curtain run. Maximum sampled ground error at the six datum contacts was about `9.5e-11` local units.

First synchronous render submissions on fresh documents took 869 ms at 2.5× and 814 ms for direct local startup, with the browser running the preceding captures in the same session. These timings include shader setup and the first shadow render. They exclude network, browser startup and potentially warm driver caches. CPU submission and interactive FPS are similar to the historical preview. The local district lowers submitted geometry and frame GPU time in these views at a cost of four additional local textures and greater scene asset ownership.

### Guard scope measurements

| Guarded command | Minimum available RAM | Peak scope RAM | Peak whole-device VRAM |
| --- | ---: | ---: | ---: |
| Final build | 7,675 MiB | 297.9 MiB | 2,933 MiB |
| Final Phase 05.3C browser verifier, both revisions | 6,821 MiB | 918.0 MiB | 3,650 MiB |
| Historical 05.3A verifier | 6,854 MiB | 718.5 MiB | 3,693 MiB |
| Historical 05.3B verifier | 6,782 MiB | 742.0 MiB | 3,780 MiB |
| Frozen terrain and standalone fort verification | 6,762 MiB | 725.9 MiB | 3,628 MiB |

The final browser scope started with 2,935 MiB of whole-device VRAM in use. No pressure or memory limit was triggered. For context, the earlier Phase 05.3B report measured a 6,477 MiB minimum available RAM and 3,679 MiB peak whole-device VRAM. Its reported GPU medians were 2.57 ms for the map, 2.40 ms for the panorama and 2.17 ms for the entrance. The table above uses the same-session remeasurement. [Raw browser results](review/measurements.json) · [Historical Phase 05.3B report](../code-first-phase-05-3b/PROGRESS.md)

## I. Continuity documentation

Created the five records in [docs/continuity](../../../docs/continuity/PROJECT_CONTEXT.md). They capture project governance, the active phase, canonical destinations, owner interaction decisions, provisional engineering choices, verification and the later approval order. The [Page 02 world specification](../../../docs/PAGE_02_WORLD_SPEC.md) puts the 3 December 2026 direction first and identifies superseded navigation, associations, scale assumptions and roadmap numbering in the historical section.

## J. Unapproved decisions

- 2.5× is the provisional overview default, about 250× true horizontal scale. Keep 3× for comparison. The final landmark scale is open.
- The one-renderer, rebased district and the inspection cut are implementation choices. The provisional local ceiling is 380,000 submitted triangles, 40 calls and 36 resident textures after a map-to-local switch.
- Light direction, atmosphere, road footprint, shoulder width and wear, plant forms and layout, and the near camera poses are review choices. Exact facade heights, rear connections, historical landscaping and the street-side gate identity require further evidence.

## K. Known limitations

Physical mobile performance, heating and touch behavior were not measured. The preview offers a manual reload fallback after graphics context loss. The procedural near trees still appear simplified and the soft ground shadows can make their contact look loose. Under historical grazing light, a faint angular cast-shadow pattern remains on the bastion. The front apron and courtyard retain their straight slab geometry, and the plinth remains strongly colored. The district shows a low arid horizon with an approximate road connection. The real town, distant landscaping, unverified palace connections and exact historic street geometry are outside the current reconstruction. Regional anchoring is verified. A continuous handoff, gate sequence and interior experience await later approval.

## L. Verdict

**Technical verdict** PASS  
**Visual readiness** READY FOR OWNER REVIEW  
**Owner visual approval** PENDING

## M. Next authorized action

Review this Phase 05.3C checkpoint and its evidence. The 4076 server was shut down with the other task-owned preview processes. Relaunch it locally from the repository root when reviewing:

```bash
python3 artifacts/rajasthan-world/code-first-phase-05-3c/run-guarded.py preview
```

[Overview](http://127.0.0.1:4076/) · [Local entrance](http://127.0.0.1:4076/?view=entrance) · [Before/after evidence](review/18-matched-before-after.jpg)

This is the stopping point for implementation. Later development requires explicit owner authorization.
