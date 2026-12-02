# Phase 05.2B — Junagarh Fort Authentic Architectural Blockout

**Status:** Complete — awaiting explicit owner visual review and approval before beginning **Phase 05.2C (Sandstone Materiality & Modular Rajput Articulation)**.

---

## 1. Planning Corrections Completed (Pre-Modeling)

1. **Presentation Scale & Reserve Conflict ([ARCHITECTURE.md](ARCHITECTURE.md), [reconstruction-plan.json](reconstruction-plan.json)):**
   - Corrected the Phase 05.2A error claiming a `1.95 × 2.50` unit rectangle fits inside a circular reserve of diameter `2.40` (`r = 1.2` in `placements.json`); its diagonal is `3.17` units.
   - Computed exact screen-space projection at the frozen overview camera (`distance = 1,065.69 km`, `depth = 1,045.38 km`, `fov = 34°`, `1280 × 720` → **`1.126 px/world unit`**):
     - Real `1:1` km (`0.330 × 0.422`): `0.37 × 0.48 px` (sub-pixel).
     - Reserve-inscribed (`1.50 × 1.92`, diag `2.44`): `1.69 × 2.16 px`.
     - Prior `1.95 × 2.50` draft (diag `3.17`): `2.20 × 2.82 px` (`0.70 px` tall) — far too small relative to Junagarh's `~60–90 px` readability in the owner's Rajasthan diorama reference (`05-reference-comparison.jpg`).
   - Isolated Phase 05.2B blockout uses normalized `1 unit = 10 m` architectural proportions (`32.98 × 42.24` units, wall height `1.22`, max palace height `~2.60`), which at overview scale projects to `37.1 × 47.6 px`.
   - Documented the **unresolved reserve conflict** against `placements.json` (`r = 1.2`), `prepare_vegetation.py` (`r = 5.1`), and `prepare_desert.py` (`r = 7.0–14.0`), plus three non-destructive integration options (runtime footprint masking, scale-adaptive reveal, or owner-approved future cache revision).
2. **Rendering Budget Clarification ([LOD-PLAN.md](LOD-PLAN.md), [reconstruction-plan.json](reconstruction-plan.json)):**
   - Noted that with **489,742** frozen overview triangles (`10,258` headroom), ten `950`-triangle forts would leave only `758` triangles under the `500,000` cap.
   - Reclassified `~900` triangles LOD 0 as a future optimization target rather than a hard constraint that sacrifices silhouette, and labeled future terrain frustum-culling savings (`110k–270k` tris) as **unverified estimates pending integration testing**.

---

## 2. Files Created & Updated (`artifacts/rajasthan-world/code-first-phase-05-2/junagarh/`)

- **Updated Planning:** [ARCHITECTURE.md](ARCHITECTURE.md), [LOD-PLAN.md](LOD-PLAN.md), [reconstruction-plan.json](reconstruction-plan.json), [PROGRESS.md](PROGRESS.md) (this file).
- **Created Blockout & Isolated Viewer:**
  - [junagarh-data.ts](junagarh-data.ts) — OSM-derived perimeter (`way/126998139`), 37 bastion placements, 22 palace volumes, 4 courtyard paving pads, and matte sandstone palette.
  - [junagarh-blockout.ts](junagarh-blockout.ts) — Indexed `BufferGeometry` + `InstancedMesh` builder (`5` matte `MeshStandardMaterial`s, `0` image textures).
  - [preview.ts](preview.ts), [index.html](index.html), [vite.config.mts](vite.config.mts), [tsconfig.json](tsconfig.json) — Standalone HTTP viewer on port `4074` with studio lighting, warm-earth inspection ground helper, orbit/pan/zoom/reset, and 4 fixed cameras.
  - [run-guarded.py](run-guarded.py) — Cgroup v2 `systemd-run` guard mirroring `05-1/resource-guard.py` thresholds.
  - [verify-junagarh.mjs](verify-junagarh.mjs) — Sequential Chrome WebGL 2 verifier checking F.4 SHA-256 hashes, geometry budgets, controls, and capturing `review/05-2b/*.png`.

---

## 3. Architectural Components & Epistemic Breakdown

| Component | Verified Basis | Inferred Details |
| --- | --- | --- |
| **Outer Curtain Perimeter** | N–S rectangular plan (`329.8 × 422.4 m`), `1 : 1.28` aspect, stepped east wall, Chand Pol west salient (`way/126998139`) | Wall height `12.2 m`, `5°` inward batter, stepped merlon cadence, `-4 m` (`-0.4` unit) foundation skirt sink |
| **37 Rounded Bastions (*Burjs*)** | Historical 37-bastion count + 13 exact corner/gate/salient positions from OSM `way/126998139` | 24 intermediate flank bastion coordinates, `14`-sided tapered drum radii & crown heights |
| **Multi-Level Palace Masses & 3 Courtyard Voids** | Hollow SW Quadrangle (`way/803857343`), Eastern Citadel (`803781217`/`803857383`/`803781228`), Central-North Prachina/Palace (`803857357`/`803857351`/`803857376`), Southern Range (`803857338`–`803857341`), leaving SW, Central, and North courts genuinely open | Storey heights (`1.38–2.93` units), *chhajja* eave projections, 18 *chhatris*, 24 *jharokhas*, 2 pale southern rooftop pavilions |
| **East Approach Complex** | East orientation (`R01`, `R02`, `R10`), pale rectangular gateway frame, pointed-arch opening, flanking rounded bastions, ascending southward ramp wall, foreground red enclosure wall with pale panels | Exact arch curve profile, ramp slope (`0.64 → 1.48`), foreground wall dimensions; outer street portal name kept **[UNRESOLVED]**; zero Suraj Pol elephants or door leaves added |

---

## 4. Measured Geometry, Build & Hardware Results

