# Kumbhalgarh watercourse and Maota

[Source check](evidence/final/river-source.json) · [Rivers and trees](evidence/final/ecology.jpg) · [Maota and Kesar Kyari](evidence/final/water.jpg)

## Why the apparent river stops

The source of the owner’s marked line is the **Banas** guide. The [source preparation](../map-phase-01/scripts/prepare_sources.py) and [projection](../map-phase-01/scripts/project_map.py) use Natural Earth 1:10m hydrography. The [Phase 05.1 converter](../code-first-phase-05-1/prepare_water_roads.py) clips against an inset of 3 km, keeps runs of at least 6 km and resamples at roughly 1.8 km intervals. Widths are schematic. It supplies no measured stream depth, seasonal status or hydraulic elevation profile.

[Cross-check](source-check.py) compares the first centre of each cached strip with the projected guides. There are 28 guide features and five delivered strips. Zero-based guide 9 has 308 vertices. Its first point is (−46.2475, −180.6334, 2.3229) in the project’s east, north, up convention. The delivered 251-row Banas strip starts at (−46.247501, +180.633408) in Three.js XZ, within 0.000008 projected km of that guide start. The horizontal distance to the fort anchor is 31.46 projected km. Miniature scaling makes it appear nearer.

The endpoint exists in the guide before the local terrain, state inset and shader. No local tile cut explains that first row. The [Rajasthan pollution control board basin report, p. 12](https://environment.rajasthan.gov.in/content/dam/environment/RPCB/NGTORDERS/Final%20Report%20RRC673-2018.pdf#page=12) describes headwaters in the Khamnor Hills near Kumbhalgarh. The simplified vector does not establish a precise spring, seasonal termination or the complete headwater network. Retain its first vertex, taper the damp margin over five intervals and leave the gap unextended.

## Surface treatment

[Water implementation](water.js) reads RJW1 connectivity, retains the seven lake meshes and replaces the five rendered ribbon surfaces with a filtered field on the actual triangles. It uses the original centre coordinates and varying fractions of the existing illustrative 0.45/0.62 km half widths. A 2048² red channel costs 4 MiB plus roughly 1.33 MiB for mipmaps. The same transform is applied to the Kumbhalgarh local terrain. Bank distance excludes planting. Darkened gravel, muted shallow and deep tints, subtle irregular spatial modulation and slope-dependent wetness replace the previous bright band. The channel follows the visible surface without an elevated strip. This is static cartographic shading. On unresolved slopes it can still look like a stained hillside or fade to gravel. No flow direction, season, dam or new tributary was inferred. No frozen relief was excavated.

## Amber reflections

F.8 imports the [F.4 standalone assembly](../code-first-phase-05-8f-4/preview.ts) with its real island mask, sheltered water, depth colour and normals. It did not lose the entire standalone shader. Grazing Fresnel could weight reflection up to 0.96 and the integrated high approach initialized the mirror unnecessarily. The old overview also used an inexpensive flat derivative. There is no evidence of a separate superior standalone reflection algorithm.

F.9 retains absorption, shoreline and wind variation, increases broken slope variation, tones down direct glints, filters the reflection with five taps and caps the reflected mix at 0.42. The single reused target is 448 × 336 on desktop or 288 × 216 on compact initialization, without multisampling. Mirror weight fades over 47–110 local metres of eye height. Above that the lake uses body and sky. Reflection updates have a 65 ms minimum separation and a trailing redraw cancelled on disposal. The previous 640 × 480 target had 307,200 pixels versus 150,528 now. A low view may still show stepping, soft silhouettes and a first-use pause. See [actual first-use costs](PERFORMANCE.md). No screen-space reflections, ray tracing or extra lights were introduced.
