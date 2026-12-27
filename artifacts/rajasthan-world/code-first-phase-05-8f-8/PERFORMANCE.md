# Transfer, frame intervals and resource pressure

Chrome 158.0.8127.88 on Fedora Wayland, ANGLE WebGL2 on the RTX 5060 Laptop GPU. Foreground 1280 × 800, DPR 1. Guarded browser scope high/max 1,500/2,000 MiB. Local HTTP. One new browser context followed by two reloads with HTTP cache. The original map, Junagarh, Mehrangarh, Kumbhalgarh, Amber and map return run sequentially. Selection times include departure from the previous fort, loading, first native frame and final movement. These are three observations per destination. They do not estimate a population tail.

[Raw runs](evidence/benchmark.json) · [Statistics](evidence/summary.json) · [Memory estimates](evidence/footprint.txt) · [Stress](evidence/stress.txt) · [Throttled](evidence/throttled.json)

## Transfer and responsiveness

| Stage | F.7 → F.8 cold MB | Scene textures / geometry MiB | Cold / warm / repeat seconds | Target |
|---|---:|---:|---:|---|
| Map ready | 4.74 → 4.843 | 15.49 / 36.11 | 1.550 / 1.033 / 0.735 | ≤5 MB passed |
| Junagarh | 3.99 → 3.712 | 51.33 / 6.88 | 1.610 / 1.542 / 1.528 | ≤10 MB, ≤96 MiB and ≤2 s passed in this series |
| Mehrangarh | 7.63 → 7.277 | 67.00 / 25.78 | 2.482 / 2.803 / 2.835 | >2 s all three |
| Kumbhalgarh | 7.43 → 7.104 | 112.33 / 38.03 | 3.399 / 3.550 / 3.236 | >2.5 s all three |
| Amber | 3.26 → 3.116 | 85.50 / 46.92 | 3.310 / 3.221 / 3.033 | >2.5 s all three |
| Return | 0 → 0 | 15.49 / 36.11 | 1.545 / 1.549 / 1.551 | Observed |

Resource Timing transferSize deltas total **26,051,515 bytes** cold versus 27.05 MB in F.7. The map increased by about 0.10 MB. Its four proxy downloads use 1.417 MB. Both reloads report zero transferred resource bytes. These figures exclude the top document and are distinct from files on disk. The estimates use texture dimensions, mip levels and geometry buffers for the reported scene. Driver allocations, decoded JS assets, shadows, other resident map resources and render targets can add memory.

Cold selection reached the next paint opportunity in 2.3–6.6 ms. Across the three series it stayed below 7 ms. This measures two animation callbacks, without a display presentation timestamp. Cold approach controls were available at 946 / 1,430 / 1,430 / 1,613 ms. Native detail first appeared at 1,292 / 2,164 / 3,082 / 2,985 ms. Cache-disabled network emulation, 12 Mbps down, 2.4 Mbps up and 80 ms configured latency, gave map 4.989 s, Junagarh 3.461 s and Amber 8.735 s.

## Intervals in milliseconds

Each cell gives median / p95 / p99 / maximum requestAnimationFrame interval during navigation. Includes waits and long callbacks. The last column uses 180 repeated draws of the settled view with cached shadows.

| Fort | Cold | Warm | Repeat | Settled p95 / max |
|---|---|---|---|---|
| Junagarh | 4.2 / 5.6 / 13.7 / 124.3 | 4.2 / 6.2 / 16 / 124.7 | 4.2 / 6.1 / 16.6 / 100.8 | 4.3 / 4.5 |
| Mehrangarh | 4.2 / 4.4 / 17.7 / 50.6 | 4.2 / 4.4 / 18.7 / 38.7 | 4.2 / 4.4 / 14.4 / 42 | 4.3 / 16.7 |
| Kumbhalgarh | 4.2 / 4.5 / 39.6 / 103.4 | 4.2 / 4.6 / 42.5 / 103 | 4.2 / 5.4 / 38.6 / 99.8 | 4.3 / 4.3 |
| Amber | 4.2 / 18.2 / 96.2 / 400.7 | 4.2 / 22.9 / 134.8 / 323.3 | 4.2 / 19.2 / 107 / 325.5 | 4.3 / 4.3 |

Settled samples generally fit a 16.7 ms budget. **Navigation misses the 50 ms target and repeatedly exceeds 100 ms.** The F.7 cold maxima were 140 / 83 / 98 / 473 ms. Kumbhalgarh's cold maximum regressed slightly. The short repeated draws do not establish sustained presentation rate during exploration.

## Where the time goes

- Junagarh builds geometry synchronously after its approach glide. Construction took 122.5 / 123.4 / 99.7 ms. Cold upload calls summed to 84.5 ms, compilation including async wait took 102.6 ms, and the first draw took 28.9 ms. Deferral preserves the glide but leaves a visible stall.
- Mehrangarh and Kumbhalgarh use worker assembly. Cold worker durations were 1,876 and 2,297 ms, overlapping travel. Cumulative texture calls were 149.6 and 590.8 ms. Upload yields occur after costly calls. These durations cannot simply be added to the route time.
- Amber's cold relief worker took 802.6 ms. GLB parsing took 203.9 ms, geometry setup 145.8 ms, texture calls 429.5 ms and compilation 234.7 ms. The first mirror pass is measured separately at 398.1 / 292.3 / 248.1 ms. Following native draw took 33.9 / 45.3 / 45.1 ms. Moving initialization earlier still blocks rendering. Subsequent reflected draws increased median calls from 297 to 593 and measured median GPU time from 1.93 to 2.81 ms. A dry pass measured 1.67 ms. The native lake remains intact.

## Pressure and repeated switching

The [initial profile](evidence/first/profile/summary.txt) included a 25.68 s Kumbhalgarh reload and a 13.31 s frame gap. The [first stress route](evidence/first/profile/stress.txt) included a 17.44 s Junagarh revisit. Changes included a typed spatial index, a 16 MiB decoded shared-image cap, cancellation and serial native preparation, and separating mirror setup. Those changes did not eliminate long pauses.

The [final stress route](evidence/stress.json) completed all directed pairs. Late visits took 15.183 s at Kumbhalgarh and 9.492 s at Junagarh with respective worst gaps 5.093 and 7.286 s. After rapid reselection and resizing to 390 × 844, Kumbhalgarh took **31.38 s**. The 180 subsequent draws had a 4.5 ms p95. Charged scope peak was 1,570.8 MiB during stress versus 1,233.3 MiB in the benchmark. Minimum system RAM available in stress was 4,785 MiB and peak system NVIDIA usage was 3,050 MiB. The guard stayed active. Reclaim pressure is plausible, but causal attribution requires a memory trace. No proof of leak-free or stable long sessions.

Normal full return restored 25 geometries and 11 textures. The fixed-time interruption snapshot still had 26 and 11 with the final request unfinished. See [verification](VERIFICATION.md) for the separate completed-return test. Further reduction would require changes to synchronous native construction, first reflection preparation and worker memory. No quality reduction or higher memory ceiling is assumed acceptable.
