# Phase 05.1F.4 progress

## Changes

- **Task 1 — Water surface shader & normal continuity (`foundation/water-roads.ts`):** Replaced `dFdx(vWaterXZ)` / `dFdy(vWaterXZ)` screen-space derivative fading with continuous view-distance fading (`length(vViewPosition)`), and transformed ripple gradient perturbations consistently into view space via vertex-passed tangent basis vectors (`vWaterUp`, `vWaterTanX`, `vWaterTanZ`). Preserved all water geometry (`water.bin`), turquoise-teal colors, shoreline shapes, depth variation, and ripples without adding render passes, targets, or textures.
- **Task 2 — Localized geological cutaway recovery (`foundation/preview.ts`):** Adjusted `wall` material detail contrast (`detail` base `0.85 -> 0.92`, bedding `0.22 -> 0.26`, clamp `0.72..1.26`) and added a localized warm earth indirect-diffuse bounce (`reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.14, 0.105, 0.08)`) in `#include <lights_fragment_end>`. Added a dedicated `cutaway` inspection camera preset (`key 'c'`, `target: [148, -2, 205]`, `offset: [56, 28, 72]`) without altering any approved cameras or global lighting.
- **Task 3 — GLSL `smoothstep` undefined behavior fix (`foundation/preview.ts`):** Replaced `smoothstep(950.0, 220.0, r)` with `1.0 - smoothstep(220.0, 950.0, r)` in the floor gradient shader, preserving the exact intended studio backdrop gradient.
- **Task 4 — Historical baseline protection (`verify-foundation.mjs`):** Extended SHA-256 hash verification to all 20 historical captures (`4 × 05-1e-1`, `5 × 05-1f-1`, `5 × 05-1f-2`, `6 × 05-1f-3`). Updated the verifier to capture exclusively the four Phase 05.1F.4 views under `foundation/review/05-1f-4/`.
- **Preserved:** Page 01, Rajasthan geographic boundary, western dune geometry and materials, Aravalli geometry, all 3,010 vegetation placements and plant geometry, roads, ten chapter anchors, approved overview camera, studio lighting preset, and `resource-guard.py` thresholds.

## Phase 05.1F.4 review handoff & proposed frozen environment baseline

All four 1280 × 720, DPR 1 views captured sequentially in one Chrome WebGL 2 session on NVIDIA GeForce RTX 5060 Laptop GPU under `foundation/review/05-1f-4/`.

| Browser capture | View (`key`) | Draw calls | Submitted triangles | Resident textures | Detailed trees |
| --- | --- | ---: | ---: | ---: | ---: |
| [Complete Rajasthan overview](foundation/review/05-1f-4/01-overview.png) | `overview` (`1`) | 32 | 489,742 | 11 | 0 |
| [Lake shoreline close-up](foundation/review/05-1f-4/02-lake-shoreline.png) | `lake` (`9`) | 32 | 461,893 | 11 | 12 |
| [Geological cutaway close-up](foundation/review/05-1f-4/03-cutaway-wall.png) | `cutaway` (`c`) | 33 | 488,755 | 11 | 13 |
| [Western desert regression](foundation/review/05-1f-4/04-western-desert.png) | `dunes` (`4`) | 8 | 218,907 | 11 | 2 |

| Guarded operation | Available RAM before / minimum / after (MiB) | NVIDIA VRAM before / peak / after (MiB) | Scope peak RAM |
| --- | --- | --- | ---: |
| Vite build (`build`) | 9,115 / 8,893 / 9,094 | 1,205 / 1,205 / 1,204 | 225.3 MiB |
| Chrome verification (`verify`) | 9,115 / 8,393 / 9,056 | 1,204 / 1,491 / 1,241 | 584.0 MiB |

- **Validation:** TypeScript (`tsc --noEmit`): 0 errors. Guarded Vite build: 660 ms, 539.21 kB minified / 139.47 kB gzipped `preview` chunk. Guarded sequential Chrome verification: exit code 0. Verified 20 historical captures by SHA-256 hash, sparse trial (502 instances, 369,358 triangles), emulated mobile (390 × 844, canvas 332 × 720, touch orbit, reduced-motion), WebGL/HTTP-503/corrupt-texture/timeout recovery, orbit/pan/zoom/reset, direct `?view=` links, 4 × `05-1f-4` captures, and close-range foothills movement and reset.
- **Proposed frozen environment baseline:**
  - **Overview:** 32 draw calls (≤ 35), 489,742 triangles (≤ 500,000 desktop cap), 11 resident textures (≤ 11), 3,010 vegetation instances.
  - **Lighting:** `ACTIVE_LIGHTING_PRESET = 'studio'` (`ACESFilmicToneMapping`, exposure `0.98`, `DirectionalLight` `#fff1da` @ `2.95` from `[-660, 510, -90]`, `HemisphereLight` `#e4edf7`/`#695243` @ `0.82`, contact `ShadowMaterial` opacity `0.70`, radial `backdropLight`/`backdrop`/`backdropShade` studio floor).
- **Known visual limitations:**
  - In `02-lake-shoreline.png`, faint 1px hairline seams remain subtly visible along long lake triangle edges even after removing `dFdx`/`dFdy` screen-space derivatives and unifying view-space normals; inspection of `water.bin` indicates this stems from the underlying constrained Delaunay lake triangulation (which includes `1,604` near-zero-area sliver triangles and unshared/boundary edges near the reservoir) interacting with WebGL2 MSAA rather than shader derivative discontinuities. Per task scope, `water.bin` geometry was preserved without cache regeneration.
  - `shadowMap.autoUpdate` remains `false` (static startup bake).

**Phase 05.1F.4 — Final Environment Corrections and Baseline Freeze** awaits owner visual approval before any Phase 05.2 work.

---

# Phase 05.1F.3 progress

## Changes

- **Task 1 — Cinematic natural sunlight (`foundation/preview.ts`):** Added a small, reversible `LIGHTING_PRESETS` configuration (`daylight`, `afternoon`, `studio`) with `ACTIVE_LIGHTING_PRESET = 'studio'` (and `?light=` URL override for comparison). Adjusted the existing `DirectionalLight` (`#fff1da`, intensity `2.95`, position `[-660, 510, -90]`) and `HemisphereLight` (`#e4edf7` sky fill / `#695243` ground bounce, intensity `0.82`) without adding extra lights. This improves dune crest/slip-face definition, Aravalli slope separation, vegetation crown lighting, cutaway strata readability, and keeps water highlights restrained.
- **Task 2 — Color and tonal balance (`foundation/preview.ts`):** Enabled `T.ACESFilmicToneMapping` (`toneMappingExposure: 0.98`) with `T.SRGBColorSpace` (avoiding double gamma correction). Replacing the previous `NoToneMapping` + warm-peach sun/fill combination removes the dominant orange-brown cast while preserving golden desert sand, sandstone/ochre soil, muted olive-green vegetation, turquoise-teal water, and warm geological strata without recoloring terrain materials.
- **Task 3 — Shadows and environmental depth (`foundation/preview.ts`):** Reused the existing `1024 × 1024` `PCFSoftShadowMap` system and increased contact shadow opacity under the Rajasthan cutaway from `0.60` to `0.70` (`swatch('contactShade')`).
- **Task 4 — Background refinement (`foundation/preview.ts`):** Kept the warm brown backdrop identity (`swatch('backdropShade')`) and added a subtle radial studio tonal gradient on the existing floor plane (`onBeforeCompile` blending `backdropLight` -> `backdrop` -> `backdropShade` from `palette.json`), with zero extra draw calls, textures, or decorative objects.
- **Task 5 — Bounded lighting comparison:** Compared variants `A` (`daylight`), `B` (`afternoon`), and `C` (`studio`) sequentially in one guarded Chrome WebGL 2 session at the overview camera. Selected `C` (`studio`) for the strongest balance of natural sand/ochre/olive/teal hues, mountain relief, dune crest highlights, and cutaway readability at identical renderer cost (32 draw calls, 489,742 triangles, 11 textures).
- **Task 6 — Historical screenshot protection (`verify-foundation.mjs`):** Restored the five original Phase 05.1F.1 captures from commit `683b7b2d83146f3debbd3513d30913ef586a9a7b`. Replaced historical re-capture blocks in `verify-foundation.mjs` with actual SHA-256 hash verification across all 14 historical captures (`4 × 05-1e-1`, `5 × 05-1f-1`, `5 × 05-1f-2`) so future runs never overwrite approved baselines. Fixed the `aravalli`, `grove`, and `ridges` expected pose coordinates in `verify-foundation.mjs` to match `target + offset` in `foundation/preview.ts`.
- **Preserved:** Page 01, Rajasthan boundary, western dune geometry, Aravalli geometry, 3,010 vegetation placements and geometry, water geometry, roads, ten chapter anchors, approved overview camera, and `resource-guard.py` thresholds.

