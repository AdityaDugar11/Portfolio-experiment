# Local measurements

Fedora, owner-specified ASUS ROG Strix G16, Core Ultra 9 275HX, 16 GB RAM, RTX 5060 Laptop 8 GB. Chrome 158.0.8127.88 reported hardware ANGLE NVIDIA OpenGL ES 3.2. Desktop 1280×800, DPR 1, native shadow profile and 640×480 Amber reflection. Loopback gzip, no throttling. [Raw run](evidence/benchmark.json) · [percentiles](evidence/summary.json) · [initial run](evidence/before-streaming.json) · [stress](evidence/stress.json).

## Loading

First navigation in a fresh browser context and second navigation in the same context. Bytes are sums of Resource Timing transferSize, including the browser's header estimate and cache zeros, excluding the HTML navigation and any unreported worker-internal requests. This is measured browser transfer, not packet accounting. Later rows are incremental on a single ordered route. Shared resources make them unsuitable for estimating a standalone cold fort.

| Site | Cold / warm MB | Cold feedback bound ms | Approach parsed / visible ms | Cold detail visible / usable ms | Warm usable ms |
|---|---:|---:|---:|---:|---:|
| Map | 12.98 / 10.50 | — | — | 1182 / 1182 | 578 |
| Junagarh | 28.17 / 26.70 | 6.4 | 156 / 1372 | 3227 / 3849 | 3148 |
| Mehrangarh | 5.79 / 5.79 | 4.8 | 1145 / 2370 | 3734 / 4356 | 4330 |
| Kumbhalgarh | 8.56 / 7.54 | 1.5 | 1302 / 2371 | 4649 / 5271 | 4819 |
| Amber | 4.13 / 4.01 | 2.5 | 1167 / 2368 | 5413 / 6045 | 5656 |

Feedback uses two animation-frame callbacks from handler entry, a paint opportunity without display confirmation. The four regional models are present at map readiness. Detail visibility is timed after the handoff dissolve. Final usability means enabled orbit controls. The second pass still transferred 54.53 MB versus 59.63 MB initially. The map and Junagarh miss the respective 10 and 15 MB upper goals.

| Cold phase ms | Worker | Geometry interval | Longest image decode | Upload CPU sum | Compile submit / resolved | First detail draw |
|---|---:|---:|---:|---:|---:|---:|
| Junagarh | — | 283 | 391 | 1140 | 25 / 147 | 53 |
| Mehrangarh | 1600 | 495 | 46 | 201 | 11 / 52 | 51 |
| Kumbhalgarh | 986 | 1161 | 409 | 738 | 13 / 94 | 55 |
| Amber | — | 191 | 158 | 473 | 44 / 276 | 507 |

Intervals overlap. Geometry includes synchronous setup, some material and district work, and excludes Amber environment construction. Amber GLB parse took 217 ms. The first draw includes attachment and shadow work. Resource entries expose fetch start, response start/end, encoded and decoded sizes. Texture decode promises can overlap. Upload measures initTexture submission and stalls, excluding GPU completion. Material construction is included in builder totals and lacks an independent timer. Source generation, local attachment and GPU completion are not fully isolated.

## Rendering

180 recorded frames per mode following eight warmups. Frame intervals are animation-frame timestamps, GPU milliseconds are non-disjoint WebGL timer queries. No FPS is inferred from GPU time. The cached trial forces rendering at a stationary camera. Navigation samples include loading stalls after the outbound leg.

| Scene | Cached frame median / p95 / p99 ms | Median CPU / GPU ms | Calls / triangles | Forced shadow GPU delta ms | Travel p95 / p99 / worst ms |
|---|---|---|---|---:|---|
| Map | 4.2 / 4.3 / 4.4 | 0.1 / 1.356 | 36 / 741306 | 0.181 | — |
| Junagarh | 4.2 / 4.3 / 4.3 | 0.2 / 0.844 | 31 / 369935 | 0.103 | 15.3 / 95.6 / 284.6 |
| Mehrangarh | 4.2 / 4.3 / 4.3 | 0.2 / 1.662 | 36 / 766068 | 0.336 | 4.5 / 18.8 / 499.8 |
| Kumbhalgarh | 4.2 / 4.2 / 4.3 | 0.2 / 2.039 | 86 / 1568144 | 0.080 | 4.8 / 52.2 / 1164.9 |
| Amber | 4.2 / 4.3 / 4.6 | 1.3 / 1.648 | 297 / 1233232 | 0.287 | 7.5 / 44.0 / 1199.6 |

Forced reflection raised Amber to 593 calls, 2,453,854 triangles and 5.087 ms median GPU, a 3.439 ms difference from cached. Its frame p95/p99 were 12.8/20.9 ms. Water hidden measured 1.748 ms GPU. The cached-water difference is within variability and cannot isolate shader-only cost. Shadow and reflection differences compare whole-frame medians, not independent GPU pass queries. Nested calls are in the raw rows. No steady post-processing chain. Temporary travel compositing cost is included in frame intervals.

[390×844 motion profile](evidence/mobile-frames.json) measured Kumbhalgarh 4.2/4.3/4.3 ms on desktop hardware. This is a viewport test. Neither physical mobile nor sustained 30/60 FPS through loading is proven.

## Memory estimates and deployment

Unique attribute buffers and estimated texture MiB for detail are respectively 6.8/272, 25.8/69.3, 38.2/112.3 and 46.9/85.5. Excludes browser copies, some uniforms, shader programs and render targets. Regional geometry is 19.3 MiB. Its reported zero texture bytes is an inventory limitation with bitmap-backed textures. Renderer counters show 11 textures. Both measured returns recovered 24 geometries and 11 textures. Stress recorded 86 then 87 Amber programs and 20 on return. More cycles and heap tracking are needed to rule out gradual growth.

[Separate Page 01 sample](evidence/page01.json) recorded first contentful paint at 176 ms and 4.14 MB over three seconds. The F.5 static build returned 404 for the portrait. This sample is incomplete and is not a production diagnosis.

The [85-file inventory](evidence/assets.txt) totals 95,631,323 bytes before transfer compression, including eight external LOD payloads. Stale ignored build chunks, private evidence and the source checkout are excluded. [Vercel limits](https://vercel.com/docs/limits) specify a 100 MB Hobby CLI source upload limit. [Hobby plan](https://vercel.com/docs/plans/hobby) lists 100 GB Fast Data Transfer. [Terms](https://vercel.com/legal/terms) restrict Hobby to personal or non-commercial use. Account usage, Git path and eligibility are unverified. This is a local size measurement, not a deployment or a ten-fort forecast. No paid service was used.