- **TypeScript (`tsc --noEmit`):** 0 errors.
- **Guarded Vite Build:** `695 ms`, `511.65 kB` minified / `129.73 kB` gzipped preview chunk; Min RAM `7,439 MiB`, Peak VRAM `1,566 MiB`, Scope peak `218.8 MiB`.
- **Fort-Only WebGL 2 Counts:**
  - **Fort Triangles:** **`8,638`** (within `8,500–12,000` target; well under `15,000` ceiling).
  - **Fort Draw Calls:** **`8`** (`<= 10` limit: 5 merged material meshes + 3 `InstancedMesh`es for 37 bastions, 18 *chhatris*, 24 *jharokhas*).
  - **Fort Image Textures:** **`0`** (`1` total WebGL texture = shadow map).
  - *(Scene total with 2-triangle inspection ground helper: `8,640` triangles, `9` draw calls.)*
- **Guarded Chrome Verification (1280 × 720, DPR 1, NVIDIA GeForce RTX 5060 Laptop GPU, Wayland):**
  - Passed F.4 SHA-256 read-only checks, orbit/zoom/pan/`Home` reset, 0 console/page/HTTP errors.
  - Min host available RAM: **`7,281 MiB`** (above `5 GiB` / `4,096 MiB` floors); Peak VRAM: **`1,776 MiB`**; Chrome scope peak: **`297.9 MiB`**.

---

## 5. Visual Captures & Critical Comparison Against References

1. `artifacts/rajasthan-world/code-first-phase-05-2/junagarh/review/05-2b/01-east-exterior.png` — Matches `R01`'s street-level oblique silhouette: foreground red enclosure with pale inset panels & piers, pale pointed-arch gateway between rounded bastions, ascending ramp wall climbing leftward, and multi-storey palace skyline with twin pale rooftop pavilions.
2. `artifacts/rajasthan-world/code-first-phase-05-2/junagarh/review/05-2b/02-elevated-overview.png` — Confirms authentic N–S elongated plains-fort footprint, stepped eastern curtain, 37-bastion perimeter rhythm, and varied palace height hierarchy.
3. `artifacts/rajasthan-world/code-first-phase-05-2/junagarh/review/05-2b/03-courtyard-layout.png` — Confirms genuine open-sky courtyard voids (SW Quadrangle court, Central Durbar court, North parade court) without solid courtyard infill.
4. `artifacts/rajasthan-world/code-first-phase-05-2/junagarh/review/05-2b/04-east-gateway.png` — Shows pointed-arch geometry, umber recessed passage, flanking rounded bastions, ascending ramp, and foreground wall clearly without shadow-acne striping or backface defects.

### Remaining Visual Limitations (Reported Honestly)
- Preliminary flat/matte vertex-colored materials only (`0` textures); sandstone ashlar joints, weathering, and carved ornament belong to Phase 05.2C.
- Rampart merlons are simplified stepped blocks rather than true semicircular/rounded-arch Rajput merlon profiles seen closely in `R01`.
- In `01-east-exterior.png`, the Eastern Citadel (`way/803781217`) appears slightly more prominent behind the gate relative to the twin-pavilion southern range (`way/803857338`) than in `R01`'s telephoto perspective compression.
- In `04-east-gateway.png`, the back of the umber portal recess terminates against the interior `east_gatehouse_wing` geometry; full vaulted passage depth and hinged doors belong to Phase 05.2D.
- Western/northern outer courtyard faces remain simplified blockout volumes without minor OSM outbuildings.

---

## 6. Frozen Scope Confirmation & Next Steps

- **Protected Scope Untouched:** Page 01 (`src/`), `artifacts/rajasthan-world/code-first-phase-05-1/`, `resource-guard.py`, terrain/dune/mountain/vegetation/water/road caches, chapter anchors, and all historical screenshots remain unmodified (F.4 SHA-256 hashes verified).
- **Next Gate:** **Phase 05.2B stops here.** Awaiting explicit owner review of the four `05-2b` captures and scale/reserve integration feedback before starting **Phase 05.2C**.

---

# Phase 05.2B.1 — Junagarh Fort Architectural Realism Reconstruction

**Technical Verdict:** `PASS` (all TypeScript, guarded Vite build, isolated WebGL 2 budget, and F.4 hash integrity checks passed).
**Visual Verdict:** `AWAITING OWNER REVIEW` — do **not** proceed to Phase 05.2C without explicit owner approval.

---

## 1. Owner Rejection & Root-Cause Diagnosis of Phase 05.2B

The owner rejected the Phase 05.2B architectural blockout (`review/05-2b/*.png`) because it looked like a toy castle. Inspecting the rejected source code (`junagarh-blockout.ts`) and four `05-2b` captures confirmed:
- **Faceted 14-sided bastions:** `createBastionGeometry()` used `sides = 14` with flat quad normals and blocky rectangular merlon caps, creating low-poly toy turrets.
- **Box-like palace masses:** `PALACE_VOLUMES` were rendered as single-piece tapered rectangular boxes (`pushTaperedBox`) without storey articulation, structural wall thickness, colonnades, or recessed openings.
- **Fake floating window decals:** `pushRecessedBays()` placed dark quads `+0.015` *outside* palace walls instead of constructing genuine 3D recessed window/arcade openings.
- **Blocked gateway passage:** `east_gatehouse_wing` (`x = [13.75, 15.10], z = [-4.90, 3.30]`) cut directly across the back of the East Portal (`xTunnel = 13.57`), visibly terminating the portal recess against a wall in `04-east-gateway.png`.
- **Stepped merlons & over-uniformity:** Merlons were simple trapezoidal blocks, foreground panels were solid ivory rectangles, and 5 flat matte untextured materials lacked masonry joints, scale, and weathering.
- **Skyline & lighting mismatch:** Overly prominent pale/ivory upper boxes dominated the southern skyline in `01-east-exterior.png` against a dark brown `#583428` background.

