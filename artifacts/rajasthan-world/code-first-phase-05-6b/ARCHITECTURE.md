# Phase 05.6B architecture

Local geometry uses metres, with +X east, +Y up and −Z north. The canonical Chapter 03 anchor remains 25.14916667° N, 73.58111111° E and the frozen foundations and projection remain authoritative.

## Entrance and court sequence

`forecourt.ts` defines the interpreted assembly at the Ram Pol hinge. The 6.8 m modeled clear opening, segmented arch dressings, stepped cornice, five-bay stone gallery and separately batched timber leaves are geometry. The paired taluses use a multi-point lathed cross-section, paved heads, wall bands, pierced parapets and staggered flank towers. The raised stair uses 64 solid retaining steps with individually dressed noses and side coping. Exposed height depends on the sculpted local ground. The 0.72-radian assembly rotation follows the sightline from the summit toward the gate foot. It is a composition decision.

The `ram-pol` selection switches between the cinematic ensemble and the lower documented representation with the winding approach and a terrain patch at its road grade. Both remain distinct presets. The renderer rebuilds cached shadows on the mode switch. Neither selection designates a final chapter entrance.

The uphill progression adds retaining platforms and differently spaced cross-court galleries. Open planted courts, a route through the side of the terraces and the earlier documented gates are preserved in the overall study. The two groups of summit buildings preserve their separate levels and court voids. Badal Mahal's east elevation uses new projecting bays, eaves, layered trim and roofline articulation, while Kumbha Mahal retains the lower darker dressed stone with separate facade schedules. The roofs and existing octagonal corners maintain the original site outline. No survey establishes the exact added court shapes or gallery detailing.

## Terrain, defenses and landscape

`site.ts` imports the unchanged 05.6A site plan. Only the standalone geometry uses the new local apron and grade changes. The transcribed outer runs retain approximately 8.28 km of F1 centerline. `fortifications.ts` keeps the remote wall independent, varies the central parapets, deepens the local talus and samples changed footing width against the actual rendered surface.

The local ground has closer samples, bedding profiles and embedded angular exposed-rock instances. Rock geometry follows slope and bands where possible. The ground shader blends three planar projections by normal on steep surfaces. Forestry combines seeded alpha-tested leaf sprays in 3D space, low-cost branching, planted precinct trees and patches of low understory. Two crown densities share an original leaf image. Exclusion tests protect building plots and paths. The preview records footprint and asset counts for repeatability.

## Surface and render engineering

`materials.ts` differentiates rubble, dressed stone, lime finish, paving, timber and bedrock. Rubble uses 26 variable beds per 6 m mapping period, randomized stone widths, chamfered corners, chipped edges and narrower mortar. Candidate tests used 21 courses and stronger lighter seams. Macro runoff staining uses world coordinates and independent filters. Data maps share each surface scale, while albedo uses sRGB. Rock/land and foliage use their own shared textures. `diagnostic.ts` independently loads the original, candidate or final material on the same flat wall, battered drum, arch, lime panel and rock geometry with fixed camera and lighting at each distance.

`preview.ts` retains a single renderer, event-driven rendering, capped DPR, cached directional shadows, static presets, resize and preference handling, context recovery and explicit disposal. Adaptive DPR here follows viewport and device scale caps. The main preview and the controlled diagnostic each use their own entry and one renderer while open. The test runner retains the 512 MiB preview limit, 1,536 MiB browser verification limit, 5,120 MiB minimum available host RAM and 180-second browser verification limit.
