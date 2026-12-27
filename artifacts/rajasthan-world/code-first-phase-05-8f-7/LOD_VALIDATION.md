# Three-tier visual checks

[Map](evidence/verify-map.png) · [combined sheet](evidence/contact-sheet.jpg) · [paired comparisons](evidence/comparisons.jpg) · [all marked regions](OWNER_SCREENSHOT_DEFECT_INVENTORY.md) · [continuous travel](evidence/navigation.mp4)

The linked tier images use the same inspection pose per site. The sheet widens the first view to show the surrounding ground. Map and approach use regional lighting. Native lighting is retained to expose real handoff differences. These comparisons do not isolate material response under identical lighting.

| Site | Regional triangles | Approach triangles | Native | Mobile F.6 / F.7 |
|---|---|---|---|---|
| Junagarh | [16,198](evidence/fort-0-2.png) | [112,718](evidence/fort-0-1.png) | [Exterior](evidence/fort-0-0.png) | [Before](../code-first-phase-05-8f-6/evidence/reduced-0-2.png) / [after](evidence/reduced-0-2.png) |
| Mehrangarh | [21,582](evidence/fort-1-2.png) | [128,028](evidence/fort-1-1.png) | [Front](evidence/fort-1-0.png) | [Before](../code-first-phase-05-8f-6/evidence/reduced-1-4.png) / [after](evidence/reduced-1-4.png) |
| Kumbhalgarh | [26,114](evidence/fort-2-2.png) | [155,508](evidence/fort-2-1.png) | [Gate](evidence/fort-2-0.png) | [Before](../code-first-phase-05-8f-6/evidence/reduced-2-1.png) / [after](evidence/reduced-2-1.png) |
| Amber | [19,134](evidence/fort-3-2.png) | [108,410](evidence/fort-3-1.png) | [Lake](evidence/fort-3-0.png) | [Before](../code-first-phase-05-8f-6/evidence/reduced-3-6.png) / [after](evidence/reduced-3-6.png) |

[Binary inspection](evidence/validation.json) found finite positions, indices in range and no repeated triangle index. There are 21 triangles with cross product magnitude below 1e−8 across the eight batches, concentrated in the denser tiers. Full watertight topology remains unverified. Both Amber batches contain 1,414 water triangles. The four palettes contain 4, 9, 10 and 6 distinct packed colors before shading. Native texture slot checks covered 24, 10, 22 and 22 records.

Junagarh retains a darker perimeter and light palace trim. Mehrangarh reads against rock with a descending approach, though trim becomes thin. The Kumbhalgarh run continues over the ridge with fewer trees and merged fine steps. Amber's garden sits within the water. The most conspicuous remaining transitions involve changes in distant relief, canopy density, water reflection and contrast. A dissolve cannot guarantee continuity under rapid reversal. See [terrain exception](TERRAIN_INTEGRATION.md) and [lighting experiment](MATERIAL_AND_LIGHTING_REPORT.md).