---

## 2. Geometry Reconstructed (`?variant=realism`)

Preserved `junagarh-data.ts`, `junagarh-blockout.ts`, and `review/05-2b/*.png` unchanged. Built a separate architectural master model (`1 unit = 10 m`):

- **Data & Layout ([junagarh-realism-data.ts](junagarh-realism-data.ts)):**
  - Re-aligned East Portal opening (`z = [-5.82, -4.18]`, centered at `z = -5.00`) to OSM `way/803781218` and `R01`, flanked by the massive right bastion (`z = -6.92, R = 1.24`) and left flanking bastion (`z = -3.55, R = 0.90`).
  - Split the eastern gatehouse range into `east_gatehouse_north` (`z = [-10.50, -5.95]`, tucked behind the `14.14` curtain wall) and `east_gatehouse_south` (`z = [-4.05, 3.30]`) so the East Portal opens cleanly into an inner gatehouse court.
  - Replaced single boxes with multi-storey `PALACE_WINGS` specifications (colonnades, setbacks, chhajjas, corbel brackets, parapet styles).
- **Smooth Bastions, Curtain Walls & Rounded Merlons ([junagarh-realism-parts.ts](junagarh-realism-parts.ts)):**
  - 11 hero East-facing and corner bastions built with `40–48` radial segments (`48` on East Portal & ramp-shoulder bastions, `44` on corners), explicit smooth cylindrical drum normals, hard-edged stepped plinths, projecting horizontal torus/cornice belts, recessed embrasures, and shoulder-to-shoulder rounded semicircular Rajput *kangura* merlons; 26 remaining flank bastions instanced with `36`-segment smooth curved geometry.
  - Curtain walls built with stepped plinths, battered faces, projecting stone cornice belts, recessed parapet embrasures, inner walkways, and instanced rounded merlons.
- **Articulated Palaces & Rooflines:**
  - `pushArticulatedPalaceWing()` constructs real multi-storey setbacks, horizontal string courses, genuine `0.13`-unit-deep recessed pointed-arch window and colonnade bays (with piers, sills, spandrel arches, recessed mullions, and non-coplanar recessed shadow backplanes), sloped *chhajja* eaves with underside soffits and carved corbel brackets, rooftop parapets, 17 octagonal/square *chhatris* with curved domes and *kalash* finials, 24 semi-octagonal and wide triple-bay *jharokhas*, and the two pale rooftop domed pavilions crowning the southern Dulmera red-sandstone palace range.
- **East Approach & Navigable Vaulted Passage:**
  - `buildEastGatewayComplex()` constructs the pale buff sandstone portal surround tucked between the flanking bastions, dentil cornice, spandrel medallions, smooth 18-segment two-centered circular-arc nested pointed arches, a `2.2`-unit (`22 m`) deep vaulted tunnel opening into the sunlit inner gatehouse court, recessed hinged double-leaf timber doors with oxidized iron strap bands, the inclined stone ramp behind its sloped crenellated rampart wall (18 recessed embrasures + 28 rounded merlons), and the low foreground street enclosure wall with thin ivory panel borders and 6 sandstone lantern piers.

---

## 3. Material & Viewer Changes

- **Materials ([junagarh-realism-materials.ts](junagarh-realism-materials.ts)):**
  - Loaded 9 existing local 1K Poly Haven CC0 maps (`red_sandstone_wall`, `old_sandstone_02`, `fine_grained_wood` — Diffuse, Normal, Roughness) without downloading new libraries or bundling excluded `dry_ground_01`/`rusty_metal` assets.
  - Built 7 `MeshStandardMaterial`s (`M1_DulmeraRedSandstone`, `M2_WarmBuffSandstone`, `M3_RecessedStoneShadow`, `M4_IvoryLimePlaster`, `M5_TimberDoor`, `M6_SandstonePaving`, `M7_OxidizedIron`) reusing the 9 texture objects + 1 shadow map (**10 resident WebGL textures total**).
  - Applied planar wall-aligned UVs (`0.68` on massive red walls/bastions, `0.36` on buff portal/palace details) and a lightweight world-space GLSL weathering shader (`onBeforeCompile`) to soften repetitive masonry grid lines, break up tiling across 400 m curtain runs, and add subtle plinth base patina.
- **Viewer & Guarded Verification ([preview.ts](preview.ts), [vite.config.mts](vite.config.mts), [run-guarded.py](run-guarded.py), [verify-junagarh-realism.mjs](verify-junagarh-realism.mjs)):**
  - Added `?variant=realism` alongside default `?variant=blockout` (preserved intact).
  - Neutral architectural daylight sky (`#b9cce0`), `2048 × 2048` `PCFSoftShadowMap`, `fov = 26°` for R01 telephoto reference matching (`eastMatch`) and `34°` for the remaining 4 fixed views (`overview`, `palace`, `bastion`, `gateway`), plus orbit/zoom/pan/`Home` reset.

---

## 4. Measured Counts, Hardware & Build Verification

- **TypeScript (`tsc --noEmit`):** 0 errors.
- **Guarded Vite Build:** `693 ms`, `15` transformed modules, `555.38 kB` minified / `142.15 kB` gzipped preview JS + 9 bundled 1K JPG maps; Min RAM `6,991 MiB`, Peak VRAM `1,387 MiB`, Scope peak `229.5 MiB`.
- **Fort-Only WebGL 2 Counts (`?variant=realism`):**
  - **Fort Triangles:** **`121,272`** (within `80,000–150,000` target; well under `200,000` max).
  - **Fort Draw Calls:** **`18`** (`19` max total scene draw calls including 2-triangle ground helper; well under `40` max).
  - **Resident WebGL Textures:** **`10`** (`9` image textures + `1` shadow map; under `12` max).
  - **Bastions / Chhatris / Jharokhas:** `37` / `17` / `24`.
