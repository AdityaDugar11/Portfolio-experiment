# Browser performance · 27 December 2026

Hardware Chrome WebGL2, RTX 5060 Laptop, 1280 × 800, DPR 1, loopback gzip. One cold visit and one warm reload, in order. MB are decimal. Resource Timing excludes document navigation. The first row measures map readiness. Fort usability means the native scene has rendered, the final camera move has finished and controls are available. A drawable approach or enabled controls during preparation alone do not count. F.6 uses its published settled times. These are individual runs, with changing compositor cadence, not statistical estimates of typical visits.

| Destination | F.6 → F.7 cold MB | F.6 → F.7 usable s | F.7 warm s | Texture / geometry MiB | Instances |
|---|---:|---:|---:|---:|---:|
| Map | 12.98 → 4.74 | 1.18 → 1.51 | 1.05 | 15.49 / 36.06 | 6416 |
| Junagarh | 28.17 → 3.99 | 3.85 → 2.63 | 2.23 | 51.33 / 6.88 | 2644 |
| Mehrangarh | 5.79 → 7.63 | 4.36 → 2.62 | 2.52 | 67.00 / 25.77 | 1249 |
| Kumbhalgarh | 8.56 → 7.43 | 5.27 → 3.00 | 2.90 | 112.33 / 37.84 | 20396 |
| Amber | 4.13 → 3.26 | 6.05 → 4.51 | 4.02 | 85.50 / 46.92 | 33299 |

The cold route fell from 59.63 to 27.05 MB. Warm resource transfers measured zero with local caching. Native rebuilding persists. Junagarh warm was previously 3.15 s. The map and Junagarh byte targets and Junagarh 96 MiB target passed. All four settled deadlines failed. Map readiness regressed despite the smaller download. Refining 237,159 extra vertices and recomputing normals costs CPU time. Full-size shared textures now arrive later, increasing Mehrangarh's increment.

## Response and preparation

Cold milliseconds since selection. Feedback is a two-frame opportunity to paint the active control, without display instrumentation. Destination motion follows departure on switches. Approach control is the enable event and may coincide with a main-thread stall. Detail is the first native draw marker during handoff.

| Fort | Feedback | Destination motion | Visible approach | Approach control | Prepared | Detail | Settled |
|---|---:|---:|---:|---:|---:|---:|---:|
| Junagarh | 4 | 4 | 864 | 1364 | 2032 | 2246 | 2631 |
| Mehrangarh | 22 | 670 | 1514 | 2000 | 2000 | 2238 | 2618 |
| Kumbhalgarh | 6 | 657 | 1473 | 1969 | 2426 | 2624 | 2996 |
| Amber | 7 | 632 | 1467 | 1946 | 3528 | 4136 | 4512 |

## Frame intervals in milliseconds

Each quartet is median / p95 / p99 / worst, from animation frame timestamps. Travel sampling covers fort selections including departure. The settled column uses a separate cached-shadow draw loop. It excludes forced shadow refresh and forced reflections.

| Fort | F.6 worst | Cold travel | Warm travel | Cold settled |
|---|---:|---|---|---|
| Junagarh | 285 | 16.5 / 17.5 / 57.1 / 140.3 | 4.2 / 5.2 / 13.7 / 142.2 | 18.05 / 20.8 / 21.5 / 21.8 |
| Mehrangarh | 500 | 17.4 / 21.9 / 35.6 / 83 | 4.2 / 5 / 15.4 / 54.3 | 18 / 19.8 / 21.1 / 21.1 |
| Kumbhalgarh | 1165 | 4.2 / 6.2 / 34.9 / 98 | 4.2 / 6.3 / 35.3 / 96.6 | 4.2 / 4.5 / 4.7 / 4.7 |
| Amber | 1200 | 4.2 / 5 / 70.1 / 473.4 | 4.2 / 5.9 / 59.7 / 288.6 | 4.2 / 4.3 / 4.6 / 4.6 |

Every worst case exceeds 50 ms. Junagarh and Amber repeatedly exceed 100 ms. Settled 60 fps is unproven across the route. The 390 × 844 desktop emulation sample yielded 4.2 / 5.1 / 5.7 / 6 ms over 180 settled frames. It cannot establish 30 fps on a phone. Under repeated switching the slowest Junagarh arrival took 10.64 s as the scope exceeded MemoryHigh. No direct GC trace establishes causation. With caching disabled at 12 Mbps down, 2.4 Mbps up and 80 ms latency, the map took 5.55 s, Junagarh 4.70 s and Amber 10.05 s. Other destinations were outside that network sample.

## Cost and trade-offs

[Initial measurements](../code-first-phase-05-8f-6/PERFORMANCE.md), [intermediate run](evidence/prepack.json), [final data](evidence/benchmark.json), [summary](evidence/summary.json), [stress](evidence/stress.txt), [mobile](evidence/mobile-frames.json), [network](evidence/throttled.json).

Lossless packed terrain, smaller map images and baked geometry keep native assets out of startup. Junagarh's [24 source records](evidence/textures.json) retain distinct albedo, normal and packed data at up to 768, 640 and 512 pixels respectively. Lower spatial resolution saves transfer and mip memory at the expense of fine grain. Estimated texture storage fell from 272 MiB. No runtime transcoder. Estimates concern the selected scene, omit custom uniforms, driver allocations and render targets, and exclude the retained regional scene when in detail.

Mehrangarh and Kumbhalgarh worker preparation took 1497 / 1755 ms, leaving 0.2 / 3.7 ms of measured local geometry work. Amber's terrain worker took 617 ms. Junagarh geometry took 138 ms and Amber still needed 188 ms parsing plus 175 ms geometry. Remaining decode waits were 1–4 ms after overlap. Upload elapsed times were 122 / 152 / 508 / 401 ms, compile waits 136 / 57 / 90 / 255 ms and attachment draws 52 / 77 / 56 / 463 ms. Stages overlap and include yields. Amber's first reflected scene is the largest remaining draw stall. Forced reflection roughly doubles settled draw calls from 297 to 593. Reusing approved detail preserves the source materials and lake. Offline native preparation and staged first draws remain candidates for owner review.
