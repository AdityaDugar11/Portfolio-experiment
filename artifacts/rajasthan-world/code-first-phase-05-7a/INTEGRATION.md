# Regional integration

## Starting point

Local `main`, its remote tracking ref and remote `main` were clean at `c0ef765b0081b67d50923cb230d18aa390d1aef2`. The owner accepted 05.6C as the working standalone Kumbhalgarh exterior. Junagarh R2 and Mehrangarh 170× provide the regional baseline.

The Chapter 03 anchor is `25.14916667° N, 73.58111111° E` at `[-42.20375, 23.92693, 149.43487]` in the frozen projection. This lies on the Aravalli ridge, southeast of Mehrangarh and south of Junagarh. The regional roof sampled `23.9269277` at the exact X/Z before adaptation. At 42× the model datum is `[-42.20375, 17.8209273, 149.43487]` and the sampled regional roof at the anchor is `23.9354404`.

## Provisional scale

The accepted native architecture spans 1,748 m east–west by 2,348 m north–south and roughly 154 m vertically. The defensive runs measure 8,279.55 m along the modeled lines. The compact palace and central gate occupy a much smaller portion of the bounds than the contour walls. Mehrangarh's 170× presentation produces an approximately 83 × 63 atlas-km footprint. Matching the order of magnitude of its footprint, with candidates on either side, produced this sweep.

| Display scale | Approximate architecture footprint in atlas km | Visual trade-off |
| --- | ---: | --- |
| 30× | 52.5 × 70.4 | Compact in the foothills. The central fort and wall lines are quiet at map distance. |
| 42× | 73.4 × 98.6 | Gives the summit and defensive runs more space while fitting the three-fort hierarchy. Provisional default. |
| 54× | 94.4 × 126.8 | Easier to track the long wall runs. The terrain and woodland occupy more of the surrounding map. |

These ranges describe deliberate presentation enlargement from architectural metres to atlas kilometres. The regional coordinates and distances between the chapter anchors stay at the frozen geographic values. The scale sweep keeps the same baseline terrain data, camera, field of view, exposure, lighting, color calibration, and Junagarh and Mehrangarh configuration. Each scale seats its own footprint to the same roof. [Matched scale sweep](review/scale-comparison.jpg)

## Aravalli footprint

The adapter works inside a native envelope of X `[-760, 1840]` m and Z `[-2010, 1250]` m. It uses an irregular core and paths and wall corridors with a 95 m solid zone and a noise-modulated 280–386 m outer fade. The actual nonzero footprint at 42× lies within atlas X `[-71.54, 31.44]` and Z `[68.79, 196.69]`. The envelope bounds the blend and contains some terrain that retains its original level. Four roof tiles receive shared-edge refinement.

At 42×, 89,190 roof vertices take the local blend, with 153,292 added triangles and zero recorded edits in the Jodhpur mask. The largest cut is about 10.25 atlas km and the largest fill is 15.40 atlas km in the stylized roof coordinates. The levels at 162 sampled wall knots differ from the accepted native surface by 0.09 m on average, 0.35 m at the 95th percentile and 0.50 m at the largest sample. This comparison measures wall alignment to the authored surface. Close renders show the resulting contact around the actual bastions and stairs. [Terrain contact](review/terrain-contact.jpg) · [Walls](review/walls.jpg)

The architectural footing and the cliff under the cinematic stairs remain visible in close cameras. The Ram Pol inspection activates the existing documented grade through a localized alternate terrain adjustment. The original exterior and door geometry continue to drive both views. [Both entrances](review/entrance-comparison.jpg)

## Woodland and surface treatment

Plants from 05.6B are deterministically thinned, recolored and seated against the regional roof. The woodland edge follows a seeded density field, grade and distance from the defenses. It uses 952 extra transition canopy instances at 42× through the same masked foliage cards. Tree clearance follows the inherited fort, path and courtyard exclusions and the transition grove keeps at least 85 native metres from the wall and path lines. Existing atlas scrub is selectively thinned or re-seated around the local blend. Near foliage remains simplified in silhouette, and the canopy is more open than the owner reference.

The regional terrain uses the licensed 05.6C rock and soil scans with slope and cover weights. At broad camera distances the Kumbhalgarh rubble, dressed stone, trim and plaster receive linear color gains of 1.31, 1.24, 1.21 and 1.27 respectively. The close and matched Kumbhalgarh cameras retain the standalone stone response. The accepted atlas and Mehrangarh lighting and exposures carry forward. The geological transitions still read as greener and more pronounced around some outer wall runs in top-down framing. [Regional stone comparison](review/regional-tone.jpg) · [Woodland](review/vegetation-transition.jpg) · [Standalone comparison](review/architectural-comparison.jpg)

All rendered asset inputs are already in the repository. Source scans and attribution are listed in the [05.6C asset record](../code-first-phase-05-6c/ASSET_LICENSES.md). The additional project cost for this phase was ₹0. The owner reference sheet is held under the phase's ignored `private-review/` directory.
