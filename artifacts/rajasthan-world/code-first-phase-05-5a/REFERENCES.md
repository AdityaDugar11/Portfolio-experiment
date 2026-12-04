# Phase 05.5A references

## Owner visual direction

The supplied Rajasthan aerial heritage map guides the presentation. The review focuses on distinct miniature silhouettes, a rocky footing under Mehrangarh, continuity with the regional landforms, and the relative prominence of the two forts. The attachment is private, with unverified publication rights. It is absent from the repository and runtime. The attached positions, towns and skyline were not used as geographic data.

## Geography and architecture

- Chapter 01 and Chapter 02 locations, axis convention and projection come from the committed atlas anchor data. The source statements and site-point role are recorded there. [Frozen anchors](../code-first-phase-05-1/foundation/data/anchors.json)
- The road joins use the frozen water and road raster's green channel at projected X/Z coordinates (−38.4, 32.3) and (−61.9, −44.0). At the containing source pixels the green values are 112 and 210 out of 255, respectively. The road continuity is a regional presentation approximation. Terrain, original water shapes and the raster source carry forward. [Road and water cache record](../code-first-phase-05-1/foundation/data/water-roads-cache.json)
- The exterior geometry and dimensions carry forward from committed 05.4D and its reference history. The central east gate and its gallery are interpreted. The documented northeastern Jai Pol follows the inherited museum-trail references. No survey, new photogrammetry or revised fort footprint was used. [05.4D reference record](../code-first-phase-05-4d/REFERENCES.md) · [05.4D reconstruction record](../code-first-phase-05-4d/ARCHITECTURE.md)
- Junagarh R2 uses the committed original entrance and masonry restoration. [R2 verification and reference history](../code-first-phase-05-3d/VERIFICATION.md#053d-r2-masonry-restoration)

## Material provenance

The regional material stack reads the existing 05.1 map assets. Mehrangarh uses the committed defensive color, normal and roughness bake, CC0 Old Sandstone 02, Fine Grained Wood, and Worn Rock Natural 01. The bake's grain source and author attributions carry forward. No acquired or newly generated media is needed. [Mehrangarh material licenses and authors](../code-first-phase-05-4d/REFERENCES.md#texture-provenance) · [Existing asset inventory](../research/junagarh/materials/inventory.json)