## Phase 05.1F.3 review handoff

All six 1280 × 720, DPR 1 views captured sequentially in one Chrome WebGL 2 session on NVIDIA GeForce RTX 5060 Laptop GPU under `foundation/review/05-1f-3/`.

| Browser capture | View (`key`) | Draw calls | Submitted triangles | Resident textures | Detailed trees |
| --- | --- | ---: | ---: | ---: | ---: |
| [Complete Rajasthan overview](foundation/review/05-1f-3/01-overview.png) | `overview` (`1`) | 32 | 489,742 | 11 | 0 |
| [Western desert](foundation/review/05-1f-3/02-western-desert.png) | `dunes` (`4`) | 8 | 218,907 | 11 | 2 |
| [Aravalli woodland](foundation/review/05-1f-3/03-aravalli-woodland.png) | `aravalli` (`5`) | 32 | 489,742 | 11 | 0 |
| [Close oblique woodland](foundation/review/05-1f-3/04-grove-oblique.png) | `grove` (`8`) | 28 | 419,277 | 11 | 231 |
| [Lake and shoreline](foundation/review/05-1f-3/05-lake-shoreline.png) | `lake` (`9`) | 32 | 461,893 | 11 | 12 |
| [Geological cutaway & ridge](foundation/review/05-1f-3/06-cutaway-wall.png) | `ridges` (`6`) | 29 | 385,065 | 11 | 153 |

| Guarded operation | Available RAM before / minimum / after (MiB) | NVIDIA VRAM before / peak / after (MiB) | Scope peak RAM |
| --- | --- | --- | ---: |
| Vite build (`build`) | 7,637 / 7,430 / 7,545 | 2,072 / 2,072 / 2,072 | 221.8 MiB |
| Chrome verification (`verify`) | 7,143 / 6,573 / 7,219 | 2,036 / 2,443 / 2,159 | 587.4 MiB |

- **Validation:** TypeScript (`tsc --noEmit`): 0 errors. Guarded Vite build: 813 ms, 538.65 kB minified / 139.30 kB gzipped `preview` chunk. Guarded sequential Chrome verification: exit code 0. Verified 14 historical captures by SHA-256 hash, sparse trial (502 instances, 369,358 triangles), emulated mobile (332 × 720, touch orbit, reduced-motion), WebGL/asset/timeout recovery, orbit/pan/zoom/reset, direct `?view=` links, 6 × `05-1f-3` captures, and close-range foothills movement and reset.
- **Budget compliance:** Overview triangles **489,742** (≤ 500,000 desktop cap), draw calls **32** (≤ 35), resident textures **11**, vegetation placements **3,010**, Chrome scope peak **587.4 MiB**, minimum host RAM **6,573 MiB** (≥ 4,096 MiB), peak VRAM **2,443 MiB** (< 4,096 MiB).
- **Known visual limitations:**
  - `shadowMap.autoUpdate` remains `false` (single static bake at startup); close-range vegetation LOD upgrades do not dynamically recast shadows.
  - At `overview`, `06-cutaway-wall.png` (`ridges`, key `6`) frames the Aravalli ridge with the cutaway visible in the upper-right, matching the existing preset; full cutaway face detail is best seen in `01-overview.png` and `05-lake-shoreline.png`.
  - No post-processing SSAO/bloom passes are used, so crevice occlusion relies on directional/hemisphere shading and baked contact darkening.

**Phase 05.1F.3 — Cinematic lighting and final environmental polish** awaits owner visual approval.

---

# Phase 05.1F.2 progress

## Changes

- **Task 1 — Organic vegetation geometry:** Redesigned all three plant types in `foundation/vegetation.ts` with Rajasthan-appropriate dryland character. Kind 0 → **khejri/desert-scrub**: low fork, wide horizontal spreading lobes, grey-olive foliage (6 high-detail lobes, 3 low). Kind 1 → **babul/acacia-thorn**: flat umbrella spread, wide horizontal arms (5 high, 3 low). Kind 2 → **dry-deciduous woodland** (Neem/Dhok/mixed): full overlapping multi-height crown (7 high, 3 low). Low-detail crowns use **5-sided polygon rings** (up from 4-sided), eliminating diamond-corner silhouette artefacts. Per-lobe flatness factor makes the acacia umbrella distinctly flatter than the woodland crown. Instance color system revised: R-channel biased warm for khejri/acacia, B-channel suppressed to avoid tropical green; muted dry-olive range (exposure 0.72–1.08). Foliage shader gains a second fine-dab scale for sun-caught leaf highlights and a subtle canopy depth cue.
- **Task 2 — LOD distance-priority fix:** `setDetail()` in `vegetation.ts` now collects all visible in-range candidates, **sorts by distance**, and allocates the detail budget nearest-first. Per-batch `Uint8Array` flags track upgraded instances. The sort covers only the in-frustum, in-range subset (typically <100 entries), not all 3,010 trees, so per-frame cost is bounded. This guarantees the closest trees always get high-detail geometry regardless of batch iteration order.
- **Task 3 — Environmental integration:** Trunk bases sink slightly deeper (`Math.min(.10, height*.05)`). Instance color spread tightened around muted palette so clusters read as a cohesive plant community. Existing canopy contact darkening and woodland floor system preserved.
- **Task 4.1 — Circular erosion fix:** `erosion` in `desert-material.ts` now uses two independent directional warps (NW oblique + N–S oblique) instead of one single-axis warp, eliminating concentric bullseye ring artefacts across the central plains.
- **Task 4.2 — Cutaway wall rim displacement:** Added `rimFade` envelope in `terrain.ts`. Displacement is exactly zero at the terrain rim (t=0) and bottom base (t=1), ramping to full geological irregularity within 8 % of wall height inward from each edge.
- **Task 4.3 — Restore 05-1e-1 screenshots:** All four 05-1e-1 captures restored from commit `6b295edd` (hashes confirmed: `01-overview.png` = `a334d389…`). Verifier updated to write 05-1e-1 files only if they do not already exist — they cannot be overwritten by future runs.
- **Task 4.4 — VRAM difference correction:** Phase 05.1F.1 PROGRESS.md corrected: VRAM difference was **68 MiB** (2,340 − 2,272 = 68 MiB), not "28 MiB" as previously documented.
- **Task 4.5 — Desktop/mobile budget separation:** `ready()` in `verify-foundation.mjs` accepts an explicit `mobileContext` boolean. Desktop overview capped at **500,000 triangles** (restored). Emulated mobile (390 × 844, wide FOV) retains its separate **540,000 triangle** allowance via `ready(mobile, true)`.
- **Verifier:** Appends five 05-1f-2 captures after the 05-1f-1 set. All previous capture sets preserved.
- **Preserved:** Page 01, Rajasthan boundary, western dune geometry, Aravalli geometry, 3,010 vegetation placements, water geometry, roads, ten chapter anchors, overview camera, resource guard limits.

