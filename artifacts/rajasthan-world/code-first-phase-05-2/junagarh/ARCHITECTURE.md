# Phase 05.2A — Junagarh Fort Architectural Reconstruction Blueprint

## 1. Epistemic Classification (Verified vs Inferred vs Unresolved)

Every structural specification below is tagged:
- **[VERIFIED]** — Confirmed directly from OSM geometry (`way/126998139`), primary/Commons photography, or documented historical sources.
- **[INFERRED]** — Proportionally estimated from `R01` (India Cine Hub exterior), `R02` (OSM plan), and `R03–R08` (Commons views) without physical laser/survey measurements.
- **[UNRESOLVED]** — Cannot be confirmed from current references; must remain parameterized/non-fabricated until resolved.

---

## 2. Geographic vs Presentation Scale Separation

Never conflate physical monument dimensions with Rajasthan state-map display scale:

| Dimension | Real Geographic Scale (1:1 m) | Rajasthan World Coordinate System (`foundation/`) | Map Presentation Scale Policy (Corrected 05.2B) |
| --- | --- | --- | --- |
| **World Unit** | 1 meter | 1 unit = 1 km (LCC projection, X east, Y up, Z south) | Miniature landmark scaled for overview legibility |
| **Terrain Vertical Exaggeration** | 1× | **28×** (`anchors.json`) | Architectural proportions preserved in local meters (`1 : 1.28` plan) |
| **Footprint (E–W × N–S)** | **329.8 m × 422.4 m** [VERIFIED OSM] | `0.330 × 0.422` units (`0.37 × 0.48 px` at overview — invisible) | **Prior 05.2A error corrected:** `1.95 × 2.50` had diagonal `3.17 > 2.40` (`r = 1.2` reserve) and projected to only `2.20 × 2.82 px`. **Isolated 05.2B build** uses `32.98 × 42.24` units (`1 unit = 10 m`). For future map overview legibility relative to the Rajasthan diorama reference (`~60–90 px`), a **~28–42 × 36–54 unit** (`~31–47 × 41–61 px`) or larger footprint is required — creating an explicit reserve conflict documented in Section 2.1. |
| **Outer Curtain Wall Height** | ~12.2 m (~40 ft) [VERIFIED cited] | `0.0122` units | `1.22` units at `1 unit = 10 m` (`~1.2–1.5` units at map presentation scale) |
| **Highest Palace Roofline** | ~24–28 m above ground [INFERRED] | `~0.026` units | `~2.60` units at `1 unit = 10 m` (~`2.1×` curtain wall height) [INFERRED] |
| **Ground Anchor (`anchors.json`)** | `28.02201° N, 73.31772° E`, DSM `227.59 m` | `[-67.03571, 6.48472, -168.64825]` [VERIFIED] | Do not modify anchor or `terrain.bin`; sink foundation skirt below sampled ground height at integration |

### 2.1 Overview Screen-Space Projection & Reserve Conflict Analysis [VERIFIED Math]

