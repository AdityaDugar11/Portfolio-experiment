# Verification and review guide

## Reproduction

Run from this phase directory using the existing checkout and installed binaries. Execute the guarded model, type check and build sequentially. Start the preview in a separate terminal for the browser stages, then stop it. The guard applies a timeout to each finite stage. The hardware run used the logged-in Fedora Wayland session.

```sh
python3 run-guarded.py model
python3 run-guarded.py typecheck
python3 run-guarded.py build
python3 run-guarded.py preview
```

```sh
export XDG_RUNTIME_DIR=/run/user/$(id -u) WAYLAND_DISPLAY=wayland-0
export __NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia
for pass in clay final verify motion
do
  timeout --kill-after=7 190 python3 run-guarded.py "$pass" || exit 1
done
python3 run-guarded.py stop
bash present.sh
```

[Presentation script](present.sh) encodes the orbit and runs [review checks](review.py). The private contact sheet requires the owner image in its original local location. The preview and public model have no such dependency. Regeneration writes evidence in this directory. Preserve review snapshots separately before repeating if needed.

## Recorded results

- **Authoring.** The [native MCP session](evidence/mcp.json) covered selected high-risk connections, inspection, lint and GLB export. Guarded native CLI evaluation covered both whole assemblies. [Four repeat hashes](evidence/reproduction.txt) match. [Structural checks](STRUCTURAL_VALIDATION.md) include the 60 unresolved lint findings, probe dimensions, door endpoints and route sampling limitations.
- **Code.** [Scoped TypeScript](evidence/typecheck.txt) and [production-mode isolated build](evidence/build.txt) passed. One chunk size warning remains. The standalone harness alone was built.
- **Browser.** [Obscura](evidence/obscura.txt) could not create the local WebGL context. Required hardware Chrome testing used ANGLE on NVIDIA. [Browser checks](evidence/verify/metrics.json) cover orbit, reset, touch, context restoration, near and far detail, raw rendering and teardown. The restored hero differed by 0.0 mean RGB levels. Disposal returned zero tracked geometries and textures. The Pixel 7 profile used 412 × 839 with reduced motion. No real phone was tested. This standalone orbit viewer has no chapter scroll timeline.
- **Visual controls.** [Audit](evidence/audit.json) records 43 matched finished pairs across 129 frames, 18 neutral geometry pairs across 36 frames, and measurements from 38 verification frames. Matched pairs share camera, target, FOV, aspect, viewport, sun, hemisphere, exposure, tone mapping, profile, fog, detail, channel and surface setting. The old hero exactly matches its archived render. All finished and clay frames passed dimension, nonblank and hardware renderer checks. Earlier clay passes are retained as working evidence. See [materials](PBR_MATERIAL_VALIDATION.md) for post-import tests.
- **Recording.** [Eight-second orbit](evidence/orbit.mp4) uses 192 successive browser-rendered viewpoints. [Stream inspection](evidence/recording.json) confirms silent H.264 at 1600 × 1000 and 24 fps. This sampled orbit demonstrates coverage, without measuring real-time playback speed.
- **Protection.** [Repository state](evidence/repository.txt) and [changed files](evidence/changed-files.txt) use the starting commit as the base, including two interim local commits and untracked versionable outputs. [Ignored output paths](evidence/local-outputs.txt) are recorded separately. [SHA-256 manifest](evidence/protected.sha256) covers initially tracked files outside continuity plus the installed Sculta binaries and private source. From repository root, run `sha256sum --check --quiet artifacts/rajasthan-world/code-first-phase-05-8f-1/evidence/protected.sha256`. [All 2,986 matched](evidence/protected-check.txt). [Git and scope validation](evidence/git-validation.txt) · [preview 200, private sheet 403 and listener cleanup](evidence/preview-check.txt).

## Full-resolution frames

| Inspection | Browser captures |
|---|---|
| Lake-facing and old hero | [Maota](evidence/final/maota-proof.png) · [05.8F hero](evidence/final/hero-before.png) · [05.8F.1 hero](evidence/final/hero-proof.png) · [lake](evidence/final/lake-proof.png) |
| Overview and orientation | [Elevated](evidence/final/aerial-proof.png) · [plan](evidence/final/plan-proof.png) · [rear](evidence/final/rear-proof.png) · [north](evidence/final/north-proof.png) · [south](evidence/final/south-proof.png) · [west](evidence/final/west-proof.png) |
| Gates | [Suraj approach](evidence/final/suraj-proof.png) · [pedestrian](evidence/final/suraj-eye-proof.png) · [Chand approach](evidence/final/chand-proof.png) · [Ganesh](evidence/final/ganesh-proof.png) · [neutral](evidence/final/ganesh-neutral.png) |
| Marked crossing | [Before](evidence/final/marked-before.png) · [after](evidence/final/marked-proof.png) · [bend](evidence/final/bend-proof.png) · [junction](evidence/final/junction-proof.png) · [plan](evidence/final/marked-top-proof.png) |
| Timber and passage | [Suraj closed](evidence/final/suraj-door-closed.png) · [open](evidence/final/suraj-door-open.png) · [Chand closed](evidence/final/chand-door-closed.png) · [open](evidence/final/chand-door-open.png) |
| Fabric | [Jharokha](evidence/final/jharokha-proof.png) · [chhatri](evidence/final/chhatri-proof.png) · [defensive join](evidence/final/defence-proof.png) · [pedestrian finish](evidence/final/detail-proof.png) · [paintwork](evidence/final/painting-proof.png) |
| Clay and portrait | [Old clay](evidence/clay/maota-before.png) · [new clay](evidence/clay/maota-proof.png) · [portrait ridge](evidence/verify/mobile-maota.png) · [Ganesh](evidence/verify/mobile-ganesh.png) · [historical lens](evidence/verify/mobile.png) |

[All finished views](evidence/final/) · [all clay views](evidence/clay/) · [verification captures](evidence/verify/). The private local comparison is in `private-review/comparison.jpg`. It pairs the old and new lake views with the documented photographs and artistic target. Only the two model views are camera-matched.