- **Guarded Chrome Verification (1280 × 720, DPR 1, NVIDIA GeForce RTX 5060 Laptop GPU, Wayland):**
  - Verified all 4 frozen Phase 05.1F.4 screenshots read-only by SHA-256.
  - Passed orbit, zoom, pan, `Home` reset, 0 console/page/HTTP errors.
  - Min host available RAM: **`6,621 MiB`** (above `5,120 MiB` floor); Peak VRAM: **`1,711 MiB`**; Chrome scope peak: **`413.9 MiB`**.

---

## 5. Phase 05.2B.1 Visual Captures (`review/05-2b-1/`)

1. `artifacts/rajasthan-world/code-first-phase-05-2/junagarh/review/05-2b-1/01-east-reference-match.png` (424,157 bytes) — Street-level R01 composition match with foreground enclosure & lantern piers, recessed buff pointed-arch portal between smooth curved bastions, sloped rampart wall with embrasures & merlons, and multi-storey red-sandstone southern palace crowned by two pale domed pavilions.
2. `artifacts/rajasthan-world/code-first-phase-05-2/junagarh/review/05-2b-1/02-complete-fort.png` (418,187 bytes) — Elevated 3/4 architectural overview confirming N–S OSM perimeter, 37 smooth bastions, open-sky courtyards, and stepped palace clusters.
3. `artifacts/rajasthan-world/code-first-phase-05-2/junagarh/review/05-2b-1/03-palace-facade.png` (634,935 bytes) — Close inspection of multi-storey southern & SW palace facades showing recessed arched colonnades, mullions, bracketed cantilevered *jharokhas*, *chhajja* eaves, corner *chhatris*, and twin pale rooftop domes.
4. `artifacts/rajasthan-world/code-first-phase-05-2/junagarh/review/05-2b-1/04-sandstone-bastion.png` (943,379 bytes) — Close inspection of the 48-segment East Portal bastion showing smooth curved masonry, stepped plinth, torus cornice belt, rounded Rajput merlons, and zero coplanar z-fighting.
5. `artifacts/rajasthan-world/code-first-phase-05-2/junagarh/review/05-2b-1/05-gateway-approach.png` (1,059,193 bytes) — Human-scale inspection of the East Portal showing the buff ashlar surround, dentil cornice, nested two-centered pointed arches, recessed timber doors with iron bands, and deep vaulted passage opening into the sunlit inner court.

---

## 6. Reference Comparison, Remaining Inaccuracies & Limitations

- **Comparison vs Rejected `05-2b`:** Replaced faceted 14-sided drums, flat untextured boxes, painted black window quads, solid white foreground strips, and blocked tunnel geometry with smooth 36–48-segment sandstone bastions, rounded Rajput merlons, genuine recessed arcades/windows, bracketed *jharokhas*, *chhatris*, textured weathered stone, and an open vaulted gateway passage.
- **Comparison vs `R01` (`india-cine-hub-exterior.jpg`):** Captures the primary silhouette layering (foreground garden wall + lantern piers, recessed buff portal between curved bastions, ascending rampart, eastern citadel drum, and twin-pavilion red-sandstone palace skyline).
- **Remaining Architectural Inaccuracies (Reported Honestly):**
  - Historical name of the street-facing portal remains `[UNRESOLVED]`; no unverified Suraj Pol elephants or signage were added.
  - Palace interior window screens use simplified vertical stone mullions rather than carved octagonal *jali* latticework seen up close in `R02`/`R04`/`R07`.
  - Unseen western and northern interior palace elevations remain less densely articulated than the camera-facing eastern and southern ranges, and minor OSM outbuildings (`way/803857350`, `803857353–355`, `803857368–377`) are omitted.
  - The twin pale rooftop pavilions use octagonal domed cupolas rather than curved rectangular *bangla* vaulted roofs, and the `south_ramp_pale_screen` wing (`z = 5.8..8.8`) remains slightly blockier than the recessed lime wall glimpsed in `R01`.
- **Remaining Visual Limitations (Reported Honestly):**
  - On `05-gateway-approach.png`, the open timber door leaves inside the deep shadow of the vaulted arch appear very dark on their inward-facing sides; close interior lighting/bounce is uncalibrated because no Chapter 01 interior exists yet.
  - On `04-sandstone-bastion.png`, subtle rectangular block regularity from `red_sandstone_wall` remains visible at close range despite macro-weathering blend, and the circular spandrel rosettes on the East Portal read softly at oblique angles.
  - The eastern citadel upper wing (`east_citadel_core`) in `01-east-reference-match.png` still reads slightly taller relative to the far southern palace than in `R01`.
  - The courtyard paving pads (`COURTYARD_PAVING`) terminate with crisp rectangular edges inside the bare ground helper plane outside palace footprints (`02-complete-fort.png`).

---

## 7. Protected Scope Confirmation

- Page 01 (`src/`), navigation, `artifacts/rajasthan-world/code-first-phase-05-1/` (terrain, western dunes, Aravalli, vegetation, water, roads, lighting, chapter anchors, environment caps), `junagarh-blockout.ts`, `junagarh-data.ts`, and all historical screenshots (`05-1f-4` SHA-256 verified; `05-2b` and `05-2b-1` preserved) remain untouched.

---

## 8. Phase 05.2B.2 — Material Realism & Texture Enhancement (`?variant=realism&materials=rich`)