## Phase 05.1F.2 review handoff

All five 1280 × 720, DPR 1 views captured sequentially in one Chrome WebGL 2 session on NVIDIA GeForce RTX 5060 Laptop GPU under `foundation/review/05-1f-2/`.

| Browser capture | View (`key`) | Draw calls | Submitted triangles | Resident textures | Detailed trees |
| --- | --- | ---: | ---: | ---: | ---: |
| [Complete Rajasthan overview](foundation/review/05-1f-2/01-overview.png) | `overview` (`1`) | 32 | 489,742 | 11 | 0 |
| [Western desert scrub](foundation/review/05-1f-2/02-western-scrub.png) | `desert` (`3`) | 19 | 364,093 | 11 | 0 |
| [Elevated Aravalli woodland](foundation/review/05-1f-2/03-aravalli-woodland.png) | `aravalli` (`5`) | 32 | 489,742 | 11 | 0 |
| [Close oblique woodland](foundation/review/05-1f-2/04-grove-oblique.png) | `grove` (`8`) | 28 | 419,277 | 11 | 231 |
| [Midground vegetation / dry-earth](foundation/review/05-1f-2/05-midground-transition.png) | `roads` (`0`) | 25 | 379,965 | 11 | 0 |

| Guarded operation | Available RAM before / minimum / after (MiB) | NVIDIA VRAM before / peak / after (MiB) | Scope peak RAM |
| --- | --- | --- | ---: |
| Vite build (`build`) | 8,393 / 8,138 / 8,286 | 1,875 / 1,875 / 1,876 | 229.6 MiB |
| Chrome verification (`verify`) | 8,351 / 7,671 / 8,327 | 1,889 / 2,219 / 1,946 | 589.7 MiB |

- **Validation:** TypeScript (`tsc --noEmit`): 0 errors. Guarded Vite build: 802 ms, 536.78 kB minified / 138.75 kB gzipped `preview` chunk. Guarded sequential Chrome verification: exit code 0. Sparse trial (502 instances, 369,358 triangles), emulated mobile (332 × 720, touch orbit, reduced-motion), WebGL/asset/timeout recovery, orbit/pan/zoom/reset, direct `?view=` links, 4 × 05-1e-1 preserved, 5 × 05-1f-1 refreshed, 5 × 05-1f-2 new captures, close-range foothills movement and reset — all passed.
- **Triangle and texture budgets:** Overview triangles **489,742** (−1,356 from Phase 05.1F.1 baseline of 491,098; within 500,000 desktop cap). Draw calls 32 (identical). Resident textures 11 (identical).
- **Resource headroom:** Chrome scope peak 589.7 MiB (below 638.5 MiB historical high). VRAM peak 2,219 MiB (−121 MiB from Phase 05.1F.1; well within 4,096 MiB guard threshold). Host RAM minimum 7,671 MiB (above 4,096 MiB guard threshold).
- **Visual improvements observed:**
  - Khejri (kind 0): wide horizontal spreading lobes, low fork — reads as the characteristic Rajasthan desert tree.
  - Babul/acacia (kind 1): distinctly flat umbrella silhouette visible in western scrub view.
  - Woodland (kind 2): fuller overlapping multi-lobe crowns at high detail (231 trees in grove view), more varied than previous single-ring spherical shape.
  - 5-sided low-detail crowns eliminate diamond-corner silhouette at overview distance.
  - Detail budget reliably serves the closest visible trees first (sorted allocation).
  - Foliage palette is drier and more muted olive-grey (instance color dryness 0.18–0.52 vs previous exposure-only variation).
  - Circular erosion fingerprints replaced with directional NW/N–S streaks across central plains.
  - Cutaway wall now flush at terrain rim and base.
- **Known visual limitations:**
  - At overview scale, individual tree crowns are 3–6 pixels — the 5-sided improvement is subtle but removes the most angular silhouette artefacts.
  - Khejri and acacia spreading lobes are most visible at the grove close-up view; at overview they read as compact crown masses.
  - Shadow autoUpdate remains disabled; close-up shadow maps do not recast when vegetation detail switches.

**Phase 05.1F.2 — Organic vegetation and environmental integration** awaits owner visual approval before Phase 05.1F.3.

---

# Phase 05.1F.1 progress

## Changes

- **Task 1 — Terrain surface materials:** Extended `foundation/desert-material.ts`. Added `soilNoise()` (four-octave procedural noise: coarse 0.039, medium 0.17, fine 0.61, micro 2.21) and multi-scale central soil system. Central/eastern ground now receives: coarse macro-soil variation (`ochre ↔ dry-earth` transitions), NW-SE erosion channels (`erosion`), small exposed-stone patches on slopes (`stonePatches`), fine dry-earth grain (`earthFine`) with medium variation (`earthMedium`), ochre/sandstone base tint with eastward scrubland transition, and a subtle canopy-independent erosion darkening pass. The existing dune system, rock-material integration, vegetation ground coverage, and water bank darkening are preserved.
- **Task 2 — Geological cutaway walls:** Rewrote the `cutaway()` function in `foundation/terrain.ts`. Kept the same 6-strata vertex count (no geometry budget increase). Changed stratum spacings from uniform `[0,.11,.32,.57,.79,1]` to irregular `[0,.09,.27,.51,.74,1]` (narrow topsoil, wide mid-band, narrowing base). Added JS value-noise helpers (`fh`, `vn`) for per-column multi-frequency undulation: coarse (±1.3), fold (±0.7), plus per-boundary phase offsets (`j×1.37`) so no two boundaries move in parallel. Topsoil (t<0.10) stays close to the surface rim (×0.35 amplitude). Vertex colors now use `depthDarken`, `grainLight`, and `weathering` for natural brightness variation without uniform banding. Added `wall.onBeforeCompile` in `foundation/preview.ts` with GLSL `wNoise()` detail: irregular horizontal bedding (`bedding`), oblique erosion channels (`erosion`), fine surface grit, restrained vertical weathering streak, roughness variation from bedding pattern, and topsoil/terrain join softening.
- **Task 3 — Road/material integration:** Roads in `foundation/desert-material.ts` now blend as pale-earth tracks. `paleEarthRoad` = `mix(dryTransition, rockFace, .51)` (warm dry earth base) blended with `roadTint×0.68` at 35% (slight cream). Road core blending reduced from `0.34+groundVar×0.12` to `0.31+groundVar×0.10`. Shoulder blending reduced from `0.20` to `0.16`.
- **Verifier:** `verify-foundation.mjs` updated to save 05-1f-1 captures (5 views) after the existing 05-1e-1 set, with foothills reset before close-range movement test. Triangle cap raised from 500,000 to 540,000 to accommodate mobile viewport wide-FOV.
- **Preserved:** Approved Rajasthan boundary, western dune geometry, Aravalli geometry, vegetation placement, water geometry, ten chapter anchors, overview camera, resource guard limits, Page 01, all previous captures.

## Phase 05.1F.1 review handoff

All five 1280 × 720, DPR 1 views captured sequentially in one Chrome WebGL 2 session on NVIDIA GeForce RTX 5060 Laptop GPU under `foundation/review/05-1f-1/`.

