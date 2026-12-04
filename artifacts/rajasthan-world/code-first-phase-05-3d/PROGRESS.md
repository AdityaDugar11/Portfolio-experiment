# Phase 05.3D — Junagarh Architectural Authenticity & Entrance Refinement

## 05.3D-R2 · Sandstone material restoration · 4 December 2026

The owner rejected the smooth orange appearance around the restored entrance at `78b05e4`. R2 keeps the R1 geometry and restores the sandstone detail in the separate 05.3D exterior preview.

[Matched V5, R1 and R2 views](review/r2/matched-v5-r1-r2.jpg) · [Checkpoint diagnosis](review/r2/checkpoint-diagnosis.jpg) · [Regional and local comparison](review/r2/regional-local-switch.jpg) · [Verification](VERIFICATION.md#053d-r2-masonry-restoration)

Standalone V5 at `153e735` is the first measured loss of masonry contrast. With exposure, light and pose matched, the same bastion patch in 05.3A, 05.3B, 05.3C and R1 reproduces the V5 appearance. V5 flattens red albedo at all distances, clamps nearly the entire buff detail layer after sRGB decoding, and tries to patch normal and mip sampling before Three.js expands the shader includes. The switchable coordinate transform preserves fort-relative distance and is working.

R2 activates the original V5 normal sampling and mip bias for Dulmera red and fine-cut palace stone. It uses the mean linear luminance of each existing overlay map, limits the red albedo equalization to the existing distance fade, and reuses the historical V3 red stone calibration for the same map. The buff portal, recesses, plaster, timber and paving retain their original materials. R1 geometry, geographic anchors, the district, terrain, original assets, historical previews and production pages are preserved.

The material change is in [junagarh-realism-materials.ts](../code-first-phase-05-2/junagarh/junagarh-realism-materials.ts). The [builder](../code-first-phase-05-2/junagarh/junagarh-realism.ts) and [shared viewer](../code-first-phase-05-3a/preview.ts) pass the opt-in from the [05.3D preview](preview.ts). The guarded [R2 verifier](verify-r2.mjs) captures to `review/r2/`. The [R1 verifier](verify.mjs) explicitly selects the committed material appearance. The [world specification](../../../docs/PAGE_02_WORLD_SPEC.md) and [continuity handover](../../../docs/continuity/HANDOVER.md) record the review decision.

[R2 entrance](http://127.0.0.1:4077/?view=entrance) · [R2 wall joint](http://127.0.0.1:4077/?view=joint) · [R1 material comparison](http://127.0.0.1:4077/?view=joint&masonry=r1)

Use the existing guarded preview command below. Owner visual approval is pending.

## 05.3D-R1 · Original entrance restored · 4 December 2026

**Technical verification** PASS

**Owner visual approval** PENDING

The owner rejected the Phase 05.3D gateway redesign. R1 started from clean `main` at `96204b5` and reinstates the Phase 05.3C entrance from `c282ad8` as the required visual baseline. The original V5 builder now supplies the complete entrance and adjoining masonry. Its steep arch and vault, sandstone and original shader response, approach walls and lanterns, decoration, parapets, flagpole, threshold and static doors are the original model components.

The four nearby east palace and ramp wings, the adjoining eastern bastions and the continuous plinth use the original build because they affect the entrance view or stone continuity. Three revised southern palace wings and their rooflines, the mapped southern return, and the remote bastion cornices remain available for review. The regional default stays at the provisional 2.5×. The atlas, geographic anchors, district environment, production pages and prior review evidence are protected.

[Matched entrance review](review/r1/matched-entrance.jpg) · [Exact RGB comparisons](review/r1/pixel-comparison.json) · [Browser measurements](review/r1/measurements.json)

| Matched view | Result at 1920 × 1080 |
| --- | --- |
| [Ground-level approach](review/r1/approach-r1.png) | Full frame pixel-identical to 05.3C |
| [Frontal entrance](review/r1/entrance-r1.png) | Full frame pixel-identical |
| [Gateway close-up](review/r1/threshold-r1.png) | Full frame pixel-identical |
| [Oblique wall connections](review/r1/street-r1.png) | Full frame pixel-identical |
| [Elevated overview](review/r1/panorama-r1.png) | Entrance crop pixel-identical. Differences elsewhere show the retained southern and remote bastion work. |

The hardware Chrome run matched camera, FOV, light configuration and viewport. The close-up and oblique poses used the 05.3C model through the same D inspection camera because those two poses were added in D. Three regional/local round trips stabilized resource residency and reproduced the 05.3C material tier and terrain datum. Exit disposal and draw-on-demand passed. The task observed no new entrance seams or colour breaks against the baseline. Mobile testing was outside this scoped comparison.

Changed `architecture.ts`, `ranges.ts` and `masonry.ts` to limit refinements to the retained components. Removed the rejected `gate.ts` replacement. The shared viewer passes resource registration to the optional refinement so the remote bastion geometry is disposed with the scene. The guarded verifier and image comparison now write R1 evidence separately in `review/r1/`. Prior Phase 05.3D evidence below documents the rejected gateway as it was reviewed.

From the repository root, start the preview with:

```bash
python3 artifacts/rajasthan-world/code-first-phase-05-3d/run-guarded.py preview
```

[Frontal entrance](http://127.0.0.1:4077/?view=entrance) · [Gateway close-up](http://127.0.0.1:4077/?view=threshold) · [Guarded verification](VERIFICATION.md#053d-r1-gateway-restoration)

Review of the restoration and retained refinements is the stopping point.

## Historical Phase 05.3D review at `96204b5`


**Technical verification** PASS

**Gateway decision** REJECTED ON 4 DECEMBER 2026

**Other refinements** PENDING OWNER APPROVAL

## Starting point

Local `main`, `origin/main`, and the remote branch all resolved to `c282ad8a5b0c458dcb5f08cb811980a09ce30e71` when work began. The starting working tree was clean. Phase 05.3C is a committed baseline for comparison. Its original worktree status in its own milestone report is historical.

## Architectural changes

### Entrance

The earlier exterior model used a broad, deeply decorated arch with monumental foreground lantern blocks. The new version restores a lower and shallower dressed-stone surround, with individually shaped ring courses, small roundels and plaques, pointed crown merlons, and a deeper visible vault relative to the face. The lantern shafts, boundary parapets and gate piers use the scale relationships observable in the geotagged street photograph. The gateway continues to face +X on the existing approach centreline. The opening measures 4.92 m wide × 6.76 m high above the modeled sill, with 8.9 m of axial vault and about 3.9 m of clear width at the static door leaves. These are modeled dimensions. The viewer checks six open or blocked rays through the threshold and jambs before startup completes. [Annotated gateway comparison](review/reference-outer-gateway.jpg)

The Bikaner District Census Handbook identifies the historic east main approach as Karan Pol. IGNCA describes an east-facing pointed gateway with a battlemented parapet, adjoining bastion and studded double leaves. Goetz identifies the Karan, Daulat and Fateh outworks, and locates the elephant-flanked Suraj Parol at the palace court. These support a working sequence of Karan → Daulat → Fateh → Suraj Pol, with uncertainty in associating specific arches and present-day routing. The street arch is called the outer gateway in the review. Its shape and material come from the facade photograph, without the elephants or architectural vocabulary of inner Suraj Pol. [Reference ledger](REFERENCES.md)

### Palace ranges

The eastern gatehouse arm and stepped ramp gallery now meet in plan. The gallery has a higher recessed upper storey, with terraced levels behind the defensive wall. Selected eastern and southern palace wings replace defensive-style roof merlons with shallow panelled terrace rails and closed eave fascias. The narrow southern return follows a mapped building footprint, with a separate lower terrace and a retained gap. Broad open areas stay visible, as do the north and west ranges whose specific connections are not sufficiently supported by georeferenced evidence. The recognizable V5 chhatris, jharokhas, curved palace volume and paving are retained. Seven existing wings and one separate mapped return were addressed. [Annotated palace comparison](review/reference-palace-range.jpg)

### Masonry

Phase 05.3C's shadow-off diagnostic identified the strong angular band as a cast-shadow effect. Phase 05.3D isolates the shape by rendering the same model and light with both the old and new cornice profiles, with a third shadow-off capture. The earlier belt projects to 94.5% of drum radius above a shaft narrowing to 90.5%, giving the lip a strong silhouette. Reducing its target radius to 91.8% and aligning the adjoining annular rims softens the repeating angular shadow in the fixed comparison. Updated normals apply to the edited sloped band; the lower shaft, base radius and defensive profile are retained. The new renderer also brings the baked dark base vertex tint closer to adjacent masonry. V5's ground darkening and original plinth height stay in place, and the base still reads darker in grazing light.

The new gateway shoulders overlap and taper into the old curtain. The repaired southwest joints remain visible without an open seam in the validation views. Threshold and foundation contact preserve the frozen district datum. [Old belt](review/bastion-original-profile.jpg) · [New belt](review/bastion-refined-profile.jpg) · [Shadows disabled](review/bastion-shadows-off.jpg)

## Implementation and protected scope

The original V5 builder makes the fort once. A Phase 05.3D-only refinement hook matches exact position spans from the historical geometry generators, checks their removed face counts, and replaces those spans in the existing material batches. Original stone textures, resource ownership and the number of draws are retained. D uses the same phases' district and renderer. Returning to the map releases the four district texture uploads and leaves one architectural representation shared across both scales.

Only the shared inspection viewer has a tracked source extension outside this phase. Its default path still takes the original builder's output for 05.3A, 05.3B and 05.3C. Production pages, navigation, audio, story, historical V5 builders, frozen terrain, original assets, prior evidence and anchor data are unchanged. The overview starts at the same provisional 2.5× and retains the five scale options. No dependency, paid resource or runtime photograph was added.

| Files | Purpose |
| --- | --- |
| [architecture.ts](architecture.ts) | Opt-in V5 geometry replacement, roof instance reuse and startup clearance verification. |
| `gate.ts` at `96204b5`, [ranges.ts](ranges.ts), [masonry.ts](masonry.ts) | Street arch, surround and static leaves; palace revisions; scoped belt and plinth corrections. |
| [preview.ts](preview.ts), [index.html](index.html), [vite.config.mts](vite.config.mts), [tsconfig.json](tsconfig.json) | Isolated review entry, fixed inspection poses and scoped toolchain. |
| [run-guarded.py](run-guarded.py), [verify.mjs](verify.mjs), [make-review.py](make-review.py) | Guarded build and browser checks, matched capture generation and annotated sheets. |
| [Shared viewer](../code-first-phase-05-3a/preview.ts) | Optional Phase 05.3D refinement hook. |
| [Reference ledger](REFERENCES.md), [browser measurements](review/measurements.json), [verification record](VERIFICATION.md), [matched review sheet](review/matched-before-after.jpg) | Provenance and actual verification and visual evidence. |
| [World spec](../../../docs/PAGE_02_WORLD_SPEC.md), [current state](../../../docs/continuity/CURRENT_STATE.md), [decisions](../../../docs/continuity/DECISION_LOG.md), [handover](../../../docs/continuity/HANDOVER.md), [roadmap](../../../docs/continuity/ROADMAP.md) | Committed baseline correction, active review and approval handoff. |

## Visual evidence

The [review sheet](review/matched-before-after.jpg) contains 13 desktop and two emulated mobile pairs. The verifier checks equal camera and target coordinates, FOV, scale, viewport, regional anchor and local ground datum. Light and material settings match across the runs. Photo annotations compare visible features from different lenses and positions. They do not show a surveyed geometric overlay.

| View | 05.3C | 05.3D |
| --- | --- | --- |
| Regional overview | [Before](review/wide-before.jpg) | [After](review/wide-after.jpg) |
| Elevated panorama | [Before](review/panorama-before.jpg) | [After](review/panorama-after.jpg) |
| Ground-level approach | [Before](review/approach-before.jpg) | [After](review/approach-after.jpg) |
| Frontal entrance | [Before](review/entrance-before.jpg) | [After](review/entrance-after.jpg) |
| Close gateway | [Before](review/threshold-before.jpg) | [After](review/threshold-after.jpg) |
| Oblique street elevation | [Before](review/street-before.jpg) | [After](review/street-after.jpg) |
| Palace roofline | [Before](review/roofline-before.jpg) | [After](review/roofline-after.jpg) |
| South range | [Before](review/south-before.jpg) | [After](review/south-after.jpg) |
| Rear and north side | [Rear](review/rear-before.jpg) · [North](review/side-before.jpg) | [Rear](review/rear-after.jpg) · [North](review/side-after.jpg) |
| Courtyard | [Before](review/courtyard-before.jpg) | [After](review/courtyard-after.jpg) |
| Bastion and foundation | [Joint](review/joint-before.jpg) · [Foundation](review/foundation-before.jpg) | [Joint](review/joint-after.jpg) · [Foundation](review/foundation-after.jpg) |
| Emulated mobile | [Approach](review/mobile-approach-before.jpg) · [Entrance](review/mobile-entrance-before.jpg) | [Approach](review/mobile-approach-after.jpg) · [Entrance](review/mobile-entrance-after.jpg) |

The joined east elevations and lifted storey are clear in the roofline and oblique street views. The closer entry still looks smoother and more symmetrical than the street photograph; its shutters, pier ornament, stone ageing and signage are simplified or absent. The west and north remain sparse at high elevation despite the improved east and south ranges. Individual exact heights, the current visitor gate sequence, and underground, rear, and interior detail remain unresolved. Physical mobile performance was not measured.

## Performance

Matched two-second hardware Chrome orbit sweeps at a 1920 × 1080 drawing buffer. CPU and GPU times are median / p95 in milliseconds. The local rows follow a visit to the map.

| Pose | 05.3C triangles / calls / textures | 05.3D triangles / calls / textures | CPU 05.3C → 05.3D | GPU 05.3C → 05.3D | FPS 05.3C → 05.3D |
| --- | ---: | ---: | ---: | ---: | ---: |
| Regional overview, 2.5× | 642,244 / 53 / 32 | 638,320 / 53 / 32 | 0.30 / 0.40 → 0.20 / 0.30 | 2.451 / 2.786 → 2.457 / 2.824 | 239.2 → 238.7 |
| Local panorama | 370,451 / 30 / 36 | 366,527 / 30 / 36 | 0.20 / 0.40 → 0.20 / 0.40 | 1.414 / 1.771 → 1.641 / 1.945 | 239.2 → 239.2 |
| Local frontal entrance | 370,217 / 29 / 36 | 366,293 / 29 / 36 | 0.20 / 0.30 → 0.20 / 0.40 | 1.288 / 1.578 → 1.354 / 1.654 | 239.2 → 239.2 |

The refined model removes 3,924 submitted triangles at these poses by reusing the batches and replacing selected roof merlons with simpler rails. Panorama and entrance GPU medians rose by 0.227 ms and 0.066 ms in the matched run despite the reduced triangle count. The measurements do not isolate the GPU cause. Resident textures stay at 32 map / 36 local after visiting the map, or 26 for a direct local load. Four toggles stabilized at 47 resident geometries, with zero stationary redraws. The synchronous first render was 765 ms for the refined regional view and 793 ms for the direct local view. This measures the renderer call, including shader setup and the first shadow render; server loading and browser launch are outside the timing.

The final Phase 05.3D browser scope peaked at 897.5 MiB RAM with 6,167 MiB minimum available system RAM. Whole-device VRAM peaked at 3,057 MiB from 2,327 MiB at startup. The prior 05.3C checkpoint reported 918 MiB scoped memory and 3,650 MiB whole-device VRAM, starting from 2,935 MiB. The device-level difference cannot be assigned to this model. [Raw results](review/measurements.json) · [Verification commands](VERIFICATION.md)

## Review command

From the repository root:

```bash
python3 artifacts/rajasthan-world/code-first-phase-05-3d/run-guarded.py preview
```

[Overview](http://127.0.0.1:4077/) · [Outer gateway close-up](http://127.0.0.1:4077/?view=threshold) · [East roofline](http://127.0.0.1:4077/?view=roofline)

The task-owned preview servers were stopped after checks. Local edits remain uncommitted. Visual approval is pending before any camera choreography, doorway animation, interiors or work on other forts.