Using the frozen overview camera (`[247.385, 521.131, 709.967]` → `[46.362, -61.837, 39.889]`, `fov = 34°`, `1280 × 720`):
- **Distance to Junagarh anchor:** `1,065.69 km` (`1,045.38 km` depth along view axis) → **`1.126 px / world unit`**.
- **Projection comparison:**
  - `0.330 × 0.422` (1:1 km): `0.37 × 0.48 px` (sub-pixel).
  - `1.50 × 1.92` (inscribed inside `r = 1.2` / `2.40`-unit diameter, diagonal `2.44`): `1.69 × 2.16 px` (smaller than a single tree).
  - `1.95 × 2.50` (05.2A draft, diagonal `3.17`): `2.20 × 2.82 px` (both overflows `2.40` reserve and remains illegible).
  - `32.98 × 42.24` (`1 unit = 10 m` reference scale): `37.1 × 47.6 px` (approaches the `~60–90 px` readability of Junagarh in the owner's Rajasthan diorama reference).
- **Documented Reserve Conflict:** `placements.json` specifies `terrain_reserve_radius_km = 1.2` (`2.40` diameter); `prepare_vegetation.py` clears trees to `r = 5.1` (`10.2` diameter); `prepare_desert.py` flattens dunes over `r = 7.0–14.0`. Any diorama-legible fort (`~28–42` units wide) exceeds all three radii. **Do not shrink Junagarh to `1.5 × 1.9` or alter frozen caches.** Future integration options awaiting owner choice:
  1. **Runtime footprint masking + grounded plinth skirt** (suppress colliding `vegetation.bin` instances inside the fort polygon at startup without regenerating caches).
  2. **Scale-adaptive reveal** (compact `~10–14` unit silhouette at overview that expands smoothly during scroll approach into Bikaner).
  3. **Owner-approved future reserve cache revision** (only if authorized in a later phase).

---

## 3. Footprint, Perimeter & Spatial Massing

### 3.1 Outer Defensive Envelope [VERIFIED plan / INFERRED wall profile]
- **Plan Geometry:** North–South elongated rectangular/quadrangular **plains fort** (*Sthal Durg*) — sits directly on flat Thar plains (NOT on a hilltop or cliff).
- **OSM Bounds:** `329.8 m (E–W) × 422.4 m (N–S)`, aspect ratio **`1 : 1.28`** (`W : L`), total mapped outer bastion perimeter `1,592.5 m` (`11.67 ha`), enclosing an earlier ~986 m (`5.28 ha`) core palace/citadel perimeter.
- **Step-In Profile on East Wall [VERIFIED OSM]:** At roughly `65%` south along the eastern flank, the eastern curtain steps inward ~22 m (`x = +159.5 m → +135.1 m`), creating the staggered eastern entrance forecourt / barbican zone.
- **Moat (*Khandaq*) Apron:** Subtle shallow depressed plinth/ditch apron (`~8–12 m` real width) around the base where street/garden boundary meets the outer scarp; optional subtle terrain recess ring at LOD 1/2 without modifying `terrain.bin`.

### 3.2 Outer Curtain Walls & Bastions (*Burjs*)
- **Walls:** Massive slightly battered (sloped inward ~4–6° [INFERRED]) red Dulmera sandstone curtain walls topped by continuous **rounded merlons** (crenellations) and recessed embrasures/slits (`R01`).
- **37 Bastions [VERIFIED count / INFERRED exact distribution at LOD 0–1]:**
  - Historical sources verify **37 bastions** around the perimeter.
  - Shape: **Semi-cylindrical / rounded drum bastions** projecting outward from the curtain wall, topped with matching rounded merlon parapets (`R01`, `R09`).
  - Corner bastions (NW, NE, SW, SE) are larger-diameter anchors; flank bastions space rhythmically along N, S, E, and W walls, with paired flanking bastions framing the eastern entrance portal (`R01`).
  - **LOD Strategy:** At LOD 0, represent the 4 major corner bastions + 2 entrance flanking bastions + ~10–12 key rhythmic wall bastions (16–18 total low-poly octagonal/10-sided drums) so the studded perimeter silhouette reads authentically without wasting triangles on sub-pixel drums. Full 37-bastion cadence is approximated in LOD 1 along visible facades.

### 3.3 Palace Masses & Courtyard Voids [VERIFIED OSM footprints + R01/R06–R08]
Junagarh's architectural signature is **dense multi-storey palace ranges rising well above the outer curtain wall**, framing open-air **courtyard voids (*chowks*)**:
1. **Southwest Quadrangle (`way/803857343`, ~85.8 × 56.4 m)** — Large rectangular palace-courtyard block anchoring the SW/S skyline with a clear central courtyard void (`Ganga Mahal` / southern royal range). Features projecting balconies, upper colonnades, and corner/roof **chhatris** (domed kiosks) (`R01`, `R02`).
2. **Eastern Citadel & Entrance Range (`way/803857383`, `803781217`, `803781228`)** — Multi-tiered administrative and ceremonial blocks flanking the eastern gate passage (`Karan Mahal` / `Anup Mahal` / `Phool Mahal` / `Chandra Mahal` / `Badal Mahal` precinct). Includes a prominent tall pale-crowned tower/pavilion (`R01`, `R05`) rising above red sandstone lower galleries (`R01`, `R08`).
3. **Central-North Courtyard Range (`way/803857357` Prachina Museum, `803857351`, `803857376`)** — Medium-height (`~14–18 m` real [INFERRED]) terraced wings framing the northern open courtyard, keeping the northern half visibly lower and more open than the dense southern/eastern palace cluster.
4. **Courtyard Voids:** At least **3 primary sunken courtyard voids** (South/SW quadrangle court, Central Durbar/Anup court, North court) must remain genuinely open to the sky at LOD 1+ so elevated and oblique camera angles read authentic Rajput *chowk* depth rather than a solid block.

### 3.4 Rooflines & Skyline
- **Silhouette Signature:** Stepped flat terraces (`chhat`) broken by:
  - Continuous **rounded merlons** on defensive outer ramparts (`R01`).
  - Sloped **chhajja** (projecting stone eaves) beneath upper parapets (`R01`, `R06`).
  - **Jharokha** (cantilevered semi-octagonal / rectangular overhanging balconies) projecting from upper palace storeys (`R01`, `R07`).
  - **Chhatris & Domed Pavilions:** Small corner octagonal/square domed kiosks plus **two distinct pale/white-plastered square/domed pavilions** crowning the southern/eastern palace skyline (`R01`, `R08`).

---

## 4. Entrance Location, Orientation & Gate Sequence

### 4.1 Geographic Orientation at Bikaner Anchor
- **Anchor:** `[-67.03571, 6.48472, -168.64825]` (X = east, Y = up, Z = south).
- **Fort Axes:** Long axis (`422.4 m`) aligned **North–South** (along Z); short axis (`329.8 m`) aligned **East–West** (along X), matching OSM `way/126998139` within `~1–2°` [VERIFIED OSM].
- **Primary Approach & Entrance Side:** **EAST side (`+X`)**, facing `Junagarh Fort Road` and `Sur Sagar` lake (`R02`, `R10`, `R11`). Notice in `foundation/` that the overview camera looks from ESE/SSE (`[247.4, 521.1, 710.0]` toward `[46.4, -61.8, 39.9]`), meaning the **eastern entrance facade and southern/southeastern palace skyline are directly camera-facing** in both the Rajasthan overview and the primary approach!

### 4.2 Gate Sequence & Chapter 01 Portal Selection
- **Verified Historical Gates (`R03–R05`, `R10`):**
  1. **East-facing Outer/Main Threshold:** **Karan Pol** (historically the original eastern main entrance, red sandstone with iron-spiked doors) and **Suraj Pol** (east-facing golden/yellow sandstone Sun Gate with twin elephant-with-mahout statues and *naqqar khana* upper gallery).
  2. **Intermediate Sequence:** **Daulat Pol** (41 *sati* handprints), **Fateh Pol**, **Tripolia Pol** (inner triple gate into royal courtyards).
  3. **West Side:** **Chand Pol** (double gate facing west).
- **Primary Exterior Reference (`R01`):** Shows the street-facing east exterior: a low foreground red garden enclosure wall, a pale/buff rectangular portal frame with a dark pointed arch between rounded red bastions, and a long **ascending sloped ramp** behind a crenelated wall rising southward/leftward toward the palace block.
- **[UNRESOLVED] Exact Naming of the `R01` Street Portal:** As documented in `PRIMARY_EXTERIOR_ANALYSIS.md`, `R01` does not prove whether the visible outer street arch is **Karan Pol**, an outer park/enclosure portal preceding the **Karan Pol → Daulat Pol → Fateh Pol → Suraj Pol** ascent, or a modern visitor entrance gate.
- **Architectural Decision for Future Chapter 01 Interaction:**
  - Model the **East Approach Portal** (matching `R01`'s pale rectangular surround, pointed arch, flanked bastions, ascending ramp wall, and low foreground enclosure wall) as the **interactive exterior entrance target** for LOD 2.
  - Keep internal gate signage/naming unfabricated until verified; do **not** invent a fictional hinge mechanism or claim unverified gate names on UI labels.

---

## 5. Sandstone Material Families (Zero-Texture-Cap-Compatible)

| Material Family | Architectural Surfaces | Reference Hue / Character | Phase 05.1 Palette / Asset Alignment |
| --- | --- | --- | --- |
| **M1 — Dulmera Red Sandstone** | Outer curtain walls, 37 bastions, merlons, ramp wall, lower palace plinths | Warm terracotta / dusty rose-red (`~#A85A44` to `#B86B52` in sunlit `R01`) | Warm terracotta family matching `palette.json` (`rockFace` / `backdropLight` warm earth range) + procedural ashlar noise (`wall`-style GLSL `onBeforeCompile`) |
| **M2 — Pale / Golden Buff Sandstone** | Entrance portal surround, Suraj Pol-style upper frames, palace upper storeys, rooftop pavilion bases | Warm cream / ochre-buff (`~#D8B98E` to `#E2CBA6` in `R01`, `R03`) | `edgeCrown` / `road` / `sandyPlain` warm ivory-champagne range |
| **M3 — Darkened Palace Sandstone & Shade** | Recessed upper palace bays, jharokha undersides, deep arch reveals, shadowed interiors | Deep weathered umber-terracotta (`~#6B4235`) | `rockShade` / `contactShade` |
| **M4 — Lime / White Stucco Accent** | Two distinct rooftop domed pavilions (`R01`), courtyard lime-washed upper walls (`R07`), foreground wall inset trim | Warm off-white ivory (`~#EDE5D6`) | `road` swatch (`#F4ECD9`) |
| **M5 — Studded Dark Timber & Iron** *(LOD 2 only)* | Recessed arched doorway leaves, iron elephant-spikes/studs (`R05`) | Aged dark teak & oxidized wrought iron | Procedural dark wood/metallic `MeshStandardMaterial` (or lazy-loaded `fine_grained_wood` at LOD 2) |

---

## 6. Ground-Contact & Non-Negotiables

- **No Floating Geometry:** Every wall, bastion, foreground enclosure, and courtyard plinth extends `-0.08` world units below the sampled local terrain elevation at `(-67.03571, -168.64825)`.
- **No Pedestal / Slab / Drop Shadow:** Fort sits directly on the existing Rajasthan desert/scrub terrain surface inside the `1.2 km` vegetation-cleared reserve; no grey base plate or artificial floor slab.
- **No Generic Castle Cloning:** Silhouette must show Junagarh's unmistakable **flat rectangular plains perimeter + tall multi-tiered SW/E palace massing + ascending east ramp + pale portal contrast** before adding fine jharokha/chhatri ornament.
