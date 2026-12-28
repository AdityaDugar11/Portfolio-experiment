# Chittorgarh material study · Phase 05.9B

## Diagnosis

The [05.9A gate](../code-first-phase-05-9a/evidence/final/ram-pol.png), [tower](../code-first-phase-05-9a/evidence/final/vijay-balconies.png), [ramparts](../code-first-phase-05-9a/evidence/final/ramparts.png) and [reservoir](../code-first-phase-05-9a/evidence/final/gaumukh-kund.png) show different failure modes. The gate has legible but low-contrast dressed stone, the upper tower repeats similar surfaces across very different parts, and stretches of scarp read as grass behind discrete blocks. Existing [05.9A materials](../code-first-phase-05-9a/materials.js) already requested 14 maps.

- The ashlar base colour has modest variation, about 9 digital levels of standard deviation per sRGB channel. At a 3 m repeat, the five to six photographed courses stand roughly half a metre high. The same ashlar treatment extended to plaster. Adding a nearly constant colour to dark masonry compressed the contrast of recesses.
- The packed maps supplied green-channel roughness. The red occlusion channel went unused. The soil shader discarded most of its source colour and projected rock colour onto only the dominant vertical axis. The matching normals and roughness did not follow that projection. Grass colour then depended heavily on coarse mesh vertices.
- The same 14 maps occupy approximately 94.67 MiB by the project's RGBA8 plus mip overhead estimate, before foliage and ancillary textures. Duplicating stone maps for each finish would consume most of the scene budget again.

## Implemented response

[Materials](materials.js) use non-metallic MeshStandardMaterial shading. Albedo decodes as sRGB. Tangent normals and packed channels stay linear. Repeating scan maps use mipmaps, trilinear minification and anisotropy requested at 4×. Each source decodes once per local preparation. Several finishes share that GPU texture and its mip chain. The isolated map representation does not trigger these requests. Interrupted or failed preparation closes acquired bitmaps, including late decodes.

| Family | Native mapping | Surface treatment |
| --- | --- | --- |
| Rubble, parapets and roof | 4.10 m wall repeat | Distinct tint and relief gains, mineral stains at two scales, dark mortar and exposed aggregate. The retaining variant varies colour and roughness above the relevant basin level. |
| Dressed stone, temple, rose stone and trim | 1.85 m ashlar repeat | Roughly 0.31–0.37 m courses. Stronger tonal separation and multiple normal strengths differentiate sandstone profiles. |
| Carved ornament | Ashlar plus 0.185 m procedural repeat | A four-lobed relief and perimeter incision affect colour and the shaded normal. Filter by projected pitch to avoid distant shimmer. The motif is an interpretation. Major projections remain geometry. |
| Lime plaster | Same stone substrate | Pale lime colour masks the joint pattern except on weathered patches. Normal gain falls to 0.17. No extra plaster texture is loaded. |
| Flagstone and summit paths | 2.45 m paving repeat with 3.6 m soil | The main surface keeps joints and stone relief. The summit trail mixes in more exposed earth. |
| Exposed rock | 7.7 × 3.9 m on steep faces, 6 m horizontally | Fourth-power triplanar weights blend rock albedo, tangent perturbations, occlusion and roughness. A dipping, warped bedding coordinate extends across geometry boundaries. |
| Dry soil and scrub floor | 3.6 m rotated soil, 32 and 127 m fields | Terrain colour attributes guide ground cover and moisture. Scanned grit and mineral variation break up the transition to ochre soil and slope exposures. Soil uses scalar roughness, rock has mapped roughness. |

The shader reuses scan samples for runoff and geological variation. It adds fragment work, especially on the escarpment, without another geometry pass, render target or texture payload. Occlusion here concerns surface cavities. Large contact shadows still depend on geometry, lighting and shadow-map coverage. Physical displacement of the full terrain in the material would separate rendered ground from the elevation queries used to seat the walls and road. The terrain builder instead owns surface heights and projecting ledges. Water and plant shading are separately owned by [the landscape builder](landscape.js).

## Diagnostics and provenance

[Read-only map audit](evidence/material-maps.json) records SHA-256, image sizes, encoded bytes and per-channel means and standard deviations. [The audit script](textures.py) verifies all 14 RGB decodes, dimensions, non-constant channels and plausible tangent-map ranges. The files total 5,400,406 bytes on disk. This is an asset sum, independent of measured navigation traffic. The local preparation marks include `materials`, keyed by finish, with actual bound texture names, normal gain, period and shader key. Runtime scene inventory records the unique texture slots. Neither a decode nor a binding establishes the final appearance. Use the integrated captures for that judgment.

| Shared set | Colour / normal / ARM size, px per side | Source |
| --- | --- | --- |
| Wall | 2048 / 1024 / 1024 | [Rabdentse Ruins Wall](https://polyhaven.com/a/rabdentse_ruins_wall) |
| Ashlar | 2048 / 1024 / 1024 | [Old Sandstone 02](https://polyhaven.com/a/old_sandstone_02) |
| Paving | 1024 / 1024 / 512 | [Stone Pavers](https://polyhaven.com/a/stone_pavers) |
| Rock | 1024 / 1024 / 512 | [Rock Face 03](https://polyhaven.com/a/rock_face_03) |
| Soil | 1024 / 512 / unused | [Brown Mud Dry](https://polyhaven.com/a/brown_mud_dry) |

All five scan families already exist in the read-only 05.9A preview. The [original project inventory](../code-first-phase-05-6c/ASSET_LICENSES.md) and [conversion record](../code-first-phase-05-8e-1/TEXTURE_PROVENANCE.md) identify the existing [Poly Haven CC0 assets](https://polyhaven.com/license), permitted for adaptation and public portfolio display. No source was re-encoded, regenerated or downloaded. No reference photograph is a deployed texture. The weathering, carved motif and projection code are original project work. Cost ₹0.
