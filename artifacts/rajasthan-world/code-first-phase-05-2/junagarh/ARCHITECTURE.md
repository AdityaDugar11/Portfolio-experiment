# Phase 05.2A — Junagarh Fort Architectural Reconstruction Blueprint

## 1. Epistemic Classification (Verified vs Inferred vs Unresolved)

Every structural specification below is tagged:
- **[VERIFIED]** — Confirmed directly from OSM geometry (`way/126998139`), primary/Commons photography, or documented historical sources.
- **[INFERRED]** — Proportionally estimated from `R01` (India Cine Hub exterior), `R02` (OSM plan), and `R03–R08` (Commons views) without physical laser/survey measurements.
- **[UNRESOLVED]** — Cannot be confirmed from current references; must remain parameterized/non-fabricated until resolved.

---

## 2. Geographic vs Presentation Scale Separation

Never conflate physical monument dimensions with Rajasthan state-map display scale:

| Dimension | Real Geographic Scale (1:1 m) | Rajasthan World Coordinate System (`foundation/`) | Map Presentation Scale (LOD 0/1 Target) |
| --- | --- | --- | --- |
| **World Unit** | 1 meter | 1 unit = 1 km (LCC projection, X east, Y up, Z south) | Miniature landmark scaled inside anchor reserve |
| **Terrain Vertical Exaggeration** | 1× | **28×** (`anchors.json`) | Architectural vertical exaggeration matched to local legibility (not 28×) |
| **Footprint (E–W × N–S)** | **329.8 m × 422.4 m** [VERIFIED OSM] | `0.330 × 0.422` units (would be ~0.4 px at overview!) | **~1.95 × 2.50 world units** (~5.9× horizontal miniature exaggeration, fitting inside `terrain_reserve_radius_km = 1.2` / `2.4`-unit diameter pad) [INFERRED] |
| **Outer Curtain Wall Height** | ~12.2 m (~40 ft) [VERIFIED cited] | `0.0122` units | **~0.28–0.34 units** at LOD 0/1 (aspect ratio tightened so fort reads as a grounded low-profile plains fortress, ~1/7 of width) [INFERRED] |
| **Highest Palace Roofline** | ~24–28 m above ground [INFERRED] | `~0.026` units | **~0.58–0.68 units** above fort plinth (~2× curtain wall height) [INFERRED] |
| **Ground Anchor (`anchors.json`)** | `28.02201° N, 73.31772° E`, DSM `227.59 m` | `[-67.03571, 6.48472, -168.64825]` [VERIFIED] | Sample exact terrain height at `(-67.03571, -168.64825)` at runtime; sink foundation skirt `-0.08` units below terrain rim so zero floating gap occurs on any sloped triangle |

*(Note: During future Phase 05.3/Chapter 01 camera approach into LOD 2, either camera near/FOV/distance scales down smoothly into the `2.5`-unit complex, or a local entrance staging transition maintains precision without disturbing distant terrain.)*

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
