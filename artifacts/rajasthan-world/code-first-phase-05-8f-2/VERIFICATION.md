# Verification and visual index

The [machine audit](evidence/audit.json) and [review script](review.py) cover 73 finished frames including 28 matched pairs, 14 clay frames including seven pairs, 40 verification frames and six live captures. All finished pairs match camera, target, viewport and complete render state including FOV, LOD and lighting. The 05.8F.1 re-render had zero mean absolute RGB difference from the archived hero. The new raw and batched hero differed by 0.000381 eight-bit levels. No console shader errors were recorded in successful runs.

## Reproduction

Use the phase directory. Rebuilding relies on the existing sibling phases and installed binaries. Run the following sequentially. Keep the guarded preview running in a separate terminal during the browser pass.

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
for pass in clay final verify live motion waves
do
  timeout --kill-after=7 194 python3 run-guarded.py "$pass" || exit 1
done
python3 run-guarded.py stop
python3 lint.py
bash present.sh
```

The native MCP step used a checkpoint, strict evaluation of [junctions](assets/junctions.sculta), inspection of the bend, lint, scene export and rollback. The full assemblies use the same native CLI. [MCP transcript](evidence/mcp.json) · [native log](evidence/model-run.txt) · [reproducibility](evidence/repeat.txt) · [TypeScript](evidence/typecheck.txt) · [build](evidence/build.txt). The model is tested as a standalone preview. The build was successful with one chunk-size warning.

## Browser and geometry checks

[Obscura could not create WebGL](evidence/obscura.txt). The required hardware fallback ran Chrome 158.0.8127.88 on the RTX 5060 using WebGL 2. [Verification metrics](evidence/verify/metrics.json) include orbit and reset, reduced-motion touch emulation, raw geometry, LOD, context restoration and disposal. The restored frame matched exactly. The final viewer reacquires WebGL extensions after restoration. Resource disposal returned zero tracked textures and geometries. No chapter scrolling or production page was exercised.

[Native assembly and seating](WALL_CONTINUITY.md) · [all warnings](STRUCTURAL_LINT_RESOLUTION.md) · [surface validation](MATERIAL_CONTINUITY.md) · [water results](SHORELINE_VALIDATION.md). A clay-only uniform initialization error, an early through-paving intersection and a curb obstruction found during testing were corrected before final captures. No claim of full structural certification.

[Live checks](evidence/live/metrics.json) found visible changes at a fixed camera without another reflection pass. The live mean RGB change was 1.696 levels. At fixed review times two seconds apart it was 1.837. Reduced-motion and stationary junction repeats both yielded zero. The shader flags nonfinite final colour in magenta. The audit found no marker pixels in the screenshots or motion frames. Every consecutive 240 × 150 downsampled water frame changed, with mean differences between 0.907 and 1.127. The selected frames show coherent reflections without sudden large jumps. These tests cannot guarantee every angle, internal intermediate or GPU driver.

## Full-resolution visual evidence

| Structural view | Frames |
|---|---|
| Hero and Maota elevation | [Hero before](evidence/final/hero-before.png) · [hero after](evidence/final/hero-proof.png) · [Maota before](evidence/final/maota-before.png) · [Maota after](evidence/final/maota-proof.png) |
| Defensive plan and ridge | [Plan](evidence/final/perimeter-proof.png) · [spur](evidence/final/ridgewall-proof.png) · [rear](evidence/final/rear-proof.png) · [returns](evidence/final/returns-proof.png) |
| Bastion and retaining arm | [Turn](evidence/final/towerjoin-proof.png) · [uphill cheek](evidence/final/upstream-proof.png) · [landing](evidence/final/landingwall-proof.png) |
| Lower gateway | [Ascent](evidence/final/ramp-drone-proof.png) · [on foot](evidence/final/ramp-eye-proof.png) · [marked](evidence/final/marked-proof.png) · [detail](evidence/final/bend-proof.png) |
| Foundation and section | [Palace connection](evidence/final/abutment-proof.png) · [section](evidence/final/through-proof.png) · [clay before](evidence/clay/towerjoin-before.png) · [clay after](evidence/clay/towerjoin-proof.png) |
| Doors | [Suraj closed](evidence/final/suraj-door-closed.png) · [open](evidence/final/suraj-eye-proof.png) · [Chand closed](evidence/final/chand-door-closed.png) · [approach](evidence/final/chand-proof.png) |

| Water view | Frames |
|---|---|
| Wide and low | [Panorama before](evidence/final/panorama-before.png) · [after](evidence/final/panorama-proof.png) · [low before](evidence/final/low-before.png) · [after](evidence/final/low-proof.png) |
| Depth, surface and island | [Overhead](evidence/final/overhead-proof.png) · [surface](evidence/final/waterline-proof.png) · [bank](evidence/final/margin-proof.png) · [garden](evidence/final/kesar-proof.png) |
| Reflection and lighting | [Grazing](evidence/final/grazing-proof.png) · [neutral before](evidence/final/low-neutral-before.png) · [neutral after](evidence/final/low-neutral-proof.png) · [diagnostic](evidence/diagnostics.jpg) |
| Emulated phone | [Portrait](evidence/verify/mobile-panorama.png) · [water](evidence/verify/mobile-low.png) · [quay](evidence/verify/mobile-kesar.png) |
| Silent recordings | [Orbit](evidence/orbit.mp4) · [water motion](evidence/water-motion.mp4) · [orbit stream](evidence/orbit-stream.json) · [water stream](evidence/water-motion-stream.json) |

Both clips contain 144 browser frames at 1600 × 1000, encoded at 24 fps for six seconds. They demonstrate motion and camera coverage. They are not frame-rate benchmarks. [All stills](evidence/final/) · [clay](evidence/clay/) · [live](evidence/live/) · [emulation and recovery](evidence/verify/).

## Protected scope

[Starting and final Git state](evidence/repository.txt) · [versionable inventory](evidence/changed-files.txt) · [ignored local outputs](evidence/local-outputs.txt) · [protected manifest](evidence/protected.sha256) · [audit](evidence/protected-check.txt) · [Git checks](evidence/git-validation.txt) · [server check](evidence/preview-check.txt). The manifest covers originally tracked paths outside continuity plus the existing native binaries and both external owner screenshots. Verify from the repository root using `sha256sum --check --quiet artifacts/rajasthan-world/code-first-phase-05-8f-2/evidence/protected.sha256`. The last two entries refer to temporary owner files that may disappear after this session.
