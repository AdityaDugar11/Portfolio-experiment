# Phase 05.9F · Chittorgarh Kirti Stambha & Digambara Jain Temple Exterior Review

- **Date:** 2 January 2027
- **Base commit:** `f4f03ef09ded315ec5e259373df3b3378c60d100`
- **Scope:** Isolated, integrated Chittorgarh exterior refinement inside the shared Rajasthan world preview (Chapter 05 only).
- **Status:** Complete for owner visual and technical review. **Awaiting explicit owner approval.** No commit, push, deployment, production integration, or changes to frozen forts.
- **Preview URL:** `http://127.0.0.1:4114/` (guarded scope `living-signal-rajasthan-059f-preview.scope`, running via `run-guarded.py preview`; currently running).

## Frozen & Protected Boundaries

- Junagarh, Mehrangarh, Kumbhalgarh, and Amber remain permanently frozen (approved Phase 05.8F.9 at `d21cdccef1752d4a84b43447365ea8901ba4d330`).
- Earlier phase directories (`code-first-phase-05-9a` through `code-first-phase-05-9e`), production routes, Page 01 assets, and prior captures (`20270102-105014`, `20270102-104139`, `20270102-103910`) are untouched.
- Zero-cost policy (₹0 budget): original code-first parametric geometry and reused local scan maps only (`Verified 14 read-only Chittorgarh scan maps, 5400406 bytes`).
- Zero Hindu saffron *dhwajas* on Kirti Stambha or the adjacent Digambara Jain temple; Hindu flags remain on Hindu temples (e.g., Ram Pol preserved with saffron *dhwaja*).

## What Changed & Why

Files edited inside `artifacts/rajasthan-world/code-first-phase-05-9f/` (untracked phase folder):

1. [`materials.js`](materials.js) (lines 30–33)
   - Lifted `jainDeep` from `0x6e513a` to `0xa8835e` and tuned `jainSculpt` to `0xd7af86` so carved sandstone niches read as warm umber shadow instead of pitch-black voids.
   - Kept localized continuous-grain Maru-Gurjara sandstone materials (`jainStone`, `jainSculpt`, `jainCarved`, `jainDeep`) with zero extra texture allocations.

