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
