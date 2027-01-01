# Chittorgarh 05.9D · owner review

The isolated exterior preview is ready for desktop review. The hardware captures date from 31 December 2026. Handoff and preview restart were checked on 1 January 2027. Start with the [live preview](http://127.0.0.1:4112/), [20 marked views and 18 photographic references](review/20261231-152927/DEFECTS.md), [contact sheets](review/20261231-152927/sheets/) and [original screenshots](review/20261231-152927/screenshots/).

## Repository and scope

The starting local and live remote main matched at ce374d3cd04fdebadac187c26fc550db36e54e16. The working tree was clean. The latest available implementation was 05.9B, reproduced on port 4111 with bundle index-Beg1Mpwv.js. The available history and refs contained neither Android 05.9C nor a Chittorgarh Sculta replacement. At handoff local main had advanced independently to 89cfbceeb8a6a2919937740ec7fed1af7675e5af. Live remote main still points to ce374d3. This handoff preserves that local commit. The existing F.9 map, four forts, production pages, reference assets, dependencies and story content were outside the edit scope.

## Architecture

Six tower and temple courts use joined coping, consistent 0.75 m top elevations and explicit entrance gaps. Landing anchors connect 21 routes through one pavement graph. Gate frames, road elevation and rail setbacks share the ascent centreline. All seven gate openings have front and reverse captures. Jorla and Lakshman share an elevated masonry connection clear of the lower roof. The two interior directions after Ram Pol follow the dossier and mapped routes. The valley-end fade is a local presentation choice.

Meera has a smaller sanctuary and steeper octagonal hall roof. Kumbha Shyam has a broader hall, articulated spire group and covered walk. Samadhishvara has side porches and a clustered shrine silhouette. The east approach inherited from B and the added north and south porches are an interpretation of a site documented with north, west and south entrances. Kalika has a pale smoother tower and domed mandapa. The Jain shrine beside Kirti has an independent stair, dome and smaller tower. Vijay retains its procedural tiers. Court perimeters and stylised carving are interpretive.

Rana retains deliberate ruin breaks. Fateh's central pavilion and entrance axis follow the supplied frontal view. The mainland Padmini gate faces west, with a landing clear of the ghat. The island retains unequal domes and an unobstructed water separation. Gaumukh uses returned retaining courses, backfilled cheeks and a separate rock bank. Bhimlat and Ratan Singh use natural bank aprons. Padmini transitions from the engineered quay to graded free ends. Water optics reuse the existing bounded reflection system. The local ground shader separates soil and olive cover from ochre bedding and softens the earlier regular stripes. D's material and haze adjustments apply within Chittorgarh.

The final eastern quay descends into its bank. Its coping end remains distinguishable, the shoreline retains angular bends and the outer Gaumukh wall looks tall and abrupt from water level. Mandapa roof bands and reliefs remain simplified. The dimensions of undocumented walls, lower road extent and individual shoreline returns need owner judgement. [Marked-view matrix](review/20261231-152927/DEFECTS.md)

## Regional presentation

The canonical point is 24.88722222° N, 74.64694444° E. The mapped extent is approximately 5,238 × 916 m. The modelled summit curtain spans 5,235 × 787 m, excluding the lower ascent enclosure. The −180 m base datum seats the miniature on the existing map. The native inspection scene uses metres. At this map distance the long narrow plan and camera projection dominate visibility. All five silhouettes were present. The other four occupied approximately 1,290, 2,025, 2,338 and 1,583 projected square pixels in their existing order.

| Display factor | World units per native metre | Projected coverage, px² | Vertices beyond sampled state surface |
|---|---:|---:|---:|
| 100% | .017600 | 3,964 | 0 |
| 102% review default | .017952 | 4,126 | 0 |
| 115% | .020240 | 5,256 | 64 |
| 125% | .022000 | 6,223 | 104 |
| 135% | .023760 | 7,274 | 145 |

**Recommend 115% among the requested enlarged options** if the owner accepts some edge overhang. It gains 33% projected area with the fewest outside samples of those three. The provisional 102% default gained 4% and had zero outside vertices in this test. Vertex sampling does not establish full triangle containment. Review the 125% preference directly at [125%](http://127.0.0.1:4112/?scale=125) alongside [115%](http://127.0.0.1:4112/?scale=115) and [135%](http://127.0.0.1:4112/?scale=135). All factors scale the entire miniature uniformly about its geographic footing. [Matched scale data](review/20261231-152927/records/scales.json)

## Engineering and performance

Guarded build, typecheck, generated court and pavement checks, terrain checks, runtime structural probe, scale sampling, desktop capture and mobile emulation passed. The final structure inventory recorded 961,457 triangles, zero invalid attributes and zero degenerate triangles. Pavement had 105 connected nodes, 108 links and 3,953 upward-facing surface triangles. Tests sampled 321,426 pedestrian points, 92,456 road points, 95,368 deck positions and 295,386 curtain footing positions. Seven portals measured at least 4.16 m clearance to spring level. All four sampled reservoirs had submerged beds. The protected four forts' structural statistics matched B. The shared terrain probe found zero new open edges or nonmanifold edges. These targeted checks do not exhaust all possible mesh intersections. [Test logs and raw measurements](review/20261231-152927/records/)

Chrome 158.0.8127.88 on Wayland reported ANGLE / NVIDIA GeForce RTX 5060 Laptop GPU. The default Obscura installation lacked a usable WebGL2 context for this workflow. Desktop captures used 1920 × 1080 at device scale 1. Each timing sample contained 90 frames. Calls and triangles below are medians. FPS is calculated from mean frame interval.

| View | B → D triangles | B → D calls | B → D FPS | B → D median GPU ms |
|---|---:|---:|---:|---:|
| Fixed detail | 838,279 → 857,956 | 161 → 140 | 239.6 → 239.7 | 2.31 → 2.61 |
| Moving detail | 851,257 → 870,934 | 187 → 166 | 239.7 → 239.7 | 2.31 → 1.93 |
| Moving water court | 697,141 → 698,452 | 197.5 → 182.5 | 239.7 → 239.7 | 2.56 → 2.81 |

Median frame interval was 4.2 ms, p95 4.3 ms in all six short samples. Desktop arrival took 1.980 s in B and 2.065 s in D, with worst arrival frame gaps of 372 and 304 ms respectively. These cold transitions remain visibly slower than settled rendering. Node RSS was 162.1 → 159.1 MB, browser JS heap 218.4 → 205.2 MB, whole-GPU memory 2,486 → 2,472 MiB at the recorded samples. Both runs reached 35 resident textures and returned to 13. Return to map retained one canvas. Slow, rapid and reverse wheel inputs reached all three detail tiers. The 390 × 844 touch emulation exercised pinch, reduced motion, landmark selection and return with zero page overflow. No captured browser errors or failed requests. Physical mobile performance and prolonged-session stability remain unverified.

## Evidence and files

The final package contains 7 B reference captures, 99 D desktop captures, 4 matched scale frames, 4 mobile-emulation frames and 16 category sheets. Desktop and mobile frames retain camera metadata in the records. The two earlier D folders preserve intermediate iterations, including the previous Padmini quay end and stronger geological bands. [Final PNG checksums](review/20261231-152927/MANIFEST.json)

The D source inventory comprises geography.json, layout.js and paths.js for coordinates and paving, defenses.js and monuments.js for architecture, landscape.js, materials.js and regional.js for terrain, vegetation, water and miniature, chittor.js, prepare.worker.js, main.js and index.html for preview integration, serve.mjs, vite.config.mts, textures.py, tsconfig.json and run-guarded.py for bounded builds and serving, and footprint.mjs, structural.mjs, verify.mjs, landscape-test.mjs, review.mjs and contact-sheets.py for verification. The dist directory contains the runnable build. evidence/material-maps.json identifies checked scan resources. DIAGNOSIS.md, this report, the timestamped review records and five docs/continuity pointers complete the handoff. The monuments, gates and banks workstreams contributed their respective builders. The lead integrated routes, materials, scale trials, builds and browser verification.

All work used existing free dependencies and textures. D serves shared immutable assets from the historical local preview directories. The build verifies 14 read-only maps. Earlier bundling attempts timed out under the guard. Serving the installed Three.js ESM files locally for the page and workers allowed the final build to finish within the original cap. [Pre-edit diagnosis](DIAGNOSIS.md) · [Texture licences and provenance](../code-first-phase-05-9b/MATERIALS.md) · [OSM attribution, shared licences and study sources](../code-first-phase-05-9a/RESEARCH.md)

The nomination dossier supplies gate descriptions G1–G7, palace entries P1–P4, temple plans, the towers and Gaumukh W1. Rajasthan Tourism and Incredible India provide site context. The standalone ASI reservoir PDF was unavailable during this pass. The historical source inventory and dossier supplied the accessible water evidence. Owner and Commons photographs were visual references. No photographs were extracted as textures. [UNESCO nomination](https://whc.unesco.org/uploads/nominations/247rev.pdf) · [ASI reservoir reference](https://ignca.gov.in/Asi_data/88329.pdf#page=120) · [Rajasthan Tourism](https://www.tourism.rajasthan.gov.in/chittorgarh.html) · [Incredible India](https://www.incredibleindia.gov.in/en/rajasthan/chittorgarh/chittorgarh-fort)

## Owner preview

From the repository root, run each command as needed. The preview command stays in the foreground. The verified guarded service currently serves port 4112 on loopback.

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-9d/run-guarded.py status
python3 artifacts/rajasthan-world/code-first-phase-05-9d/run-guarded.py preview
python3 artifacts/rajasthan-world/code-first-phase-05-9d/run-guarded.py stop
```

The next decision is desktop inspection of the western ascent, temple courts, Padmini and Gaumukh banks, followed by regional scale selection. Visual approval remains with the owner.