2. [`jain.js`](jain.js) (1,085 lines)
   - [`buildAdinatha()`](jain.js#L361) (Digambara Adinatha *kayotsarga* figure):
     - Tucked the pelvic root of `torsoRows` and passed `capStart = false` to `smoothTube` to remove the sharp front pelvic rim seam; raised leg hip roots into the pelvis.
     - Deepened serene facial relief and increased head mesh resolution (`22x24` near).
     - Enlarged and shifted the hair cap (`hrx * 1.075, hrz * 1.055`) to eliminate forehead z-fighting and the green-grey intersection ring.
     - Replaced detached protruding shoulder-cap ellipsoids with a continuous 10-row curved `armRows` `smoothTube` flowing from inside the chest down to relaxed fingertips.
   - [`buildSeatedJina()`](jain.js#L587): rebuilt with smooth torso rings, curved arms in *dhyana mudra*, crossed lotus legs, head, and *ushnisha*.
   - [`buildAttendant()`](jain.js#L615): rebuilt with smooth *tribhanga* torso rings, hips-seated legs, and curved arms anchored inside the shoulders.
   - Lifted `jainDeep` tint/AO values (`0.80–0.88` / `0.90–0.92`) in [`ornateMiniNiche()`](jain.js#L698), [`buildMainShrineFace()`](jain.js#L715) (main niche, miniature seated Jina aedicule, flanking attendant niches), and [`buildBalcony()`](jain.js#L795). Doorway/sanctum recesses (`jain.js:852`, `jain.js:1026`) intentionally retain deeper `0.60 / 0.8` shadow.

3. [`review.mjs`](review.mjs) (lines 180–194)
   - Updated camera framing for `kirti-front`, `kirti-rear`, `kirti-side-west`, `kirti-side-east`, `kirti-three-quarter`, `kirti-ground`, `kirti-elevated`, `kirti-sculpture-face`, `kirti-upper-tiers`, `jain-temple-exterior`, and `jain-complex-combined` so the complete 7-storey tower, *samvarana* roof, and *kalasha* finial frame uncropped with sky margin.

## Verification Results

All builds and checks ran after the final edit via `run-guarded.py`:

| Command | Result | Key Metrics |
| --- | --- | --- |
| `run-guarded.py typecheck` | Pass (exit 0) | Scope peak `218.5 MiB`, min RAM `4925 MiB` |
| `run-guarded.py verify` | Pass (exit 0) | `105 nodes 108 links 3953 surface triangles 3947 boundary edges`, `kirti coping samples 1614 open samples 165`, scope peak `111.2 MiB` |
| `run-guarded.py build` | Pass (exit 0) | Vite 6.4.5, `1.77s`, `126 modules transformed`, 14 scan maps (`5400406 bytes`), scope peak `412.5 MiB` |
| `CHITTOR_REVIEW=20270102-110200 run-guarded.py structure` | Pass (exit 0) | `errors: []`, scope peak `1025.9 MiB`, min RAM `4264 MiB` |
| `CHITTOR_REVIEW=20270102-110200 run-guarded.py shots` | Pass (exit 0) | 32 screenshots, `errors: []`, scope peak `1058.5 MiB`, min RAM `4085 MiB` |
| `CHITTOR_REVIEW=20270102-110200 run-guarded.py mobile` | Pass (exit 0) | 4 screenshots (`390x844`), `overflow: 0`, `reduced: true`, `errors: []`, scope peak `989.0 MiB`, min RAM `4180 MiB` |

### Hardware WebGL2 Capture (`review/20270102-110200/`)

- **Browser / GPU:** Chromium `158.0.8127.88`, `WebGL 2.0 (OpenGL ES 3.0 Chromium)`, `ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5060 Laptop GPU/PCIe/SSE2, OpenGL ES 3.2)`
- **Geometry audit:** `1,056,983` triangles, `invalid: 0`, `degenerate: 0`, `examples: []`
- **Grounding audits:** `curtainsFoot` `295,386` samples / `0` fail (min `1.49 m`); `decksFoot` `95,368` / `0` fail (min `1.72 m`); `ascent` `95,368` / `0` fail (min `0.007 m`); `drums` `48,720` / `0` fail (min `1.67 m`)
- **Gates (7/7):** Padan (`4.16 m`), Bhairon (`4.16 m`), Hanuman (`4.16 m`), Ganesh (`4.16 m`), Jorla (`4.16 m`), Lakshman (`4.16 m`), Ram (`4.90 m`)
- **Basins:** `gaumukh` (level `-13`, depth `0.66–3.89 m`), `padmini` (level `-3`, depth `1.12–5.46 m`)
- **Vegetation:** `16,328` accepted (`thorn: 5,688`, `dhok: 10,640`), `rejected: {site:0, water:0, slope:0, edge:0}`
- **Detail-view frame timing (`cached`, 90 rows):** CPU median `0.60 ms` / max `1.40 ms`; GPU median `2.11 ms` / max `3.71 ms`; `dt` median `4.20 ms` / max `4.30 ms`
- **Memory (`shots.json`):** Node RSS `159.4 MB`, browser heap `224.4 MB`, GPU used `2,232 MiB` (`49.41 C`), detail scene `341` geometries / `34` textures / `601` meshes / `48,984` instances / `1,040,513` unique / `4,240,415` placed triangles
- **Navigation return & reset:** desktop `reset: 0`, `return.same: true`; mobile `return.same: true`
- **Prior baseline preserved read-only:** `review/20270102-105014/` (earlier captures also preserved at `20270102-103910` and `20270102-104139`).

## Visual Inspection Notes

Inspected in `review/20270102-110200/screenshots/`:

- Full tower + *samvarana* roof + *kalasha* finial uncropped with sky margin in `kirti-front`, `kirti-rear`, `kirti-side-west`, `kirti-side-east`, `kirti-three-quarter`, `kirti-elevated`, `jain-complex-combined`, `kirti-jain-noflag`, and `mobile-kirti`.
- Warm umber shaded sandstone cavities in all niches (replacing the pitch-black voids seen in `20270102-105014`).
- Zero z-fighting / green-grey forehead ring on Adinatha's hair cap.
- Smooth *dhyana mudra* seated Jina silhouette in the upper aedicule.
- Zero Hindu flags on Kirti Stambha or the adjacent Digambara Jain temple (`kirti-jain-noflag`, `jain-temple-exterior`, `kirti-elevated`).
- `ram-pol-preserved`, `plateau-overview`, `kirti-upper-tiers`, `kirti-summit-pavilion`, `mobile-detail`, `mobile-map`, and `mobile-water` verified clean and grounded.
- Note: `kirti-ground.png` intentionally crops the top pavilion (low eye-level close shot).

## Known Limitations (Honest Disclosure)

1. `kirti-sculpture-main` / `kirti-sculpture-anatomy` / `kirti-sculpture-face`: Adinatha's upper-arm tubes still cast a subtle horizontal shelf shadow where they meet the sloping chest, and the pelvic transition retains a soft rounded contour.
2. `buildAttendant()`: flanking *tribhanga* attendants have simplified silhouettes with a visible upper-arm cap edge where the arm meets the shoulder (and simplified waist/arm junction on the right attendant in `kirti-sculpture-anatomy`).
3. Adinatha's facial features remain softly schematic at macro close-up (`kirti-sculpture-face`).
4. `lotusPedestal` and `FLUTED16` pilaster drums show crisp parametric faceting at close range.
5. Lower *jagati* plinth uses clean stepped moldings rather than dense miniature horizontal *khura/kumbha/kalasha* relief bands.
6. The adjacent Digambara Jain temple is an original Maru-Gurjara exterior synthesis (with *sekhari* shikhara, *urushringas*, corbelled dome, molded *jagati*, and zero Hindu *dhwaja*), not a photogrammetric twin of the historical structure.
7. Historical file `artifacts/rajasthan-world/code-first-phase-05-9e/PROGRESS.md` does not exist on disk.
8. Physical mobile hardware testing and production integration are not part of this isolated preview.

## Running / Stopping the Guarded Preview

From the repository root:

```bash
python3 artifacts/rajasthan-world/code-first-phase-05-9f/run-guarded.py status
python3 artifacts/rajasthan-world/code-first-phase-05-9f/run-guarded.py preview
python3 artifacts/rajasthan-world/code-first-phase-05-9f/run-guarded.py stop
```

Current status at handover: running at `http://127.0.0.1:4114/` (`preview guard PID 80784`).

## Next Steps Awaiting Owner Approval

- Review `http://127.0.0.1:4114/` and `review/20270102-110200/screenshots/`.
- Decide whether to approve Phase 05.9F as-is, request another targeted pass on the sculptural shoulder/attendant junctions, or authorize the next milestone / commit.
