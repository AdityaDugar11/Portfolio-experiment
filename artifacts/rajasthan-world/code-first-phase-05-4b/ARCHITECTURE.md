# Phase 05.4B architecture

## Fixed site data

The native scale, latitude and longitude, crest and western enclosure coordinates, both approach paths and primary palace range positions follow 05.4A. The two review scenes load separately. 05.4B uses its own Vite port, cache, code, and captures. The comparison harness supplies the same static eye, target, field of view and viewport to both scenes.

## Surface and light

The 05.4A albedo shader converted the sRGB-decoded scan to a single luminance before tinting. In 05.4B each decoded RGB channel is divided by its scan mean, then retained in the material response. The three measured source means for defensive, palace and rock scans are respectively (0.271, 0.210, 0.153), (0.251, 0.141, 0.050), and (0.397, 0.276, 0.145) in linear sRGB. The defensive scan receives an additional low-frequency colour contribution from Sandstone Blocks 04. Continuous world-height bed variation and soft mineral staining are independent from the texture repeat. The same UV offset is applied to albedo, normal and roughness on masonry. Terrain uses matched triplanar projections for all three channels.

The test scene uses Neutral tone mapping, restrained warm directional light and cool sky fill. Its reduced atmospheric density preserves the distinction between the cliffs and defensive masonry. Shadows are recalculated only when the scene is first prepared. The renderer preserves event-driven interaction, hardware limits and context-loss cleanup.

## Relieved architecture and geology

- The rich palace ranges use piers and shaped face panels around setback windows, tapered bracket stacks, deeper jharokha projections and short joins on occupied edges. Court voids remain open. Details approximate the source vocabulary.
- Jai Pol uses the photographed flat frame, recessed pointed and scalloped orders, interrupted upper masonry screen and exterior barrel passage. The soffit has an independent developed UV chart with accumulated arc length across the arch and actual depth along the passage. The reference image's monumental foreground tower pairing was not introduced. Other route gates retain their earlier place and approximate form.
- The escarpment is a continuous mesh with more sampling concentrated at the cliff. Taper and lower masonry edges extend below the sampled rock. Ribs, fractures and tilted strata in the height field replace detached decorative rock shards.
- One instanced, asymmetric leaf mesh supplies slope scrub and clustered vegetation within the western enclosure. The gallery and main upper court remain unobstructed.
