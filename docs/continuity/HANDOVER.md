# Phase 05.3D handover

Start from `c282ad8a5b0c458dcb5f08cb811980a09ce30e71` on `main` plus the local Phase 05.3D working tree. This checkpoint is committed Phase 05.3C. The original 05.3C report records its then-local working state. Current decisions and protected baselines are in the [current state](CURRENT_STATE.md) and [decision log](DECISION_LOG.md).

Launch from the repository root:

```bash
python3 artifacts/rajasthan-world/code-first-phase-05-3d/run-guarded.py preview
```

- Review the [overview](http://127.0.0.1:4077/), [close gateway](http://127.0.0.1:4077/?view=threshold) and [east roofline](http://127.0.0.1:4077/?view=roofline). The phase uses the original renderer and V5 geometry with an opt-in architecture pass. The baseline 05.3C entry remains at 4076.
- The [phase report](../../artifacts/rajasthan-world/code-first-phase-05-3d/PROGRESS.md) lists all implementation files, scope protections, techniques, performance and remaining differences. The [reference ledger](../../artifacts/rajasthan-world/code-first-phase-05-3d/REFERENCES.md) distinguishes the outer east gateway from the palace-facing Suraj Pol and identifies uncertain attributions.
- [Matched review sheet](../../artifacts/rajasthan-world/code-first-phase-05-3d/review/matched-before-after.jpg), [gateway annotations](../../artifacts/rajasthan-world/code-first-phase-05-3d/review/reference-outer-gateway.jpg) and [palace annotations](../../artifacts/rajasthan-world/code-first-phase-05-3d/review/reference-palace-range.jpg) are ready for review.
- The final matched panorama submitted 366,527 triangles / 30 draws / 36 textures after the atlas. The Chrome scope peaked at 897.5 MiB, with 6,167 MiB minimum host RAM available and 3,057 MiB peak whole-device VRAM. [Verification details](../../artifacts/rajasthan-world/code-first-phase-05-3d/VERIFICATION.md)

The review stops here. Visual approval is pending. Keep the frozen terrain, district, historical builders and captures, original assets, Page 01/02, story, navigation and audio protected. Camera travel, door animation, interior work and other forts require later authorization under the [roadmap](ROADMAP.md).
