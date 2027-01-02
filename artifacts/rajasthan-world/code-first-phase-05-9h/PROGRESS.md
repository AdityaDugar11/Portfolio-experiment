# Phase 05.9H Progress Report — Chittorgarh Kirti Stambha, Digambara Jain Temple & Weathered Sandstone Exterior

- **Date:** 2 January 2027
- **Base Commit:** `bbda84e` (`chore: add review checkpoint and screenshots for Rajasthan World project`)
- **Phase Workspace:** [`artifacts/rajasthan-world/code-first-phase-05-9h/`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h)
- **Scope:** Isolated Chapter 05 Chittorgarh exterior refinement inside the shared Rajasthan world preview — Kirti Stambha shrine face & sculptural relief tuning, weathered triplanar sandstone shading, reconstructed Digambara Jain temple exterior with open East entrance & grounded 4-column porch (*mukhamandapa*), zero-flag verification on Jain monuments, and preserved Hindu *dhwajas* & Ram Pol.
- **Preview URL:** `http://127.0.0.1:4116/` (guarded daemon running, PID `498223`)
- **Status:** Complete and awaiting owner approval.

---

## 1. Frozen & Protected Boundaries

- **Frozen Forts:** Junagarh, Mehrangarh, Kumbhalgarh, and Amber remain permanently frozen at `d21cdccef1752d4a84b43447365ea8901ba4d330`.
- **Untouched Scope:** `monuments.js` is identical to `code-first-phase-05-9g` (Kalika Mata & Kumbha Shyam *dhwajas*, Ram Pol, Vijay Stambha, Rana Kumbha Palace, and other Chittorgarh monuments preserved). Earlier phase directories (`code-first-phase-05-9a` through `05-9g`), baseline capture folder [`review/20270102-170347/`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/review/20270102-170347), `docs/`, Page 01, and production code remain untouched (`git status -s` shows only untracked `artifacts/rajasthan-world/code-first-phase-05-9h/`).
- **Cost & Assets:** ₹0 budget. Reuses existing `sets.ashlar`, `sets.rock`, and `sets.soil` PBR texture sets and verified read-only Chittorgarh scan maps (`14` maps, `5,400,406` bytes) with zero paid assets and zero extra texture memory allocations.

---

## 2. Files Changed (vs `code-first-phase-05-9g`)

Excluding generated/runtime folders (`node_modules`, `dist`, `review`, `PROGRESS.md`), changes in `code-first-phase-05-9h` are confined to:

