# Phase 05.7A architecture

The isolated Vite viewer runs on port 4086. It reuses the frozen Phase 05.1 loader, the Junagarh 05.3D-R2 builder and district adapter, the Mehrangarh 05.5A builder and Jodhpur adapter, and the Phase 05.6B Kumbhalgarh geometry with the 05.6C material and UV corrections. Each earlier preview remains independently runnable.

| File | Responsibility |
| --- | --- |
| `preview.ts`, `index.html` | Scene and resource lifetime, inherited map and regression cameras, regional inspection presets, responsive framing, orbit, reset, entrance visibility and context recovery |
| `ground.ts` | Runtime roof refinement, Jodhpur overlap guard, barycentric height samples, planted/unplanted geology and alternate Ram Pol grade |
| `kumbhalgarh.ts` | Native landmark assembly and evidence, metre-space materials, regional vegetation, local entrance switching |
| `vite.config.mts`, `tsconfig.json` | Standalone build and scoped type checking |
| `run-guarded.py`, `verify.mjs`, `make-review.py` | Bounded execution, hardware and browser evidence, and labeled sheets from whole screenshots |

## Placement and ground

The frozen Chapter 03 sample is `[-42.20375, 23.92693, 149.43487]` in atlas kilometres, at `25.14916667° N, 73.58111111° E`. The centre of the native landscape at east/south `[0, 0]` sits on this height. The root takes the latitude and longitude sample's X/Z directly. Its Y subtracts the scaled height of the native landscape at that point. Native +X is east, +Y is up and −Z is north. The identity rotation preserves the authored heading.

Junagarh grading and Jodhpur integration run first. The Kumbhalgarh adapter works on the loaded roof's runtime buffers. It inserts shared edge midpoints on the traversed roof tiles and feathers heights between the native terrain and the inherited atlas. A local triangle index samples the rendered surface so rocks and plants can sit on the same roof. The existing raster roads, atlas water, cutaway and asset files are reused. The visual shade, water and road layout are governed by their existing regional sources.

The standalone builder supplies a height sampler with its original cell triangulation. Its temporary landscape mesh is disposed after the regional adapter samples it. The camera sees only the adapted regional roof. The documented entrance switches the grade on that same roof. The cinematic approach and documented Ram Pol on the alternate grade remain separate inspection choices.

## Materials and resources

The defensive, entrance and palace objects use the exact 05.6C materials, textures and mapping corrections. World-position material calculations convert the regional transform back to metres so joint, rock and weathering patterns remain physically consistent. Ground blending reuses the resident rock and soil textures. Wide inspections apply the documented material gains locally. The matched standalone comparison uses the native stone values and the same camera and exposure, with the regional backdrop and shadow volume.

Architecture retains original geometry batching and frustum culling. Geographic scale and the selected camera control the use of near foliage cards, branches, shrubs and small rocks. Reused instanced woodland replaces the coarse atlas scrub selectively. A capped transition grove uses the same foliage texture and geometry. A new LOD framework remains deferred.

The viewer draws on demand. The DPR cap is 1.75 on desktop and 1.5 on narrow devices, with additional buffer bounds of 1920 × 1440. The elevated Kumbhalgarh camera switches to a more axial pose on portrait screens to fit the entrance and summit. It registers and disposes GPU geometry, materials, textures, instance buffers, shadow maps, controls, listeners and timer queries on teardown. Context denial and context loss surface an error state and an explicit reload option. Preset changes are instantaneous.
