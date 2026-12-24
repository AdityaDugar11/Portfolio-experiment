# Verification

## Guarded execution

- Scoped TypeScript passed. [Log](evidence/typecheck.txt).
- Scoped Vite production build passed in 2.16 s, with the expected large-chunk warning. [Log](evidence/build.txt).
- Direct committed 05.8D baseline, lighting isolation, refinement, water, boundary and final browser verification passed under the existing resource guard. Final run peak scope RAM 664.1 MiB, minimum available system RAM 6409 MiB, peak reported system NVIDIA VRAM 2195 MiB. [Final log](evidence/verify-run.txt).
- Obscura could load the local page, but its runtime failed WebGL context creation. Actual rendering verified with Chrome 158.0.8127.88, WebGL2 / NVIDIA RTX 5060 Laptop GPU. [Obscura log](evidence/obscura.txt).
- Desktop orbit and reset, preset and material controls, fog, full detail, context loss/restoration and resource disposal passed. Disposal reported zero remaining geometries and textures. Touch orbit and reset passed under mobile emulation; physical mobile hardware was unavailable.
- Full-resolution desktop captures are 1600 × 1000. The committed hero and final baseline control have RGB mean absolute error 0.0 on the 0–255 scale despite corrected scale grouping. Earlier A masonry and Suraj controls were also pixel-identical.
- Raw/optimized calibrated image mean absolute error: hero 0.000512, masonry 0.000019, Suraj 0.000070. Current/full detail hero difference 0.027913. This is small at the distant hero camera.
- All projected UV arrays were finite. Matched material channel tests show measurable effects with the camera held constant.

## Hardware measurements

All GPU distributions are 18 warm timer-query samples (milliseconds); first valid draw is from page initialization, shared among captures in the same session. Counts include shadow/reflection rendering. Separate captures experience ordinary timing variation, especially upper-tail samples.

| Setting | Calls | Triangles | Textures | First draw ms | GPU median / p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Committed hero | 307 | 1,238,371 | 17 | 2065 | 1.278 / 1.812 |
| New A control | 313 | 1,238,371 | 17 | 2232 | 1.318 / 2.385 |
| Calibrated same LOD | 313 | 1,238,371 | 17 | 2232 | 1.198 / 1.632 |
| Current detail | 313 | 1,238,371 | 17 | 2232 | 1.156 / 5.481 |
| Full detail | 343 | 1,275,055 | 17 | 2232 | 1.185 / 1.740 |
| Recommended full + Fresnel | 343 | 1,275,055 | 17 | 2232 | 1.204 / 1.762 |
| Raw full | 2593 | 1,270,463 | 17 | 1864 | 3.731 / 5.112 |
| Emulated mobile | 339 | 1,260,003 | 17 | 1701 | 1.000 / 1.791 |

Full detail adds 30 calls and 36,684 rendered triangles, with no demonstrated material performance regression in these samples. The current detail p95 outlier prevents claiming a stable performance gain from either policy. Raw rendering submits considerably more draw calls and has a higher observed GPU median.

The 15 existing image textures occupy an estimated 72 MiB decoded RGBA8 including a complete mip chain at their actual individual resolutions. The previous 128 MiB estimate assumed equal resolutions for each map triplet. There are 17 resident renderer textures including render targets. This estimate excludes framebuffer/driver overhead.

[Original metrics](evidence/baseline/metrics.json) · [Final metrics and control checks](evidence/verify/metrics.json) · [Texture audit](evidence/texture-audit.json) · [Image comparisons](evidence/image-measurements-final.json).

## Protected scope

See [protected-file verification](evidence/protected-files.json) for the direct hash comparison. Only this new study and five continuity documents were edited. No original asset, production scene, accepted fort or installed Sculta binary was modified. No commit, deployment or regional integration was performed.

## Visual acceptance

The fixture and close surfaces are readable. The calibrated exterior still looks schematic against the owner reference. Approval of the material foundation and future architectural work remains pending. The hardware tests substantiate the review tool and measured behavior; they cannot establish artistic approval.
