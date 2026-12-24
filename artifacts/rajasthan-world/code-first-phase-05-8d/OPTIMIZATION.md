# Rendering and optimization

The browser consumes 125 unique architecture meshes, 1,355 placed mesh nodes and 163,950 placed architecture triangles. The detailed GLB is 6,032,608 bytes. Its raw unique triangle count is 64,074. The retained clay GLB is 258,896 bytes. [Binary audit](evidence/structure.json).

The runtime shares materials and photographic images. Static geometry is split by architectural district, 46 × 48 m cells and material. Segments still support frustum culling. Native repeat geometry becomes 27 explicit runtime batches for repeat merlons and decorative frieze pieces. The courtyard screens are a detail LOD and disappear only at broad viewing distances. Timber leaves remain independently named meshes. Resources explicitly dispose on teardown.

| Profile at hero view | Draw calls | Submitted triangles | Resident textures | First post-draw frame | GPU median / p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Unbatched diagnostic | 2,355 | 1,232,411 | 17 | 1.61 s | 3.38 / 5.07 ms |
| Batched desktop | 307 | 1,238,371 | 17 | 2.40 s | 1.39 / 1.93 ms |
| Batched Pixel 7 emulation | 303 | 1,223,319 | 17 | 2.15 s | 1.43 / 1.95 ms |

The batched preset reduces submitted draw calls by 87.0% in the same view. Chrome's counters include the reflection pass when Maota is visible. Some larger cell bounds retain triangles that individual raw meshes would cull. The final run used 18 warm, non-disjoint elapsed GPU queries per profile. First-frame timings are individual local samples, influenced by shader compilation, asset caching and terrain construction. The emulated mobile view uses the same desktop RTX 5060. The first render loaded approximately 9.06 MiB of encoded GLB and texture resources. Decoded mipmapped RGBA source textures are estimated at 128.0 MiB, excluding framebuffer attachments and driver overhead.

The 05.8B archive recorded 65 draws and 844,440 submitted desktop triangles. The detailed model and lake reflection cost more draws and triangles and remain within the same order of magnitude. The browser verification scope peaked at 592.4 MiB. [Hardware measurements](evidence/C/metrics.json) · [Guard log](evidence/browser-run.txt).

Native CLI final detail evaluation plus export took 1.72 s wall and 93,044 KiB peak RSS. Native MCP independently measured 1,616.37 ms in-engine for evaluation, and its separate GLB export took 162 ms including tool round trip. That GLB matched the CLI output byte-for-byte. [CLI timing](evidence/rebuild-detail-time.txt) · [MCP timings](evidence/verified-mcp.json).
