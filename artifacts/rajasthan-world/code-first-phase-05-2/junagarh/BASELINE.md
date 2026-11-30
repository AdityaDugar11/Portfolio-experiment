# Phase 05.2A — Frozen Environment Baseline & Protection Ledger

## 1. Frozen Baseline Commit & Repository State

- **Repository:** `AdityaDugar11/Portfolio-experiment`
- **Approved Phase 05.1F.4 Baseline Commit:** `e8984e51a88edd03c3921667c736bff8d9fac6de`
- **Frozen Environment Directory:** `artifacts/rajasthan-world/code-first-phase-05-1/`
- **Working Tree at Checkpoint Start:** Clean (`git status --short` empty).

---

## 2. Protected Phase 05.1F.4 Captures (SHA-256)

All four 1280 × 720, DPR 1 hardware WebGL 2 captures (NVIDIA GeForce RTX 5060 Laptop GPU) under `artifacts/rajasthan-world/code-first-phase-05-1/foundation/review/05-1f-4/` are frozen. Future verifiers must validate these hashes read-only (matching the `historical` array pattern in `verify-foundation.mjs`) and **never** overwrite or regenerate them:

| View (`key`) | Relative Path | Size (bytes) | SHA-256 |
| --- | --- | ---: | --- |
| `overview` (`1`) | `artifacts/rajasthan-world/code-first-phase-05-1/foundation/review/05-1f-4/01-overview.png` | 697,325 | `cd3e9b6fd4369c524a563783a018e18fcb6a7d688667381855be5d8245f172af` |
| `lake` (`9`) | `artifacts/rajasthan-world/code-first-phase-05-1/foundation/review/05-1f-4/02-lake-shoreline.png` | 650,306 | `da66e1bd57cd87c26f440b182db61c4d742b77bd692a1eb5cf9d97c193969c37` |
| `cutaway` (`c`) | `artifacts/rajasthan-world/code-first-phase-05-1/foundation/review/05-1f-4/03-cutaway-wall.png` | 647,605 | `f5f74024974c987c1c163d57c2f4fdbcd4de900b947b1ade427a99a3f693985e` |
| `dunes` (`4`) | `artifacts/rajasthan-world/code-first-phase-05-1/foundation/review/05-1f-4/04-western-desert.png` | 618,230 | `c4e2c035a913a5871d6005c83023da1aa6d1fe989045df4560571e9e9733629f` |

*(Plus the 20 earlier historical captures across `05-1e-1/`, `05-1f-1/`, `05-1f-2/`, `05-1f-3/` already enforced by SHA-256 in `verify-foundation.mjs`.)*

---

## 3. Frozen Environment Budgets & Guardrails

| Metric | Frozen Overview Value (`01-overview.png`) | Current Cap | Remaining Headroom |
| --- | ---: | ---: | ---: |
| **Overview Triangles** | 489,742 | 500,000 (desktop) / 540,000 (mobile wide-FOV) | **10,258 triangles** |
| **Overview Draw Calls** | 32 | 35 | **3 draw calls** |
| **Resident Textures** | 11 (10 loaded + 1 shadow map) | 11 | **0 textures** |
| **Vegetation Placements** | 3,010 (`vegetationDetail = 0` at overview; `lowTotal <= 165,000`) | — | — |
| **Resource Guard Host RAM** | Startup `>= 4,096 MiB` available; emergency stop `< max(25% RAM, 2,560 MiB)` | — | — |
| **Resource Guard VRAM** | Startup `< 4,096 MiB` used; emergency stop `>= 4,768 MiB` used | — | — |

---

## 4. Non-Negotiable Integration Restrictions

1. **Page 01 Untouched:** Zero edits to `src/`, Page 01 video/assets, or navigation routes.
2. **Environment Frozen:** Do not modify files in `artifacts/rajasthan-world/code-first-phase-05-1/` or regenerate `terrain.bin`, `desert.bin`, `aravalli.bin`, `vegetation.bin`, `water.bin`, or geological cutaway caches.
3. **Anchors & Lighting Frozen:** Preserve `foundation/data/anchors.json` horizontal/vertical coordinates (`Junagarh Fort`: `[-67.03571, 6.48472, -168.64825]`), `ACTIVE_LIGHTING_PRESET = 'studio'`, overview camera `[247.385..., 521.130..., 709.966...]`, and `palette.json`.
4. **No Arbitrary Cap Inflation:** Do not raise desktop triangle (`500,000`), draw-call (`35`), or texture (`11`) caps unilaterally; Phase 05.2B–D must work inside existing headroom or submit an explicit owner-approved budget proposal first.
5. **Isolated Workspace:** All Phase 05.2 Junagarh artifacts live strictly under `artifacts/rajasthan-world/code-first-phase-05-2/junagarh/` (with future integration referencing frozen `05-1` assets read-only).
