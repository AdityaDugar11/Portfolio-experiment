# Chrome WebGL 2 measurements

[Frame data and queries](evidence/final/metrics.json) · [Raw architecture](evidence/verify/metrics.json) · [Browser driver](browser.mjs)

Chrome 158.0.8127.88 used the NVIDIA GeForce RTX 5060 Laptop GPU via ANGLE OpenGL ES 3.2. K, full detail, 1600 × 1000 desktop and 412 × 839 Pixel 7 emulation at DPR 1. Every arrow goes from 05.8F.3 to 05.8F.4. Each row is one fresh set of 45 render submissions with five warm-ups removed. Disjoint and unavailable queries are excluded. Each pictured row yielded 40 GPU timings. CPU measures synchronous renderer submission with performance.now, excluding GPU waits, DOM work, input and frame pacing. Timer resolution affects sub-millisecond differences. Movement rotates the eye around the same target on a 0.009 radian step, with the same wide shadow fit within each variant.

| Forced refresh | GPU median ms | GPU p95 ms | CPU median ms | CPU p95 ms | Draw calls | Submitted triangles |
|---|---:|---:|---:|---:|---:|---:|
| Amber hero | 3.006 → 2.776 | 3.739 → 4.086 | 3.4 → 2.8 | 3.8 → 4.2 | 583 → 587 | 2,165,086 → 2,206,134 |
| Panorama | 2.897 → 2.751 | 4.154 → 3.101 | 3.1 → 2.4 | 4.7 → 2.7 | 614 → 638 | 2,200,454 → 2,340,318 |
| Garden hero | 1.453 → 1.626 | 1.858 → 1.839 | 0.60 → 0.80 | 1.2 → 0.9 | 69 → 93 | 1,275,942 → 1,318,122 |
| Beds | 1.714 → 2.022 | 2.924 → 3.423 | 0.6 → 0.8 | 0.7 → 0.9 | 56 → 73 | 1,643,386 → 1,275,250 |
| Reflections | 1.669 → 1.711 | 2.951 → 2.750 | 0.50 → 0.75 | 0.6 → 0.8 | 64 → 88 | 1,662,058 → 1,343,394 |
| Phone overview | 0.932 → 1.300 | 1.328 → 1.771 | 0.7 → 1.1 | 1.0 → 1.3 | 73 → 97 | 1,144,198 → 1,284,062 |
| Phone detail | 1.166 → 1.275 | 1.592 → 1.730 | 0.6 → 0.9 | 0.8 → 1.4 | 56 → 78 | 1,649,338 → 1,302,210 |

| Camera and water state | GPU median / p95 ms, F.3 | GPU median / p95 ms, F.4 | CPU median / p95 ms, F.3 → F.4 |
|---|---:|---:|---:|
| Garden stationary, cached | 0.908 / 1.410 | 1.159 / 1.495 | 0.30 / 0.40 → 0.45 / 0.60 |
| Garden moving, refreshed | 1.248 / 1.668 | 1.644 / 1.957 | 0.60 / 0.70 → 1.00 / 1.50 |
| Amber stationary, cached | 1.999 / 2.474 | 2.048 / 2.280 | 1.40 / 1.50 → 1.90 / 2.10 |

Cached runs recorded zero new reflection passes, refreshed runs 45. Garden forced minus cached median was 0.545 → 0.467 ms. This is a difference between runs, not a timer around only the reflected pass. Draw and triangle counts are Three renderer counters for the captured view. The GPU query covers the renderer call including any reflection work.

The new raw architecture test took 5.307 / 8.754 ms GPU and 8.3 / 10.5 ms CPU, with 4,277 draws, 1,317,570 triangles, 30 textures and 89,150,564 geometry bytes. The corresponding batched garden values are in the table, with 30 textures and 49,197,796 bytes. Instancing plus merging reduce submissions and duplicated buffers. The slight triangle increase follows coarser culling. The raw-to-batched RGB mean absolute difference is 0.003643 on a 0–255 scale.

## Memory and startup

| Item | F.3 | F.4 |
|---|---:|---:|
| Open GLB bytes | 14,463,376 | 14,598,976 |
| Loaded GLB + WebP bytes | 20,524,668 | 20,660,268 |
| Geometry bytes including hidden tiers and instance attributes | 47,884,386 | 49,197,796 |
| Renderer texture count | 25 | 30 |
| Source maps, RGBA8 with mip estimate | 112 MiB | 112 MiB |
| Additional generated sampled maps | 0 | 11 MiB |
| Additional garden relief target, R8 + assumed 4-byte depth | 0 | 16.88 MiB desktop, 4.22 MiB phone |
| Desktop first submission / next frame ms | 3851.9 / 3855.8 | 2802.2 / 2805.3 |
| Phone first submission / next frame ms | 2446.9 / 2449.9 | 2802.6 / 2805.9 |

Unique geometry buffers are counted once. Estimates exclude common render targets, bank and ripple fields, driver padding, working copies and shader allocations. Startup begins at preview initialization, control first, one page per device and variant. Caches and shader warm-up prevent a cold-load speed claim.

The broader Amber p95, close bed p95 and phone costs increased. Tiled batches, additional fragment sampling and cutout overdraw buy broken silhouettes and more convincing contact, even where triangles decreased. The historic 2.717 / 5.334 ms hero run is separate. These short local runs cannot establish sustained performance, integrated world cost or physical phone performance.
