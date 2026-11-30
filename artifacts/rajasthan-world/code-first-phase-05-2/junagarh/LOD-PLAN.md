# Phase 05.2A — Three-Level Architecture & Ten-Fort Integration Plan

## 1. Three-Level Architectural LOD Strategy (Genuine 3D Geometry Throughout)

| Tier | Activation Distance (from fort anchor) | Purpose & Visual Standard | Junagarh Budget Target | Material & Texture Strategy |
| --- | --- | --- | --- | --- |
| **LOD 0 — State-Map Representation** | `d >= 85` units (includes overview `d ≈ 915` units) | Unmistakable Junagarh silhouette on the flat desert plain: elongated rectangular perimeter (`1 : 1.28`), stepped east forecourt, 16–18 key rounded bastion drums (corners + flanking gate bastions + wall cadence), 3 stepped palace masses (SW quadrangle, E citadel/tower, N range), 2 pale rooftop pavilions, pale east portal block. No hidden interior geometry. | **~850–1,000 tris** (Junagarh); **1–2 draw calls** (batchable across all 10 forts!) | Single shared vertex-colored `MeshStandardMaterial` (procedural world-space sandstone grain & joint normal via `onBeforeCompile` — **0 new textures**). |
| **LOD 1 — Camera Approach** | `18 <= d < 85` units (hysteresis band `80–90`) | Articulated architectural complex: full 37-bastion perimeter rhythm, continuous rounded merlon parapets, battered walls, east ascending ramp wall, foreground red enclosure wall, **3 open courtyard voids** (*chowks*), recessed palace window/arcade bays, projecting *chhajja* eaves, cantilevered *jharokhas* (instanced module), and octagonal/domed rooftop *chhatris* (instanced module). | **~6,500–10,500 tris**; **4–6 draw calls** (merged masonry + instanced modular details) | Same procedural sandstone shader family (Dulmera red, buff/gold, dark shaded bay, lime white) using vertex colors + attribute flags; **0 new textures**. |
| **LOD 2 — Entrance Inspection** | `d < 18` units (hysteresis band `16–20`) | Hero East Approach Portal (`R01` + `R03–R05` vocabulary): pale/buff rectangular masonry frame, recessed nested pointed arch, chamfered stone jambs, flanking rounded bastions, two separate hinged timber door leaf meshes with iron elephant-spikes (`R05`), short vaulted entry vestibule (no Chapter 01 interior), flanking elephant-and-mahout plinth cues where appropriate, and low foreground enclosure wall with pale inset panels. **Strictly clipped to camera-visible east gate sector** (rear/west sides remain LOD 1 or culled). | **~16,000–28,000 tris** (active approach only); **4–7 draw calls** | Reuses procedural sandstone/timber shaders by default; optional lazy-loaded 1K CC0 `fine_grained_wood` / `red_sandstone_wall` maps ONLY when `d < 18` AND only if texture budget is approved or transient terrain maps are temporarily unneeded — otherwise procedural + shared normal map (**0 net texture growth**). |

---

## 2. Reusable Modular Component System (10 Forts Without Visual Cloning)

To support all ten Rajasthan forts without exceeding draw-call budgets or creating lookalike castles:

1. **Per-Fort Bespoke Macro Shell (LOD 0 & Primary Palace Volumes):**
   - Each fort gets its own historically grounded **perimeter polygon, terrain adaptation, and macro palace skyline** (e.g., Junagarh = flat plains rectangle + SW/E courtyard palaces; Mehrangarh = sheer cliff-hugging ridge mass; Kumbhalgarh = sweeping serpentine hill wall; Jaisalmer = sloped trikuta hill + golden bastioned skirt; Gagron = river-bend peninsula). **Never** stamp a single fort mesh ten times.
2. **Parameterized Reusable Architectural Modules (`InstancedMesh`):**
   Shared across forts via per-instance transform matrix + per-instance color/style attributes (same pattern as `foundation/vegetation.ts`):
   - `bastion_drum`: Semi-cylindrical/tapered bastion unit (varied radius/height/color per fort).
   - `merlon_segment`: Rounded Rajput merlon parapet strip (instanced along straight wall runs).
   - `jharokha_unit`: Cantilevered overhanging balcony kiosk (2–3 style variants: rectangular, semi-octagonal, Bengal-eave).
   - `chhatri_kiosk`: Domed octagonal/square rooftop pavilion (dome profile & sandstone tint parameterized).
   - `arch_bay_module`: Recessed cusped/pointed arcade bay for palace courtyards.
   - `door_leaf_assembly`: Independently pivoted timber-and-iron gate leaf (for interactive entrance checkpoints).

---

## 3. Rendering Budget & Ten-Fort Coexistence Strategy

