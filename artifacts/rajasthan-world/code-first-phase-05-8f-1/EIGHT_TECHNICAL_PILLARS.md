# Eight technical pillars

| Pillar | Status | Implementation and evidence |
|---|---|---|
| Procedural modeling | Implemented | Native metre-scale [generator](model.py), [MCP checkpoint and inspection](evidence/mcp.json), [paired neutral geometry](evidence/clay-comparison.jpg), [repeated byte hashes](evidence/reproduction.txt). |
| PBR Materials | Implemented | Colour, normal, roughness and AO restoration, scalar oxidised iron, occlusion, drainage and wear. [UV and surface checks](PBR_MATERIAL_VALIDATION.md). |
| Instancing | Implemented | Native repetitions for arches, posts, screens and crests. Three InstancedMesh for selected expensive repeats, spatial material batches for the rest. Door leaf batches stay separate. [Measurements](PERFORMANCE.md). |
| Shadow Mapping | Implemented | Directional PCF soft shadows, 2048 desktop and 1024 small-screen. Bias −0.00009, normal offset scales with camera extent. Quantised local coverage inside 100 m. An orthographic depth atlas approximates shelter at overhangs and joints. [Detail](evidence/final/detail-proof.png). The static atlas is an approximation, separate from the solar shadow. |
| Water Shader | Retained and refined | Existing Maota polygon, island cutout and one 640 × 480 planar target. Added normal-dependent Fresnel, small ripples, shoreline distance bands and off-frustum rejection. [Lake](evidence/final/lake-proof.png) · [shader](daylight.ts). Depth is inferred from shore proximity. No bathymetry or second reflection. |
| Emissive Lightning | Intentionally disabled | Daylight has no luminous fixtures. No emissive stone, plants or water, artificial bolts, night variant or glowing edges. |
| Particle Systems | Deferred and disabled | Zero particles in every mode. A future approved dust pass would require fixed seeds, depth testing, a bounded count scaled by device, zero under reduced motion and zero in all comparisons. No particle emitter ships. |
| Bloom & color grading | Implemented for colour, bloom disabled | Linear lighting, sRGB output, ACES filmic at 1.03, thin fog density 0.00045. Cinematic K and neutral Kn use separate sun orientations and colours. No bloom pass. [Matched lighting views](evidence/light.jpg). |
