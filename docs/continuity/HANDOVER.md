# Phase 05.3D-R2 handover

Start from `78b05e4` on `main` plus the local R2 edits. R1's geometry is the approved restoration source for this pass. The owner requested restoration of sandstone texture fidelity across the fort.

Launch from the repository root:

```bash
python3 artifacts/rajasthan-world/code-first-phase-05-3d/run-guarded.py preview
```

- [R2 frontal entrance](http://127.0.0.1:4077/?view=entrance) and [wall joint](http://127.0.0.1:4077/?view=joint) show the corrected material. Add `masonry=r1` to inspect the previous finish on the same geometry.
- Review [matched V5, R1 and R2 views](../../artifacts/rajasthan-world/code-first-phase-05-3d/review/r2/matched-v5-r1-r2.jpg), [scale switching](../../artifacts/rajasthan-world/code-first-phase-05-3d/review/r2/regional-local-switch.jpg) and the [verification record](../../artifacts/rajasthan-world/code-first-phase-05-3d/VERIFICATION.md). The [R1 entrance comparison](../../artifacts/rajasthan-world/code-first-phase-05-3d/review/r1/matched-entrance.jpg) remains the geometry reference.

The task-owned previews were stopped after testing. Owner visual approval is pending. Later work follows the [roadmap](ROADMAP.md).
