# Material diagnostics

The committed GLB has eleven named materials. The preview retains all eleven assignments and reads the actual existing Phase 05.6C CC0 texture set. No texture image is rewritten. [Source inventory and license](../code-first-phase-05-6c/ASSET_LICENSES.md) · [Pixel and GLB audit](evidence/texture-audit.json) · [Source-map sheet](evidence/texture-source-sheet.jpg).

| Material | Map | Selected U period / V period in metres | Normal strength |
| --- | --- | --- | ---: |
| Golden foundation sandstone | Old Sandstone 02 | 3.0 / 3.0 | .76 |
| Ochre lime | White Stucco 02 | 2.5 / 2.5 | .51 |
| Cream lime | White Stucco 02 | 2.1 / 2.1 | .36 |
| Dressed sandstone | Old Sandstone 02 | 2.0 / 2.0 | .67 |
| Red trim | Old Sandstone 02 | 1.65 / 1.65 | .54 |
| Roof paving | Stone Pavers, cooler aged tint | 2.9 / 2.9 | .52 |
| Court paving | Stone Pavers, warmer tint | 2.6 / 2.6 | .66 |
| Timber | Fine Grained Wood | .76 / 1.8 | .60 |
| Fresco | White Stucco 02 | 1.7 / 1.7 | .27 |
| Green inlay | White Stucco 02 | 1.9 / 1.9 | .18 |
| Garden | Authored solid colour | No image map | — |
| Exposed rock test specimen | Rock Face 03 | 3.0 / 3.0 | .82 |

The eight 2.50 × 2.37 m test panels use the same runtime materials as the architecture, with a separate rock test surface. Top row is golden sandstone, ochre lime, cream lime, and dressed sandstone. Bottom row is timber, roof paving, court paving, and rock. The bottom four cards are neutral reference reflectances. [Calibrated cinematic panels](evidence/verify/lab-calibrated.png) · [Calibrated neutral panels](evidence/verify/lab-neutral.png) · [05.8D panels, identical final fixture view](evidence/verify/lab-baseline.png).

## Channel controls

Albedo-only retains the colour texture and scalar roughness but removes image normal, roughness and AO channels. The normal, roughness and AO diagnostic modes each add that single map to the albedo control. PBR combines all applicable channels. These controls preserve camera, geometry, and key/fill lighting. [Channel comparison](evidence/material-channels.jpg) · [Masonry contribution frames](evidence/verify/).

Colour images are tagged sRGB, normal and ARM images are linear data. The checked-in source license identifies the normals as OpenGL and the r174 shader uses ARM green for roughness and red for AO. The wood ARM file is a grayscale roughness map, verified by its RGB channel histogram. Timber AO is disabled in the calibrated profile. Metalness remains scalar zero for these non-metal surfaces. The original wood normal is nearly flat, so even an increased normal scale cannot supply board separation, deep cracks or hinge hardware.

The larger surface normals expose grain and stone joints at the masonry distance. The shorter meter periods increase the number of courses represented across large walls. These are visually evaluated repeat periods and approximate construction scales. The final shader removes the arbitrary baseline sinusoidal/altitude variation and uses the photographed texture content with material-specific reflectance tints and small per-material linear gains. Authentic directional runoff and localized repair wear will require geometry-specific assignment and reference coverage.

The raw diagnostic and region-batched version use the same local UV basis for repeat families. Non-instanced pieces keep metre-space projection and all attributes survive merging. Every projected buffer in the captured profiles is finite. The calibrated repeated families now compensate for instance scale before UV projection, grouping by scale signature. This adds six draw calls at the hero camera without changing triangle count; the final baseline image remains pixel-identical. Both rendering paths use the same material and corrected projection. The final raw/batched comparisons quantify residual raster and culling effects. Texture load completion and numerical runtime color space, dimensions, mipmaps, filtering, anisotropy, and map slots are recorded in the [hardware measurements](evidence/verify/metrics.json).
