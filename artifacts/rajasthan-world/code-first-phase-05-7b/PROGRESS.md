# Phase 05.7B · Kumbhalgarh regional visibility

Phase 05.7A passed technical checks and failed the owner's visual review at `2490458ae329ccfa1d72be98243d4c731ceece0e`. The 42× overview devoted most of the local footprint to the hills and distant walls. The gate, courts and palace projected to about 13 × 22 px. Actual browser diagnostics separated that scale problem from vegetation, terrain occlusion and material contrast.

Phase 05.7B presents a larger architectural core at the original Chapter 03 coordinates. The gate, terraces, bastions and summit remain a coherent composition on a localized Aravalli ridge. A low-profile outer wall follows the accepted path on the existing landscape. Three hardware-matched candidates compare 156×, 208× and 260×. The provisional default is 208×. Native inspections retain the accepted 05.6C geometry and seven photographic material families with both Chapter 03 entrances.

The technical result is available for visual review. Some medium views still show a sharp break where the regional ridge meets a valley, upstream water is partly obscured, and the woodland is more open than the reference. The Ram Pol native view retains its pavement seams. The regional correction, default scale and final entrance remain pending owner decisions.

## Preview

Run from the repository root.

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-7b/run-guarded.py preview
```

[Full Rajasthan map](http://127.0.0.1:4087/) · [Three forts](http://127.0.0.1:4087/?view=three) · [Regional Kumbhalgarh](http://127.0.0.1:4087/?view=k-medium) · [Regional contact](http://127.0.0.1:4087/?view=k-regional-contact) · [Native close inspection](http://127.0.0.1:4087/?view=k-match) · [Documented Ram Pol](http://127.0.0.1:4087/?view=k-ram-pol)

Orbit with a drag and zoom with the wheel or pinch. Reset restores the current preset. The menu switches between the regional and native profiles. The scale switch affects regional presentation.

## Evidence

- [Full-map before and after](review/full-map-before-after.jpg) · [Diagnostics at the original camera](review/diagnostic-contact-sheet.jpg)
- [Candidates from both matched cameras](review/regional-candidate-comparison.jpg) · [Architecture prominence](review/architectural-prominence.jpg) · [Three-fort overview](review/three-fort-overview.jpg)
- [Regional medium](review/kumbhalgarh-medium-distance.jpg) · [Terrain contact](review/terrain-contact.jpg) · [Woodland transition](review/woodland-transition.jpg)
- [Native close](review/kumbhalgarh-close-inspection.jpg) · [Both entrances](review/entrance-comparison.jpg) · [Chrome mobile emulation](review/mobile-comparison.jpg)
- [Raw hardware measurements](review/measurements.json) · [Private owner reference comparisons](private-review/owner-context.jpg)

[Visual diagnosis](VISUAL_DIAGNOSIS.md) · [Integration decisions](INTEGRATION.md) · [Architecture](ARCHITECTURE.md) · [Verification](VERIFICATION.md)

## Changed files

New phase source and tooling consist of `.gitignore`, `index.html`, `preview.ts`, `ground.ts`, `presentation.ts`, `diagnostics.mjs`, `verify.mjs`, `make-review.py`, `run-guarded.py`, `tsconfig.json` and `vite.config.mts`. The phase adds this report, `ARCHITECTURE.md`, `INTEGRATION.md`, `VISUAL_DIAGNOSIS.md` and `VERIFICATION.md`, plus the browser captures and measurements under `review/`.

Tracked continuity edits cover `docs/PAGE_02_WORLD_SPEC.md` and `CURRENT_STATE.md`, `DECISION_LOG.md`, `HANDOVER.md` and `ROADMAP.md` under `docs/continuity/`. The owner reference sheet is local and ignored. The preflight and postflight protected manifests include all earlier phase sources and screenshots, production sources and the original reference files.
