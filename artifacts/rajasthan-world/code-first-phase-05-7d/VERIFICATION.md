# 05.7D verification

## Run

From the repository root:

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-7d/run-guarded.py typecheck
python3 artifacts/rajasthan-world/code-first-phase-05-7d/run-guarded.py build
python3 artifacts/rajasthan-world/code-first-phase-05-7c/run-guarded.py preview
python3 artifacts/rajasthan-world/code-first-phase-05-7d/run-guarded.py preview
python3 artifacts/rajasthan-world/code-first-phase-05-7d/run-guarded.py verify
python3 artifacts/rajasthan-world/code-first-phase-05-7d/make-review.py
```

The last two commands require both guarded previews. The archive listens on port 4088 and the correction on port 4089. Raw browser frames go to the ignored `private-review/frames` directory; `make-review.py` writes the review package in this phase. The verifier can also read an alternate 05.7C server via `BASELINE_URL`.

## Geometry and protected regressions

The hardware verifier ray-samples the terminal decks and checks sampled footing burial, clearances, finite vertex attributes and aggregate containment within the pre-existing fortress bounds. It checks the canonical anchor, native and provisional display scales, and matches individual SHA-256 structure and UV digests for the remaining Kumbhalgarh groups. It also compares the terrain and vegetation buffers to the archive. Junagarh and Mehrangarh matched their baseline browser captures byte-for-byte. The interpreted and documented approaches both render.

A pre/post SHA-256 manifest covers 1,549 protected repository and owner-reference paths. The manifest digest is `c5e07f05fcd3f414453eed54c46ba0954f55aee4bade22680296c05be3bf9e9b` and all protected files matched.

## Rendering and interaction

The scoped TypeScript check passed. The guarded production build passed with Vite's main-chunk-size warning. The verification uses hardware Chrome/WebGL 2 on the RTX 5060 Laptop GPU and captures shader and texture failures, network failures and browser errors. Desktop idle, orbit and reset passed. Pixel 7 touch emulation passed orbit, touch reset, the disposal path on forced context loss, and recovery reload. Physical phone performance was outside this run.

## Performance and evidence

| Metric | Published 05.7C | Matched 05.7C rerun | 05.7D |
| --- | ---: | ---: | ---: |
| Submitted triangles | 1,407,844 | 1,407,844 | 1,409,782 |
| Draw calls | 146 | 146 | 157 |
| Resident textures | 59 | 59 | 59 |
| Decoded texture estimate, MiB | 425.99 | 425.99 | 425.99 |
| First valid draw, s | 7.46 | 8.45 | 9.07 |
| Warm GPU median, ms | 3.05 | 2.88 | 3.05 |
| Warm GPU p95, ms | 4.25 | 3.55 | 4.03 |

The guarded browser scope peaked at 1,174.6 MiB. Minimum host available RAM was 5,542 MiB and peak machine-wide NVIDIA memory was 3,748 MiB. The corrective arches and curtains reuse the existing textures.

Figures are in [measurements.json](review/measurements.json). Startup measures navigation and scene preparation until the first valid draw. GPU timing uses disjoint timer samples. Decoded texture storage is an estimate from actual WebGL allocations excluding framebuffer attachments.

- [Matched owner orbit](review/owner-angle-before-after.jpg)
- [Rear steps and adjoining walls](review/gateway-connection-before-after.jpg)
- [Wireframes and endpoint markers](review/wall-endpoint-diagnostics.jpg)
- [Wall continuity from four views](review/wall-continuity-overview.jpg)
- [Controlled lighting profiles](review/colour-profile-diagnostics.jpg)
- [Regional and native colour](review/regional-native-colour-comparison.jpg)
- [Fixed approach camera](review/approach-before-after.jpg)
- [Fixed map camera](review/full-map-before-after.jpg)
- [Chapter 03 entrance candidates](review/entrance-comparison.jpg)
- [Mobile emulation](review/mobile-comparison.jpg)

## Changed files in this phase

Preview and tooling — `.gitignore`, `browser-evidence.mjs`, `index.html`, `junctions.ts`, `make-review.py`, `preview.ts`, `run-guarded.py`, `tsconfig.json`, `verify.mjs`, `vite.config.mts`.

Documentation — `CONNECTION_DIAGNOSIS.md`, `MATERIAL_CONSISTENCY.md`, `PROGRESS.md`, `VERIFICATION.md`.

Evidence under `review/` — `approach-before-after.jpg`, `colour-profile-diagnostics.jpg`, `entrance-comparison.jpg`, `full-map-before-after.jpg`, `gateway-connection-before-after.jpg`, `measurements.json`, `mobile-comparison.jpg`, `owner-angle-before-after.jpg`, `regional-native-colour-comparison.jpg`, `wall-continuity-overview.jpg`, `wall-endpoint-diagnostics.jpg`.
