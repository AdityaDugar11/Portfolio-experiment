# Root causes · F.8

The clean local main and fetched origin/main both pointed to `33f19464d993066cb7cba03befa0ff084432b162`. That commit contains F.7 and its five records. The earlier report described the working copy before the owner committed it. The 7d5c430 baseline is historical. The owner rejected F.7's visual integration.

| Observed problem | Confirmed mechanism | Response |
|---|---|---|
| Abrupt raised land | The old shared mesh added native relief at datum zero to the already elevated regional surface, then released it at short radial or rectangular margins. The Kumbhalgarh foundation alone is at 23.93 regional units. | [Elevation datums and refinement](TERRAIN_INTEGRATION.md). |
| Different distant environment | Regional materials, physical extent and local DEMs are distinct. Clustering merged walls and small garden details. Generic colors were used for unrecognized names such as earth and cream. | [Derived appearance](LOD_AND_MATERIALS.md). |
| Cut or obstructed routes | The gate was rotated relative to the original wall layout. The two outer wing boxes ended in open air. Height-dependent road elevations could rise above the last stair. Shrub and outcrop loops bypassed the general planting mask. | [Circulation](ARCHITECTURAL_CONTINUITY.md). |
| Camera stays outside | Pan disabled and minimum radius set to 94% of the hero radius, with a fixed center and a map-based floor even in close native detail. | [Surface selection](CAMERA_INSPECTION.md). |
| Long frame intervals | The main thread constructs Junagarh, parses Amber, uploads textures and initializes rendering. The first mirrored water pass renders most of the scene. A JS spatial index retained construction buffers. | [Performance](PERFORMANCE.md). |

The exact trigger for the reported intermittent darkness remains unknown. The tests isolate orientation and repeatability at specified cameras. Cgroup memory pressure and long pauses coincide in some samples. There is no isolated GC or driver trace proving causation. Inferred retaining lines and approach grades are design interpretations, without claims of historical survey accuracy.
