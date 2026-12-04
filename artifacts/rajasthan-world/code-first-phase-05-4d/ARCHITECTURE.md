# Phase 05.4D architecture

## Visual failure analysis and reconstruction plan

Recorded before geometry changes. Image 1 is the rejected 05.4C capture, 1440 × 960. Image 2 is the owner's visual reference, 1671 × 941. Relative image measurements are approximate because camera, crop and source perspective differ.

| Feature | 05.4C diagnosis | Reconstruction decision |
| --- | --- | --- |
| Overall silhouette and width to height | Three apparent belts span much of the scene. The highest continuous frontage reads as a roof edge above a broad exposed wall. The model's rear-left silhouette slopes largely into an empty mound. | Break the middle defense into returns and occupied shoulders. Carry the palace wall and its jharokhas down into the fortified edge. Add a taller, irregular rear wing and planted precinct behind an open central court. |
| Entrance and drums | The portal surround occupies about one-tenth of Image 1's width. The reference gallery occupies nearer one-fifth, and the drum pair plus portal read as a greater part of the lower half. | Widen the gatehouse and approach, keep two heavy tapered drums, and enlarge the upper gallery in three articulated groups. Seat the wall returns inside the drum volumes. |
| Main façade and roof lines | The long bands of similar dark windows and flat slabs suppress vertical hierarchy. The central court is visually pushed behind a continuous front bar. | Use unequal stacked bays, prominent enclosed jharokhas, slit windows, grouped balconies and connections that change height. Retain an open paved court visible from the front camera. |
| Rock and vegetation | Broad brown slopes and sparse small tufts make the hill read as soil. Sharp contacts look extruded rather than founded. | Add rock-connected ledge ribs and sharper erosion cuts, with trees concentrated on a few terraces and at sheltered bases. Keep the regional terrain protected. |
| Surface and light | Broad weathering bands remain visible farther away than individual blocks. Pale carved elements and generic openings read flat. Light and colour are compressed into similar ochre values. | Diagnose the exact source and C shading first. Use moderately contrasting block fields, local saturated mineral variation, golden carved surfaces, separate rough rock, and warm directional light with cool sky fill. |
| Perspective and backdrop | The top surfaces occupy a larger fraction of the image, and the houses dominate the negative space. The reference looks more squarely toward the gate and rear upper court. | Lower and tighten the frontal viewing angle. Preserve 05.4C's exact comparison camera separately. Delete the entire settlement generator and keep a restrained natural horizon. |

The local gate and revised palace frontage are reference-driven, including the relative proportions described above. Neither attachment establishes measured architecture or the camera's surveyed location. The native metre basis, north orientation, anchor and the separately documented northeastern Jai Pol remain in use.

## Implemented frontage

The interpreted gatehouse stands on the east shoulder, with a 9.4 m clear pointed arch in this model, a deeper masonry reveal, separate static timber boards, a stepped three-part upper gallery, and two battered 11.9 m-radius upper drums. The connecting parapets follow the bridge grade. Two short upper defense returns now end at occupied wings. Their open middle exposes planted terraces and the lower storeys of connected palace ranges. The large foreground wall remains structurally continuous.

Upper elevations use distinct schedules of slits, projecting jharokhas, arcades and galleries. The schedule varies with wing height and role. Smaller spans and recessed surrounds create different depths of shade. The court remains open behind the cliff-edge wings, with a higher rear hall and roof pavilions. A separate route and viewpoint preserve the documented northeastern Jai Pol.

The extended local terrain uses continuous steep fractures, stepped ledges with buried ends, and narrower stone ribs. Walls and drums use sampled rock footings. Shelter pockets carry grouped tree instances. The two old urban instance families and their generator were removed. A low-profile natural terrain mesh provides the distant backdrop.

## Surface implementation

The new defensive atlas is an original, repeatable 2048 × 1024 bake across 10.4 × 5.6 metres. It layers varying block heights and laid offsets, chipped lime-mortar edges, per-stone colour and roughness, and a derivative normal from millimetre- to centimetre-scale relief. Reused CC0 photographic high-frequency gravel contributes independent grain. Each material map follows the same UV density. The cylinder side UV uses its actual ring circumference, allowing consistent apparent block scale on a battered drum. Broad, slow mineral shading is independent of the tile. Legacy procedural horizontal bedding was removed from the defensive material. Fine-cut and paving surfaces use their existing scans, including pale surrounds and carving. The rock shader uses matching triplanar coordinates with dark recesses and higher normal response.

The inspection renderer keeps owned, event-driven resources and the 1920 × 1440 cap. It preserves exposure 1.07 for the matched camera. Town-free terrain, bastion UVs and the historic viewport remain independently inspectable.
