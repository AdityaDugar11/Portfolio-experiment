# Phase 05.6C material diagnosis and selection

## Stage A · existing surfaces

The 05.6B close view shows fine courses, but the medium bastion and elevated hero average into a nearly uniform tan-brown field. `atlas()` generates repeatable blocks from row and column partitions and synthesizes all relief from a similar edge bevel. The 26 courses in a 6 m tile give a mean 23 cm band, which is plausible for the model. Rectangular faces, uniform relief and an independent runoff multiplier are the chief issues. Higher resolution alone cannot provide weathered stone grain, fractures, or variable bedding.

The main ramparts use 6 m world UVs. Section UVs accumulate horizontal chain length and cylindrical sides use a nominal mean radius. The mapping holds rows level, but a non-integral repeat can meet itself at the ring seam; covering the largest batter causes gradual horizontal strain. Flat, curved and side-facing comparisons need to be checked separately. Existing colour and data map handling is broadly correct. Dressed stone and paving still share an authored brick logic, lime finish uses scalar grain, and timber uses synthetic streaks. Smooth terrain under a grayscale bump reads as painted ground at oblique angles.

The owner image shows dark rubble with fine pale joints, cool dark stone on the bastions, warmer dressed stone at the gate, pale lime on the summit and worn, individually legible slabs. The nominated site's ASI Ram Pol photograph and the Badal Mahal exterior/courtyard plate corroborate the distinction between rubble, dressed stone and lime based finishes. They offer visual evidence for the families, with photographic perspective and exposure limitations. [Ram Pol photograph](https://whc.unesco.org/uploads/nominations/247rev.pdf#page=131) · [Badal Mahal photographs](https://whc.unesco.org/uploads/nominations/247rev.pdf#page=140)

## Stage B · photographic shortlist

Poly Haven's Rabdentse Ruins Wall has irregular horizontal bedding, chipped dark faces and isolated warmer mortar. Stone Brick Wall 001 and Stone Wall 05 have more regular, larger squarish units. Old Stone Wall has a high fraction of pale fill around uncoursed rounded stone. AmbientCG's Bricks 066 is too regular and Rocks 025 has rounded pebbly massing and insufficient bedding. Rabdentse is the primary analogue. The scan depicts a different historical site. [Rabdentse](https://polyhaven.com/a/rabdentse_ruins_wall) · [Stone Wall 05](https://polyhaven.com/a/stone_wall_05) · [Bricks 066](https://ambientcg.com/view?id=Bricks066) · [Rocks 025](https://ambientcg.com/view?id=Rocks025)

The existing Old Sandstone 02, White Stucco 02, Stone Pavers and Fine Grained Wood distinguish worked stone, lime plaster, walking surfaces and timber. Rock Face 03 has credible cracks and mineral layering for steep faces. Brown Mud Dry supplies the exposed soil component. These are surface analogues drawn from CC0 scans.

## Stage C · controlled selection

The hardware comparison uses the same seven specimens, light direction, PBR light intensity, exposure and lens within each set. At the publisher's 2 m wall repeat, beds were too fine at medium range. The refined **4.72 m horizontal × 4.44 m vertical** model period exposes the rock edges and discontinuous bedding without drawing artificial mortar. Measured spacing in the flat sample varies by band and typically falls near 20–30 cm. This is model scale, derived from the visible scan beds rather than a survey of the fort. The smaller lime and ashlar grain remains visibly different. Medium-range samples retain the bands and material contrast. The fine joints converge at long range through ordinary mip filtering.

A controlled 2K versus 1K normal-map rerender used the same diffuse texture and lighting. The cropped close sample changed by about 0.78 mean absolute RGB levels out of 255. No clearly useful extra relief was visible on the larger normal at review scale. The 1K normal reduces estimated RGBA8 mip-chain memory by 16 MiB and saves 1.67 MB in the encoded normal file. The 2K wall colour retains photographic grain and the joints in the close review. [Colour and PBR comparison](review/material-diagnostic.jpg) · [Normal-map resolution comparison](review/normal-resolution.jpg)

## Stages D and E · scene assignment

| Surface | Texture period on the model | Use |
| --- | --- | --- |
| Defensive rubble | 4.72 m horizontal × 4.44 m vertical; closed sides are normalized to whole horizontal repeats | Rabdentse colour with restrained mineral variation and darkening. AO is subdued and roughness follows the packed map. |
| Dressed facing and trim | 1.53 m | Shared sandstone scan with differing colour and normal strength on existing assignments. |
| Lime-finished wall | 1.8 m | White Stucco 02 with warm tint and weak runoff. The roof fabric retains its existing paving assignment. |
| Paving and stair surfaces | 2 m | Photographic pavers oriented along the inherited horizontal and tread UVs, with pale wear and joints distinct from rubble. |
| Static timber | 0.61 m across × 1.4 m along | Fine vertical grain and restrained board weathering. Existing metal hardware uses 0.55 metalness and 0.76 roughness. |
| Rock and soil | 2.7 m rock / 2.15 m soil | World projections select a continuous rock/soil mixture based on slope and modest elevation contribution. |

The refined walls and dressed stone are distinct in flat daylight at the fixed hero camera. At medium inspection range the rubble shows weathered horizontal strata more clearly than 05.6B, though the scan has thinner, less regular faces than some of Kumbhalgarh's photographed lower bastions. Normal and AO hold shadow detail at close range. Large distant walls are still simplified and individual joints are small on the hero. The triplanar material gives existing rocks and steep ground more mineral variation. It cannot add the reference's topographic or canopy detail to the fixed mesh. The entrance interior remains shaded. Historical material authenticity and owner acceptance remain separate decisions.
