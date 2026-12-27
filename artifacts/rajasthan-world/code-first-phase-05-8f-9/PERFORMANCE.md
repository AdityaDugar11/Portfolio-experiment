# What improved and what still misses

**Final cold overview passed the 5 MB limit.** The [separate cold transfer run](evidence/final/transfer.json) measured 4,807,981 resource bytes and 952 document bytes, or 4,808,933 combined. The timed series below used Brotli quality 6 and exceeded the limit by 7,202 resource bytes. [Repacking](pack.py) only overview payloads at quality 10 saved 199,221 bytes with an exact decompression check. Only transfer was remeasured after this change. No timing gain is inferred.

The [fresh F.8 benchmark](evidence/baseline/summary.json) and [F.9 benchmark](evidence/final/summary.json) use installed Chrome 158.0.8127.88 on Fedora Wayland, WebGL2 ANGLE NVIDIA RTX 5060 Laptop GPU, one 1280 × 800 tab at DPR 1 on loopback. Each uses a cold context and two reloads with HTTP cache in the same order. These are three observations per destination. Arrival ends after the native draw and concluding movement, including the previous departure. The interactive loading view is a separate mark. The short sequences cannot estimate population tails. System pressure and refresh cadence differed. Compare [F.8 raw samples](evidence/baseline/benchmark.json) and [F.9 raw samples](evidence/final/benchmark.json).

| Destination | F.8 cold / warm / repeat, s | F.9 cold / warm / repeat, s | F.9 deadline | Cold transfer MB | Scene textures / geometry MiB |
|---|---|---|---|---|---|
| Map ready | 1.590 / 1.042 / 0.899 | 1.712 / 1.612 / 1.346 | Transfer below | 5.007 before repacking | 20.91 / 38.12 |
| Junagarh | 1.671 / 1.585 / 1.547 | 1.245 / 1.251 / 1.238 | 3 of 3 ≤2 s | 3.692 | 51.33 / 6.88 |
| Mehrangarh | 2.559 / 2.723 / 2.560 | 1.743 / 1.770 / 1.716 | 3 of 3 ≤2 s | 7.716 | 67.00 / 25.76 |
| Kumbhalgarh | 3.041 / 3.830 / 3.447 | 2.271 / 3.100 / 2.640 | 1 of 3 ≤2.5 s | 8.611 | 112.33 / 38.06 |
| Amber | 3.555 / 3.021 / 3.267 | 3.078 / 2.613 / 2.597 | 0 of 3 ≤2.5 s | 3.826 | 85.50 / 49.37 |

Resource Timing deltas use decimal MB, exclude the document and add grid requests measured inside the worker. Cached reloads transferred zero additional resource bytes. The full cold route increased from 26.052 to 28.853 MB before final overview compression. Junagarh passed both 10 MB and 96 MiB. [Inventory](evidence/final/footprint.txt) counts scene textures from dimensions and mip levels. Other resident resources, driver memory, decoded images, map, offscreen passes and shadow targets can increase total memory. The 16 MiB cap covers only decoded images shared by the two applicable sites. The larger map texture footprint includes the drainage field and leaf texture.

## Navigation and draw intervals

| Destination | Cold median / p95 / p99 / worst, ms | Warm maxima, ms | Cached draw median calls / triangles | Cached interval p95, ms |
|---|---|---|---|---|
| Junagarh | 4.2 / 4.7 / 181.4 / 249.4 | 228 / 172.5 | 31 / 371,091 | 4.3 |
| Mehrangarh | 4.2 / 5.2 / 62.5 / 98.3 | 51.6 / 45.7 | 36 / 754,406 | 4.3 |
| Kumbhalgarh | 4.2 / 12.2 / 40.8 / 102 | 117.5 / 163 | 92 / 1,563,696 | 18.6 |
| Amber | 17.15 / 96.8 / 353.5 / 353.5 | 320.5 / 283.6 | 298 / 1,316,752 | 19.7 |

The 50 ms movement target remains open. The worst normal interval was 353.5 ms versus 358.5 ms on F.8. Frame callback spacing changed during testing from about 4.2 to 17 ms. The GPU median for the latter two cached draws was 2.34 and 1.65 ms respectively. A callback interval includes browser scheduling and CPU work. It does not measure presentation or pure GPU time. [All distributions](evidence/final/summary.txt) include 180 draws per measured mode.

