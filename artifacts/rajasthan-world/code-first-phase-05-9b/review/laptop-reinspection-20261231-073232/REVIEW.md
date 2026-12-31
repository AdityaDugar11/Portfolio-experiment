# Chittorgarh · Fedora visual review of laptop 05.9B

31 December 2026 · 07:32 IST review folder · Chapter 05 exterior · **Owner review pending**

[Open the isolated preview](http://127.0.0.1:4111/) · [Browse 73 original PNGs](INDEX.md) · [Camera and screenshot manifest](manifest.json) · [Recover the Android work](ANDROID-TRANSFER.md)

**The Android continuation is unsynchronized.** The strongest reproducible faults in this laptop build are a route crossing Vijay’s rear wall, a blocked branch behind Ram Pol, disconnected approaches to several stairs, and abrupt retaining-wall ends. The low wall additions reported on Android cannot be assessed from this build. This is a record of B only. No visual approval or correction is implied.

## Recovery and preview

The initial working tree on `main` was clean. Local HEAD, local origin/main and the live [GitHub main commit](https://github.com/AdityaDugar11/Portfolio-experiment/commit/2368cf43ffa74aac4300d9d2ba3004561a89d280) all resolved to `2368cf43ffa74aac4300d9d2ba3004561a89d280`. Git advertised main as the sole remote branch. The authenticated GitHub CLI had no login. Direct `git ls-remote --heads origin` succeeded without updating remote-tracking refs. The backup branch and local history supplied no C or D directory. The first untracked entry in the [recovery record](records/recovery.txt) is that newly opened record itself.

| Phase | What is actually available |
|---|---|
| 05.9A | Historical review, progress and shared assets on disk. Continuity documents still point here and to port 4110. |
| 05.9B | Newest available implementation. All 76 tracked files present, plus 23 ignored local distribution files. The source, guarded scripts, prior build log, structural checks, 34 trial PNGs and three scale comparisons are present. B has no final PROGRESS.md or equivalent sign-off. Its executable desktop preview is complete for this inspection. The repository by itself does not include all generated runtime files. |
| Android B recovery | No local edits, Android preview helper or Chittorgarh Sculta candidate found. The active Vijay is procedural. The local material work and 17.6× map scale already belong to committed B. Android-only refinements cannot be verified. |
| 05.9C and D | Both absent from tracked, untracked and ignored phase directories. C was not recreated. D was not executed. No evidence here establishes what remains on the phone. |

The [historical B build log](../../evidence/final/build.txt) matches the entry and all nine named outputs on disk. Chrome requested `index-Beg1Mpwv.js`, `chittor-CVyj0zKp.js` and `prepare.worker-Dy5tNNI0.js`. All 14 inherited material files matched the [recorded hashes](records/assets.txt) and were requested successfully. The server reads the 05.9A distribution and F.9 LOD files in place. No fresh reproducibility build was attempted. The standard build can rewrite existing output and the texture report. The normal screenshot job also writes fixed names and inserts a temporary matched view. Both were avoided. Existing Node 26.7.0, Vite 6.4.5, Three.js 0.174.0, Playwright and Chrome were available. `npm ls --depth=0` completed successfully.

**Verified controls** • From the repository root, status, preview and stop were exercised separately, followed by a guarded restart. Preview holds its terminal. Use another terminal for stop. Leave the running instance alone while inspecting.

```bash
python3 artifacts/rajasthan-world/code-first-phase-05-9b/run-guarded.py status
python3 artifacts/rajasthan-world/code-first-phase-05-9b/run-guarded.py preview
python3 artifacts/rajasthan-world/code-first-phase-05-9b/run-guarded.py stop
```

The document title is **The Living Signal • 05.9B**. Select **Chittorgarh**, then use Regional, Approach, Detail, Wall or the landmark selector. Drag to orbit, right-drag to pan, double-click masonry to focus and press Escape to reset. Map returns to Rajasthan. Slow and large wheel inputs traversed Detail → Approach → Regional and back. A double-click moved the eye to 2.4 m from the target. Wall selected Ramparts. Escape restored the detail eye. Both sessions returned to the original map eye on the same single canvas. The last tier indicator remained 0 in the internal return snapshot, while stage, selected button, render level and image returned to the map. No functional return failure observed.

## Visual findings

The numbers below refer to the [original frames](INDEX.md). **Confirmed** describes visible geometry or material contact. **Intentional** refers only to explicit model choices. **Suspected** identifies a possible technical explanation. **Reference** and **Owner** identify unresolved historical and design questions. Accessible here means a visibly connected approach. No walkable character, collision traversal or accessibility certification was tested.

### Regional integration and gateway

[Regional and entrance sheet](sheets/01-regional-entrance.jpg) · [Wall and bank details](sheets/07-wall-and-bank-details.jpg)

- **01–06, 05b.** The selection is visible in the header in 02 as the labels disappear. The Chittorgarh miniature is difficult to distinguish against the state edge at full extent. Regional and Plateau frame the ridge and defensive circuit. The visible parapet follows the crest, with attached bastions and no obvious floating span. Repeating vertical rock bands and planar cuts are conspicuous beneath the switchbacks. The distant plateau is hazy. These views cannot certify every metre of the perimeter.
- **Ram Pol, 07–09b, 51, 55–56, 64. Confirmed.** The carved surrounds, deep reveals, layered coping and arch read clearly. The carriageway passes through. The dark road parapet runs into the lighter pier moulding without a resolved end. More importantly, [56](screenshots/56-road-fork.png) shows a pedestrian spur ending against an uninterrupted parapet. The other end of the road narrows sharply into an angled path in 51. **Suspected** — the [road builder](../../defenses.js) continues both rail strips while the [route list](../../layout.js) starts a branch on the deck centreline. A blocked side route is visible. There is no evidence the main arch is blocked.
- **Summit, 10, 13, 25, 42, 52. Confirmed.** Several forks form sharp wedges, straight overlapping strips and exposed dark edges. The Kalika branch reaches the trunk. The temple fork is connected at its centre, but its two outer ends miss the courts. Ground is visible between several path ends and paved landings.

### Towers and temples

[Tower and courtyard sheet](sheets/02-towers-courtyards.jpg) · [Temple sheet](sheets/03-temples.jpg) · [Path and threshold close-ups](sheets/06-paths-thresholds.jpg)

- **Vijay Stambha, 11–17, 53–54.** The central stair and door are aligned, with an open paved apron. The front path overlaps that apron as a raised square end. Near carving and brackets remain legible. The left side wall extends farther forward than the right, neither turns across the front, and rear stones rise above the side caps. The visible rear corners meet. **Confirmed** — [53](screenshots/53-vijay-rear.png) and [54](screenshots/54-vijay-east-crossing.png) show the through-path going beneath the rear/east corner instead of passing through the centre opening. **Intentional** — the [court builder](../../monuments.js) specifies a 24 × 28 m slab, a 4 m rear opening, side runs of 67% and 36% of the depth, 0.82 m side caps at 0.75 m elevation and a 0.62 m rear wall with uneven tops near 0.97–1.19 m. This is original B geometry. **Owner and reference** — determine how much broken masonry to retain before treating every open edge as missing.
- **Kirti Stambha, 18–21, 58.** Tower and shrine are distinct on a shared rectangular platform with a continuous slab edge. No enclosing wall or dedicated tower stair is modelled. The shrine stair faces east and opens onto bare ground. **Confirmed** — the diagonal spur ends short of the shared paving on the south side and does not lead to that stair. **Reference** — the intended enclosure and tower access remain unverified.
- **Common temple profile. Intentional.** The four temples reuse the low asymmetric court turned toward an open east approach. A higher, thinner broken rear course meets lower capped side remnants. The sides end at different lengths without front returns. The visible rear joints meet in the clearest close-up, 63. There is no continuous enclosing wall in these B views. The source explicitly leaves the stair fronts clear. **Owner and reference** — distinguish desired historic remnants from incomplete returns. No new C curb is present for comparison.
- **Meera, 22–23, 43, 63. Confirmed.** The light domed porch and central staircase read well. Paving meets the plinth, yet the path ends across exposed soil. The nominal axial gap to paving is about 3.35 m. The long low rail ends square beside the porch.
- **Kumbha Shyam, 24, 24b, 25, 44. Confirmed.** The taller spire, stone bands, porch and stair read separately. The diagonal branch finishes well before the apron, about 5.35 m short along the approach axis. The shorter side return leaves a broad open flank. The nominal gap is the largest of these four.
- **Kalika Mata, 26–27, 42, 46.** Rose stone distinguishes this shrine. Its stair and spur are closely aligned. The end nearly meets the paving, with a small hard seam and about 0.35 m nominal separation. A large detachment is not supported here. The open front and unequal side lengths remain visible.
- **Samadhishvara, 28–29, 45, 50. Confirmed.** The pale porch and darker tower read clearly. The diagonal branch stops on bare ground about 3.35 m short along the approach axis. Its square end turns away from the stair line. No continuous route from this apron to the nearby Kund stair is visible.

Nominal offsets above are source calculations from [layout.js](../../layout.js) and [monuments.js](../../monuments.js), using the path centre endpoint and the east slab edge. They are not surveyed distances, pixel measurements or full-width clearance tests.

### Palaces

[Palace sheet](sheets/04-palaces.jpg) · [Approach details](sheets/06-paths-thresholds.jpg)

- **Rana Kumbha, 30–31, 47, 57. Confirmed.** [57](screenshots/57-rana-entrance.png) clears the foliage obscuring 47. The approach stops short of the broad entrance steps and sits slightly off their centre. A visible strip of earth interrupts the connection. The internal high stair and covered passage are readable. **Intentional** — stepped, roofless partitions and uneven returns belong to the ruin treatment. The red upper rooms stand clearly against rough walls. No wholesale perimeter closure can be justified from these views.
- **Fateh Prakash, 32, 32b, 48.** Pale wings meet at substantial corner pavilions around a legible open court. No obvious broken corner or detached stair. The narrow approach doglegs sharply toward the wider through-arch and appears to reach its threshold. Its hard square turn and lack of a broader landing make the entrance feel abrupt. No confirmed large gap.
- **Padmini island pavilion, 33–35.** The light facade, chhatris, open arches and low balustrades read clearly against the water. A dark projecting foundation meets the waterline. The terrace changes level around the pavilion. No obvious broken corner or floating building in these views. The island is separate by design. **Reference** — no basis here for adding a land bridge.
- **Padmini mainland, 36, 39, 39b, 49, 59. Confirmed.** The inland route points toward a windowed side wall and ends short of its masonry base. No door or continuing pavement is visible there. Water-side arcades and bathing stairs read well, but their centre lines differ and a raised stone lip separates the top tread from the arcade floor. Raw earth shows between the right cheek and the retaining run. **Suspected** — the small palace stair lies within the plinth footprint, while the broad ghat is a separate landscape element. The model puts the ghat centre 4 m east of the main court centre. The intended alignment needs reference verification.

### Water and terrain

[Water and landscape sheet](sheets/05-water-landscape.jpg) · [Additional bank close-ups](sheets/07-wall-and-bank-details.jpg)

- **Water Court, 33–39b, 41c, 59–60. Confirmed.** The pavilion and trees reflect in blue water with visible ripple distortion. Tall paved retaining courses end in blunt vertical faces at both sides of the northern reach, dropping immediately to a thin low edge. In 37, long straight fragments give way to an unsoftened water/soil line. A hard polygon corner is especially clear in 60. The broad bathing stairs descend to the water. The opening at the stairs is deliberate. The unrelated height changes remain visually abrupt.
- **Gaumukh Kund, 40–40c, 50. Confirmed.** The spring hall, buttresses and reflected wall are readable. [40c](screenshots/40c-kund-end.png) shows a tall retaining face ending against a narrow low ledge beside an exposed angular rock cut. The opposite bank is much lower. The long descent is physically visible, but its upper end has no paved connection to the nearby path. **Suspected** — [landscape.js](../../landscape.js) switches from a roughly −0.36 m crown to −11.92 m and from 2.36 to 1.28 m body width in one boundary condition. The blocked-looking transition merits review even if a cliff-side change is appropriate.
- **Bhimlat Kund, 41a, 61.** Angular inlets, a pale shallow band and intermittent low masonry are visible. Much of the edge is bare soil with a sharp water contact. Repeated surface texture is conspicuous at low angle. No landing or obvious hovering water sheet was observed.
- **Ratan Singh Tank, 41b, 62.** Broad faceted outline, short isolated stone runs and exposed straight earth banks. The rim is lighter than the centre and the surface looks comparatively flat. No continuous parapet, stair or palace connection was evident in the sampled views.
- **Intentional and reference.** The [landscape builder](../../landscape.js) deliberately breaks low revetments and reserves filtered planar mirrors for Gaumukh and Padmini. Mirror counters advanced in both basins. The two smaller tanks use sky shading. Their missing mirror images are expected. The sharp terminations, repeated patterns and hard contacts are visual observations. Whether a given shore should be natural or built up needs historical evidence and owner direction.

## Hardware and measured performance

Obscura 0.1.0-dev+d8031bb opened the correct title with local-network access allowed but returned false for WebGL2 and logged a context creation error. No Obscura or CPU projections were used as visual evidence. The existing headed Chrome/Wayland NVIDIA offload workflow produced the PNGs in two serialized sessions, the second for obscured details. No system graphics setting was changed.

- **Chrome 158.0.8127.88** reported `ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5060 Laptop GPU/PCIe/SSE2, OpenGL ES 3.2)` and `WebGL 2.0 (OpenGL ES 3.0 Chromium)`. Browser WebGL, OpenGL and GPU compositing were enabled. 1920 × 1080 viewport, DPR ≈1, 1920 × 978 drawing buffer. Each run logged 43 local HTTP 200 responses, including the 14 scan files, zero failed requests, no console warnings/errors, page errors or crashes.
- **Navigation.** Map ready at 1.736 / 1.671 s from document time origin. From selection, native detail visible at 1.488 / 1.472 s and arrival complete at 1.957 / 1.942 s. Map return took 1.554 / 1.552 s. First arrival had 4 intervals above 50 ms, worst 280.5 ms. The follow-up without a selection screenshot had 2, worst 309.5 ms. These stalls are a real limitation. The capture workflow can affect timing.
- **Last-pass renderer counters.** Map 1,043,386 triangles, 62 calls and 13 textures. Regional 646,528 / 284. Ram Pol front 521,236 / 69. Vijay front 996,752 / 179. Water Court 660,328 / 214. Initial native detail had 34 renderer-tracked textures, rising to 35 and returning to 13. Geometry counters went from 26 to 342 on detail arrival and 31 after return. One cycle per session cannot establish a leak or long-term stability. Counts measure submitted work, not visible pixels, material slots or a CPU mesh inventory.

### Short renderer samples

The existing `atlas.measure` helper recorded 60 frames per case after eight warm-up frames in the first run. Rates are 1000 divided by mean animation-frame interval. GPU times came from valid disjoint timer queries for every sample. These are short, forced draws on an otherwise event-driven preview. Timings do not promise sustained frame rates or smooth loading.

| View | FPS | Interval median / p95 ms | GPU median / p95 ms | CPU submission median ms | Median calls / triangles |
|---|---:|---:|---:|---:|---:|
| Detail cached | 239.6 | 4.2 / 4.3 | 2.23 / 2.41 | 0.60 | 161 / 838,279 |
| Detail orbit | 239.7 | 4.2 / 4.3 | 2.34 / 2.83 | 0.60 | 181 / 848,509 |
| Water Court orbit | 239.7 | 4.2 / 4.3 | 2.04 / 2.71 | 0.60 | 202 / 645,848 |

The helper counts additional passes within measured frames. Orbit peaked at 363 calls and 1,694,253 triangles, Water Court at 375 and 1,276,323. Per-frame data, draw passes, navigation and resource samples are in [desktop session](records/desktop-session.json) and [follow-up](records/detail-session.json).

### Resource controls and scope

- The original 05.9B supervisor and heavy lock enforced 1,500/2,000 MiB high/max, zero scope swap and 240 seconds per browser run. Only its in-memory screenshot command was supplied with a new destination and the requested controls. The preview retained 384/512 MiB. No guard file changed. [First guard](records/desktop-guard.txt) and [second guard](records/detail-guard.txt) exited successfully. Minimum available RAM 7,781 of 15,337 MiB. Peak guarded browser scope 1,153.1 MiB. Peak device-wide VRAM 2,140 of 8,151 MiB. GPU temperature from screenshot and return samples 39.72–42.50 °C. These are sampled system values, not per-scene allocations.
- Across both runs the eight Chrome processes summed to 1,239–1,666 MiB RSS, automation Node 134–225 MiB, preview Node 71–88 MiB. Summed RSS can double-count shared pages. It is distinct from the cgroup peak. No stress run or other fort session.
- **Capture choices.** Used the already built desktop preview. Normal views waited for preparation and network idle on arrival, then at least 370 ms and two animation frames per view. Only 02 is transient. Existing controls supplied all views. The landmark text remains the starting choice after manual orbit/pan. No preset was added. The orbit limit raised 11’s eye to 19.23 m, preserving a frontal view. No lighting, shader or site settings changed. Additional close-ups and two diagnostic sheets supplement 01–41. All 73 PNGs are distinct, unannotated and verified at full resolution. Every sheet was visually reviewed, with original-scale checks of critical joins.
- **Contributions and files.** Two read-only reviewers traced the monuments/defenses and landscape/layout code separately. The lead handled recovery, resource guards, browser work, visual comparison and records. All new files are under this review folder. [File inventory](records/files.txt) lists the PNGs, sheets, manifests, reports and observations. [Protected checks](records/verification.txt) cover Git state, prior evidence and distribution hashes, server binding and automation shutdown. No edits to production, frozen forts, terrain, anchors, story, original assets, camera code, package files or existing evidence. No dependency installation, asset acquisition, commit, push or deployment. Cost ₹0.
- **Continuation.** Review the B images, especially 54, 56, 43–46, 57, 59 and 40c. Preserve and compare the Android B/C trees in separate staging before deciding whether these findings apply to C. Confirm the intended extent and height of the remnants against references. Await separate owner authorization for any correction. No 05.9D work has started.
