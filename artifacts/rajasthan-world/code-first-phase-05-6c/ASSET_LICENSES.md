# Phase 05.6C photographic asset licenses

The original asset pages below identify their authors and CC0 status. [Poly Haven's asset license](https://polyhaven.com/license) permits modification, redistribution and commercial use. Attribution is appreciated and optional. The rights are [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). New downloads used individual JPG maps, with no paid assets or services. Earlier downloaded asset sources are identified by the [project CC0 inventory](../research/junagarh/materials/inventory.json).

| Asset and provider | Original downloadable maps used | Deployed maps | Modifications and use |
| --- | --- | --- | --- |
| [Rabdentse Ruins Wall](https://polyhaven.com/a/rabdentse_ruins_wall), Amal Kumar, Poly Haven, CC0 1.0 | 2K diffuse, 2K OpenGL normal, 1K ARM | 2K diffuse, 1K normal and ARM | WebP, normal downsample, adjusted model period and shader weathering. Wall AO and roughness share the packed red and green channels. |
| [Old Sandstone 02](https://polyhaven.com/a/old_sandstone_02), Dimitrios Savva, Poly Haven, CC0 1.0 | Existing 2K diffuse, OpenGL normal and ARM | 2K diffuse, 1K normal and ARM | WebP, modest albedo lift and desaturation, matching UV density across gate facing and cornice materials. |
| [White Stucco 02](https://polyhaven.com/a/white_stucco_02), Dimitrios Savva, Poly Haven, CC0 1.0 | Existing 1K diffuse, OpenGL normal and ARM | 1K diffuse, 512² normal and ARM | WebP, warm material tint and restrained runoff for lime-finished walls. |
| [Stone Pavers](https://polyhaven.com/a/stone_pavers), Amal Kumar, Poly Haven, CC0 1.0 | Existing 1K diffuse, OpenGL normal and ARM | 1K diffuse and normal, 512² ARM | WebP, subtle brightness adjustment and packed AO/roughness on the horizontal surfaces. |
| [Fine Grained Wood](https://polyhaven.com/a/fine_grained_wood), Rob Tuytel, Poly Haven, CC0 1.0 | Existing 1K diffuse, OpenGL normal and roughness | 1K diffuse, 512² normal and roughness | WebP. Vertical grain, elongated vertical period and restrained board tone modulation. The file named arm for this set supplies only roughness. |
| [Rock Face 03](https://polyhaven.com/a/rock_face_03), Dario Barresi and Rico Cilliers, Poly Haven, CC0 1.0 | 1K diffuse, OpenGL normal and ARM | 1K diffuse and normal, 512² ARM | WebP, same projection in all channels and restrained warm mineral hue. |
| [Brown Mud Dry](https://polyhaven.com/a/brown_mud_dry), Rob Tuytel, Poly Haven, CC0 1.0 | 1K diffuse, OpenGL normal and roughness | 1K diffuse, 512² normal and roughness | WebP, ground veneer below the existing canopy. The file named arm for this set supplies only roughness. |

The `textures/` directory is produced by [prepare-textures.py](prepare-textures.py). Normal maps preserve the OpenGL convention over RGB. Baked scanned source images retain channels and detail except for the stated resampling, compression and colour adjustment. No displacement maps are used because the approved structural silhouettes are fixed. Metal hardware uses an authored PBR scalar finish. Foliage retains the project-original Phase 05.6B leaf texture and geometry.

Reference photographs, the shortlist thumbnails, and the owner image were used for local visual study. Runtime files contain only the listed CC0 derivatives and project-original data. The owner-image comparison is in Git-ignored `private-review/`.
