# Multi-scale material system

The isolated preview extends the existing MeshStandardMaterial shader rather than replacing physically based illumination. Existing maps, UV scale compensation, shadow coverage and fog are reused.

## Macro

Filtered, continuous world-space value fields at approximately 5 m and 1.85 m provide irregular broad tonal transitions. Elongated vertical fields around 0.65 × 5.4 m simulate runoff. A per-source-mesh base height attribute fades dirt upward over 0.85 m. Geometry-name exposure classes distinguish retaining structures (1.3), carved and arch parts (.62), coping and parapets (1.1), and ordinary walls (1). These are reference-informed approximations rather than surveyed damage masks. They survive spatial merging and are based on the actual world transform for repeated members. Roofs and courts receive subtle anisotropic surface wear. Timber uses elongated grain fields and its existing directional UV period.

## Medium

Photographic stone courses and plaster pores retain their actual map and period. Existing scanned ruins wall contributes a low-frequency luminance variation on foundation masonry. Stone and roof use a filtered approximately half-metre variation without duplicating visible mortar outlines. Plaster receives limited two-sample blending and mineral discolouration while keeping intact plaster free of block patterns. Timber retains photographed grain and existing leaf/tie boundaries. The map is not a painted set of door fittings.

## Micro

Fine 55 mm noise (directionally stretched for timber) modulates albedo and roughness modestly. Fine normal detail uses the already licensed plaster normal scan for mineral materials and the existing wood normal for timber. The tangent-space base normal remains the principal relief. No added displacement, geometry or silhouettes. Implicit texture derivatives maintain mipmaps for both texture scales. Procedural fields fade toward their mean as their screen footprint exceeds approximately one pixel. This is continuous, with no distance-triggered texture swapping.

## Terrain

The frozen height grid is retained. Its existing slope/outcrop factor is mixed with spatial fields, dampening the strongly banded old rock mask. Brown Mud Dry supplies roughness and normal for dry soil, with Rock Face 03 supplying exposed rock. Gravel is represented by blended photographic soil and rock response. Sparse grass and vegetated ground use differential earth/vegetation tints and soil grain; there is no new blade geometry or dedicated grass scan. Existing trees remain in place and the current water and shoreline are preserved. No geological survey or actual surface change is implied.

## Controls

05.8E is the calibrated control, combined is the proposed E.1 candidate. Macro/medium/micro controls add each selected layer to the same photographic base and E.1 palette. Neutral and cinematic share the material parameters. All shader adjustments are local to this preview.

## Geometry deferred to 05.8F

The door leaves need documented board construction, separately modelled iron fittings where reference-supported, and hinge-axis pivots. Entrance proportion, arch recess depth, carved brackets, jharokhas, chhatris and masonry silhouettes require actual geometry. There are no metal material IDs in the native Amber geometry. No fake hardware was introduced. See [the existing entrance reconstruction plan](../code-first-phase-05-8e/ENTRANCE_RECONSTRUCTION_PLAN.md).
