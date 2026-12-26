# Targeted repair inventory

These are inspection locations and proposed local repairs. The notes are projected from native coordinates in the browser. Raw captures sit beside the labelled versions. Preserve the existing foundations and reference rights.

## Junagarh · 05.8F.7

[Plan](evidence/courts.png) · [Marked plan](evidence/courts-notes.png) · [Sand](evidence/sand.png) · [Marked sand](evidence/sand-notes.png)

The V5 path selects V4_PALACE_WINGS and V4_COURTYARD_PAVING in [the data](../code-first-phase-05-2/junagarh/junagarh-v4-data.ts). One model unit represents 10 m. The [R02 extract and R07–R08 references](../code-first-phase-05-2/junagarh/REFERENCES.md) provide footprint and internal elevation evidence. The outer way 126998139 spans approximately 329 × 423 m. The modeled courtyard labels describe design intent, not independently proven historic use.

| Area | Evidence and next action |
|---|---|
| J1 | North parade pad x −11.5…10.5, z −17.2…−9.5. Keep the open core. Compare the isolated roof and north perimeter with ways 803857351, 803857357 and 803857376 before extending any range. |
| J2 | Central pad x −0.4…11.55, z −5.8…6.5. It reads as a broad uninterrupted surface beside repeated flat roofs. Register east cluster 803857383, 803781217 and 803781228 against portal bays. Verify any missing return galleries or roof terraces from oblique evidence. Keep the entry lane clear. |
| J3 | SW pad x −11.08…−4.22, z 7.78…11.82. Preserve the courtyard void within quadrangle 803857343. Check stepped rooflines, parapets and links to southern ways 803857334–341 individually. Do not infer a roof from a courtyard outline. |
| J4 | [District ground](../code-first-phase-05-3c/ground.ts) maps x and −z at 1.37 cycles per unit, roughly 7.30 m per tile, then mixes a rotated 0.29-frequency sample of the same image, roughly 25.2 m. Road masks suppress normals by up to 48%. The apron edge reads sharply against blurred broad patches. Measure grain against the doorway, preserve albedo and linear normal alignment, test an independent smaller detail layer and soften the contact mask. Check ground height at all bastions before altering grade. |

No surveyed list of omitted buildings or measured floating Junagarh foundation was established. Compare mapped polygons with roof coverage and establish dated photographic support before any additions.

## Mehrangarh · 05.8F.8

[Marked returns](evidence/returns-notes.png) · [Marked battery](evidence/battery-notes.png) · [Station calculations](evidence/wall-stations.json)

[buildFort and wall](../code-first-phase-05-4d/architecture.ts) use shared miter stations and terrain-referenced feet. Closed crest and garden loops differ from the open [reconstruction runs](../code-first-phase-05-4d/reconstruction.ts). Each segment gets flat trim and defense boxes centered at mean deck height even when its deck slopes. The first trim bottom therefore deviates by half the endpoint height change before miter effects. This is a real source construction error. Neighboring masonry may obscure it.

- M1 and M2 mark the opposed westShelf end (112,−74) and eastShelf start (108,−28). The 46-unit z interval spans the gate complex. Inspect the abutments separately and retain the opening. EastShelf segment 3 from (85,13,99.3) to (67,33,104) gives 2.35 nominal vertical separation.
- M3 marks southReturn segment 5 from (91,46,89.6) to (67,51,94.2), giving 2.30. M5 marks northReturn segment 0 from (82,−125,84) to (96,−128,78.6), giving 2.70. Coordinates here follow x,z,deck height. Sweep the narrow trim and coping along each endpoint grade, match miters and verify crest clearance in reverse views.
- M4 marks lowerBattery ending at (87,−77,66). Its source explicitly describes an unfinished gun terrace. Check whether the rock seats both faces before joining it to the upper crest. Foot calculation samples one side and may miss a steep inner drop.

Inherited buildFort already sets several materials double-sided. F.6 adds no global side override. Adjacent end caps and independent horizontal rails warrant a coplanarity test. No proof that winding, a clipping plane or a particular unconnected endpoint caused every visible gap.

## Kumbhalgarh · 05.8F.9

[Marked gateway](evidence/junctions-notes.png) · [Marked inner line](evidence/kartar-notes.png) · [Native metrics](evidence/check-2.json)

[fortifications](../code-first-phase-05-6b/fortifications.ts) generates Detailed defensive structure, Detailed kanguras and Simplified distant F1 wall. Shared samples build each strip with end caps. The five runs sampled 270, 157, 220, 87 and 637 stations. Minimum footing margin was 2.2 units at sampled outer edges. This does not test every triangle between stations.

- K1 west curtain near (141,188) and K2 terrace end (211,175) already receive [05.7D local returns](../code-first-phase-05-7d/junctions.ts). The rear stair and both returns report minimum footing depths 0.684, 0.48, 0.48. Retain them. Probe crest heights at the west curved end and the east descent to (193.5,200).
- K3 marks eastWall starting at (175,188). Its native start is aligned to the documented gate while cinematicEntrance uses a 0.72 rad rotation. Check the join against the rotated drum and retaining wing with cross sections before cutting a fitted return. Do not join through the gateway.
- K4 and K5 mark Kartar Garh endpoints (114,177) and (55,151). Their nearest west curtain centerline distances are 1.91 and 3.06 units. Combined nominal half-widths are 4.05. Plan overlap alone does not demonstrate a continuous walkable deck. Trace both elevations and side normals.
- The finite regional derivative clips the distant F1 perimeter by design. It must be separated into a preserved perimeter layer before visual acceptance. A full boundary, winding, penetration and depth-conflict audit remains open. No additional full-detail source break was conclusively localized.

Use all [eight pillars](EIGHT_TECHNICAL_PILLARS.md) at every future review. No source geometry has been repaired or replaced here.
