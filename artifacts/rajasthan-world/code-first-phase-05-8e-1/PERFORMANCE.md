# Performance

Hardware Chrome 158 / NVIDIA GeForce RTX 5060 Laptop GPU, WebGL 2. Warm GPU timer distributions contain 18 samples in each measured setting. Counts include reflection and shadow rendering. First valid draw is the first post-draw callback from each page's initialization; two desktop settings share a page initialization.

| Configuration | Draw calls | Triangles | Resident textures | First valid draw ms | GPU median / p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Historical 05.8E recommended | 343 | 1,275,055 | 17 | 2232 | 1.204 / 1.762 |
| E.1 preview, 05.8E control | 343 | 1,275,055 | 21 | 2994 | 3.018 / 6.525 |
| E.1 combined | 343 | 1,275,055 | 21 | 2994 | 1.853 / 4.033 |
| E.1 raw | 2593 | 1,270,463 | 21 | 1698 | 6.202 / 8.226 |
| E.1 emulated mobile | 339 | 1,260,003 | 21 | 1981 | 1.757 / 2.005 |

The final run used 887.7 MiB peak guarded scope RAM, minimum system RAM available 6226 MiB, peak reported system NVIDIA VRAM 2648 MiB. The same-session control upper tail was higher than combined, while the historical run was faster. Timing variability and different original page initialization preclude asserting a speed gain. The extra texture samples and procedural fields have a shader cost. No draw or triangle count increase occurs at the same optimized camera.

Original source maps estimated 72 MiB decoded RGBA8 including mip chains. The seven loaded triplets in this study total 112 MiB decoded at their actual dimensions, including two wall maps available in the original set but unused by the refinement shader. GPU resident texture count is 21 including reflection targets. These estimates exclude framebuffer memory and driver overhead. Material families share the original 512² to 2048² maps, and additional micro sampling reuses existing normal maps. No 4K sets, additional downloads, texture conversions or compression toolchain were introduced.

The viewport limits DPR to 1.35, and ordinary and mobile-emulated views retain mipmap and derivative filtering. Pixel 7 emulation at DPR 1 tests a lower pixel count and touch controls on desktop hardware. Physical-device shader sampling cost, memory pressure and alternative resolution tiers remain unverified.

[Final distributions and map audit](evidence/verify/metrics.json) · [Guard log](evidence/verify-run.txt) · [Motion log](evidence/motion-run.txt).
