# Reconstruction and diagnosis

[Native generator](model.py) · [Full garden](assets/garden.sculta) · [Garden GLB](assets/garden.glb) · [Structure](assets/structure.sculta) · [Open](assets/proof.glb) · [Closed](assets/closed.glb) · [Runtime](garden.ts)

## Why the previous island appeared suspended

The [05.8F.2 source](../code-first-phase-05-8f-2/assets/proof.sculta) and its exported world-space triangles agree. The solid ranged from −2.30 to +3.10 m with a +3.41 m walking surface. It crossed water at +0.04 m. The eight-vertex island already matched the hole cut in the lake. Its base cleared the rendered bed, whose flat interior reaches −4.16 m. From above, this submerged gap was hidden. A single unbroken wall finish, light shallow-water band, blank return and twelve green pads with square centres reinforced the slab silhouette. The 4.6 m wide north deck continued to N 38 above open water. Its old canopy and the little tree obscured the actual access relationship.

## Geometry

The lower promenade stays at +3.41 m. A spread, plinth and inset ledge carry continuous weathered walls. The middle walk at +4.98 m surrounds the high court at +7.22 m. Stepped solids seat into the walks. The southeastern return carries a vaulted gallery and parapets, with the small red opening at the upper threshold. One clear arch spans the channel west of that return. The 9 m opening, 5.1 m width, approach steps and gateway proportions fit the available space. These values are design estimates. [Evidence and limits](KESAR_KYARI_REFERENCES.md)

Four central beds flank crossed pale axes and a scalloped dry recess. Ten secondary beds occupy two levels. Octagonal cells, eight-point stars and diamond links, each in raised stone, share prototypes. Soil starts below the rims. Seeded clumps vary in height, radius, tone, orientation and density. Nine trees use clustered crowns. Only the inherited island tree is replaced. The native GLB carries solids and material slots. Browser code adds foliage, calibrated textures, lighting and animated water. GLB-only review omits those treatments.

[Viewer](preview.ts) reuses the prior batching, light profiles, close shadow fitting and lake. The garden uses its own material slots for pale stone, paving, warm rendered masonry, a coursed toe, red rails, soil and the recessed basin. Developed perimeter UVs share a height datum. Normal, roughness and occlusion data come from the existing library. Soil has a high constant roughness to keep dry earth matte. Wet attenuation and roughness follow actual water height. No new maps or paid assets were acquired.

The exporter had shared the old garden canopy and drum with Shila and Suraj Pol. Re-exporting after removal would retriangulate three palace nodes. [Preservation step](preserve.py) transfers their original indices, vertices, normals and transforms into the new assemblies. [Validation](validate.py) compares all non-garden triangle arrays with 05.8F.2 in each pose. No historical source is written.
