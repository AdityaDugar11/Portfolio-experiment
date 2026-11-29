# Phase 05.1A progress

## Resume point

- Current checkpoint is 05.1A, geographic terrain foundation.
- Local `main` matches the remote `main` at `3d93cb2`. Existing Phase 05.1 files already contain a more developed experiment. The separate `foundation/` viewer will reuse the measured Phase 01 inputs and sampled palette while preserving the existing viewer and assets.
- No Phase 05.1A browser capture or generated file yet. Port 4073 is free and no prior project-owned Vite or Playwright process was found.
- Preflight on 29 November 2026 found 9.9 GiB available on the 14 GiB visible host, with 1.5 GiB swap in use and 1,893 / 8,151 MiB NVIDIA VRAM in use. An isolated user scope reported the requested 128 MiB `memory.high` and 256 MiB `memory.max` in cgroup v2.
- Next action is to implement and test the resource guard, then generate the foundation cache under it. Commands will use `python3 artifacts/rajasthan-world/code-first-phase-05-1/resource-guard.py`.

## Geometry and guard checkpoint

- Added `resource-guard.py` and `prepare-foundation.py`. The guard test observed `memory.high` events, a cgroup-limited OOM kill, and a low-memory injection that stopped the test scope. The reported 2,400 MiB reading in that test was synthetic. Real available RAM after the test was 10,095 MiB.
- Guarded preparation generated `foundation/data/terrain.bin`, `anchors.json`, and `terrain-cache.json`. The 257 × 257 lattice clips to 37,228 vertices, 69,677 roof triangles, 4,777 shared rim vertices, and 14 occupied tiles. Source elevations use a uniform 28× exaggeration for atlas-scale readability. Original anchor metadata and horizontal positions are preserved. The exported heights follow the rendered triangles.
- Preparation recorded available RAM of 10,120 / 10,031 / 10,096 MiB before, at sampled minimum, and after. NVIDIA VRAM was 1,942 / 1,942 / 1,930 MiB and the scope peaked at 183 MiB.
- Verified all 19 existing palette samples against the attached 1536 × 1024 image. The browser loads color values and geographic geometry.
- Added the standalone HTML, Vite/TypeScript configuration, Three.js preview and terrain modules in `foundation/`. TypeScript passed. Browser visual validation is pending.
- Next action is guarded build, guarded HTTP preview, then one sequential browser verification and two captures.

## Build and browser checkpoint

- Guarded cache replay confirmed that the terrain was unchanged and skipped regeneration. The final TypeScript check and isolated build passed. The Vite build contains about 2.7 MB of assets and code. Final build measurements were 10,114 / 9,831 / 10,003 MiB available RAM and 1,863 / 1,863 / 1,864 MiB NVIDIA VRAM. The scope peaked at 216 MiB.
- Guarded preview stop and restart both worked on port 4073. The browser verifier now exercises the same on-screen scene and the recoverable errors in one Chrome instance. NVIDIA hardware WebGL worked through Wayland after two headless graphics backend attempts failed.
- The first Wayland run passed the interactive and recovery checks. The element screenshot included an extra pixel in each dimension due to Chrome's capture rounding. The verifier now captures the 1280 × 720 CSS viewport and validates its dimensions before saving.

## Review handoff

Phase 05.1A is ready for review. The last successful preview is [the guarded local Vite server](http://127.0.0.1:4073/). The two 1280 × 720 browser captures came from successive camera positions in the same Chrome scene. [Overview](foundation/review/01-overview.png) · [Elevated](foundation/review/02-elevated.png)

The final Wayland Chrome run reported WebGL 2 through NVIDIA GeForce RTX 5060, 17 draw calls, 117,451 scene triangles, two textures and 16 geometries. It passed orbit, mouse and keyboard pan, slow/fast/reverse zoom, preset reset, refresh, idle draw-on-demand, mobile touch emulation, file-link recovery, simulated WebGL unavailability and context loss, terrain/texture HTTP failures, image decode failure and a stalled startup. Normal browsing produced zero console errors, page errors or failed requests. Both renders were inspected for boundary visibility, fitting and continuity.

| Guarded operation | Available RAM before / minimum / after (MiB) | NVIDIA VRAM before / peak / after (MiB) | Scope peak RAM (MiB) |
| --- | --- | --- | ---: |
| Terrain cache generation | 10,120 / 10,031 / 10,096 | 1,942 / 1,942 / 1,930 | 183 |
| Final Vite build | 10,114 / 9,831 / 10,003 | 1,863 / 1,863 / 1,864 | 216 |
| Final Chrome verification | 10,170 / 9,541 / 9,883 | 1,882 / 2,128 / 1,958 | 382 |

Host totals are 15,337 MiB system RAM and 8,151 MiB NVIDIA VRAM. At the sampled browser minimum the host had approximately 38% of RAM in use by the available-memory measure. The verifier closed all temporary Chrome contexts and exited. One guarded Vite server remains available for review.

The terrain is suited to state-scale viewing. Relief is vertically exaggerated and cutaway shading is still simple. The supplied map has steeper, more fractured mountains, sharper dune crests, richer material variation and more environmental detail. Mobile coverage used Chrome emulation. Page 01, original reference files, previous prototype code and assets, and production routes are preserved.

Next checkpoint is **05.1B — Western desert and realistic dunes**, pending explicit owner approval. Use the guarded launch, build, and verification commands in [README.md](README.md) to resume. Only this checkpoint was implemented.

Final idle check with Vite running recorded 10,212 MiB available RAM and 1,743 MiB NVIDIA VRAM. Only the preview scope was active. PNG dimensions and in-frame terrain bounds were confirmed for both views, and all source anchor records and horizontal positions matched exactly.