### Material & Texture Upgrade (Zero Geometry Reconstruction)
- Preserved all Phase 05.2B.1 geometry (`121,272` triangles, `37` bastions, `17` chhatris, `24` jharokhas) and kept `?variant=realism` untouched (`10` resident textures, `18` fort draw calls).
- Replaced preliminary procedural textures with 21 genuine Poly Haven CC0 1.0 photographic PBR maps across seven architectural surface families (`22` resident WebGL textures total including the 2K shadow map; all documented with URLs, authors, sizes, and MD5 checksums in `artifacts/rajasthan-world/research/junagarh/materials/inventory.json`):
  - **A. Weathered Dulmera red sandstone (`M1_DulmeraRedSandstone`):** `sandstone_blocks_04` (2K `Diffuse`, `nor_gl`, `arm` on `channel=0` for AO + roughness) with calibrated terracotta hue lift and reduced UV repetition (`0.82 × 0.88`).
  - **B. Fine-cut palace sandstone (`M2_FineCutPalaceSandstone`):** `sandstone_blocks_08` (2K `Diffuse`, `nor_gl`, `arm`) assigned to palace wings, *jharokhas*, and red palace *chhatris* (separating refined palace masonry from rough defensive walls).
  - **C. Golden & buff sandstone (`M3_GoldenBuffSandstone`):** `old_sandstone_02_2k` (2K `Diffuse`, `nor_gl`, `arm`) for East Portal surround, dentil cornices, *chhajjas*, and buff accents.
  - **D. Aged lime plaster (`M4_AgedLimePlaster`):** `white_stucco_02` (1K `Diffuse`, `nor_gl`, `arm`) calibrated to warm Rajasthan *araish* ivory rather than pure white.
  - **E. Historic courtyard & ramp paving (`M5_HistoricCourtyardPaving`):** `stone_pavers` (1K `Diffuse`, `nor_gl`, `arm`) with enlarged `1.45` courtyard UV scale so slabs read at architectural scale rather than a small tile grid.
  - **F. Aged timber (`M6_AgedTimberDoor`):** `fine_grained_wood` (1K `Diffuse`, `nor_gl`, `Rough`) with brighter neutral vertex color (`#f5ebe0`) and albedo lift so recessed doorway plank grain remains visible in tunnel shadow.
  - **G. Weathered iron (`M7_WeatheredWroughtIron`):** `rust_coarse_01` (1K `Diffuse`, `nor_gl`, `arm` driving AO, roughness, and metalness) for oxidized wrought-iron door straps and stud bars.
  - **Recessed stone (`M3B_RecessedStoneShadow`):** Shares `sandstone_blocks_04` maps (`0` extra texture slots).

### Telemetry & Guarded Verification (`materials=rich`)
- **TypeScript (`tsc --noEmit`):** 0 errors.
- **Guarded Vite Build:** `876 ms`, `15` modules, `560.41 kB` minified / `143.63 kB` gzipped preview JS; Min RAM `5,482 MiB`, Peak VRAM `1,587 MiB`, Scope peak `360.5 MiB`.
- **Fort-Only WebGL 2 Counts (`?variant=realism&materials=rich`):**
  - **Fort Triangles:** **`121,272`** (under `200,000` ceiling).
  - **Fort Draw Calls:** **`19`** (under `40` ceiling; `13–20` scene draw calls across views).
  - **Resident WebGL Textures:** **`22`** (`21` fort maps + `1` shadow map; under `24` ceiling); estimated decoded texture memory ~`272 MiB`.
- **Guarded Chrome Captures (`review/05-2b-2/`, 1280 × 720, DPR 1, NVIDIA RTX 5060):**
  1. `01-east-reference-match.png` (449,053 bytes)
  2. `02-complete-fort.png` (437,034 bytes)
  3. `03-palace-facade.png` (613,545 bytes)
  4. `04-sandstone-bastion.png` (1,061,554 bytes)
  5. `05-gateway-approach.png` (1,222,804 bytes)
  6. `before-vs-after-comparison.png` (1,840,239 bytes, `1280 × 1466`)
- **Remaining Limitations (Reported Honestly):**
  - Subtle horizontal blotch periodicity on `sandstone_blocks_04` can still be faintly perceived on the wide curved hero bastion in `04-sandstone-bastion.png`.
  - In `05-gateway-approach.png`, the shadow-facing inward wooden door leaf remains dark under directional lighting with no interior portal bounce light yet.
  - Courtyard paving pads (`COURTYARD_PAVING`) still show rectangular patch boundaries where they meet the unmodeled base helper ground plane (`02-complete-fort.png`).
- **Verdict:** Technical: **PASS** | Visual: **AWAITING OWNER REVIEW**. No commits or pushes were performed.

---

## 9. Phase 05.2B.3 — Final Texture Refinement and Default Preview Correction (Root Default -> `05-2b-3`)

### Default Preview & Centralized Variant Resolution
- Created [`junagarh-variant.ts`](./junagarh-variant.ts) (`resolveJunagarhVariant(search)`) and wired it across [`preview.ts`](./preview.ts), [`junagarh-realism.ts`](./junagarh-realism.ts), [`junagarh-realism-materials.ts`](./junagarh-realism-materials.ts), and [`index.html`](./index.html) so:
  - `http://127.0.0.1:4074/` (root URL) opens the latest rich-material realism fort (`variant="realism"`, `materials="05-2b-3"`).
  - `?variant=blockout` explicitly opens the historical blockout (`materials="blockout"`).
  - `?variant=realism` preserves the original Phase 05.2B.1 realism model (`materials="05-2b-1"`).
  - `?variant=realism&materials=05-2b-2` preserves Phase 05.2B.2 (`materials="05-2b-2"`).
  - `?variant=realism&materials=rich` resolves to the latest `05-2b-3` rich-material fort.