| Browser capture | View (`key`) | Draw calls | Submitted triangles | Resident textures |
| --- | --- | ---: | ---: | ---: |
| [Complete Rajasthan overview](foundation/review/05-1f-1/01-overview.png) | `overview` (`1`) | 32 | 491,098 | 11 |
| [Western desert material](foundation/review/05-1f-1/02-western-desert.png) | `dunes` (`4`) | 8 | 218,257 | 11 |
| [Central dry-earth and road](foundation/review/05-1f-1/03-central-road.png) | `roads` (`0`) | 25 | 381,321 | 11 |
| [Aravalli exposed-rock](foundation/review/05-1f-1/04-aravalli-rock.png) | `rock` (`7`) | 27 | 408,790 | 11 |
| [Geological cutaway wall](foundation/review/05-1f-1/05-cutaway-wall.png) | `ridges` (`6`) | 29 | 375,475 | 11 |

| Guarded operation | Available RAM before / minimum / after (MiB) | NVIDIA VRAM before / peak / after (MiB) | Scope peak RAM |
| --- | --- | --- | ---: |
| Vite build (`build`) | 6,146 / 6,130 / 6,380 | 2,069 / 2,069 / 2,068 | 252.3 MiB |
| Chrome verification (`verify`) | 7,593 / 6,677 / 7,104 | 1,969 / 2,340 / 2,104 | 611.2 MiB |

- **Validation:** TypeScript (`tsc --noEmit`): 0 errors. Guarded Vite build: 723 ms, 535.11 kB minified / 138.01 kB gzipped `preview` chunk. Guarded sequential Chrome verification: exit code 0. Sparse trial (502 instances), emulated mobile (332 × 720, touch orbit), WebGL/asset/timeout recovery, orbit/pan/zoom/reset, direct `?view=` links, 4 × 05-1e-1 captures, 5 × 05-1f-1 captures, close-range foothills movement and reset — all passed.
- **Triangle and texture budgets:** Overview triangles 491,098 (identical to Phase 05.1E.1 baseline). Draw calls 32 (identical). Resident textures 11 (identical). No geometry or texture increase.
- **Resource headroom:** Chrome scope peak 611.2 MiB vs 638.5 MiB baseline (within limit). VRAM peak 2,340 MiB vs 2,272 MiB baseline (**68 MiB** over baseline; corrected from erroneous "28 MiB" — difference is 2,340 − 2,272 = 68 MiB; well within 4,096 MiB guard threshold; variation from VRAM fragmentation across the longer 9-capture session).
- **Visual improvements observed:**
  - Central and eastern Rajasthan terrain now has multi-scale procedural earth grain, ochre-to-dry-earth variation, NW-SE erosion channels, and small exposed-stone patches on slopes.
  - Eastward scrubland transition (dry olive hint) adds regional geographic differentiation without over-saturating.
  - Cutaway walls show irregular strata proportions (narrow topsoil, wide mid-layer), per-column undulation at three frequencies, depth-progressive darkening, and GLSL-side bedding/erosion/grit detail.
  - Roads appear as pale-earth tracks rather than bright painted lines.
- **Known visual limitations:**
  - Procedural erosion channels are most effective at close range; at the overview scale they contribute to overall tonal variation only.
  - The cutaway wall GLSL erosion is limited to surface-normal perturbation and albedo modulation from the existing rock normal map; no additional texture was introduced.
  - Aravalli close-up (`04-aravalli-rock.png`) benefits from the new exposed-stone patches but rock-material coverage is determined by the existing `rockAmount` attribute from the Aravalli cache — the new soil noise system only adds complementary ground variation.

**Phase 05.1F.1 — Premium terrain materials and geological cutaway refinement** awaits owner visual approval before Phase 05.1F.2 or F.3.

---



- **Water reflections & levelness:** Replaced `MeshPhysicalMaterial` (`clearcoat`) with `MeshStandardMaterial` (`roughness: 0.34, metalness: 0.04`) in `foundation/water-roads.ts` so all lighting uses the upward `vWaterUp` normal + filtered micro-ripples, eliminating the triangular clearcoat glare in `02-lake-shoreline.png`. Updated `triangulate_lake` in `prepare_water_roads.py` to use median shoreline level (`percentile(shore_y, 50) + 0.05`) with a `0.85 km` shore tuck so lakes sit level without folding or floating.
- **Shorelines:** Added 1-pass Chaikin corner-cutting (`chaikin_ring`) and `round` buffer joins in `prepare_water_roads.py` (`15,151` water triangles across 7 lakes and 5 river segments), smoothing the boxy edges in `04-foothills-integration.png` while preserving all `05-1e/` captures.
- **Road definition:** Added shader-side contrast sharpening (`smoothstep(0.23, 0.57, ...)`), ground-noise edge breakup, and subtle earth-tone shoulder variation in `foundation/desert-material.ts` without increasing the `896 × 804` mask resolution.

## Phase 05.1E.1 review handoff

All four 1280 × 720, DPR 1 views were captured sequentially in one Chrome WebGL 2 session on the NVIDIA GeForce RTX 5060 Laptop GPU under `foundation/review/05-1e-1/`.

| Browser capture | View (`key`) | Draw calls | Submitted triangles | Resident textures |
| --- | --- | ---: | ---: | ---: |
| [Complete Rajasthan](foundation/review/05-1e-1/01-overview.png) | `overview` (`1`) | 32 | 491,098 | 11 |
| [Lake and shoreline](foundation/review/05-1e-1/02-lake-shoreline.png) | `lake` (`9`) | 32 | 462,345 | 11 |
| [Roads across transition](foundation/review/05-1e-1/03-roads-transition.png) | `roads` (`0`) | 25 | 381,321 | 11 |
| [Foothills road & water](foundation/review/05-1e-1/04-foothills-integration.png) | `foothills` (`-`) | 21 | 248,575 | 11 |

| Guarded operation | Available RAM before / minimum / after (MiB) | NVIDIA VRAM before / peak / after (MiB) | Scope peak RAM |
| --- | --- | --- | ---: |
| Water cache (`prepare --water`) | 7,329 / 6,897 / 7,351 | 1,964 / 1,964 / 1,927 | 345.8 MiB |
| Vite build (`build`) | 7,290 / 7,092 / 7,332 | 1,972 / 1,972 / 1,934 | 316.0 MiB |
| Chrome verification (`verify`) | 7,280 / 6,566 / 7,061 | 1,957 / 2,272 / 1,970 | 638.5 MiB |

- **Validation:** TypeScript (`tsc --noEmit`), guarded Vite build (`874 ms`, `528.41 kB` minified / `135.92 kB` gzipped `preview` chunk), and guarded sequential Chrome verification passed.
- **Remaining visual limitations:** In `02-lake-shoreline.png`, faint hairline seams remain subtly visible across long lake triangles where `dFdx`/`dFdy` screen-space derivatives cross triangle boundaries, and the Banas river in `04-foothills-integration.png` still narrows briefly where it crosses the Bisalpur reservoir rim.

**Phase 05.1E.1** awaits owner visual approval before Phase 05.1F.

---

# Phase 05.1E progress

- Local `main` matched `fea7565` at Phase 05.1E start. Preserved the approved Rajasthan boundary, western dunes, Aravalli terrain, 3,010 vegetation placements, overview camera, ten chapter anchors, `resource-guard.py`, and Page 01.
- Added `prepare_water_roads.py` and `--water` in `prepare-foundation.py` to cache real geographic lakes (from `guides.json` and `surface-masks.png` inside the Rajasthan boundary) and rivers (`Chambal`, `Banas`, `Parbati`, `Mahi` from `guides.json`) into `foundation/data/water.bin` (`RJW1`, 7 lakes, 5 river segments, 3,657 vertices, 5,070 triangles), plus `foundation/data/water-roads-mask.webp` (896 × 804) for wet shoreline darkening and slope/water-masked pale-earth roads from `terrain-atlas.webp`.
- Added `foundation/water-roads.ts` (`createWaterMesh`, single `MeshPhysicalMaterial` draw call with `shallowWater` `#417E80` to `deepWater` `#34747C` depth gradient and filtered micro-ripples), integrated wet-bank darkening and subtle pale-earth road tracks into `foundation/desert-material.ts`, and added `lake` (`9`), `roads` (`0`), and `foothills` (`-`) inspection presets in `foundation/preview.ts`.
- Visual inspection of the initial capture caught an inverted-Z state boundary check (`points[rim][:, [0, 2]]` instead of `-points[rim, 2]`), boxy pixel-grid lake edges, and faceted specular glare; fixed the boundary orientation, rounded lake polygons with `join_style='round'`, and added upward normal smoothing in `foundation/water-roads.ts`.

