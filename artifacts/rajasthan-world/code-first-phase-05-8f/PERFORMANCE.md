# Performance

Matched hardware Chrome WebGL 2 / RTX 5060 run; 18 warm GPU samples for each reported distribution. Draws and total triangles include reflections and shadows.

| Setting | Draw calls | Render triangles | Resident textures | First valid ms | GPU median / p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 05.8E.1 hero | 343 | 1,275,055 | 21 | 2080 | 1.638 / 2.997 |
| 05.8F matched hero | 339 | 1,349,883 | 18 | 1782 | 1.768 / 2.308 |
| 05.8F separate verification hero | 339 | 1,349,883 | 18 | 2175 | 1.562 / 2.865 |
| 05.8F raw | 3407 | 1,345,291 | 18 | 1815 | 5.772 / 6.766 |
| 05.8F emulated mobile | 335 | 1,334,831 | 18 | 1891 | 1.226 / 1.866 |

The original GLB reports 64,074 unique mesh triangles, 163,950 placed triangles and 1,355 placed meshes. The open reconstruction has 70,556 unique mesh triangles, 201,364 placed triangles and 1,762 placed meshes. This constitutes a 22.8% increase in placed geometry and approximately 5.9% increase in submitted triangles, with four fewer hero draw calls due to grouping each static leaf's wood and iron by source identity. The raw and optimized hero image error is .00050/255. Open and closed GLBs are independently generated. The original surface map inventory remains 112 MiB estimated decoded RGBA8/mips, including unused maps already loaded by the review pipeline. E.1's dark ground binds extra textures, explaining lower resident count in the new terrain settings.

Guarded native modeling, typecheck and Vite build passed. Final matched capture peak scope RAM 725.7 MiB, minimum available RAM 5755 MiB, peak system NVIDIA VRAM 2538 MiB. Separate verification peak 797.5 MiB, minimum available RAM 5659 MiB, peak system VRAM 2547 MiB. The sampled GPU times vary, and no speed increase is claimed.

[Final metrics](evidence/final/metrics.json) · [Verification distributions](evidence/verify/metrics.json) · [Motion recording](evidence/orbit.mp4). Mobile emulation uses desktop GPU, not physical mobile hardware.

| Asset | GLB bytes |
| --- | ---: |
| Original 05.8D/E.1 | 6,032,608 |
| Connected proof | 6,431,204 |
| 05.8F open | 6,782,404 |
| 05.8F closed | 6,769,588 |
