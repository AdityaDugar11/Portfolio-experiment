# Phase 05.2A — Junagarh Fort Architectural Research & Reconstruction Planning

**Status:** Complete — awaiting explicit owner review and approval before beginning **Phase 05.2B (Architectural Blockout)**.

---

## 1. Checkpoint Summary

- **Baseline Verified:** Repository clean at approved Phase 05.1F.4 commit `e8984e51a88edd03c3921667c736bff8d9fac6de`.
- **Scope Honored:** Zero edits to Page 01 (`src/`), zero edits to `artifacts/rajasthan-world/code-first-phase-05-1/`, zero regenerated caches, zero browser/Blender/video/photogrammetry runs, and zero production 3D geometry created.
- **Resource Headroom Measured:** Host available RAM stayed between **6,921 MiB** and **7,500 MiB** (well above the 5 GiB floor and 4,096 MiB guard threshold).

---

## 2. Key Decisions & Findings

1. **Reuse vs Reject Audit:**
   - **Reused:** `research/junagarh/geodata/osm-map.xml` & `selected-ways.geojson` (authoritative footprint `329.8 × 422.4 m`, `way/126998139`, 27 interior footprints), `research/junagarh/references/` (primary India Cine Hub exterior + 8 Wikimedia Commons photos), `research/junagarh/materials/` (CC0 Poly Haven sandstone & wood sets), and `foundation/data/anchors.json` (`Junagarh Fort`: `[-67.03571, 6.48472, -168.64825]`).
   - **Rejected:** `junagarh-fort-study.blend` (generic placeholder), `junagarh-gateway-quality-study.blend` (rough bare arch), and direct export of `junagarh-exterior-v01.blend` (809,306-triangle Blender source scene; proportion insights retained only as visual reference for code-first Three.js reconstruction).
2. **Authentic Architectural Signature:**
   - Junagarh is a **plains fort (*Sthal Durg*)** on flat Bikaner terrain (`aspect 1 : 1.28`), enclosed by red Dulmera sandstone walls with **37 rounded bastions (*burjs*)**, a stepped east forecourt, **3 major courtyard voids**, and taller multi-storey palace ranges crowned by pale/white domed pavilions and *chhatris*.
   - **Primary Entrance Orientation:** **East side (`+X`)**, facing `Junagarh Fort Road` and `Sur Sagar` — directly aligned toward the overview and approach camera. Exact street-portal gate naming in `R01` (`Karan Pol` vs outer enclosure portal preceding `Karan Pol → Daulat Pol → Fateh Pol → Suraj Pol`) is explicitly flagged `[UNRESOLVED]` rather than fabricated.
3. **Scale & Budget Integration:**
   - Geographic scale (`0.330 × 0.422` units) would be sub-pixel at overview; LOD 0/1 uses miniature presentation scale (`~1.95 × 2.50` units inside `terrain_reserve_radius_km = 1.2`).
   - All 10 forts can coexist at overview within the frozen **10,258 triangle / 3 draw-call / 0 texture** headroom by batching LOD 0 into **1–2 vertex-colored draw calls (~850–950 tris/fort)** with procedural sandstone shaders, while upgrading **only the single approached fort** to LOD 1/LOD 2 using frustum-culled terrain headroom and lazy-loaded/disposable close-up assets.

---

## 3. Deliverables Created (`artifacts/rajasthan-world/code-first-phase-05-2/junagarh/`)

- `PROGRESS.md` (this file)
- `BASELINE.md` — frozen commit `e8984e51a88edd03c3921667c736bff8d9fac6de`, SHA-256 hashes of all 4 `05-1f-4` captures, and integration restrictions.
- `REFERENCES.md` — 11 curated architectural/spatial references with URLs, usefulness, licenses, and existing-asset audit.
- `ARCHITECTURE.md` — complete reconstruction blueprint separating verified facts, inferred proportions, and unresolved items.
- `LOD-PLAN.md` — LOD 0 / LOD 1 / LOD 2 strategy, reusable 10-fort modular architecture, and zero-cap-inflation budget plan.
- `reconstruction-plan.json` — machine-readable component specs, proportional estimates, confidence tags, and 05.2B–D modeling sequence.

---

## 4. Next Steps (Awaiting Explicit Owner Approval)

1. Owner reviews Phase 05.2A deliverables (`ARCHITECTURE.md`, `LOD-PLAN.md`, `BASELINE.md`, `REFERENCES.md`).
2. Confirm whether to proceed to **Phase 05.2B — Junagarh Fort Architectural Blockout** strictly inside existing caps (`<= 500,000` tris, `<= 35` draw calls, `11` textures), or approve any separate future budget proposal if needed.