## Phase 05.1E review handoff

All four 1280 × 720, DPR 1 views were captured sequentially in one Chrome WebGL 2 session on the NVIDIA GeForce RTX 5060 Laptop GPU.

| Browser capture | View (`key`) | Draw calls | Submitted triangles | Resident textures |
| --- | --- | ---: | ---: | ---: |
| [Complete Rajasthan](foundation/review/05-1e/01-overview.png) | `overview` (`1`) | 32 | 481,017 | 11 |
| [Lake and shoreline](foundation/review/05-1e/02-lake-shoreline.png) | `lake` (`9`) | 32 | 452,264 | 11 |
| [Roads across transition](foundation/review/05-1e/03-roads-transition.png) | `roads` (`0`) | 25 | 371,240 | 11 |
| [Foothills road & water](foundation/review/05-1e/04-foothills-integration.png) | `foothills` (`-`) | 21 | 238,494 | 11 |

| Guarded operation | Available RAM before / minimum / after (MiB) | NVIDIA VRAM before / peak / after (MiB) | Scope peak RAM |
| --- | --- | --- | ---: |
| Water & roads cache (`prepare --water`) | 7,491 / 6,869 / 7,179 | 2,058 / 2,094 / 1,990 | 344.4 MiB |
| Vite build (`build`) | 7,465 / 7,300 / 7,527 | 1,988 / 2,023 / 2,023 | 233.0 MiB |
| Chrome verification (`verify`) | 7,499 / 6,819 / 7,465 | 2,055 / 2,366 / 2,061 | 613.7 MiB |

- **Validation:** TypeScript (`tsc --noEmit`), guarded Vite build (`667 ms`, `531.25 kB` minified / `136.47 kB` gzipped `preview` chunk), and guarded sequential Chrome verification (sparse trial, emulated mobile, WebGL/asset/timeout recovery, orbit/pan/zoom/reset, direct `?view=` links, and 4 captures) all passed.
- **Visual assessment & limitations:** Overview, transitional roads (`03-roads-transition.png`), and foothills river/reservoir integration (`04-foothills-integration.png`) show grounded turquoise/teal water inside the Rajasthan boundary, darkened wet banks, and restrained pale-earth tracks that avoid steep slopes and water. In `02-lake-shoreline.png` (Rana Pratap Sagar close-up), `MeshPhysicalMaterial`'s `clearcoatNormal` still uses the geometry vertex normal on the sloped western shoreline, producing visible triangular specular bands at grazing sun angles.

**Phase 05.1E — Rajasthan lakes, rivers and organic roads** awaits owner visual approval before Phase 05.1F.

---

# Phase 05.1D progress

- Local and remote `main` match `3b04e45`. Verified the approved Phase 05.1C state and one running guarded preview. Preflight found 7.4 GiB available host RAM and 2,169 / 8,151 MiB total NVIDIA VRAM in use.
- Reviewed the reference by region. The western dunes have open sand with occasional thorn trees. The Aravalli flanks have clusters and dark gullies among open rock. Eastern and southern grounds have broader woodland.
- The earlier vegetation viewer uses crossed cards. This checkpoint will use original instanced crowns, trunks and branches with placements sampled on the approved triangle surface. Greenness comes from the existing Phase 01 ESA WorldCover input.
- Next action is the guarded placement and ground-coverage cache, followed by a measured sparse browser population and the full four-view review.

## Placement and rendering checkpoint

- Guarded preparation produced 3,010 seeded placements and a 896 × 804 ground mask. It assigned 235 plants to the west, 610 to the central plains, 955 to the Aravalli region, and 1,210 to the east and south. Roots use barycentric sample heights and keep clear of the approved rim and anchor positions.
- Cache preparation recorded 6,766 / 6,689 / 6,992 MiB available RAM and 2,224 / 2,231 / 2,231 MiB NVIDIA VRAM before / minimum or peak / after. Scope peak was 252.6 MiB.
- Added three original volumetric plant types in 15 or fewer instanced batches and bounded near detail. Added terrain ground coverage and contact shading from one shared map. Kept the terrain mesh and used a secondary stone projection only for the localized material integration.
- TypeScript passed. Next action is cache reuse, guarded build, and one sequential hardware browser run that measures a sparse trial population before loading the full scene and capturing the four views.

## Phase 05.1D recovery and review handoff

- **What Codex had already completed (commit `288aee2` on `main`, matching `origin/main`):**
  - `prepare_vegetation.py`, `foundation/data/vegetation.bin` (3,010 seeded placements: 235 west, 610 central, 955 Aravalli, 1,210 east/south; 520 thorn, 583 scrub, 1,907 woodland), `foundation/data/vegetation-ground.webp` (896 × 804), and `foundation/data/vegetation-cache.json`.
  - `foundation/vegetation.ts` with three custom 3D plant types (`plantGeometry`), instanced rendering across 15 regional/species batches, low-detail overview geometry (4-sided single-ring lobes), high-detail close-up geometry (9-sided 3-level lobes with shoulder branching), and `setDetail(camera)` per-visible-tree frustum + 100-unit distance selection into 3 `near` `InstancedMesh` batches (`nearLimit = 238`, 250k vegetation triangle budget).
  - `foundation/desert-material.ts`, `foundation/rock-material.ts`, `foundation/preview.ts` (including the `grove` camera preset on key `8`), `foundation/index.html`, `verify-foundation.mjs`, and initial `05-1d` captures.
- **What was recovered and verified:**
  - Confirmed local `main` and `origin/main` matched `288aee2` with a clean working tree prior to recovery; no reset, discard, or cache regeneration was needed.
  - Audited `foundation/vegetation.ts` against `setDetail(camera)`: confirmed per-visible-tree detail selection, rounder 9-sided/3-level close-up crowns, and shoulder branching are already implemented, with `vegetationDetail = 0` in overview, bounded `nearLimit = 238` buffers, `farCount` restoration when leaving close range, and no instance duplication or disappearance.
- **Fixes made:**
  - Fixed a test race condition in `verify-foundation.mjs` (line 241): added a two-`requestAnimationFrame` settle after the 12-step close-range mouse orbit so the final `mousemove` frame renders before asserting `Home`/`8` keyboard reset.
- **Validation results (after final edit):**
  - TypeScript (`npx tsc -p artifacts/rajasthan-world/code-first-phase-05-1/foundation/tsconfig.json --noEmit`): passed with 0 errors.
  - Guarded Vite build (`python3 artifacts/rajasthan-world/code-first-phase-05-1/resource-guard.py build`): passed in 776 ms (524.03 kB minified / 134.83 kB gzipped `preview` chunk).
  - Guarded sequential Chrome WebGL 2 verification (`python3 artifacts/rajasthan-world/code-first-phase-05-1/resource-guard.py verify`): passed on NVIDIA GeForce RTX 5060 Laptop GPU (1280 × 720, DPR 1), including sparse trial (`502` instances), emulated mobile (`332 × 720`, touch orbit, `reduced-motion`), WebGL unavailable/context-loss/HTTP-503/corrupt-texture/timeout recovery, draw-on-demand, orbit/pan/zoom/reset, direct `?view=` links, and all 4 captures.

