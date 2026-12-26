# Standalone rendering cost

[Hardware results](evidence/audit.json) · [matched capture data](evidence/final/metrics.json) · [raw and packed controls](evidence/verify/metrics.json)

Chrome 158.0.8127.88 used hardware WebGL 2 on the RTX 5060 Laptop GPU. Desktop captures use 1600 × 1000 at DPR 1. Each new timing summarizes 18 GPU samples. These short samples describe draw work in an isolated preview. They exclude overall navigation, frame scheduling and the rest of the world.

| Full-detail view | Placed architectural triangles | Submitted triangles | Draws | Textures | Open GLB bytes | GPU median / p95 ms |
|---|---:|---:|---:|---:|---:|---:|
| 05.8F historical report | 201,364 | 1,349,883 | 339 | 18 | ~6,780,000 | 1.768 / 2.308 |
| 05.8F rerender, original hero | 201,364 | 1,349,883 | 339 | 18 | 6,782,404 | 1.577 / 2.417 |
| 05.8F.1 same hero | 553,858 | 2,058,975 | 538 | 21 | 13,570,168 | 2.279 / 2.786 |
| 05.8F.1 Maota camera | 553,858 | 1,144,902 | 260 | 21 | 13,570,168 | 1.755 / 1.974 |

The new building uses 139,238 unique triangles. Open galleries, additional storeys, guards, screens, curved turrets, roof profiles and projecting bays increase placed geometry by 175%. Submissions count repeated passes and surroundings. With the original framing, draws rose 59%, submitted triangles 53% and median GPU cost 45% against the fresh control. The smaller Maota submission reflects a different frustum and reflection visibility. Only the original hero rows measure the phase change.

## Where the cost went

| Second run at the same hero | Draws | Counted buffer bytes | GPU median / p95 ms |
|---|---:|---:|---:|
| Unbatched | 8,671 | 66,462,960 | 16.777 / 20.454 |
| Spatial batches and instances | 538 | 36,050,192 | 2.847 / 3.809 |

Grouping 4,435 placements into 269 batches, including 120 instanced groups, saved 93.8% of draws and 45.8% of counted buffer storage. Hero pixel mean absolute error was 0.000364 on an eight-bit scale. Coarser groups submit some additional triangles at frustum edges. Shared maps, region cells, separately batched leaves and rejection of a lake outside the camera frustum keep the main scene manageable. A visible lake can still require a planar reflection. The two timing runs show meaningful variance.

The buffer counter excludes JS memory, driver overhead, textures and framebuffers. The texture count includes render resources. The shelter atlas and sunlight use 2048 desktop and 1024 on narrow screens. Water has a single 640 × 480 reflection target. Full architectural detail is the review default. The optional distance policy reduced the distant hero to 514 draws and restored near detail on approach. DPR caps are 1.35 and 1 on narrow screens. The app renders on demand and frees resources on disposal.

The closed export occupies 13,557,352 bytes. Vite also emits the old control and the alternate pose for inspection. The 886.85 kB minified preview JS chunk (252.19 kB gzip) triggered a size warning. No production packaging decision was made. [Build](evidence/build.txt) · [capture guard](evidence/final-run.txt) · [verification guard](evidence/verify-run.txt). The final capture process peaked at 1,028.8 MiB, with 6,929 MiB minimum available RAM and 2,064 MiB peak system GPU usage. Mobile emulation used the same desktop GPU. Physical-phone and full-world performance remain unknown.
