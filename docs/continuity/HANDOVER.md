# Phase 05.3C handover

Start from `main` at `4d35b6624e7ae2e3768be9ab5f2927a51d450058` plus the local Phase 05.3C working tree. Read the [current state](CURRENT_STATE.md), [decisions](DECISION_LOG.md) and full [milestone report](../../artifacts/rajasthan-world/code-first-phase-05-3c/PROGRESS.md). The report includes the changed file inventory, diagnoses, coordinate conversions, tested commands and resource measurements.

Launch the guarded preview from the repository root:

```bash
python3 artifacts/rajasthan-world/code-first-phase-05-3c/run-guarded.py preview
```

- [Regional map](http://127.0.0.1:4076/) and [frontal entrance](http://127.0.0.1:4076/?view=entrance).
- [Inspection entry](../../artifacts/rajasthan-world/code-first-phase-05-3c/preview.ts), [district](../../artifacts/rajasthan-world/code-first-phase-05-3c/district.ts), [ground](../../artifacts/rajasthan-world/code-first-phase-05-3c/ground.ts) and [vegetation](../../artifacts/rajasthan-world/code-first-phase-05-3c/vegetation.ts) extend the [shared renderer](../../artifacts/rajasthan-world/code-first-phase-05-3a/preview.ts).
- [Matched evidence](../../artifacts/rajasthan-world/code-first-phase-05-3c/review/18-matched-before-after.jpg) and [raw Chrome measurements](../../artifacts/rajasthan-world/code-first-phase-05-3c/review/measurements.json) belong to this phase.
- Technical verification passed. Matched local panorama and entrance submitted about 370,000 triangles and 29–30 calls, with 36 textures after visiting the map. The final browser scope peaked at 918.0 MiB RAM and 3,650 MiB whole-device VRAM, with 6,821 MiB minimum available system RAM.
- The history routes remain at 4075. Phase 05.3C controls switch inspection frames; production interaction rules are recorded in the [decision log](DECISION_LOG.md). The local street layout, planting, atmospheric light and unverified rear details are provisional.
- Preserve the production pages, frozen environment and anchors, historical captures, canonical story and original assets. The new isolated preview and evidence are the stopping point. Owner visual approval is pending. Request authorization after visual review before advancing to [later dependencies](ROADMAP.md).