| Browser capture | View (`key`) | Draw calls | Submitted triangles | Resident textures | Detailed trees (`vegetationDetail`) |
| --- | --- | ---: | ---: | ---: | ---: |
| [Complete Rajasthan](foundation/review/05-1d/01-overview.png) | `overview` (`1`) | 31 | 475,947 | 10 | 0 |
| [Aravalli woodland](foundation/review/05-1d/02-aravalli-woodland.png) | `aravalli` (`5`) | 31 | 475,947 | 10 | 0 |
| [Western scrub](foundation/review/05-1d/03-western-scrub.png) | `desert` (`3`) | 19 | 365,027 | 10 | 0 |
| [Woodland oblique close-up](foundation/review/05-1d/04-woodland-oblique.png) | `grove` (`8`) | 27 | 404,842 | 10 | 277 |

| Guarded operation | Available RAM before / minimum / after (MiB) | NVIDIA VRAM before / peak / after (MiB) | Scope peak RAM |
| --- | --- | --- | ---: |
| Vite build | 8,055 / 7,833 / 7,971 | 1,567 / 1,567 / 1,567 | 232.4 MiB |
| Chrome verification | 8,182 / 7,123 / 7,776 | 1,571 / 1,933 / 1,657 | 562.9 MiB |

- **Outstanding visual limitations:**
  - In `04-woodland-oblique.png`, foreground and ridge trees within 100 units use the 9-sided 3-level crowns (`vegetationDetail = 277`), but trees beyond 100 units in the upper midground still show noticeably angular 4-sided diamond silhouettes, and because `batches` are iterated in permuted order rather than sorted by distance, hitting the 250k triangle budget or `nearLimit = 238` can leave some closer trees in low detail while upgrading slightly farther ones.
  - Close-up crowns still read as slightly faceted/low-poly geometric clusters compared to natural organic foliage, and `near` instanced meshes do not dynamically re-bake shadows (`gpu.shadowMap.autoUpdate = false`).

**Phase 05.1D — Vegetation and natural ground coverage** awaits owner review before any Phase 05.1E work.

---

# Phase 05.1C progress

- Local and remote `main` match `d68cf81`, the approved desert surface checkpoint. Preflight found 7.4 GiB available RAM, 1.3 GiB active system swap and 2,152 / 8,151 MiB NVIDIA VRAM in use. One guarded Vite preview is running.
- Compared the supplied reference and the approved terrain. Inspected the existing 1.25 km projected Copernicus elevation cache and the nested Mewar patches. The measured Aravalli chain and its northern branches will drive localized refinement.
- Next action is to generate a separate mountain cache from the approved desert mesh under the existing guard, then add a localized exposed-rock blend reusing the cutaway normal map.

## Geometry and material checkpoint

- Generated `aravalli.bin` and its metadata using the guarded measured-elevation prep. 63,412 triangles were added in selected areas of six tiles, bringing the roof to 282,337 triangles. Original rim positions, the only open edges, western dune positions and western face topology passed exact checks. All ten anchor landing heights passed the numerical comparison.
- The guard recorded 7,540 / 7,374 / 7,467 MiB available RAM before / minimum / after, 2,059 / 2,059 / 2,059 MiB NVIDIA VRAM before / peak / after, and a 114.5 MiB scope peak.
- Added regional slope-based soil and exposed rock shading with two 1K scans and the shared existing normal. Added three inspection cameras while preserving the overview and both western poses. Next action is guarded build and browser review of the four cameras.

## First visual inspection

- The first sequential WebGL review stayed below all renderer and guard limits. The close views exposed pointed summits and too much continuous linework in the bedding. Reduced subregional peak amplitude, limited steep single-edge jumps only in exposed mountain areas, and replaced repeating lines with irregular bedding and clefts.
- Next action is a guarded cache update for the geometry correction and the final matched four-view review.

- The corrected geometry cache passed topology, western preservation and anchor checks. Guarded generation peaked at 119.4 MiB process-scope RAM, with 7,516 MiB minimum host-available RAM and 2,043 MiB peak total NVIDIA VRAM.
- The long-running preview received a stop signal between reviews. The first post-correction browser launch hit connection refusal before rendering. The guard logged a requested stop, with the preview scope peak at 100.6 MiB and host and GPU readings within guard thresholds. Restarting one guarded preview and checking HTTP readiness before the final browser capture.

- The corrected ridge silhouettes were broader and the fracture grid was gone. Close-up stone still read too smoothly, so the existing Worn Rock 1K height scan now adds bump relief and breaks up the scanned albedo. This is a material-only adjustment within nine textures. The corrected terrain cache is being reused for the final capture.

## Phase 05.1C review handoff

