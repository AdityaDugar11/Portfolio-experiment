# Terrain integration

F.6 drew a second colored ground beneath each building and discarded fragments at a fixed radius, including architecture. F.7 removes that draw and discard. [field.js](field.js) rasterizes the original native ground triangles to signed centimetres. [integrate.js](integrate.js) refines the existing roof in memory, sharing midpoint indices between adjacent triangles and tiles. Bilinear elevation, smooth edge weights and recomputed shared normals replace the two overlapping surfaces. Missing grid cells retain the regional ground. The source cutaway and anchor data stay read-only. Scale factors remain 1, 0.115, 0.095 and 0.14. Junagarh retains its inherited vertical offset of 1.4.

The roof retains its original world-coordinate sand, gravel, road and rock layers and roughness. Height, slope and sampled grain modulate cliff, dry hillside and ridge color in the transition. Native detail still has its own larger-distance horizons. The regional floor recedes into daylight as the camera descends. The terrain joins exist even without atmosphere. The camera can still see the finite outer rim from low angles.

| Area | Source treatment | Review |
|---|---|---|
| Junagarh | 65² field, flat central yard, softened outer grade, original regional soil | [Boundary](evidence/boundary-0.png) |
| Mehrangarh | 257² field, cliff and new approach shoulders, local grade weights | [Boundary](evidence/boundary-1.png) |
| Kumbhalgarh | 321² field, foreground ridge, retaining beds, sampled grove and redraped perimeter | [Boundary](evidence/boundary-2.png) |
| Amber | 321² field with bank cuts, lightweight shoreline and island opening | [Boundary](evidence/boundary-3.png) |

## Cartographic exception

The regional miniature scale puts the southeast extremity of the native Kumbhalgarh F1 trace beyond the state rim. The [initial probe](evidence/pre-drape.json) found 784 vertices without ground and a 20.83 km vertical edge on the map. See the top left of [this first approach](evidence/first-skyline.png). The derivative eases the distal run inland east of native x645, tapering to a 42% reduction of the excess x distance at z258. It samples actual map elevation and retains relative wall heights. This is a cartographic distortion of the outlying wall only. No original perimeter, site anchor, keep transform or detailed model changed. Review [the corrected skyline](evidence/fort-3-1.png) before accepting this compromise.

[Final probe](evidence/probe.json) tests incidence on the rendered shared mesh, finite normals and terrain under all regional architecture vertices. A new open edge excludes split edges on the original rim. This verifies topology and horizontal coverage. It cannot certify footing penetration for every merged triangle, subtle shading continuity, vegetation contacts or the precise shoreline at every zoom.