- Updated [`verify-junagarh.mjs`](./verify-junagarh.mjs), [`verify-junagarh-realism.mjs`](./verify-junagarh-realism.mjs), and [`verify-junagarh-rich.mjs`](./verify-junagarh-rich.mjs) to request their explicit variants (`?variant=blockout`, `?variant=realism`, `?variant=realism&materials=05-2b-2`), assert `materials`, and guard historical screenshot writes behind `JUNAGARH_WRITE_SCREENSHOTS=1` so historical captures are never overwritten.
- Added [`verify-junagarh-v3.mjs`](./verify-junagarh-v3.mjs) and the `verify-05-2b-3` profile in [`run-guarded.py`](./run-guarded.py).

### Material, UV Scale & Shader Refinements (`05-2b-3`)
- Preserved all `121,272` triangles (`37` bastions, `17` chhatris, `24` jharokhas), `05-2b-1`, and `05-2b-2` code paths verbatim. Zero extra image textures added (`21` fort CC0 PBR maps, max `2048 × 2048`; `22` resident WebGL textures total including the 2K shadow map; `272.00 MiB` decoded mipmapped RGBA + shadow estimate).
- Fixed non-uniform `instanceMatrix` inverse-length normal scaling in the vertex shader (`applyV3StoneShader` in `junagarh-realism-materials.ts`).
- Removed `contrastSoften` washout from the earlier shader and bound axis-aligned (non-rotating, tangent-space safe) `old_sandstone_02_2k` secondary detail diffuse + normal maps (`2.25` / `2.45` scale) on defensive (`sandstone_blocks_04`) and palace (`sandstone_blocks_08`) stone without adding extra texture slots.
- **Defensive sandstone:** Calibrated sedimentary strata, vertical rain/erosion streaks, subtle ground dust gradient, wall-vs-bastion tonal nuance, and seam-safe blotch equalization (`blotchEqualize: 0.58`) to reduce visible horizontal macro-blotch repetition on wide curved bastions.
- **Palace sandstone & ornamental texel density:** Added parameterized ornament UV scaling in [`junagarh-realism-parts.ts`](./junagarh-realism-parts.ts) and tuned [`junagarh-realism.ts`](./junagarh-realism.ts) (`0.68` instanced bastions, `0.22` jharokhas/eaves/chhatris, `0.20` pavilion domes) so carved *jharokhas*, brackets, *chhajjas*, and fluted domes do not stretch wall-scale masonry blocks across small geometry.
- **Golden buff & aged lime plaster:** Calibrated `old_sandstone_02_2k` (champagne ochre portal surround and cornices) and `white_stucco_02` (`normalScale 0.74`, warm *araish* ivory `[1.14, 1.02, 0.87]`).
- **Courtyard paving:** Calibrated `stone_pavers` (`pow(rgb, 0.56)` + warm sandstone lift, `1.60` UV scale, and noise-feathered edge transition toward `#c4ae94` while keeping the portal approach continuous) so the courtyard reads as sun-weathered sandstone slabs instead of a dark rectangular carpet.
- **Gateway doors & arch fittings:** Enhanced plank-grain contrast (`[1.58, 1.40, 1.20]` albedo, four-plank tint nuance) and `rust_coarse_01` oxidized iron bands (`metalness: 0.48`, `roughness: 0.84`), plus one localized non-emissive warm sandstone bounce `THREE.PointLight('#ecc08c', 0.38, 2.6, 1.4)` inside the gateway passage (`(14.78, 0.68, -4.98)`), disposed cleanly on teardown.

### Verification & Telemetry
- **TypeScript (`tsc --noEmit`):** Exit `0` (isolated `artifacts/rajasthan-world/code-first-phase-05-2/junagarh/tsconfig.json`).
- **Guarded Vite Build (`run-guarded.py build`):** Exit `0` (`16` modules, `1.61 s`, `dist/index.html 2.66 kB`, `dist/assets/preview-DjwpIKMI.js 571.48 kB` / `146.38 kB` gzip; Min RAM `5,741 MiB`, Peak VRAM `1,644 MiB`, Scope peak `261.9 MiB`).
- **Guarded `verify-05-2b-3` (`http://127.0.0.1:4074/` + explicit selectors):** Exit `0` (Preflight `MemAvailable=5,817 MiB`, Min RAM `5,112 MiB`, Peak VRAM `2,171 MiB`, Scope peak `618.9 MiB`; zero console/page/HTTP errors; passed orbit, zoom, pan, and `Home` reset; SHA-256 verified all `4` `05-1f-4`, `4` `05-2b`, `5` `05-2b-1`, and `6` `05-2b-2` preserved PNGs).
  - **Root `/` (`variant="realism"`, `materials="05-2b-3"`):** `121,272` fort triangles, `19` fort draw calls (`13–20` scene calls across views), `21` fort textures, `22` resident WebGL textures, `37` bastions, `17` chhatris, `24` jharokhas.
  - Confirmed `?variant=realism&materials=rich` -> `05-2b-3` (`22` tex), `?variant=realism&materials=05-2b-2` -> `05-2b-2` (`22` tex), `?variant=realism` -> `05-2b-1` (`10` tex), and `?variant=blockout` -> `blockout` (`1` tex, `8,638` fort triangles).
- **Historical Verification Scripts (No Screenshot Overwrites):**
  - `run-guarded.py verify` (`?variant=blockout`): Exit `0`, Min RAM `6,474 MiB`, Peak VRAM `1,856 MiB`, Scope peak `297.1 MiB`.
  - `run-guarded.py verify-realism` (`?variant=realism`): Exit `0`, Min RAM `6,279 MiB`, Peak VRAM `1,987 MiB`, Scope peak `383.8 MiB`.
  - `run-guarded.py verify-rich` (`?variant=realism&materials=05-2b-2`): Exit `0`, Min RAM `6,174 MiB`, Peak VRAM `2,192 MiB`, Scope peak `448.1 MiB`.
