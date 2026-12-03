# Current state

The verified checkpoint is `4d35b6624e7ae2e3768be9ab5f2927a51d450058` on `main`, also confirmed on the configured GitHub remote. Work started from a clean tree. Phase 05.3C changes are local and uncommitted.

Page 01 is approved and protected. The frozen Rajasthan terrain and anchors are the regional baseline. Junagarh V5 and 05.3A/05.3B are existing artifact baselines. Phase 05.3B and 05.3C await owner visual approval. Phase 05.3C adds an isolated map scale comparison and a native-scale local district with the existing Junagarh asset. The 2.5× map default and local budget are provisional.

From the repository root, launch the isolated preview:

```bash
python3 artifacts/rajasthan-world/code-first-phase-05-3c/run-guarded.py preview
```

Open the [regional overview](http://127.0.0.1:4076/) or [ground-level local approach](http://127.0.0.1:4076/?view=approach). Port 4076 is stopped following verification. The prior guarded server entry is `python3 artifacts/rajasthan-world/code-first-phase-05-3a/run-guarded.py preview`. Its [05.3B](http://127.0.0.1:4075/) and [05.3A](http://127.0.0.1:4075/?revision=05.3a) routes remain available.

Technical verdict is PASS. The guarded RTX 5060 Chrome run passed, as did both historical preview regressions, the frozen terrain and six standalone Junagarh verifiers. The [verification report](../../artifacts/rajasthan-world/code-first-phase-05-3c/PROGRESS.md#g-technical-verification) records actual results. The [evidence sheet](../../artifacts/rajasthan-world/code-first-phase-05-3c/review/18-matched-before-after.jpg) shows the main changes. Incomplete rear and range references, provisional district routing and vegetation, and physical mobile coverage remain open. The next authorized action is owner review of this checkpoint.
