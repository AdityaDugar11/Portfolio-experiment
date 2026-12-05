# Phase 05.7B architecture

The isolated Three.js viewer keeps the Phase 05.7A map fit, inspection and resource guards. It imports the same Junagarh R2 district and Mehrangarh 170× scene builders. The production route and protected phase implementations remain at the checkpoint.

## Two inspection profiles

The regional presets instantiate a single Kumbhalgarh presentation with the original gate, lower courts, defensive terraces and summit palace. The core geometry is assembled from the native builders, with its local transforms baked before a uniform presentation scale. The stone UV repeats and corrected seams are carried forward. The main defense connectors outside the core follow the new roof. The outer F1 uses the original path knots, interpolates a compact, monotonic footprint and follows the rendered roof as a low-profile stone wall. A few outlying approach retainers, bastions and precinct buildings are reserved for native inspection because they add little at map distance and create secondary terrain conflicts.

The detailed presets use the accepted 05.6B architecture with the full 05.6C photo, normal and roughness maps, and the 05.7A native-to-atlas adapter at its 42× inspection transform. Both static entrance variants are available in that profile with the documented alternate grade. The region and native profile resolve from the selected camera. Changing profiles reloads the isolated route with the same selection. This prevents simultaneous visible geometry and bounds memory. Orbit and reset work within a profile. Manual zoom keeps the selected profile, so a zoomed-in regional scene remains a presentation study.

## Regional geometry and resources

- `preview.ts` composes the inherited Rajasthan, Junagarh R2 and Mehrangarh 170× modules, picks a profile, and manages camera presets, controls, browser context recovery and teardown.
- `ground.ts` adapts a bounded runtime roof, with shared midpoint vertices and preserved positions and normals outside the influence area. Its spatial triangle lookup supplies heights used by outer walls and foliage. The local triplanar shader uses stock rock and soil albedos.
- `presentation.ts` builds the regional proxy and its contiguous outer wall, shades the imported photographic albedos and places clustered woodland using the resident atlas vegetation mesh and material.
- `diagnostics.mjs`, `verify.mjs` and `make-review.py` create hardware captures and anchored measurements. Diagnostic rendering lives in the test interception only. Generated visual evidence goes to this phase.
- `index.html`, `vite.config.mts`, `tsconfig.json` and `run-guarded.py` provide the isolated preview, typecheck, production build and guarded browser validation.

The regional route fetches seven existing albedos while the foundation builds and decodes them at a 1,024-pixel regional limit. Bounded aniso and mip filtering retain the texture scale at overview distance. Normal and roughness scans, close-range shrubs, rocks and native terrain tessellation load only when a native preset is selected. The renderer warms shader programs before first submission and continues to render on demand after initialization. One teardown releases the profile's geometry, maps, decoded bitmaps, listeners, controls, shadows and queries.
