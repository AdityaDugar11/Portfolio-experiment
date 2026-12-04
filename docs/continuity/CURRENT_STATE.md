# Current state

Phase 05.3D-R2 starts from committed R1 at `78b05e4`. The owner rejected the surrounding sandstone finish and requested restoration of texture fidelity. The matched browser diagnosis traced the loss to standalone V5 at `153e735`, before the 05.3A integration. R2 restores red sandstone and fine-cut palace material detail in the 05.3D preview. R2 remains local and uncommitted.

Page 01 is approved and protected. R1 restored the original gateway, adjoining east wings, plinth and approach from 05.3C at `c282ad8` after the owner rejected the redesign at `96204b5`. R2 preserves the R1 geometry, frozen environment and anchors, 05.3C district and historical preview defaults. The southern palace and remote cornice refinements and the 2.5× regional default remain provisional.

From the repository root:

```bash
python3 artifacts/rajasthan-world/code-first-phase-05-3d/run-guarded.py preview
```

[Regional overview](http://127.0.0.1:4077/) · [Outer gateway close-up](http://127.0.0.1:4077/?view=threshold) · [East palace roofline](http://127.0.0.1:4077/?view=roofline)

The scoped guarded build and hardware Chrome verification passed. The R2 shader compiles the course and detail layers and maintains their scale across three regional/local round trips. The [matched R2 review](../../artifacts/rajasthan-world/code-first-phase-05-3d/review/r2/matched-v5-r1-r2.jpg) and [verification record](../../artifacts/rajasthan-world/code-first-phase-05-3d/VERIFICATION.md) contain the results.

Historical 05.3A/05.3B use port 4075 via `code-first-phase-05-3a/run-guarded.py preview`. Historical 05.3C uses port 4076 via `code-first-phase-05-3c/run-guarded.py preview`. These commands are under `artifacts/rajasthan-world/`. Task-owned servers were stopped after verification.

North and west connections, precise gateway attribution and modern routing, door hardware and physical mobile coverage remain unresolved. The next authorized action is owner visual review of R2.
