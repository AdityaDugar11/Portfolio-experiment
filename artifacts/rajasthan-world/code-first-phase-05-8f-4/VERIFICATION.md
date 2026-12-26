# Verification record · 26 December 2026

[Git history](evidence/repository.txt) · [Protected files](evidence/protected.sha256) · [Hash check](evidence/protected-check.txt) · [Scope](evidence/git-validation.txt) · [Changed paths](evidence/changed-files.txt) · [Ignored working outputs](evidence/local-outputs.txt)

## Native geometry

The [garden](assets/garden.sculta) and [structural cut](assets/structure.sculta) each ran through native Sculta MCP strict scene evaluation, plinth and span inspection, lint and multi-node GLB export, then rollback to the original checkpoint. The [garden transcript](evidence/mcp.json) and [structure transcript](evidence/structure-mcp.json) preserve the output. Both native exports matched the CLI. Two complete guarded CLI runs reproduced [all ten hashes](evidence/exports.sha256), including [open](assets/proof.glb) and [closed](assets/closed.glb) assemblies after the inherited three-node buffer preservation step. The initial development export established topology before the MCP transcript existed. The [complete run](evidence/model.txt) and [repeat](evidence/repeat.txt) include it.

All 2,119 welded garden meshes have closed, oriented edge pairs. The CLI found zero non-manifold or boundary edges on garden solids. The [geometry audit](evidence/geometry.json) compared placed triangles for all 4,099 non-garden meshes per pose against both predecessors. [Bearing and water results](WATER_CONTACT_VALIDATION.md) are independent of shading.

### Unresolved findings

Full garden lint returned 2,834 findings. There are 2,533 component intersections, 166 grazing gaps, 71 thin-wall proxies, 63 extreme-aspect warnings and one incomplete contact check. Many overlaps follow embedded trim, soil and load seats. A few near misses involve stair ends and sill returns, including an 11.75 mm gap between ky_first0 and ky_rail3_0. These remain review items. Passing bearing and topology does not close them. Structure-only lint reports 182 intersections and five each for thin walls and aspect.

[Four overlapping passes](evidence/connection-audit.json) retain all bearing geometry, partitioning the rail runs. Each completed its contact checks. Traversal of reported intersection edges reached all 131 structural and 2,119 total garden meshes from the spread. This proves connectedness under those checks, without testing every possible cross-partition pair. Raw reports are [0](evidence/run0.json), [1](evidence/run1.json), [2](evidence/run2.json) and [3](evidence/run3.json).

## Browser and build

[Scoped TypeScript](evidence/typecheck-run.txt) and [Vite](evidence/build-run.txt) passed. Vite warns about a 966.95 kB minified JavaScript chunk. The guarded hardware Chrome harness verified WebGL 2 and the RTX 5060 before recording, with no page, shader compilation or asset request errors. Obscura was used for local HTTP inspection. Hardware Chrome is required for the interactive GPU checks.

[Audit](evidence/audit.json) covers 31 matched rendered pairs, two clay pairs, 18 verification and six live frames. The review compares eye, target, FOV, dimensions, DPR, profile, exposure, actual sun direction and strength, shadow resolution, hemisphere, fog, surface mode, detail setting, lake geometry, water setting and time. Frustum and bias are intentionally part of the shadow change. Both versions keep the same LOD distances. The old hero matched the archived PNG exactly. The old garden matched a fresh capture from 4100 exactly. The [PBR checks](evidence/final/metrics.json) found no reversed UV triangles and maximum recorded scale error 0.009617 or less. Channel inputs use the same orientation.

[Interaction checks](evidence/verify/metrics.json) include desktop drag and reset, touch and reset, door variants, near and distant detail, UI controls, context loss and recovery, raw architecture and teardown. Restored RGB mean absolute error was zero. Renderer counters after disposal were zero textures and zero geometries. The [live run](evidence/live-run.txt) verified water caching and reduced motion. The three silent recordings each have 144 browser frames at 24 fps, six seconds at 1600 × 1000. No offline colour correction. The motion paths are sampled for discontinuities. Timing is [reported separately](PERFORMANCE.md). This is a standalone orbit preview with no production scroll sequence.

## Reproduction

From this directory in the Fedora user session with the existing repository dependencies, local Sculta CLI and NVIDIA offload. Use one heavy job at a time. The evidence set includes the actual MCP transcripts. Regenerating that inspection after changing the source requires fresh MCP evaluation and export. The isolated server must be off for the launcher test.

```sh
export __NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia OPENBLAS_NUM_THREADS=1
python3 test-launcher.py
python3 run-guarded.py model
sha256sum -c evidence/exports.sha256
python3 contacts.py
python3 run-guarded.py typecheck
python3 run-guarded.py build
python3 run-guarded.py preview
# In a second terminal in this directory with the same environment
for job in final verify clay live proof motion detail waves encode; do
  python3 run-guarded.py "$job" || break
done
python3 review.py
bash diagnose.sh
python3 run-guarded.py stop
python3 run-guarded.py status
```

Set COMPARE_RUNNING=1 for the proof pass only when the previous 4100 preview is verified and available. The explicit end state is recorded in [shutdown](evidence/shutdown.txt), [relaunch tests](evidence/launcher.txt) and [final processes](evidence/end-state.txt). Run the protected SHA-256 check from the repository root. The manifest covers all tracked files at the inspected commit except the five continuity records. No production route, registry, historical asset or reference photo was edited.