### 3.1 Fitting Inside Frozen Desktop Caps (`500,000` tris / `35` draw calls / `11` textures)

Currently at overview (`01-overview.png`): **489,742 tris**, **32 draw calls**, **11 textures**.
Available overview headroom: **10,258 triangles**, **3 draw calls**, **0 textures**.

How all ten forts coexist at overview **without raising the 500,000-tri / 35-draw / 11-texture caps**:
1. **Merged LOD 0 Static Batch (`1 draw call`):**
   - Merge all 10 forts' LOD 0 meshes into **1 shared vertex-colored `BufferGeometry`** (or split into at most **2 draw calls**: `forts_lod0_static` + `forts_lod0_accents` / `forts_lod0_instanced`), keeping `32 + 2 = 34 <= 35` draw calls!
   - Budget per fort at LOD 0: **~850–950 triangles × 10 forts = 8,500–9,500 triangles** (`489,742 + 9,500 = 499,242 <= 500,000`).
   - *Note:* When one fort upgrades to LOD 1 on close approach, its LOD 0 slice is hidden (or skipped via index-range / per-fort mesh toggle if 10 separate low-cost meshes are merged into an instanced/batched group when distant). Actually, even simpler:
     - **Option 1 (Single Merged Overview Buffer + 1 Active Override):** Keep all 10 LOD 0 forts in 1 merged `BufferGeometry` (`1 draw call`) for overview, OR store 10 lightweight sub-meshes that are invisible at overview while the merged overview mesh renders, OR **1 vertex-colored `BufferGeometry` with `drawRange` / per-fort bounding spheres**; when `d < 85` to Fort *k*, the camera is zoomed in so **110,000–270,000 distant terrain triangles are already frustum-culled**, giving huge triangle headroom!
     - Wait: draw-call count at overview MUST stay `<= 35` (`32` current + `<= 3` new = `<= 35`). Merging all 10 LOD 0 forts into **1 merged draw call** (or **2 draw calls**: masonry + pale accents) guarantees `33–34 <= 35` draw calls at overview! When zooming into Fort *k* (`d < 85`), distant Rajasthan tiles + water + vegetation batches leave the frustum (look at `PROGRESS.md`: `dunes` uses only `8` draw calls, `roads` `25`, `grove` `28`, `cutaway` `33`), freeing **6–24 draw calls** and **100,000–270,000 triangles** for Fort *k*'s LOD 1/LOD 2!
2. **Zero Extra Resident Textures at Overview (`11 / 11`):**
   - All fort LOD 0 and LOD 1 materials use **vertex colors + GLSL procedural sandstone/lime noise + shared `stoneNormal` (already resident!)** — zero new `WebGLTexture` allocations.
3. **Camera-Dependent Detail Allocation (Symmetric to `vegetation.ts`):**
   - Every frame / camera change, `FortManager.update(camera)` computes squared distances to all 10 anchors:
     - Only **the single nearest in-frustum fort** within `d < 85` activates LOD 1 (with its LOD 0 proxy suppressed or vertex-hidden).
     - Only that fort within `d < 18` lazy-loads & activates LOD 2 entrance detail.
     - Distant forts remain in the single merged LOD 0 draw call (`frustumCulled` or negligible cost).
4. **Lazy Loading & Explicit Disposal:**
   - LOD 2 entrance geometry (and any close-up PBR textures if approved) are **never loaded at page startup** — fetched on-demand via `AbortSignal` when `d < 25` (preload zone).
   - Once the visitor exits Fort *k* and moves beyond `d > 35`, `dispose()` frees LOD 2 `BufferGeometry`, `Material`, and transient textures immediately, returning GPU memory to baseline.
   - `FortManager.dispose()` registers all fort geometries/materials in the existing `resources` `Set<{ dispose(): void }>` in `preview.ts` so context loss / pagehide cleanup is deterministic.

### 3.2 Future Budget Proposal (Requires Owner Approval — NOT Implemented Now)

If future multi-fort hero visuals or close-up PBR sandstone textures require exceeding the frozen caps:
- **Proposed Future Option (Awaiting Owner Approval Only):**
  - Allow **1 shared compact 1K KTX2/WebP sandstone detail atlas** (`11 → 12` textures) ONLY if procedural GLSL sandstone proves insufficient during Phase 05.2C visual review.
  - Consider reducing `vegetation.ts` `lowTotal` slightly (e.g., `165k → 155k`) ONLY if 10 bespoke LOD 0 fort silhouettes need `~15,000–20,000` triangles total (`1.5k–2k` per fort) while keeping desktop overview `<= 500,000`.
- **Status:** Neither change is authorized or implemented in Phase 05.2A/B. Phase 05.2B starts strictly inside the existing `10,258` tri / `3` draw-call / `0` texture headroom.
