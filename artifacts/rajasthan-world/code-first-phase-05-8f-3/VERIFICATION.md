# Verification · 26 December 2026

[Repository revisions](evidence/repository.txt) · [Protected hashes](evidence/protected.sha256) · [Check](evidence/protected-check.txt) · [Git validation](evidence/git-validation.txt) · [Changed files](evidence/changed-files.txt)

## Reproduce

Run from this directory, using the project's installed dependencies and siblings. The guard requires the Fedora user session, NVIDIA diagnostics and systemd memory controls. Start the guarded preview in another terminal for the browser passes. The script refuses a software renderer for evidence.

```sh
python3 run-guarded.py model
sha256sum -c evidence/exports.sha256
python3 run-guarded.py typecheck
python3 run-guarded.py build
python3 run-guarded.py preview
```

```sh
export XDG_RUNTIME_DIR=/run/user/$(id -u) WAYLAND_DISPLAY=wayland-0
export __NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia
export OPENBLAS_NUM_THREADS=1 MAGICK_THREAD_LIMIT=2 MAGICK_MEMORY_LIMIT=256MiB
for pass in final verify clay live motion
do
  python3 run-guarded.py "$pass" || exit 1
done
bash present.sh
python3 review.py
python3 contacts.py
```

The server can be stopped with `python3 run-guarded.py stop`. Verify protected hashes from the repository root with `sha256sum --quiet -c artifacts/rajasthan-world/code-first-phase-05-8f-3/evidence/protected.sha256`.

## Technical results

- Native MCP checkpoint, strict scene evaluation, plinth and arch inspection, lint, GLB export and rollback ran on [the garden](evidence/mcp.json) and [structure](evidence/structure-mcp.json). The [two binary comparisons](evidence/mcp-check.txt) and [repeat guarded exports](evidence/repeat.txt) passed. [Topology and bearing](FOUNDATION_VALIDATION.md) records the open findings. The separate contact script recreates rail selections and analyzes captured MCP logs. To renew them, evaluate each generated run0–run3 source in a separate checkpoint, inspect with lint enabled, save the native text as the corresponding JSON lint field and roll back.
- Scoped [TypeScript](evidence/typecheck-run.txt) and [guarded Vite](evidence/build-run.txt) passed. Vite warns about the minified JS chunk over 500 kB. No extra package or remote service is required. The viewer imports historical modules read-only. The private working path returned HTTP 403 on the local server.
- [60 hardware captures](evidence/audit.json) cover 16 matched finished pairs, two neutral clay pairs, 18 verification and six live frames. The comparison asserts identical camera, target, viewport, stage, bank, FOV, lighting, exposure, water and detail settings between versions. The diagnostic cut and underwater cameras hide the reflective surface. See the [exact camera data](evidence/final/metrics.json). No shader compilation errors or magenta nonfinite markers appeared. Both door variants loaded. All mapped slots passed positive UV area and <1% projected area error on the tested nondegenerate faces. Instanced prototypes use a representative transform. Maps use sRGB for colour and linear data for normals and ARM.
- [Interaction checks](evidence/verify/metrics.json) exercised drag, preset reset, detail switching, phone touch via CDP and reset, forced context loss and recovery, and disposal. Post-restore mean RGB difference was zero. Raw versus batched garden mean difference was 0.058 on the 8-bit scale. Disposal reported zero renderer geometries and textures. [Live motion](evidence/live/metrics.json) passed reflection caching and reduced-motion comparisons. [Silent H.264](evidence/orbit-stream.json) has 144 frames over six seconds. It was sampled at a scripted 24 fps. The phone was emulated. This standalone orbit viewer contains no production scroll sequence.
- All 3,539 tracked files outside the five continuity records matched their starting SHA-256 values. The 05.8F.2 [unresolved ridge cap and interpreted overlaps](../code-first-phase-05-8f-2/STRUCTURAL_LINT_RESOLUTION.md), estimated approach geometry, bare slopes and wet natural bank remain outside scope. No new certification or approval is implied.
