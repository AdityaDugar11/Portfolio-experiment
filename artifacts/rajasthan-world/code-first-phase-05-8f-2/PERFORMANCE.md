# Standalone performance

[Per-view timings and counts](evidence/audit.json) · [full GPU samples](evidence/final/metrics.json) · [verification runs](evidence/verify/metrics.json) · [guarded build](evidence/build.txt)

Chrome 158.0.8127.88, ANGLE, NVIDIA RTX 5060 Laptop, WebGL 2, 1600 × 1000, DPR 1. Each measurement takes 21 GPU timer queries and drops three warmups. A full refresh explicitly invalidates the reflection for each measured frame, modelling a moving camera without changing the reference composition. The cached run retains the same projection. Timings are in milliseconds, with 18 samples per row. Short-run tails are particularly sensitive to background work.

| Matched hero | Placed triangles | Submitted | Draw calls | Textures | Open GLB MB | Median / p95 |
|---|---:|---:|---:|---:|---:|---:|
| 05.8F.1 historical | 553,858 | 2,058,975 | 538 | 21 | 13.57 | 2.279 / 2.786 |
| 05.8F.1 remeasured | 553,858 | 2,058,975 | 538 | 21 | 13.57 | 2.501 / 2.804 |
| 05.8F.2 refresh | 530,966 | 2,013,214 | 554 | 22 | 13.82 | 3.140 / 7.249 |

The old and new hero use identical optics, lighting, detail and viewport. Fewer merlons survive around the guard crowns and ridge drums. The longer wall runs use more unique surface triangles, but placed triangles dropped 4.1%. The number of draws rose by 16. The new 13,821,360-byte model is 1.85% larger. It retains 282 batches, including 101 instanced groups. The separate raw test submitted 8,062 draws and counted 63,715,920 buffer bytes versus 554 and 37,219,632 with batching. This excludes the driver, textures, JS and render targets.

## Cost of water

| Same desktop viewport | Hero median / p95 | Low oblique median / p95 | Panorama median / p95 |
|---|---:|---:|---:|
| 05.8F.1 existing | 2.501 / 2.804 | 3.063 / 3.791 | 2.877 / 3.269 |
| New desktop refresh | 3.140 / 7.249 | 3.828 / 4.161 | 3.578 / 9.781 |
| New mobile target refresh | 2.604 / 3.731 | 2.852 / 4.167 | 3.230 / 6.837 |
| New scene with water hidden | 1.902 / 2.275 | 1.852 / 3.778 | 1.709 / 5.797 |

The median difference against water hidden is 1.238 ms on the hero and 1.976 ms at the low camera. These differences include the extra scene submission and sampling the waves, and are not isolated shader instruction timings. The low view using the cached reflection measured 1.694 / 2.020 ms. That median falls slightly below the hidden run, illustrating measurement noise. A live stationary ripple frame used 283 calls versus 564 with a refreshed reflection. The elevated Maota preset culls the water and measured 1.939 / 2.467 ms versus 1.889 / 2.214 previously. Full-refresh tail latency remains a risk.

The camera-matched mobile row changes reflection resolution only. Separately, [Pixel 7 emulation](evidence/verify/mobile-low.png) at 412 × 839 with the smaller target and 1024 shadows submitted 365 draws and measured 2.350 / 2.727 ms. The computer still uses the laptop GPU. No conclusion about physical phones or regional integration follows.

## Memory and limits

The existing single RGBA16F target costs approximately 2.34 MiB for colour at 640 × 480, or 0.59 MiB at 320 × 240. Assuming four bytes of depth storage per pixel adds 1.17 or 0.29 MiB respectively. No extra planar target or scene-depth pass was added. The RG8 slope texture including mips is about 0.167 MiB. A 512 × 1024 RGBA8 mask with mips is about 2.67 MiB, replacing about 1.33 MiB. The estimated incremental sampled texture footprint is 1.50 MiB. Water hidden retains the resources for switching. The 2048/1024 sunlight and shelter maps remain.

The guard ran model, type check, build and browser workloads sequentially, with a separate loopback preview during captures. The final capture process peaked at 842.5 MiB with 5,705 MiB minimum available RAM. The JS chunk is 898.89 kB minified and 257.35 kB gzip. Vite emitted its size warning. No runtime package or build was published.