1. [`jain.js`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/jain.js) (`1,393` lines vs `1,179` in `05.9G`) — Reworked Digambara Jain temple exterior and open East entrance portal (`buildJainTemple`), Kirti Stambha shrine faces (`buildMainShrineFace`), sculptural reliefs (`buildAdinatha`, `buildSeatedJina`, `buildAttendant`), miniature Jina gallery bands (`buildTower`), and complex assembly (`buildKirtiComplex`).
2. [`materials.js`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/materials.js) — Updated localized Jain `finishes` palette (`jainStone`, `jainWall`, `jainCarved`, `jainSculpt`, `jainAttendant`, `jainDeep`) and added triplanar weathered sandstone PBR shader injection [`jainSandstone`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/materials.js#L135-L265).
3. [`verify.mjs`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/verify.mjs#L52-L78) — Added automated raycast verification of the recessed open East portal (`jainDeep` hit with `lx < 17.2` across LOD tiers `2, 1, 0`) and East stair step elevations (`sx` in `[19.8, 19.0, 18.42, 17.5]`, `y` in `[1.18, 1.42]`).
4. [`review.mjs`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/review.mjs#L102-L213) — Added Phase 05.9H review scope flags (`scope059h`, `scopeCheckpoint`) and camera presets (`jain-temple-exterior`, `jain-entrance-ground`, `jain-entrance-oblique`).
5. [`run-guarded.py`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/run-guarded.py#L1-L45) — Configured `PREFIX="living-signal-rajasthan-059h"`, `URL="http://127.0.0.1:4116/"`, and added the `dhwaja` topology check profile.
6. [`serve.mjs`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/serve.mjs#L27-L79) — Bound isolated preview server to `127.0.0.1:4116`.
7. [`index.html`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/index.html#L7) — Updated document title to `The Living Signal • 05.9H`.

---

## 3. What Changed & Why

- **Continuous Weathered Sandstone Finish ([`materials.js`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/materials.js#L27-L265)):**
  - Tuned warm sandstone material tokens (`jainStone` `0xc8a472`, `jainWall` `0xd2b388`, `jainCarved` `0xd9c29e`, `jainSculpt` `0xbca68a`, `jainAttendant` `0xcdb99b`, `jainDeep` `0x4c392b`) and injected `jainSandstone(mat, sets, name)` (`chittor-h-jain-*` triplanar shader reusing existing `sets.ashlar`, `sets.rock`, and `sets.soil` maps).
  - Replaces flat-tinted concrete contrast on the Jain temple platform deck and bright smooth plastic highlights on Kirti Stambha niches/sculptures with continuous weathered sandstone grain while preserving zero added texture allocations (`textureBytes: 79,691,782`, `textures: 34`, matching baseline).
- **Digambara Jain Temple Exterior & Open East Entrance ([`buildJainTemple`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/jain.js#L1146-L1376)):**
  - **Restored Open Portal:** Eliminated any solid wall occlusion across the central East doorway (`x` in `[16.45, 18.40]`, `z` in `[-0.94, +0.94]`, `y` in `[floor, floor + 2.88]`) by splitting N/S wing walls, keeping the solid rear hall core behind `vestX = 16.45`, adding recessed vestibule reveals/soffit, inner *garbhagriha* doorway frame (`mid`), and darkened inner axis (`jainDeep`).
  - **Grounded 4-Column *Mukhamandapa* Porch:** Added chamfered *udumbara* threshold sill, *dvara-shakha* jambs, *uttiranga* lintel with *udgama* pediment gable, mitered *adhishthana* wing courses, and a grounded 4-column porch (`porchFrontZ = 19.42`) crowned with a *toranaArch*, `bossFrieze`, and tiered `phamsanaCanopy`.
  - **Unified *Jagati*, *Mandapa* & Clustered *Sekhari* *Shikhara*:** Built a 5-course weathered sandstone *jagati* plinth, tall *jangha* walls with *ornateMiniNiche* and *miniJinaBand* (`near`), stepped *sukanasa* gable, concentric corbelled *mandapa* dome, multi-ring *urushringas*, and *amalaka*/*kalasha* finials with strictly zero Hindu flags.
- **Kirti Stambha Sculptures, Shrine Faces & Upper Tiers ([`jain.js`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/jain.js#L389-L1138)):**
  - **Main Shrine & Reliefs ([`buildMainShrineFace`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/jain.js#L835-L910)):** Framed the standing *kayotsarga* [`buildAdinatha`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/jain.js#L389-L603) on a double-lotus pedestal with darkened back-slabs, anchored circular *prabhavali* halo & triple *chattra*, lower-calf miniature donor acolytes, upper `toranaArch` + *phamsana* niche housing [`buildSeatedJina`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/jain.js#L606-L639) in *dhyana-mudra*, and flanking stele-backed *tribhanga* [`buildAttendant`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/jain.js#L643-L725) figures with *katisutra* waist belts, hanging *dhoti* drapery, and tiered *kirita mukuta* crowns.
  - **Upper Galleries & Summit Pavilion ([`buildTower`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/jain.js#L1045-L1138)):** Multi-tier `miniJinaBand` galleries across Storey 2 and Storey 4, projecting `buildBalcony` + flanking *urushringa* turrets on Storey 3, and a 12-pillared open *chhatri* summit pavilion with *torana* arches, overhanging *chhajja* eave, stepped *bhadra* upper canopy, *amalaka*, and *kalasha* (zero flag).

---

## 4. Verification Results

### A. Serialized Command Checks (Executed Post-Inspection, 2 January 2027)

| Command (`python3 .../run-guarded.py <profile>`) | Exit | Scope Peak RAM | Key Observed Result |
| --- | --- | --- | --- |
| `typecheck` | `0` | `245.7 MiB` | Passed cleanly |
| `verify` | `0` | `137.7 MiB` | `connected 105 nodes 108 links 3953 surface triangles 3947 boundary edges`; `jain temple entrance open-portal verified across LOD tiers 0/1/2`; coping checks passed for `vijay` (`1832`/`184`), `kirti` (`1614`/`165`), `meera` (`1636`/`97`), `shyam` (`2248`/`125`), `samadhishvara` (`1908`/`323`), `kalika` (`2018`/`115`); `summit bounds [ [ -403, 384 ], [ -2005, 3230 ] ] paths 21 tanks [ 'gaumukh', 'padmini', 'bhim', 'ratan' ]` |
| `dhwaja` | `0` | `0.0 MiB` | `DHWAJA TOPOLOGY VERDICT: PASS` — `fork` & `tri` across tiers `0/1/2`: `boundaryLoops: 1`, `maxGap: 0`, `minDeformedArea >= 0.0284` |
| `build` | `0` | `473.6 MiB` | `vite v6.4.5` — `126 modules transformed`, built in `1.48s`; `Verified 14 read-only Chittorgarh scan maps, 5400406 bytes` |
| `status` | `0` | — | `05.9H preview already running at http://127.0.0.1:4116/ (preview guard PID 498223)` |

### B. Hardware WebGL2 Browser Review Records ([`review/20270102-180300/records/`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/review/20270102-180300/records))

- **Runtime & GPU:** Chromium `158.0.8127.88`, `WebGL 2.0 (OpenGL ES 3.0 Chromium)`, `ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5060 Laptop GPU/PCIe/SSE2, OpenGL ES 3.2)`.
- **Desktop Shots (`shots.json`):**
  - `errors: []`, `reset: 0`, `wheel` LOD transitions `[2,...,1,...,0,...,1,...,2]` across `46` samples.
  - `frames: 45` desktop captures (`49` total PNGs in `screenshots/` including `4` mobile); `calls` min/max `28` (`kirti-side-west`) / `304` (`plateau-overview`), `triangles` min/max `532,604` (`kalika-flag-closeup`) / `1,093,987` (`detail`), JS heap min/max `95,639,824` (`map`) / `251,886,566` (`rana-under`).
  - `detail` arch: `meshes: 332`, `geometries: 332`, `materials: 21`, `casters: 332`, `unique: 896,979`, `placed: 896,979`, `geometryBytes: 79,263,170`, `textureBytes: 79,691,782`, `channels: ['map', 'aoMap', 'normalMap', 'roughnessMap']`, `programs: 48`, `memory: { geometries: 344, textures: 34 }` (vs [`baseline.json`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/review/20270102-170347/records/baseline.json) `geometryBytes: 78,894,874`, identical `textureBytes: 79,691,782` and `programs: 48`).
  - **Frame Timing (`n=90` each):** `detail` CPU med `0.50ms` / GPU med `2.57ms` (max `4.63ms`), `orbit` CPU med `0.80ms` / GPU med `2.30ms` (max `3.36ms`), `lake` CPU med `0.80ms` / GPU med `2.18ms` (max `2.88ms`).
  - **Disposal & Memory:** Node RSS `159,813,632`, Browser `238,500,602`, GPU `1927 MiB, 50.47 °C`; return to map `same=True, count=1, stage=map`, `disposals=[{ before: { geometries: 361, textures: 35 }, after: { geometries: 32, textures: 13 } }]`, residual `{ geometries: 31, textures: 13 }`.
- **Geometry & Terrain Audit (`structure.json`):**
  - `errors: []`, `audit.geometry`: `1,211,871` triangles, `invalid: 0`, `degenerate: 0`.
  - `curtainsFoot`: `295,386` samples (`fail: 0`, min `1.493`); `decksFoot`: `95,368` (`fail: 0`, min `1.724`); `ascent`: `95,368` (`fail: 0`, min `0.0074`); `drums`: `48,720` (`fail: 0`, min `1.672`).
  - All `7/7` fort gates verified (`Padan`, `Bhairon`, `Hanuman`, `Ganesh`, `Jorla`, `Lakshman`, `Ram`).
  - Water basins (`gaumukh`, `padmini`) & vegetation (`16,328` accepted, `0` site/water/slope/edge rejections) verified; `probe`: `rim: 0`, `invalid: 0`, `newOpenEdges: 0`, `nonmanifold: 0`, `outside: 0`.
- **Mobile Responsive Check (`mobile.json`):**
  - `errors: []`, viewport `390x844` (canvas `390x697`), `overflow: 0`, `reduced: True`, `touchEye` responsive, `4` captures (`mobile-map`, `mobile-detail`, `mobile-kirti`, `mobile-water`).

---

## 5. Visual Inspection Notes (`review/20270102-180300/screenshots/`)

- **Kirti Stambha & Combined Jain Complex (`kirti-front.png`, `jain-complex-combined.png`, `kirti-upper-tiers.png`, `kirti-jain-noflag.png`):** Full 7-storey tower and adjacent Digambara Jain temple sit cohesively on the stepped sandstone platform with warm weathered stone tones, detailed miniature Jina bands, projecting dual balconies, 12-column domed summit *chhatri*, *sekhari* *shikhara* + *urushringas*, and **zero flags** on either monument.
- **Open East Jain Temple Entrance (`jain-entrance-ground.png`, `jain-entrance-oblique.png`, `jain-temple-exterior.png`):** Ground-level and oblique captures confirm the stepped East stairs align with the grounded 4-column *mukhamandapa* porch, *torana* arch, *phamsana* canopy, *dvara-shakha* jambs, and open doorway looking directly into the shadowed recessed vestibule without solid box occlusion. Side/SW views show wrapped *adhishthana* courses, projecting balcony, mini-Jina dado frieze, and zero flags.
- **Sculptural Relief & Niche Details (`kirti-sculpture-main.png`, `kirti-sculpture-face.png`, `kirti-sculpture-anatomy.png`, `kirti-niche-ornament.png`):** Fluted pilasters, scalloped *torana* arch, upper seated Jina in *dhyana-mudra*, *prabhavali* halo, *chattra*, and continuous sandstone grain render cleanly without harsh plastic sheen.
- **Preserved Monuments, World Context & Mobile (`kalika-flag-closeup.png`, `shyam-wind-t0.png`, `shyam-wind-t1.png`, `ram-pol-preserved.png`, `detail.png`, `map.png`, `mobile-kirti.png`):** Dual saffron forked *dhwajas* on Kalika Mata, smooth multi-frame wind wave on Kumbha Shyam's banner, Ram Pol architecture, Chittorgarh plateau framing, Rajasthan relief map, and `390x844` mobile layout (`overflow: 0`) all render intact.

---

## 6. Known Limitations

1. **Parametric Sculpture Anatomy in Close-Up:** While `jainSandstone` removes bright plastic specular artifacts, `buildAdinatha`, `buildAttendant`, and `buildSeatedJina` remain procedural ring-loft and ellipsoid compositions rather than high-detail sculpted stone meshes. Close-ups (`kirti-sculpture-face.png`, `kirti-sculpture-main.png`, `kirti-sculpture-anatomy.png`) show an abrupt rounded-abdomen-to-straight-thigh transition on Adinatha, unarticulated tapered arm tips without fingers, low-frequency creased brow/eye/lip depressions without finely carved eyelids or nostrils, and simplified cylindrical/spherical attendant limbs and crowns.
2. **Capture Scope Timing:** Hardware WebGL2 captures under `review/20270102-180300/` document the completed `05.9H` build, while non-browser verification profiles (`typecheck`, `verify`, `dhwaja`, `build`, `status`) were re-executed directly after visual inspection and confirmed clean.

---

## 7. Preview Daemon Controls

```bash
# Check status
python3 artifacts/rajasthan-world/code-first-phase-05-9h/run-guarded.py status

# Stop guarded preview when finished reviewing
python3 artifacts/rajasthan-world/code-first-phase-05-9h/run-guarded.py stop

# Restart guarded preview at http://127.0.0.1:4116/
python3 artifacts/rajasthan-world/code-first-phase-05-9h/run-guarded.py preview
```

---

## 8. Next Steps Awaiting Owner Approval

- Review the running isolated Phase 05.9H preview at `http://127.0.0.1:4116/` and the [`review/20270102-180300/screenshots/`](file:///home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-9h/review/20270102-180300/screenshots) captures.
- Confirm whether Phase 05.9H exterior work is approved (or whether another iteration on sculptural anatomy or temple masonry is wanted) before any commit, production integration, or subsequent Chapter 05 milestone begins.
