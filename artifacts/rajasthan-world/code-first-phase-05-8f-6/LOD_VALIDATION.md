# Architectural derivatives

[derive.js](derive.js) visits visible architecture and native terrain, applies world and instance transforms, clusters nearby vertices and removes collapsed or duplicate triangles. Land clusters use horizontal cells and averaged heights. Shared indexed geometry contains positions, linear vertex colors and indices. The runtime computes normals and uses one rough material per representation. Both lightweight levels use the same model transform. Neither uses a photograph, cutout or substitute block. [Source counts and cameras](evidence/models.json) and [asset hashes](evidence/assets.sha256) identify the derivatives.

| Site | Regional architecture triangles | Approach architecture triangles | Same-pose captures |
|---|---:|---:|---|
| Junagarh | 15,850 | 111,729 | [2](evidence/fort-0-2.png) · [1](evidence/fort-0-1.png) · [0](evidence/fort-0-0.png) |
| Mehrangarh | 21,416 | 128,319 | [2](evidence/fort-1-2.png) · [1](evidence/fort-1-1.png) · [0](evidence/fort-1-0.png) |
| Kumbhalgarh | 25,630 | 153,022 | [2](evidence/fort-2-2.png) · [1](evidence/fort-2-1.png) · [0](evidence/fort-2-0.png) |
| Amber | 18,687 | 107,670 | [2](evidence/fort-3-2.png) · [1](evidence/fort-3-1.png) · [0](evidence/fort-3-0.png) |

At fixed FOV projected cell size scales roughly with grid step times viewport height divided by twice distance times tan of half the FOV. The heuristic uses distance divided by the fitted exterior radius. Detail enters below 1.45 and exits above 1.75. The far tier enters above 3.45 and exits below 3.12. Manual buttons override immediately. Automatic zoom has hysteresis but lacks fitted per-mesh pixel-error bounds and continuous blending during manual changes.

Major masses, gates and bastions remain legible at inspection scale. The map is small on phones. The local footprint has a hard radius including the distant Kumbhalgarh run. Coarse relief, battlement loss, differences in terrain color, sharp cut edges, absent lightweight water and changes in vegetation are visible. Centroid clustering gives no topological guarantee. No claim of watertightness, surveyed scale, seamless terrain fusion or lossless silhouette preservation. A future derivative should pin named junctions, retain distant wall paths separately and mask local terrain along a measured overlap seam.