- **Saved Captures (`review/05-2b-3/`, 1280 × 720, DPR 1, NVIDIA RTX 5060):**
  1. `01-east-reference-match.png` (466,707 bytes)
  2. `02-complete-fort.png` (440,411 bytes)
  3. `03-palace-facade.png` (671,981 bytes)
  4. `04-sandstone-bastion.png` (1,130,987 bytes)
  5. `05-gateway-approach.png` (1,334,552 bytes)
  6. `before-vs-after-comparison.png` (2,207,730 bytes, 5-row comparison against `05-2b-2`)

### Known Remaining Limitations
- Individual courtyard paving blocks in `COURTYARD_PAVING` still terminate over the unmodeled base helper ground outside the fortified footprint until integrated into the frozen Rajasthan ground in a later milestone.
- While directional plank grain and oxidized iron straps on both inward-open gateway door leaves are now clearly readable (`05-gateway-approach.png`), the timber sits deep in a shadowed vaulted passage with no interior courtyard architecture behind it yet (deferred per milestone scope).

### Protected Scope & Guarded Preview
- Page 01 (`src/`), navigation, frozen Rajasthan environment (`code-first-phase-05-1/`), terrain, dunes, Aravalli mountains, vegetation, water, roads, chapter anchors, `junagarh-blockout.ts`, `junagarh-data.ts`, and all prior screenshots (`05-1f-4`, `05-2b`, `05-2b-1`, `05-2b-2`) remain untouched and SHA-256 intact.
- Guarded preview server (`run-guarded.py preview`) kept running on `http://127.0.0.1:4074/` with `MemAvailable > 6,800 MiB`.
- **Verdict:** Technical: **PASS** | Visual: **AWAITING OWNER REVIEW**. No commits or pushes were performed.

---

## 10. Phase 05.2B.4 — Entrance Reconstruction & Revised Palace Elevations (`f604742`, `?variant=realism&materials=05-2b-4`)

### Architectural & Data Updates (Zero Terrain/Environment Changes)
- Created [`junagarh-v4-data.ts`](./junagarh-v4-data.ts) and [`junagarh-v4-parts.ts`](./junagarh-v4-parts.ts), and wired V4 geometry selection in [`junagarh-realism.ts`](./junagarh-realism.ts) and [`preview.ts`](./preview.ts) (`V4_VIEWS` cameras 1–6: `frontalEntrance`, `widePanorama`, `leftEntrance`, `rightEntrance`, `gatewayCloseup`, `completeFort`).
- Reconstructed the East gateway complex with a central pointed-arch vaulted passage, flanking rounded bastions with continuous north/south walls, ascending inner rampart, dual foreground approach boundary walls with stone chhatri piers, curved citadel drum behind the left flanking bastion (`pushV4CurvedPalaceDrum`), tall ogival parapet merlons (`pushV4Merlon`), and expanded palace elevations (`154,224` fort triangles, `21` fort draw calls, `37` bastions, `20` *chhatris*, `28` *jharokhas*, `21` fort PBR maps / `22` resident textures).
- Added [`applyV4StoneShader`](./junagarh-realism-materials.ts) and [`verify-junagarh-v4.mjs`](./verify-junagarh-v4.mjs) capturing 6 historical screenshots in `review/05-2b-4/`:
  1. `01-full-frontal-entrance.png` (643,159 bytes)
  2. `02-wide-exterior-panorama.png` (392,731 bytes)
  3. `03-left-entrance-inspection.png` (895,737 bytes)
  4. `04-right-entrance-inspection.png` (834,539 bytes)
  5. `05-gateway-material-closeup.png` (1,292,145 bytes)
  6. `06-complete-fort.png` (485,903 bytes)

---

## 11. Phase 05.2B.5 — Distance Rendering, Texture Sharpness & Resolution Correction (Root Default -> `05-2b-5`)

### Root Causes Diagnosed for Distance Blur
1. **Canvas DPR under-sampling:** `preview.ts` hardcoded `gpu.setPixelRatio(1)`, locking the drawing buffer to `1280 × 720` even on `1.25×` (`bufToPhysical = 0.80`), `1.5×` (`0.67`), and `2.0×` (`0.50`) displays, while `getBoundingClientRect()` fractional layout also caused `719px` rounding on `!isV5` under subpixel CSS boxes. At `completeFort` (`dist = 58.92` scene units, `FOV 34°`), `1` scene unit spanned only `20.0` CSS pixels (`720p`).
2. **Texture UV over-tiling & mip collapse at distance:** V4 masonry (`uvScale = 0.56`, `repeat = [1.0, 1.0]`) packed an entire 2K ashlar texture sheet into `0.56` scene units (~`11.2 px` in `completeFort` and ~`22.2 px` in `widePanorama`), pushing `LinearMipmapLinearFilter` down to mip levels `6–7` (`16×16`–`32×32` texels) and smearing masonry courses into smooth clay/tan blotches on `sandstone_blocks_04`.
3. **Sub-Nyquist procedural derivative noise & removed photographic multi-scale detail:** `applyV4StoneShader` removed `05-2b-3`'s photographic secondary detail maps and perturbed `mapN.xy` using `dFdx`/`dFdy` of `jNoise(vRealWorldPos * 34..78)`, creating coarse 2×2 quad noise above Nyquist at `32–59` units.
4. **Courtyard paving contrast & historical sun regression:** V4 darkened `stone_pavers` (`pow(0.68)`) with wide perimeter sand-drift borders (creating a dark rectangular halo at distance) and changed `sun.position` globally for older realism tiers (`(46, 36, 20)` instead of `(46, 38, 22)`).

