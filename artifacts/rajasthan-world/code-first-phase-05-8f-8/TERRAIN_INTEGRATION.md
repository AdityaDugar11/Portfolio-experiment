# Terrain integration

[Source](integrate.js) · [Native grids](field.js) · [Runtime placement](main.js) · [Probe](evidence/probe.json)

The authoritative projected X and Z and regional foundation Y come from the existing anchor registry. A single uniform transform per site now maps local y to foundation Y plus scale × (y − datum). The same transform applies to geometry, terrain and the inverse camera. These are display scales in the miniature. They do not describe real geographic distances.

| Site | F.7 scale → F.8 | Local datum | Response |
|---|---:|---:|---|
| Junagarh | 1 → 1 | −1.4 | Preserves F.7 district height and warm regional soil. |
| Mehrangarh | .115 → .108 | 3 | Retains the exposed ridge. Finer northern access strip, varied underlying beds and longer grading. |
| Kumbhalgarh | .095 → .067 | 103 | Uses the prior 05.7D regional height reference. Releases the ridge on an elongated collar. |
| Amber | .14 → .082 | 36 | Places the lake below the local palace horizon. Retains valley elevations and releases high DEM shoulders outside the palace. |

The smaller **uniform** display scales are an owner-review decision. F.7 warped the southeast F1 segment up to 42% of its excess X. That warp is gone. The full Kumbhalgarh footprint now fits without changing its local X/Z distances, proportions, orientation or anchor. The distant run is still draped vertically over the regional relief to avoid unsupported wall sections. Local height above ground is quantized to sixths of a metre there. A larger keep at the previous display size and an undistorted F1 line cannot both fit this cutaway at that anchor.

The shared surface uses indexed midpoint subdivision, bilinear sampling of signed native heights, smooth weights with zero derivative at the ends, then shared vertex normals. Outside the masks the original surface remains authoritative. The height grid is coarser than individual stair treads. The derivative changes the map in memory only. Local trees replace overlarge regional trunks near sites. Regional trees and water vertices adjacent to integration zones are reseated against the roof. The river follows regional coordinates, without a new hydrological survey. F.7's construction arrays and per-cell JS lists have been replaced in the retained height lookup with typed buffers.

| Site | Boundaries | Terrain without selected fort |
|---|---|---|
| Junagarh | [Front](evidence/boundary-0.png) / [reverse](evidence/bank-0.png) | [Land](evidence/land-0.png) |
| Mehrangarh | [Front](evidence/boundary-1.png) / [reverse](evidence/bank-1.png) | [Land](evidence/land-1.png) |
| Kumbhalgarh | [Front](evidence/boundary-2.png) / [reverse](evidence/bank-2.png) | [Land](evidence/land-2.png) |
| Amber | [Front](evidence/boundary-3.png) / [reverse](evidence/bank-3.png) | [Land](evidence/land-3.png) |

Terrain-only diagnostics remove the selected architectural batch including Amber's proxy lake, while retaining regional scenery. Remaining concerns include distant cliffs on the outer state rim, the slope below Mehrangarh's upper road, river alignment against the Kumbhalgarh foreground and the change to native horizons. Vertical coverage tests cannot establish that every foundation intersects naturally.
