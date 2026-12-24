# Phase 05.8E material audit

The owner explicitly requested additional texture and surface realism after reviewing 05.8E. The complete exterior remained schematic and the material foundation is unapproved.

The local committed 05.8E implementation is the source of truth. It imports the unchanged 05.8D Sculta GLB and terrain, projecting non-indexed triangles in metre coordinates. The original GLB has no native UVs. Transformed repeat instances receive scale-compensated projection; merged geometry uses world-space projection. The original texture filters are linear magnification and trilinear mipmap minification, with anisotropy capped at six. Colour maps use sRGB, normal and packed data use linear colour space. Normal maps follow the OpenGL convention. Green ARM is roughness and red is AO, except timber and soil have grayscale roughness maps. Timber AO remains disabled. Original texture resolutions and pixel statistics are in the [05.8E audit](../code-first-phase-05-8e/evidence/texture-audit.json); runtime slot assignments, texture flags and image sizes are in [final metrics](evidence/verify/metrics.json).

| GLB material | Placements | Photographic source | UV period m |
| --- | ---: | --- | --- |
| Base | 24 | Old Sandstone 02, added Ruins Wall variation | 3 |
| Dressed | 925 | Old Sandstone 02 | 2 |
| Red | 26 | Old Sandstone 02 | 1.65 |
| Ochre | 60 | White Stucco 02 | 2.5 |
| Cream | 263 | White Stucco 02 | 2.1 |
| Fresco | 12 | White Stucco 02 | 1.7 |
| Green inlay | 2 | White Stucco 02 | 1.9 |
| Wood | 16 | Fine Grained Wood | .76 × 1.8 |
| Roof | 2 | Stone Pavers | 2.9 |
| Paving | 9 | Stone Pavers | 2.6 |
| Garden | 16 | Authored scalar colour | — |

At the hero view the closest façade is hundreds of metres from the camera; a 2 m-wide texture occupies only a small number of pixels in the full image. Mipmap filtering suppresses small grains and joints, so the sample panel cannot demonstrate aerial character. Macro variation needs physical wavelengths that remain visible from that distance. Repetition on wide planes, low material contrast in broad areas, flat façade topology and homogeneous paving were visible in the committed capture. The texture map itself is only one contributor; missing relief, doors and roof silhouettes require subsequent architecture.

The existing K and Kn calibrated lighting, Fresnel water, geometry and LOD controls remain available; 05.8E is the direct baseline. The final capture script records all cameras and physical settings.