### Rendering, Filtering & Material Fixes (`05-2b-5`, Zero Geometry Changes)
- **Centralized variant & quality routing ([`junagarh-variant.ts`](./junagarh-variant.ts), [`preview.ts`](./preview.ts)):**
  - Root `http://127.0.0.1:4074/` and `?variant=realism&materials=rich` select `05-2b-5` (`quality='balanced'`), preserving `?variant=realism&materials=05-2b-4`, `?variant=realism&materials=05-2b-3`, `?variant=realism&materials=05-2b-2`, `?variant=realism` (`05-2b-1`), and `?variant=blockout`.
  - Added bounded DPR sizing capped strictly at `2560 × 1440` AFTER DPR (`balanced` defaults to `min(2.0, max(nativeDpr, 1.5))` -> `1920 × 1080` backing buffer at `1280 × 720` DPR `1`; `?quality=high` targets `max(nativeDpr, 2.0)` -> `2560 × 1440`; `?quality=standard` uses `nativeDpr`), synced `window.visualViewport` resize updates, rounded integer layout CSS dimensions (`1280 × 720`), kept stationary idle redraws at `0`, and tightened `05-2b-5` shadow bias (`normalBias = 0.028`, `bias = -0.00022`).
  - Restored exact historical sun positions (`(46, 38, 22)` for `05-2b-1`..`05-2b-3`, `(44, 36, 26)` for `blockout`, `(46, 36, 20)` for `05-2b-4` & `05-2b-5`).
- **Distance-aware multi-scale shader (`applyV5StoneShader` in [`junagarh-realism-materials.ts`](./junagarh-realism-materials.ts)):**
  - Preserved trilinear mipmaps (`LinearMipmapLinearFilter`) and `16×` anisotropic filtering (`EXT_texture_filter_anisotropic = 16`); removed `dFdx(jNoise)` normal aliasing; faded high-frequency grain smoothly between `10` and `28` scene units (`jCloseFade`).
  - Re-balanced masonry scale (`rRed = [0.76, 0.80]`, `rPalace = [0.84, 0.86]`, `rBuff = [0.90, 0.92]`, `rIvory = [1.22, 1.22]`, `rPaving = [0.84, 0.84]`), blended already-resident photographic `palaceDiff`/`palaceNorm` ashlar courses (`courseScale: 1.08`, `courseWeight: 0.34`) and `buffDiff`/`buffNorm` close-up mineral grain (`0` extra textures), applied regional `blotchEqualize: 0.64` on `red`, tested reversible `-0.30` mip bias vs `?mipBias=0` cleanly with no crawling shimmer, and brightened `paving` (`pow(0.54)`, `aoMapIntensity: 0.44`, `[1.44, 1.30, 1.08]`) to eliminate the distant rectangular dark halo.

### Verification, Frame Times & Budgets (Post-Final Code Edit)
- **TypeScript (`tsc --noEmit`):** Exit `0`.
- **Guarded Vite Build (`run-guarded.py build`):** Exit `0` (`18` modules, `1.02 s`, `preview-CBbAJ4Lb.js 630.35 kB` / `158.44 kB` gzip; Min RAM `6,790 MiB`, Peak VRAM `2,542 MiB`, Scope peak `272.8 MiB`).
- **Guarded `verify-05-2b-5` (`run-guarded.py verify-05-2b-5`):** Exit `0` (Preflight `MemAvailable = 6,999 MiB`, Min RAM `6,053 MiB`, Peak VRAM `3,043 MiB`, Scope peak `832.9 MiB`; zero console/page/HTTP errors; zero stationary idle redraws; SHA-256 verified all `31` prior captures across `05-1f-4`, `05-2b`, `05-2b-1`, `05-2b-2`, `05-2b-3`, `05-2b-4`; passed continuous orbit/zoom/pan/`Home` sweep & HiDPI `1920 × 1080 @ 2x` ceiling cap at `2560 × 1440`).
  - **Root `/` (`05-2b-5`, `balanced`):** `1280 × 720` CSS → `1920 × 1080` backing buffer (`effectiveDpr = 1.500`), `154,224` fort triangles (geometry unchanged), `21` fort draw calls (`21–22` scene calls), `21` fort PBR textures (`<= 2048 × 2048`), `22` resident WebGL textures (`<= 24`), `37` bastions, `20` *chhatris*, `28` *jharokhas*, steady-state `renderMs`: `0.80–1.20 ms` across views (`0.40–0.90 ms` across `?dpr=1`..`2`, `?quality=high`, `?mipBias=0`, and interactive sweep).
- **Historical Variant Regression Scripts (Zero Overwrites):** `verify`, `verify-realism`, `verify-rich`, `verify-05-2b-3`, and `verify-05-2b-4` all exited `0` with Min RAM `6,211–6,755 MiB`.
- **Saved Captures (`review/05-2b-5/`, NVIDIA RTX 5060):**
  1. `01-distant-complete-fort.png` (482,432 bytes, `1280 × 720` view / `1920 × 1080` buffer)
  2. `02-medium-exterior-panorama.png` (383,635 bytes, `1280 × 720` view / `1920 × 1080` buffer)
  3. `03-frontal-entrance.png` (639,679 bytes, `1280 × 720` view / `1920 × 1080` buffer)
  4. `04-gateway-closeup.png` (1,332,272 bytes, `1280 × 720` view / `1920 × 1080` buffer)
  5. `05-before-vs-after-distance-comparison.png` (1,606,193 bytes, matched-camera `V4` vs `V5` comparison)
  6. `06-high-resolution-complete-fort.png` (998,446 bytes, `1920 × 1080` view / `2560 × 1440` ceiling buffer)

### Known Remaining Limitations
- Distant subpixel details narrower than 1 screen pixel at full overview distance (`~59` scene units) remain naturally band-limited by trilinear mipmapping so continuous orbit/zoom stays shimmer-free.
- Courtyard paving pads remain standalone planar slabs resting on the preview inspection ground until integrated into the frozen Rajasthan terrain in an approved future milestone.
- **Verdict:** Technical: **PASS** | Visual: **AWAITING OWNER REVIEW**. No commits or pushes were performed.