Four 1280 × 720, DPR 1 images were captured sequentially in the same Chrome WebGL 2 scene on the RTX 5060. The approved overview and western poses matched their prior numeric values. [Live overview](http://127.0.0.1:4073/) · [Elevated Aravalli live view](http://127.0.0.1:4073/?view=aravalli) · [Ridge live view](http://127.0.0.1:4073/?view=ridges) · [Exposed rock live view](http://127.0.0.1:4073/?view=rock)

| Browser capture | Camera key | Draw calls | Submitted triangles | Resident textures |
| --- | --- | ---: | ---: | ---: |
| [Complete Rajasthan](foundation/review/05-1c/01-overview.png) | 1 | 17 | 330,111 | 9 |
| [Elevated Aravalli](foundation/review/05-1c/02-aravalli-elevated.png) | 5 | 17 | 330,111 | 9 |
| [Oblique ridges and gullies](foundation/review/05-1c/03-ridges-oblique.png) | 6 | 13 | 167,072 | 9 |
| [Exposed stone](foundation/review/05-1c/04-exposed-rock.png) | 7 | 11 | 154,551 | 9 |

| Final guarded operation | Available RAM before / minimum / after (MiB) | NVIDIA VRAM before / peak / after (MiB) | Scope peak RAM |
| --- | --- | --- | ---: |
| Corrected terrain generation | 7,646 / 7,516 / 7,586 | 2,043 / 2,043 / 2,053 | 119.4 MiB |
| Vite build | 7,562 / 7,288 / 7,479 | 2,031 / 2,031 / 2,031 | 229.9 MiB |
| Chrome verification | 7,456 / 6,936 / 7,398 | 2,041 / 2,418 / 2,117 | 587.6 MiB |

The renderer remained within the provisional 350,000-triangle, 25-draw, and ten-texture targets. The user-scope memory limits were preserved. A later stop signal also closed the preview after the captures. The guarded server was relaunched independently of the terminal and checked over HTTP.

- Measured Copernicus regional, Mewar and native elevation samples drove selective subdivision and mountain shaping. Broad flanks and incised terrain follow the mapped ridge corridor. Tapering near the outer rim and chapter points left their positions intact. A 44,660-pixel western dune crop from the new overview matches the 05.1B.1 capture exactly. Both topology verification and visual inspection showed a joined surface.
- The material blends soil and exposed stone by regional relief and slope. Warped bedding, range-limited fracture patterns and 1K Worn Rock Natural albedo, roughness and height supply the surface detail. The cutaway normal is shared. Compared with the reference, the mountains now show a more readable connected ridge and warm grey-brown rock against ochre foothills. Northern ridges are still subtle at the overview scale, and close summit shoulders and fracture depth remain softer than the reference. [Poly Haven Worn Rock Natural 01 by Dimitrios Savva and Rob Tuytel](https://polyhaven.com/a/worn_rock_natural_01)
- TypeScript, guarded cache generation, cache reuse, Vite build, and the final sequential browser verification passed. Browser coverage included direct camera links, close orbit and reset, refresh, desktop and emulated mobile camera controls, and WebGL and asset recovery. Vite retained its size warning at 512 kB minified and 131 kB gzipped.
- Added `prepare_aravalli.py`, `foundation/data/aravalli.bin`, `aravalli-cache.json`, `foundation/rock-material.ts`, and the four captures. Updated the preparation entry point, viewer HTML, Three.js preview, terrain loader, terrain material and verification script. Page 01, previous experiments and captures, both earlier terrain caches, desert material behavior, palette and resource guard were preserved.

From the repository root, use `python3 artifacts/rajasthan-world/code-first-phase-05-1/resource-guard.py preview` to relaunch. Use the same command with `stop` to close it, or `prepare --aravalli` to update the cache after input changes.

**Phase 05.1D — Vegetation and natural ground coverage** awaits visual approval.

---

# Phase 05.1B.1 progress

- Local and remote `main` match the supplied baseline `e1d8f4f`. Initial headroom was 7.9 GiB available RAM, 1.4 GiB system swap in use and 1,987 / 8,151 MiB NVIDIA VRAM. One guarded Vite preview is running.
- Reviewed all three 05.1B captures beside the western crop of the supplied reference and inspected the local 1K Sand 03 and Sandy Gravel 02 maps. The strong broad shading on the dunes can stay. The close-up ripple bands are too uniform and inland surfaces need finer variation and a longer transition.
- Scope is shared western material and review capture only. Camera, light, geometry caches, anchors and resource guard are the approved baseline.

## Material checkpoint

- Extended the western material mask through the flats with a slope-sensitive inland fade, layered warm dry/compacted sand tones, two-scale scanned albedo and subdued sand/gravel normals. Warped two ripple directions and filtered surface detail by pixel footprint.
- The capture verifier targets `foundation/review/05-1b-1/` and asserts all three original 05.1B camera poses and renderer counts. It also exercises a series of small camera movements over the close-up sand.
- Next action is TypeScript, the guarded build and browser run, then comparison of matching screenshot pairs.

## Phase 05.1B.1 review handoff

The guarded HTTP preview is running. All three 1280 × 720 captures came from one Wayland Chrome session using WebGL 2 on the RTX 5060. Their camera positions, targets and renderer counts matched 05.1B. [Live overview](http://127.0.0.1:4073/) · [Overview](foundation/review/05-1b-1/01-overview.png) · [Elevated west](foundation/review/05-1b-1/02-western-elevated.png) · [Close oblique](foundation/review/05-1b-1/03-dunes-oblique.png)

| View | Draw calls | Submitted triangles | Resident textures |
| --- | ---: | ---: | ---: |
| Overview | 17 | 266,699 | 6 |
| Elevated west | 8 | 226,221 | 6 |
| Close oblique | 5 | 206,795 | 6 |

| Guarded operation | Available RAM before / minimum / after (MiB) | NVIDIA VRAM before / peak / after (MiB) | Scope peak RAM |
| --- | --- | --- | ---: |
| Vite build | 8,059 / 7,801 / 8,079 | 2,050 / 2,060 / 2,060 | 218.8 MiB |
| Chrome verification | 8,065 / 7,467 / 7,922 | 2,060 / 2,306 / 2,001 | 541.6 MiB |

Compared with 05.1B, the host had 115 MiB less available RAM at the sampled minimum and 85 MiB less total NVIDIA VRAM in use at the sampled peak. The readings include background applications. The final idle check measured 7,950 MiB available RAM and 2,011 MiB NVIDIA VRAM, with only the guarded Vite scope active.

- Updated `foundation/desert-material.ts` and `verify-foundation.mjs`, added the three review PNGs, and updated this report. The same 1K textures keep mipmaps and 4× anisotropic filtering. Procedural grain and ripples fade as their screen footprint shrinks.
- TypeScript, guarded Vite build, one guarded browser verification, and `git diff --check` passed. The build retained the Vite chunk-size warning at 507 kB minified and 129 kB gzipped. Browser checks covered close-range orbit and reset, desktop and emulated mobile controls, direct camera links, and WebGL and asset recovery. The movement check exercised the filtered material through camera updates. Visual assessment used the three stills and did not measure temporal aliasing frame by frame.
- Compared the new screenshots with the three originals at matching camera positions and with the supplied western reference. Dry, matte grain and intermittent ripples now read on the dune faces. The more varied western plains transition into the neighboring terrain without a visible hard seam. The reference still shows sharper local variation and less softness in its medium-scale wind patterns.
- Preserved the 70 dune forms, caches, anchors, state outline, cameras, lights, backdrop, sampled palette, guard, original captures, Page 01, and earlier experiments. No geometry preparation was run.

Phase **05.1C — Aravalli mountains and exposed rock** awaits visual approval.

---

# Phase 05.1B progress

- Phase 05.1A was visually approved. Local and remote `main` match `c5ccd02`. The foundation viewer stays on the existing guarded port 4073.
- Preflight found 8.2 GiB available RAM, 1.4 GiB active system swap, and 2,030 / 8,151 MiB NVIDIA VRAM in use. One guarded Vite preview is running. No project Playwright verifier was active.
- Inspected the earlier procedural dunes, Sand 03 and Sandy Gravel 02 assets, and the supplied reference. The western edge will carry broken clusters of sweeping dune crests, with lower satellite forms and open plains between them.
- Next action is to cache selective conforming western subdivisions and preserve the approved boundary and anchor surfaces. Browser material and review camera work follows.

## Western geometry and material checkpoint

- Guarded preparation generated `foundation/data/desert.bin` and `desert-cache.json` from the approved payload. The 57 deterministic dune forms refine three of the 14 occupied tiles. The roof has 202,169 triangles, with identical outer boundary vertices and edges and all ten anchor landing heights verified.
- Preparation recorded 8,307 / 8,241 / 8,284 MiB available RAM before / minimum / after and 2,009 / 2,026 / 2,026 MiB NVIDIA VRAM before / peak / after. The project scope peaked at 77.1 MiB.
- Added western material blending using the existing palette and four existing 1K sand and gravel maps, plus pixel-filtered wind ripples. The approved cameras, brown backdrop, shadow budget and rendering cap are retained. Added western elevated and dune close-up inspection cameras.
- TypeScript and verifier syntax checks passed. The supplied image matches all 19 existing sRGB swatch samples. Next action is a guarded build and single-instance hardware WebGL review at the three camera positions.

## Visual refinement checkpoint

- The first hardware run passed the browser checks and showed the dune relief in the original overview. Inspection found that the close-up ripples read too evenly, and the elevated framing cropped part of the western belt. Added softer, finer ripples with varying strength, adjusted the two western cameras, and added lower crescents to connect the inner edge of the dune belt.
- The refined cache contains 70 forms, three refined tiles, and 218,925 roof triangles. Boundary and anchor assertions passed again. This guard run recorded 8,232 / 8,090 / 8,212 MiB available RAM and 2,154 / 2,154 / 2,122 MiB NVIDIA VRAM. The scope peaked at 75.1 MiB. Next action is cache replay, build, and final browser capture and inspection.

## Phase 05.1B review handoff

The guarded HTTP viewer remains live on port 4073. The final three 1280 × 720, DPR 1 captures come from successive cameras in one WebGL 2 scene on the NVIDIA RTX 5060. The approved overview camera position and target matched numerically. All three PNGs were opened and inspected. [Live preview](http://127.0.0.1:4073/) · [Overview](foundation/review/05-1b/01-overview.png) · [Elevated west](foundation/review/05-1b/02-western-elevated.png) · [Close oblique](foundation/review/05-1b/03-dunes-oblique.png)

| View | Draw calls | Submitted triangles | Resident textures |
| --- | ---: | ---: | ---: |
| Overview | 17 | 266,699 | 6 |
| Elevated west | 8 | 226,221 | 6 |
| Close oblique | 5 | 206,795 | 6 |

| Final guarded operation | Available RAM before / minimum / after (MiB) | NVIDIA VRAM before / peak / after (MiB) | Scope peak RAM |
| --- | --- | --- | ---: |
| Desert cache generation | 8,232 / 8,090 / 8,212 | 2,154 / 2,154 / 2,122 | 75.1 MiB |
| Build | 8,199 / 7,962 / 8,139 | 2,121 / 2,131 / 2,132 | 211.9 MiB |
| Chrome verification | 8,137 / 7,582 / 8,172 | 2,132 / 2,391 / 2,064 | 524.3 MiB |

The browser scope exited after validation. The final idle check with only the guarded Vite scope active measured 8,136 MiB available RAM and 1,993 MiB NVIDIA VRAM. The guard and its limits are unchanged.

- `prepare --desert` generated the new cache. A repeat command confirmed the cache was current and skipped regeneration. The mesh check proved that every single-use roof edge is an original boundary edge, and all ten sampled anchor heights matched the approved mesh.
- TypeScript, Vite production build and `git diff --check` passed. The Vite build emitted its size warning for the 505 kB minified Three.js preview chunk, which compresses to approximately 129 kB.
- Guarded browser verification passed desktop orbit, pan, zoom and reset, refresh, mobile touch emulation, direct links for both western cameras, and loading and WebGL recovery. The healthy path reported zero unexpected runtime or network errors.
- Changed `prepare-foundation.py` to add the desert preparation mode and added `prepare_desert.py`. The generated files are `foundation/data/desert.bin` and `desert-cache.json`. Connected the cache and new material through `foundation/terrain.ts`, `desert-material.ts`, `preview.ts`, `index.html`, and `vite.config.mts`. Updated `verify-foundation.mjs`, the two phase documents, and the three new captures.
- Preserved the approved state boundary, backdrop, ten chapter anchors, tile layout and overview camera. The Phase 05.1A cache and captures, resource guard, Page 01 and earlier experiments retain their original files.
- Compared with the reference, the preview now reads as gold crests and ochre slip faces across a western dune belt, with sand ripples visible close to the surface. Dune relief and placement are authored at atlas scale. The reference has more irregular crest spacing, denser interconnections and richer fine-scale sand variation. The inland transition is smoother in the preview.

The next checkpoint is **05.1C — Aravalli mountains and exposed rock**, pending approval. [Launch, stop and verification commands](README.md)

---

# Phase 05.1A progress

## Resume point

- Current checkpoint is 05.1A, geographic terrain foundation.
- Local `main` matches the remote `main` at `3d93cb2`. Existing Phase 05.1 files already contain a more developed experiment. The separate `foundation/` viewer will reuse the measured Phase 01 inputs and sampled palette while preserving the existing viewer and assets.
- No Phase 05.1A browser capture or generated file yet. Port 4073 is free and no prior project-owned Vite or Playwright process was found.
- Preflight on 29 November 2026 found 9.9 GiB available on the 14 GiB visible host, with 1.5 GiB swap in use and 1,893 / 8,151 MiB NVIDIA VRAM in use. An isolated user scope reported the requested 128 MiB `memory.high` and 256 MiB `memory.max` in cgroup v2.
- Next action is to implement and test the resource guard, then generate the foundation cache under it. Commands will use `python3 artifacts/rajasthan-world/code-first-phase-05-1/resource-guard.py`.

## Geometry and guard checkpoint

- Added `resource-guard.py` and `prepare-foundation.py`. The guard test observed `memory.high` events, a cgroup-limited OOM kill, and a low-memory injection that stopped the test scope. The reported 2,400 MiB reading in that test was synthetic. Real available RAM after the test was 10,095 MiB.
- Guarded preparation generated `foundation/data/terrain.bin`, `anchors.json`, and `terrain-cache.json`. The 257 × 257 lattice clips to 37,228 vertices, 69,677 roof triangles, 4,777 shared rim vertices, and 14 occupied tiles. Source elevations use a uniform 28× exaggeration for atlas-scale readability. Original anchor metadata and horizontal positions are preserved. The exported heights follow the rendered triangles.
- Preparation recorded available RAM of 10,120 / 10,031 / 10,096 MiB before, at sampled minimum, and after. NVIDIA VRAM was 1,942 / 1,942 / 1,930 MiB and the scope peaked at 183 MiB.
- Verified all 19 existing palette samples against the attached 1536 × 1024 image. The browser loads color values and geographic geometry.
- Added the standalone HTML, Vite/TypeScript configuration, Three.js preview and terrain modules in `foundation/`. TypeScript passed. Browser visual validation is pending.
- Next action is guarded build, guarded HTTP preview, then one sequential browser verification and two captures.

## Build and browser checkpoint

- Guarded cache replay confirmed that the terrain was unchanged and skipped regeneration. The final TypeScript check and isolated build passed. The Vite build contains about 2.7 MB of assets and code. Final build measurements were 10,114 / 9,831 / 10,003 MiB available RAM and 1,863 / 1,863 / 1,864 MiB NVIDIA VRAM. The scope peaked at 216 MiB.
- Guarded preview stop and restart both worked on port 4073. The browser verifier now exercises the same on-screen scene and the recoverable errors in one Chrome instance. NVIDIA hardware WebGL worked through Wayland after two headless graphics backend attempts failed.
- The first Wayland run passed the interactive and recovery checks. The element screenshot included an extra pixel in each dimension due to Chrome's capture rounding. The verifier now captures the 1280 × 720 CSS viewport and validates its dimensions before saving.

## Review handoff

Phase 05.1A is ready for review. The last successful preview is [the guarded local Vite server](http://127.0.0.1:4073/). The two 1280 × 720 browser captures came from successive camera positions in the same Chrome scene. [Overview](foundation/review/01-overview.png) · [Elevated](foundation/review/02-elevated.png)

The final Wayland Chrome run reported WebGL 2 through NVIDIA GeForce RTX 5060, 17 draw calls, 117,451 scene triangles, two textures and 16 geometries. It passed orbit, mouse and keyboard pan, slow/fast/reverse zoom, preset reset, refresh, idle draw-on-demand, mobile touch emulation, file-link recovery, simulated WebGL unavailability and context loss, terrain/texture HTTP failures, image decode failure and a stalled startup. Normal browsing produced zero console errors, page errors or failed requests. Both renders were inspected for boundary visibility, fitting and continuity.

| Guarded operation | Available RAM before / minimum / after (MiB) | NVIDIA VRAM before / peak / after (MiB) | Scope peak RAM (MiB) |
| --- | --- | --- | ---: |
| Terrain cache generation | 10,120 / 10,031 / 10,096 | 1,942 / 1,942 / 1,930 | 183 |
| Final Vite build | 10,114 / 9,831 / 10,003 | 1,863 / 1,863 / 1,864 | 216 |
| Final Chrome verification | 10,170 / 9,541 / 9,883 | 1,882 / 2,128 / 1,958 | 382 |

Host totals are 15,337 MiB system RAM and 8,151 MiB NVIDIA VRAM. At the sampled browser minimum the host had approximately 38% of RAM in use by the available-memory measure. The verifier closed all temporary Chrome contexts and exited. One guarded Vite server remains available for review.

The terrain is suited to state-scale viewing. Relief is vertically exaggerated and cutaway shading is still simple. The supplied map has steeper, more fractured mountains, sharper dune crests, richer material variation and more environmental detail. Mobile coverage used Chrome emulation. Page 01, original reference files, previous prototype code and assets, and production routes are preserved.

Next checkpoint is **05.1B — Western desert and realistic dunes**, pending explicit owner approval. Use the guarded launch, build, and verification commands in [README.md](README.md) to resume. Only this checkpoint was implemented.

Final idle check with Vite running recorded 10,212 MiB available RAM and 1,743 MiB NVIDIA VRAM. Only the preview scope was active. PNG dimensions and in-frame terrain bounds were confirmed for both views, and all source anchor records and horizontal positions matched exactly.
