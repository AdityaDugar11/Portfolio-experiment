# Amber visual failure diagnosis

The owner visually rejected Phase 05.8D at `3deb1a24724fb467ec8008b22f1788e12c765fed`. The reports of toy-like forms, inadequate entrances, excessively pale colour and unreadable textures govern the next decision.

The original committed preview was rerun using the same GLB, camera presets, environment, 1600 × 1000 viewport and DPR 1. These are direct captures of the rejected build. The reconstructed diagnostic control A produced a pixel-identical hero, masonry and Suraj Pol capture. The captured state includes camera and target positions, lens, fog, illumination, exposure and LOD. [Baseline screenshots and measurements](evidence/baseline/metrics.json) · [Control sequence](evidence/isolation/metrics.json).

| Verified contributor | Evidence |
| --- | --- |
| Pale exponential fog | C disables fog only. A distant building receives a visibly cool, low-contrast veil in A. The wall at the close masonry camera changes almost imperceptibly. |
| Elevated fill | Dh reduces hemisphere intensity only, increasing recess and edge contrast. Ds reduces the sun only and lowers the visible contrast of those same features. |
| Diffuse amplification | B preserves the baseline's other settings. Removing the custom gains primarily darkens the photographed paving and roof. The architecture remains simplified. |
| Coarse shadow footprint | H changes only the directional shadow coverage and associated bias. The masonry view reveals corbel, cornice and recess shadows that were indistinct in the global shadow map. |
| Material assignment | The timber image called `wood-arm` is grayscale roughness-only. The baseline reads its red channel as ambient occlusion; this is a confirmed assignment defect. The corrected profile keeps its roughness channel and disables timber AO. |
| Camera and geometry | The hero remains hundreds of metres from the walls. The outer Suraj Pol face has a large uninterrupted cream wall with a simple pointed reveal, and the open leaves are flat solids visible edge-on. At close range the source textures were already present, but several surfaces had weak relief and unnaturally coarse contact shadows. No lighting setting creates missing relief, carving, roof structures or accurate masonry joints. |
| Landscape | The broad native DEM and analytic ground colour/vegetation pattern read as smoothed contours from above. A stronger reflection makes the lake pale in the elevated view because sky dominates. The local terrain has finite coverage and the lake shoreline is a simple triangulated polygon. |

The calibration improves separability and visible material texture under the controlled cameras. The complete exterior still has schematic masses, door geometry and environment in the supplied reference comparison. Owner approval of the calibrated materials is a separate decision from architectural and environmental quality.

[Private local owner-reference comparison](private-review/owner-context.jpg). The owner-provided image is retained outside tracked artifacts and the viewpoints are unregistered. The paired evidence above uses matched camera positions.
