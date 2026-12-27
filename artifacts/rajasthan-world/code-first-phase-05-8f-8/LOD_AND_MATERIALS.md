# Geometry, materials and streaming

[Matched tiers](evidence/contact-sheet.jpg) · [Native comparisons](evidence/comparisons.jpg) · [Raw model counts](evidence/models.json) · [Validation](evidence/validation.json)

[Extraction](derive.js) runs against the same amended sources as the native assemblies. Clusters are separated by material color. Smaller cells preserve Kumbhalgarh wall bodies and Amber garden divisions. A final Float32 area test removes collapsed triangles after averaging. [Byte packing](pack.py) differences neighboring positions and indices, separates byte planes for gzip and verifies exact inverse reconstruction. Only the selected approach is fetched. The complete native builds stay on demand.

| Fort | Regional | Approach | Native | Other views |
|---|---|---|---|---|
| Junagarh | [Map tier](evidence/fort-0-2.png) | [Approach](evidence/fort-0-1.png) | [Detail](evidence/fort-0-0.png) | [Side](evidence/side-0.png) / [rear](evidence/reverse-0.png) |
| Mehrangarh | [Map tier](evidence/fort-1-2.png) | [Approach](evidence/fort-1-1.png) | [Detail](evidence/fort-1-0.png) | [Side](evidence/side-1.png) / [rear](evidence/reverse-1.png) |
| Kumbhalgarh | [Map tier](evidence/fort-2-2.png) | [Approach](evidence/fort-2-1.png) | [Detail](evidence/fort-2-0.png) | [Side](evidence/side-2.png) / [rear](evidence/reverse-2.png) |
| Amber | [Map tier](evidence/fort-3-2.png) | [Approach](evidence/fort-3-1.png) | [Detail](evidence/fort-3-0.png) | [Side](evidence/side-3.png) / [rear](evidence/reverse-3.png) |

The derived meshes encode linear RGB8, sharp face normals, filtered stone courses and .92 roughness. Native diffuse slots are sRGB. Normal and packed data remain linear. The local sandstone multiplier moves from #ad877a to #9b9187, reducing red dominance independently of the palace. Ochre sand, existing footprints and the interpreted F.7 ranges remain. Mehrangarh uses deeper oxide browns. Kumbhalgarh has a darker ground mix and a subset of the actual planting positions. Amber separates plaster, earth, path, roof, stone and inlay. Both derived water batches follow the F.4 outline with a muted, view-dependent response. Reflection, detailed planting and weathering remain native.

One canvas keeps the previous geometry until the next batch is available. Opaque swaps replace the old transparent framebuffer dissolve. Manual orbit uses distance hysteresis. Differing ambient light, material response, ground resolution and distant scenery can still produce a visible change at handoff. Native scenes retain their individual profiles, including Neutral 1.07 at Mehrangarh and ACES .98, .98 and 1.03 at Junagarh, Kumbhalgarh and Amber respectively. Shadow refresh and restored-context checks are covered in [verification](VERIFICATION.md). Fine profiles remain simplified. Neither color equality nor imperceptible handoff is established.

## Lighting checks

The regional sun starts at (−660, 510, −90), intensity 2.7, with hemisphere intensity .82. Its direction moves toward the site profile between 460 and 130 display units, increasing hemisphere intensity by up to .63. Shadow refresh is requested on light buckets and tier changes. Regional PCF soft shadows use bias −.00018 and normal bias .31. Fog begins beyond the focal distance at max(110, 1.25 × radius). Close native terrain uses its own environment.

Native Junagarh uses sun 2.48, bias −.00011, normal bias .026 and shadow near/far 55–205. Mehrangarh uses 3.23, −.00028, .26 and 10–880. Kumbhalgarh uses the final local override (247, 399, 559), intensity 3.38, hemisphere 1.38, bias −.0002, normal bias .27 and 8–1,600. These sites use 2,048 desktop and 1,024 compact shadow maps. Amber retains its F.4 profile. [Regional setup](map.ts) · [Native defaults](forts.ts) · [Final overrides](local.js) · [Fixed-pose recovery](VERIFICATION.md). Distinct native light directions, foliage coverage and shadows remain visible. No blackout was reproduced in the sampled sequences.