### Timing evidence

* [Worker](ground.worker.js) reuses offline height and slope samples from the original builders. Cold worker times fell from 1,941 / 1,929 / 768 ms to 795 / 1,332 / 242 ms for Mehrangarh, Kumbhalgarh and Amber. The three extra cold grids cost 2.749 MB. Kumbhalgarh's warm worker still took 2,244 and 1,735 ms. The upper road checks, native decoration and authored tree population stay intact.
* [Bitmap preparation](images.js) overlaps network and decode, closes unshared sources on cancellation or departure and keeps the small common subset. Cold cumulative texture upload calls changed from 108 / 143 / 599 / 375 ms to 29 / 44 / 60 / 44 ms. These are CPU submission durations. [Preparation](main.js) precompiles asynchronously and yields between heavy work. Junagarh still built on the main thread for 248 ms. Amber used 250 ms parsing, 273 ms reported geometry and 288 ms compilation. The measurements overlap and cannot be added to predict wall time.
* Amber's high-view mirror initialization changed from 355 / 239 / 278 ms to ≤0.1 ms by omitting the high reflection. Cost moves to the first near-water draw. The [baseline low camera](evidence/baseline/graze-cost.json) had already paid for 62 passes before the measurement. Its first extra draw took 6.7 ms. The [earlier F.9 low trial](evidence/iteration/graze-cost.json) began at zero and took 443.3 ms. The first reflection is still a visible risk. The [final grazing trial](evidence/final/graze-cost.json) took 277.7 ms on first use and went from zero to eight passes compared with 62 to 161 on F.8. Those initial states preclude a direct first-use comparison. The 90 timed frames also include eight unmeasured warm-up draws in the pass counter.
* [Network emulation](evidence/final/throttled.json), cache disabled, 80 ms latency, 12 Mbps down and 2.4 up gave 5.609 s map, 3.736 s Junagarh and 9.438 s Amber. Results on loopback should not be read as public performance.

## Stress and limits

[Baseline log](evidence/basestress.txt) · [F.9 log](evidence/final/stress.txt) · [Directed sample data](evidence/final/directed.json) · [Pressure](evidence/final/stress-pressure.jsonl) · [Resize](evidence/final/resize.json)

The fresh F.8 run reproduced a 12.246 s Kumbhalgarh revisit, 9.114 s Junagarh revisit and 47.919 s post-resize Kumbhalgarh selection. F.9's two Kumbhalgarh revisits took 2.666 and 2.332 s. Junagarh revisits peaked at 1.751 s. After resizing to 390 × 844 the selection took 2.275 s. The worst F.9 directed selection was Amber at 3.257 s. An earlier additional camera run took 3.553 s to select Kumbhalgarh. Earlier engineering observations included an Amber load around 5.61 s before changes to the mirror and loading path. These are separate from the normal series.

F.8 stress began with 5,240 MiB available and fell to 3,854 MiB, peaking at 1,586.3 MiB in scope. F.9 began with 8,680 MiB and fell to 6,514 MiB, peaking at 1,508.5 MiB and 3,179 MiB of system-wide VRAM. The 1,500 MiB high watermark triggered pressure, with 702 high events, zero hard maximum or OOM events and 4,291 µs recorded pressure stalls. The 2,000 MiB hard limit stayed in place. Differences in starting memory and scheduling prevent attributing the whole timing change to the code. No GC or GPU trace proves a single cause.

All 12 ordered pairs kept one canvas. Kumbhalgarh returned to 127 geometries and 36 textures, Amber to 342 and 42, the map to 30 and 13. Three separate interrupted returns showed 29 and 13. JS heap estimates ranged from about 97 to 384 MiB across directed selections and ended around 369 MiB. No forced collection was used. Stable object counts over this run do not establish indefinite memory stability. A longer soak and profiling of native parsing, assembly and first grazing draw remain open. The engineering trade-off was extra transfer and native draw work to preserve architecture and cut repeated preparation. No deadline was relaxed.
