# Placement and regional presentation

## Geographic datum

Chapter 03 remains at **25.14916667° N, 73.58111111° E** and `[-42.20375, 23.92693, 149.43487]` in the frozen atlas. The presentation group's origin uses that exact array and keeps identity rotation. Native +X points east, +Y points up and −Z points north. The inherited Junagarh R2 and Mehrangarh 170× anchors and camera framing carry forward.

The regional overview uses an artistic grading datum. The 103 m native height plane maps to the original atlas Y. The finished roof at that X/Z is higher because it supports the enlarged crest, while the underlying geographic datum stays fixed. The native inspection retains the original 05.7A native-surface datum.

## Phase 05.7B display scale

The measured projected size of the 05.7A core was about 13 × 22 px. Multipliers around four, five and six times the previous 42× put the same core in a useful range without enlarging the whole geology. The primary three candidates are 156×, 208× and 260×. They share the original wide and three-fort cameras, exposure, sun and other fort configurations. The default is provisionally **208×**. The 156× case is visually quieter at map distance. The 260× case gives the gate more pixels and raises a more dominant, wider ridge. The 208× case presents the palace and entrance while retaining a tighter ridge footprint.

Within a 315 m native radius the X/Z transform is linear. Beyond it, a smooth, monotonic falloff approaches a 91 atlas-km radial cap. The extended wall uses the accepted trace but has a reduced wall height, continuous locally seated footing and occasional simplified bastions. The resulting outer footprint and its relative geometry are presentation choices. Both footprints and actual contact sample totals are recorded in the raw measurements. [Comparison at both matched cameras](review/regional-candidate-comparison.jpg)

## Terrain contact and woodland

The adapter uses an oblique footprint aligned with the palace-to-gate spine. It samples the same authored native relief inside the footprint and blends back into the frozen atlas with an uneven edge. Geometry subdivision is confined to insufficiently dense edges around the ridge. The inherited Jodhpur adapter takes precedence wherever its influence applies. The extended F1 sits on sampled atlas roof triangles, independently of the ridge envelope. This keeps the F1 trace visible without growing a matching ring of native hills.

The sheltered slopes and woodland edges use seeded variable-scale instances of the atlas tree geometry. Slope and architectural setbacks govern placement, leaving the courts, entry and major wall lines visible. A narrow triplanar layer reuses the 05.6C rock and soil photographs. It breaks up the steep surface projection and fades into the regional shader. The rock-to-soil balance and olive distribution remain local. The regional stone response carries the existing dark rubble scan and a modest pale mineral deposit at broad distance. Its PBR color treatment preserves the shared lighting and the lighter gate and summit.

The atlas watercourse is inherited. Ridges partly hide its upstream reaches in some medium views, and the woodland remains more open than the owner photograph. The nearby flora and terrain are visual interpretations. Both documented and cinematic entrances remain in the native inspection. [Regional approach](review/kumbhalgarh-medium-distance.jpg) · [Accepted native close inspection](review/kumbhalgarh-close-inspection.jpg) · [Woodland](review/woodland-transition.jpg)


## Measured candidate results

| Core multiplier | Projected core, full map | Projected core, three forts | Whole defense footprint, X × Z | Adapted roof area | Full-map submissions |
| --- | ---: | ---: | ---: | ---: | ---: |
| 156× | 49 × 84 px | 116 × 185 px | 134.1 × 145.6 atlas km | 4,438 atlas km² | 1,398,126 triangles / 146 calls |
| 208× | 66 × 113 px | 157 × 252 px | 145.7 × 149.2 atlas km | 7,715 atlas km² | 1,407,844 triangles / 146 calls |
| 260× | 83 × 142 px | 200 × 322 px | 148.5 × 151.3 atlas km | 11,562 atlas km² | 1,417,870 triangles / 146 calls |

At 208× the affected roof bounds are X **−79.20 to 22.93** and Z **110.65 to 216.07** atlas km. Its active area is 10.6% smaller than the matched 05.7A mask. It adds 21,226 roof triangles compared with 153,292 in 05.7A. The ground elevation at the canonical X/Z became 32.690 atlas km above the regional vertical origin, compared with the frozen sample of 23.927. Peak cut and fill respectively reached 12.82 and 25.70 atlas km. These elevations describe the stylized grade.

The extended wall has 394 station samples with both sides embedded in the local roof. The regional east connector omits the short doubled-back approach in the native trace, blends its crest to meet the monumental entrance and independently seats both edges. The staircase has a localized landing grade. The accepted native view keeps the original geometry. [Regional contact render](review/terrain-contact.jpg)
