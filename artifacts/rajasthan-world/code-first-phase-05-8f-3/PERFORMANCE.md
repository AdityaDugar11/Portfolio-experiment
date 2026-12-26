# Matched rendering cost

[Hardware measurements](evidence/final/metrics.json) · [Capture log](evidence/final-run.txt) · [Guarded verification](evidence/verify-run.txt)

Chrome 158.0.8127.88 reported WebGL 2 via ANGLE, NVIDIA GeForce RTX 5060 Laptop GPU, OpenGL ES 3.2. Desktop was 1600 × 1000, DPR 1. The phone viewport was 412 × 839, DPR 1, emulated on the same GPU. Both builds used the K profile, combined PBR, full detail, identical view parameters and the same adaptive reflection tiers. Timers issue 21 queries, skip the first three and discard unavailable or disjoint results. Values below are GPU milliseconds for a forced reflection refresh. These short samples include variability and do not measure full input latency.

| View | Median F.2 → F.3 | p95 F.2 → F.3 | Calls F.2 → F.3 | Submitted triangles F.2 → F.3 |
|---|---:|---:|---:|---:|
| Original hero | 3.005 → 2.717 | 3.945 → 5.334 | 554 → 583 | 2,013,214 → 2,165,086 |
| Panorama | 2.562 → 3.182 | 3.707 → 4.191 | 570 → 614 | 2,015,446 → 2,200,454 |
| Garden | 1.188 → 1.647 | 1.851 → 2.171 | 25 → 69 | 959,822 → 1,275,942 |
| Beds | 1.606 → 1.770 | 3.319 → 2.164 | 18 → 56 | 956,154 → 1,643,386 |
| Reflection | 0.975 → 1.880 | 1.298 → 2.461 | 18 → 64 | 956,154 → 1,662,058 |
| Emulated phone | 0.579 → 0.848 | 1.547 → 1.132 | 29 → 73 | 959,190 → 1,144,198 |

The [historical hero](../code-first-phase-05-8f-2/PERFORMANCE.md) reported 3.140 median and 7.249 p95. The fresh baseline matches its 530,966 placed architectural triangles, 2,013,214 submitted triangles, 554 calls, 22 resident textures and 13.82 MB open GLB. The reproduced hero has zero mean RGB error against the archived PNG.

The new architecture places 588,926 triangles (+57,960). Its open GLB is 14,463,376 bytes (+642,016). The hero adds 151,872 submissions (+7.5%), 29 calls and three resident textures (25 total). The newly active soil and scan channels use existing files. Architectural attribute and instance buffers increase from 37,219,632 to 37,832,912 bytes. This counter excludes environmental meshes, runtime foliage, render targets and driver allocations. Total submitted triangles include runtime planting and reflection work.

The extra work buys patterned borders, open railings and greenery visible from both banks. Shrub prototypes switch at 90 and 195 m, reducing distant geometry. The 3,258 planted clusters and nine trees share meshes. Garden batching reduces 4,045 raw calls to 69 at the inspection camera. The hero median change is too small to claim a speedup. Its tail rose by 1.389 ms and the close reflection view costs an additional 0.905 ms at median. With cached reflection the hero median was 1.799 → 1.777 ms and p95 was 2.988 → 3.131 ms. No physical handset or regional scene was benchmarked.
