# Foundation validation

[Measured sections A and B](evidence/sections.svg) · [Matched hardware cut and underwater views](evidence/foundation.jpg) · [Raw checks](evidence/geometry.json) · [Native inspection](evidence/structure-mcp.json)

All dimensions use local preview metres. [Sampling](sample.ts) runs the inherited terrain and 05.8F.2 bank operation through final triangulation. [Validation](validate.py) intersects the actual GLB triangles with northings −19 m and −78 m, samples the same terrain triangle diagonals, and records [section coordinates](assets/sections.json). The drawings use equal scales. The cyan area below +0.04 represents water in the cut. The brown subgrade is an estimate. In the browser section, coloured caps close the clipped geometry. The underwater camera hides the reflective surface so the footing can be seen directly.

| Exported base | Bottom m | 0.25 m probes | Unsupported | Minimum embedment m |
|---|---:|---:|---:|---:|
| Old platform | −2.30 | 103,442 | 103,442 | −1.86 |
| Spread | −4.86 | 106,745 | 0 | 0.70 |
| Span feet | −4.76 | 520 | 0 | 1.575 |
| Shore stair seat | −1.10 | 510 | 0 | 1.393 |

The spread widens by 0.56 m underwater and terminates at −0.64 m. The plinth starts at −0.69 m, overlaps it by 50 mm, crosses the exact mapped shoreline, then ends at +0.56 m. An inset ledge and upper wall interlock above it. This solid represents combined fill and masonry. No measured bedrock profile, foundation drawing, capacity or stability analysis is available.

## Junctions and unresolved warnings

Eighteen vertical probes check successive layers at corners, the central court, bridge seats, stairs, entry and gallery. All specified intervals touch or overlap. The 2,014 placed garden meshes have paired, consistently oriented edges after welding equal positions. They remain separate components. The [structure-only inspection](evidence/structure-mcp.json) found 182 intersections and five thinness plus five aspect warnings on the paving, landing, marble, string and walk. All 131 structural placements connect to the spread.

[Full MCP lint](evidence/mcp.json) retains 2,598 findings. There are 2,319 intersections, 162 grazing gaps, 61 thin-wall and 55 aspect warnings, and one incomplete-check warning. The full run checked 4,096 of 6,382 candidates. [Four further runs](contacts.py) kept the supporting walls and divided the rails by run number. Each completed within the limit. [Connectivity audit](evidence/connection-audit.json) links all 2,014 placements through 3,223 distinct intersections. It does not test all cross-group pairs. [Run 0](evidence/run0.json) · [Run 1](evidence/run1.json) · [Run 2](evidence/run2.json) · [Run 3](evidence/run3.json)

Overlapping seats, inset trim and superimposed soil and edging account for many contacts. Some ornamental tips approach one another within 0.01 mm. The stair and adjacent rail clearance is about 12 mm. Connectivity does not establish that every overlap or clearance is desirable. The result is suitable for visual inspection, with no claim of structural certification.
