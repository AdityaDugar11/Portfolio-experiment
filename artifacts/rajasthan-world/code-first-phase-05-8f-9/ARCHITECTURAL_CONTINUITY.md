# Four forts in one Rajasthan preview

[Preset comparison](evidence/final/contact-sheet.jpg) · [Inspection](evidence/final/inspection.jpg) · [Map and in-flight geometry](evidence/final/regional.jpg)

## Why distance changed the architecture

F.8 displayed separately clustered, vertex-coloured meshes at Regional and Approach. Those meshes used broad colour groups, flat normals, map lighting and a different terrain and vegetation representation. The native builder was already available at close range. Moving the camera switched which representation owned the image. The native diffuse maps passed the colour-space checks. Changing all their gamma settings would have damaged the reference.

F.9 keeps one renderer and canvas. It keeps the map resident, loads one selected medium mesh and prepares one native scene on demand. A worker can prepare numeric buffers during departure. The native scene replaces the map draw at the same eye position, with a short 155 ms blend from a single framebuffer copy. Reduced motion skips that blend. The selected scene now serves all three settled presets and free inspection. The controls use a field-of-view-adjusted distance with hysteresis at 1.30/1.43 and 2.24/2.48. Only selected small ornament groups switch off below 0.29 projected pixels and return above 0.39. [Controller](main.js) · [Detail rules](continuity.js)

This removes repeated swaps during local zoom. The underlying map and local scenes still have separate terrain, foliage, fog, shadow coverage and lighting. The regional material uses linear RGB8 and derivative-filtered stone courses. Native work retains its UVs, sRGB colour, linear normal and roughness inputs, mipmaps, shadows and site exposure. Mehrangarh keeps Neutral at 1.07, the others ACES at 0.98, 0.98 and 1.03. The switch from the map is still visible. Compare the raw stream images with settled views before judging the transition. Do not infer a single continuous terrain mesh from the presets.

## Junagarh

The old red group could include recessed and palace stone. [Extraction](derive.js) uses the eight M1–M7 material identifiers including M3B, retains fine M5 paving coordinates and offsets that layer by 0.017 local units to avoid broken patches over sand. The V4 architecture and the F.8 local sandstone multiplier remain. Distant materials are palette approximations. Regional road shading and native ground still differ on arrival. [Regional](evidence/final/matched-regional.jpg) · [Approach](evidence/final/matched-approach.jpg) · [Detail](evidence/final/matched-detail.jpg)

## Mehrangarh

[Six matched cameras](evidence/final/mehrangarh.jpg) · [Road samples](evidence/final/east-contact.json)

The two short returns near the eastern gate were drawn at independent stations and continued through the descending road. The [adapter](bed.mts) replaces those two runs with the paving edge vectors, carries the coping up the bend and closes the ends. It probes both sides at roughly metre intervals for the retaining depth. The separate defensive curtains and palace stay in place. The lowland mesh yields at both road ends. A wider collar trial put 1,604 samples below ground by up to 6.07 m, so that variant was removed. [Failed trial](evidence/iteration/east-contact.json)

The independent [triangle check](east.mjs) sampled 13,872 positions on 13 road intervals including edges. None fell below the delivered rock mesh. Minimum clearance was 0.178 m and the largest offset to a matching rendered road vertex was 0.000013 m. This check covers the eastern approach to the upper bend. It does not certify every other ramp or all masonry joints. The new coping, wings and landing treatment are interpretations.

## Kumbhalgarh

[Map](evidence/final/kumbhalgarh-map.jpg) · [During loading](evidence/final/kumbhalgarh-mid.jpg) · [Settled](evidence/final/kumbhalgarh-native.jpg) · [Full-width measurements](evidence/final/structural.json)

The former collar released into the regional valley while parts of the east road and outer F1 line retained native elevations. Sparse centre and edge stations could miss a hollow between sections. F.9 keeps the temple shelf, blends out along the ridge and encodes local height relative to the source triangle. Outer structural vertices transfer this offset to the actual refined regional surface, with deeper footings and an 8 cm allowance on low positive offsets. The transition spans local radii 168–257 m. This can change wall heights across very steep distant cross-sections. Core palace stations stay fixed. The frozen mesh, horizontal anchor and uniform scale remain unchanged.

The [builder](bed.mts) samples the swept base and both deck triangles, uses the lower adjacent cut at joints and tapers upward corrections along the route. The lower road meets the access alignment at Hanuman Pol at 76.05 m. The final bend runs into Vijay Pol along its gate normal, with two short overlapping returns. Five upper gate sills track their local deck stations. The existing Ram Pol steps, filled landing, temple links, wing returns and alternate hidden entrance remain distinct. New and inherited connecting geometry is interpretive, including the Vijay bend. There is no new survey for these forms.

[Verification](structural.mjs) checks all five generated wall runs, six road runs and 136 visible bastion fans. It excludes only the two hidden alternative Ram Pol drums. It interpolates the rendered diagonal across width and between stations, with nominal 0.67 m grid subdivisions and radial drum samples. Both lighter meshes match native station coordinates to pre-drape Float32 vertices, then use the actual delivered heights. The local test uses builder stations and the worker terrain triangle interpolator. The [earlier run](evidence/iteration/structural-before-grading.json) found deck intrusions up to 2.72 m. The final 537,918 samples per representation have no missing matches or negative clearances. Minimum embedment is 2.702 m locally and 2.471 m on the other two meshes. Deck minima are 0.163 and 0.098 m respectively. These are model distances.

The gate test compares centre headroom to the authored arch profile, Hanuman threshold continuity and the Vijay entry direction. The landing overlaps the last step by 0.229 m with 14 mm height difference. [Stations and joins](evidence/final/contacts.json) · [Additional high view](evidence/final/ridge-high-native.png) · [Temple approach](evidence/final/ridge-crossing-native.png). Sampling is finite. Separate palace boxes, every door swing, intervening decorative masonry and a traversable route through every summit court remain unverified. Some low cameras are obstructed by actual trees and hills. The raw views are retained.

## Amber

The F.4 palace, causeway, garden and Maota layout remain. Shared ground extends into the basin. A sampled outer skirt joins the edge of the detailed DEM to regional heights. Band-limited height and colour variations reduce radial streaks where the outer sample spacing grows. This is an approximate context surface outside the local data. Distant terrain is softer than at the palace and the first scene change remains noticeable. [Water treatment](HYDROLOGY.md)
