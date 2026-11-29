# Rajasthan World · Phase 05.1B

[Live overview](http://127.0.0.1:4073/) · [Western elevated](http://127.0.0.1:4073/?view=desert) · [Dunes close-up](http://127.0.0.1:4073/?view=dunes) · [Progress and measurements](PROGRESS.md)

The western Thar uses 70 authored and seeded dune forms across three locally refined terrain tiles. Each crescent has a broad windward slope, a steeper slip face and varying horns. The added height tapers to the approved state rim and around each chapter anchor. The original 4 × 4 tile layout, overview pose, and foundation assets are retained. [Refinement cache metadata](foundation/data/desert-cache.json)

A shared Three.js material blends the 19 sampled reference colors with 1K sand normals and roughness and sandy gravel color and normals. Wind ripples are a separate shader detail with pixel-scale filtering. The cutaway and directional lighting still use the approved setup. [Reference palette](palette.json) · [Sand 03 by Charlotte Baglioni](https://polyhaven.com/a/sand_03) · [Sandy Gravel 02 by Dario Barresi](https://polyhaven.com/a/sandy_gravel_02)

| Browser capture | Camera key |
| --- | --- |
| [Complete Rajasthan](foundation/review/05-1b/01-overview.png) | **1** or **Home** |
| [Elevated western desert](foundation/review/05-1b/02-western-elevated.png) | **3** |
| [Close oblique dune view](foundation/review/05-1b/03-dunes-oblique.png) | **4** |

Click the canvas to focus it for camera shortcuts. **2** retains the original elevated map camera. Drag to orbit, right-drag or use arrow keys to pan, and use the wheel or pinch to zoom.

Run from the repository root. The existing Fedora resource guard applies the same limits to all commands. The preview stays running while the one browser verifier takes the three views in sequence.

```bash
phase=artifacts/rajasthan-world/code-first-phase-05-1
python3 "$phase/resource-guard.py" preview
```

Run the following commands from a second terminal with the same `phase` variable. The browser uses hardware WebGL with the desktop's Wayland display. The cached dune data is included and preparation skips generation when its inputs match.

```bash
python3 "$phase/resource-guard.py" prepare --desert
NODE_OPTIONS=--max-old-space-size=2048 node_modules/.bin/tsc -p "$phase/foundation/tsconfig.json"
python3 "$phase/resource-guard.py" build
WAYLAND_DISPLAY=wayland-0 python3 "$phase/resource-guard.py" verify
python3 "$phase/resource-guard.py" stop
```

The crescent placement and height are authored for a stylized atlas. The reference has more fine-scale variation in dune spacing, wind patterns and exposed sand than the close view captures. Phase 05.1C awaits visual approval.

---

# Approved Phase 05.1A foundation

[Open the guarded HTTP preview](http://127.0.0.1:4073/) · [Elevated angle](http://127.0.0.1:4073/?view=elevated) · [Progress and verification](PROGRESS.md)

Run from the repository root. The launcher uses the existing Vite, TypeScript and Three.js dependencies.

```bash
phase=artifacts/rajasthan-world/code-first-phase-05-1
python3 "$phase/resource-guard.py" preview
```

Stop with Ctrl+C in that terminal or run `python3 "$phase/resource-guard.py" stop` in a second terminal after setting the same `phase` variable. Opening [the foundation HTML](foundation/index.html) directly displays the launch command and HTTP link.

Drag to orbit, right-drag or use the focused canvas arrow keys to pan, and wheel or pinch to zoom. With focus on the canvas, **1** or **Home** restores the overview and **2** moves to the elevated camera. Camera interaction renders on demand.

- [Overview capture](foundation/review/01-overview.png)
- [Elevated capture](foundation/review/02-elevated.png)
- [19 sampled sRGB colors and source pixel coordinates](palette.json)

## Foundation

The 257 × 257 lattice is clipped to the existing projected state outline. The resulting 69,677 roof triangles use common positions and normals across 14 indexed tiles. Tile edges align with the sample grid so future detail tiles can retain the same border vertices for distance-based substitution. This checkpoint renders one base tier. The cutaway wall shares the outer seam and uses one 1024 × 1024 normal texture. The roof uses a uniform 28× vertical exaggeration of smoothed Copernicus elevations for readability at state scale. The outline uses a 40 m planar simplification tolerance inherited from the preparation approach. [Terrain cache metadata](foundation/data/terrain-cache.json)

The [anchor manifest](foundation/data/anchors.json) preserves the original ten chapter records and horizontal placements. Additional height fields put the points on the displayed triangles. The review images show the initial golden and olive ground colors, regional elevation and exposed sides. Fine dunes, detailed rock, vegetation, hydrography and roads belong to subsequent checkpoints.

## Resource guard and resume commands

The Fedora launcher verifies the cgroup v2 limits before running each operation in a dedicated systemd user scope. It checks Linux available RAM and NVIDIA VRAM every half second. At startup it requires at least 4 GiB available and less than 4,096 MiB VRAM in use. It stops the operation below the greater of 25% available system RAM and 2.5 GiB, or at 4,768 MiB VRAM in use. Scope swap is disabled and Node starts with a 2,048 MiB V8 heap limit. Machine-wide readings include background applications.

| Operation | MemoryHigh | MemoryMax |
| --- | ---: | ---: |
| Vite preview | 384 MiB | 512 MiB |
| Terrain preparation | 512 MiB | 768 MiB |
| Vite build | 640 MiB | 896 MiB |
| One Playwright Chrome instance | 1,152 MiB | 1,536 MiB |

The preview can stay open while one guarded work command runs. The browser guard owns only the Chrome instance started by the verifier. A browser opened by hand stays under the user's control. Inspection uses a 1280 × 720 drawing-buffer cap, DPR 1, a 1024 shadow map and draw-on-demand rendering.

```bash
python3 "$phase/resource-guard.py" self-test
python3 "$phase/resource-guard.py" prepare
NODE_OPTIONS=--max-old-space-size=2048 node_modules/.bin/tsc -p "$phase/foundation/tsconfig.json"
python3 "$phase/resource-guard.py" build
WAYLAND_DISPLAY=wayland-0 python3 "$phase/resource-guard.py" verify
```

Run verification with the guarded Vite preview already running. The verifier uses installed Chrome and Playwright. `CHROME_PATH` and `PLAYWRIGHT_MODULE` override their paths. Use the desktop's Wayland display for hardware WebGL on this host. `RAJASTHAN_SOFTWARE_GL=1` selects headless SwiftShader for an explicit software run. The bundled foundation payload is sufficient for preview. Preparation reuses the local Phase 01 `.cache` and skips generation when the source signature matches. Use `prepare --force` for deliberate regeneration.

## Source and rights

- The viewer uses the existing Phase 01 projected boundary and resampled elevations. [Phase 01 data package](../map-phase-01/README.md) · [Natural Earth public-domain terms](https://www.naturalearthdata.com/about/terms-of-use/) · [Copernicus DEM license](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)
- The existing chapter coordinates retain their original Wikidata statement IDs. [Wikidata licensing](https://www.wikidata.org/wiki/Wikidata:Licensing)
- The reused CC0 sandstone normal is Worn Rock Natural 01 by Dimitrios Savva and Rob Tuytel. [Poly Haven asset](https://polyhaven.com/a/worn_rock_natural_01) · [CC0 terms](https://polyhaven.com/license)
- The supplied reference contributed the sRGB samples and camera direction. The preview ships the resulting geographic geometry, material inputs and shaders. Asset cost is ₹0.

> produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved

---

# Earlier Phase 05.1 experiment

[Open the live local preview](http://127.0.0.1:4073/) · [Reference comparison](review/05-reference-comparison.jpg) · [Sampled palette](review/07-reference-palette.png)

From the repository root, run the following command and open the HTTP preview.

```bash
npm exec -- vite --config artifacts/rajasthan-world/code-first-phase-05-1/vite.config.mts
```

The viewer starts at the complete state. Drag to orbit, right-drag or use the focused canvas arrow keys to pan, and wheel or pinch to zoom. Select a camera to restore its framing. An HTML file opened directly displays the launch command and HTTP link. If startup fails or stalls, the page displays the cause and recovery instructions.

## Review views

| Camera | Live view | Chromium canvas capture |
| --- | --- | --- |
| Complete Rajasthan | [Overview](http://127.0.0.1:4073/?view=overview) | [01 Overview](review/01-overview.png) |
| Western dune fields | [Thar Desert](http://127.0.0.1:4073/?view=desert) | [02 Thar Desert](review/02-thar-desert.png) |
| Aravalli ridges and dry woodland | [Aravallis](http://127.0.0.1:4073/?view=aravalli) | [03 Aravallis](review/03-aravallis.png) |
| Reservoirs and exposed earth | [Water & edge](http://127.0.0.1:4073/?view=water) | [04 Water & edge](review/04-water-and-edge.png) |

All four 1440 × 960 captures show the same WebGL scene. Controls were hidden during desktop capture. [390 × 844 mobile verification](review/06-mobile-verification.png)

## Changes

- [Viewer and server](index.html), [scene and cameras](preview.ts), [Vite configuration](vite.config.mts), and [TypeScript configuration](tsconfig.json) provide a standalone local review.
- [Terrain geometry](terrain.ts) builds the clipped state, exposed cutaway, water surfaces, and instanced scrub and woodland. [Material shaders](materials.ts) blend scanned albedo, normal, roughness, occlusion, and height detail with spectral and measured relief data.
- [Data preparation](prepare-terrain.py) clips a jittered lattice to the existing Natural Earth boundary in the Phase 01 Lambert projection. It validates area and a single connected border before exporting the triangle data, roads, water and terrain masks. The geometry has 164,633 terrain vertices, 320,995 terrain triangles and 8,269 shared border vertices. The map has 72 primary road fragments, 12 water polygons, and 29,163 foliage instances.
- [Placement data](data/placements.json) retains the original ten latitudes, longitudes, and chapter order. It adds exact heights on this mesh and 1.2 km vegetation-cleared terrain reserves. Chapter 09 remains Taragarh, Bundi. Jaigarh is an additional unnumbered placement, using the Ministry of Tourism site coordinate 26.9850877° N, 75.8455928° E. Amber and Jaigarh's reserves overlap at this atlas scale. [Incredible India](https://www.prod.incredibleindia.gov.in/content/incredible-india-v2/en/itineraries/pan-india/traversing-the-golden-triangle.html)
- [Palette data](palette.json) records 19 exact sRGB samples from the supplied 1536 × 1024 PNG, with pixel coordinates measured from the top-left. [Review composer](make-review.py) checks all 19 against the source, then assembles the local comparison and palette. The supplied image is used for those review files and as color input.
- All additions are in this isolated directory. Page 01, earlier prototypes, repository guidance, and source assets were preserved. The viewer contains terrain and temporary camera controls. Fort modeling, integration and choreography are later approval stages.

## Visual comparison

| Feature | Supplied reference | Phase 05.1 browser render |
| --- | --- | --- |
| Shape and framing | A tightly framed oblique view with a compact southeastern silhouette. | A similar perspective with more breathing room. The Natural Earth outline shows deeper southern notches and distinct southeastern projections. |
| Desert | Long, bright crests and pronounced curved slip faces at the western edge. | Irregular, interlocking barchans with sloping lee faces. The crests are rounder and shadow separation is softer. |
| Mountains and materials | Dark, broken rock fronts and steep foothill masses distributed across the map. | Measured ridges connect through the Aravallis. The rock faces are lighter and less fractured at close range. The highest relief is concentrated along the actual ridge network. |
| Color and vegetation | Golden sand beside vividly lit olive foliage, with distinct patches of scrub. | Gold, ochre and deep olive from the samples. The render is less luminous overall. Plant density follows moisture, slope, and the west-to-east transition, with larger contiguous woodland patches. |
| Water and roads | Several dominant turquoise surfaces and luminous pale routes. | Smaller, muted teal water bodies follow selected reservoirs and water-index contours. Water uses estimated bank depth and sky reflections. Pale roads trace generalized primary routes. |
| Boundary and light | A bright continuous crown, ochre cut faces, soft brown surround and rich cast shadows. | The top seam follows the geographic border. The upper lip is thinner and intermittent, and the exposed strata are darker. A warm directional key and HDR environment light terrain, with soft contact shading under the map. |

Regional elevations are exaggerated and the dune geometry is authored. The source height grid has 1.25 km spacing, so the terrain is suited to state-scale review. Close inspection can reveal polygonal shorelines, layer repetition, and crossed foliage cards. Roads are generalized and water widths and depths have been adapted for readability. Water reflects the HDR sky and uses layered ripple normals. Terrain-scale camera approach and device performance will require their own review once the map is approved.

## Browser verification

```bash
node_modules/.bin/tsc -p artifacts/rajasthan-world/code-first-phase-05-1/tsconfig.json
node_modules/.bin/vite build --config artifacts/rajasthan-world/code-first-phase-05-1/vite.config.mts --outDir /tmp/rajas-than-051-build
node artifacts/rajasthan-world/code-first-phase-05-1/verify-browser.mjs
```

The type check and isolated Vite build passed. The build is approximately 29 MiB and Vite reports a 534 kB JavaScript chunk before gzip. Playwright in Chrome with SwiftShader reported WebGL 2, 662,521 submitted triangles and 19 GPU textures at the overview. It confirmed all 16 external terrain and texture requests, four distinct canvas captures, refresh, slow, fast and reverse wheel zoom, preset reset, orbit, pan, touch interaction, and file-to-HTTP recovery, with zero unexpected console errors or failed requests. The failure checks exercised an HTTP 503, a stalled terrain request and disabled WebGL. Each displayed a visible recovery message. Mobile coverage was an emulated viewport.

The browser check uses the installed Chrome executable and bundled Playwright module. Their locations can be set with `CHROME_PATH` and `PLAYWRIGHT_MODULE`.

## Data and material provenance

The viewer uses the generated data in this directory and the tracked Phase 04.1 PBR maps. Regeneration is optional for viewing. To regenerate, use the existing Phase 01 projected cache with Python, NumPy, SciPy, OpenCV, Pillow and Shapely 2.1, and pass the Natural Earth roads 5.0.0 ZIP to `prepare-terrain.py`. [Phase 01 geographic package](../map-phase-01/README.md) · [Roads ZIP](https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_roads.zip)

- Copernicus GLO-90 supplies regional elevation and fine relief. Required notice below. [Copernicus data and licensing](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)
- © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. CC BY 4.0. The Phase 01 Sentinel-2 composite was resampled and used to derive luminance variation, vegetation index, and water masks. [ESA WorldCover data and licensing](https://esa-worldcover.org/en/data-access) · [2021 dataset](https://doi.org/10.5281/zenodo.7254221)
- Natural Earth 1:10m state, water, and road vectors are public domain. Chapter coordinates retain the Wikidata source and statement IDs in the placement data. [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/)
- The reused Poly Haven assets are Sand 03 by Charlotte Baglioni, Sandy Gravel 02 by Dario Barresi, Worn Rock Natural 01 by Dimitrios Savva and Rob Tuytel, and Industrial Sunset 02 Pure Sky by Sergej Majboroda. CC0 1.0 permits public portfolio use. [Sand 03](https://polyhaven.com/a/sand_03) · [Sandy Gravel 02](https://polyhaven.com/a/sandy_gravel_02) · [Worn Rock Natural 01](https://polyhaven.com/a/worn_rock_natural_01) · [Industrial Sunset 02](https://polyhaven.com/a/industrial_sunset_02) · [CC0 terms](https://polyhaven.com/license)
- Foliage artwork and dune forms were generated from original code. Total cost ₹0.

> produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved

Phase 05.1 is ready for owner visual review. Fort work is gated on explicit map approval.
