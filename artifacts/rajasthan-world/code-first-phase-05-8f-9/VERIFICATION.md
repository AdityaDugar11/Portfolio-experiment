# Verification record · 27 December 2026

## Repository and boundaries

The initial clean main and fetched origin/main were both `d8105b0b21149501b55197486bc25b7bf24285c7`, the owner's F.8 push. The prior `33f19464d993066cb7cba03befa0ff084432b162` reference is historical. F.9 did not yet exist. The [defect inventory](OWNER_SCREENSHOT_DEFECT_INVENTORY.md) was created before implementation. During the interruption the checkout and remote both advanced to `8872483df2328e5b7b1dffb004625d7746a86741`, including the in-progress F.9 files. The resumed tree was clean before further work. No reset, merge, commit, push or deployment by the agents. The finishing changes remain local on main.

The [pre-edit manifest](evidence/protected.sha256) excludes the authorized governance and continuity edits. All [4,680 protected hashes](evidence/final/protected-check.txt) matched, including frozen terrain, chapter coordinates, production, earlier builders and evidence. Historical F.8 was run read-only on 4108 for the comparator. Other historical references were checked by hash. Ignored outputs, local caches and external files are outside that guarantee.

## Actual contributors

The lead owned A, interfaces, lifecycle, integration, resource guards, final measurements and reports. Controlled worker assignments reserved structural work for B, vegetation.js for C and water work for D. The vegetation specialist delivered the four growth forms and instancing implementation. The structural specialist investigated sampling and proposed the footprint checks. The water specialist investigated integration and source tracing. Interruptions left no landed implementation from B or D. The lead completed both workstreams including the build adapter, structural verifier, channel and lake changes. No worker was credited with an unverified build or capture. Heavy jobs ran serially.

## Test record

Run commands from this directory. The HTTP listener serves the isolated build only. The test scripts write fixed names. Preserve the current evidence before reproducing. The earlier checkpoint lives under [evidence](evidence/), fresh F.8 under [baseline](evidence/baseline/), engineering iterations under [iteration](evidence/iteration/) and the current set under [final](evidence/final/).

| Check | Result and evidence |
|---|---|
| Baseline | Guarded basebench, basestress, basesurvey, baseextra and baseecology against F.8 with the same camera scripts. [Stress](evidence/basestress.txt) · [Benchmark](evidence/baseline/benchmark.json) |
| Builds | Scoped [TypeScript](evidence/final/typecheck.txt), [prototype](evidence/final/build.txt) and [production regression](evidence/production.txt) succeeded. Both Vite builds warn about chunks above 500 kB. Production output was directed to the isolated dist/page01. The scoped TS check does not cover every inline shader or JS path. |
| Geography | [Probe](evidence/final/probe.json) used the final rendered map. All four inverse datum and scale checks recover foundation anchors to within 1e−9 km. No derivative vertex fell outside the roof. 378,533 vertices, no invalid normals, new interior border edges or nonmanifold edges detected. No change to chapter assignments. |
| Geometry | [Bake](evidence/final/bake.txt), [validation](evidence/final/validation.json), [route checks](evidence/final/contacts.json) and [foundation audit](evidence/final/structural.json). Eight packed derivatives passed index and finite-coordinate checks with zero near-zero area triangles. All 240 captured coping sections met their nominal levels. Texture slots were checked for sRGB colour and linear data. The audit does not certify every native triangle. |
| Walkways | [Structural findings and scope](ARCHITECTURAL_CONTINUITY.md). Lowest sampled headroom at the tested gate centres is 3.524 m. Geometry checks cover selected thresholds and connections, without a full pedestrian collision simulation. |
| Navigation | [12 directed pairs](evidence/final/directed.json), repeated switches, [resize](evidence/final/resize.json), [three interrupted returns](evidence/final/interrupt.json), [rapid input](evidence/final/rapid.json) and [throttled network](evidence/final/throttled.json). No canvas replacement on measured routes. Wall presets, double-click, wheel, right-drag and Escape were exercised. |
| Emulation | Chrome 390 × 844 reduced motion, seven alternating selections, [multi-touch inputs](evidence/final/touch.json), [forced WebGL restoration](evidence/final/restored.png) and [mobile movement](evidence/final/mobile-motion.png). Actual device performance is unknown. |
| Page 01 | The [requests](evidence/final/page01.json) confirm the pre-existing portrait 404 at /assets/aditya.png. [Desktop](evidence/final/scroll-1280-reverse.png) and [narrow viewport](evidence/final/scroll-390-reverse.png) forward steps, fast jumps and reverse scrolling exercised the isolated regression build. The portrait is still absent. No source repair was attempted. |
| Visuals | [Matched cameras](evidence/final/matched-poses.json), [recording](evidence/final/navigation.mp4) and [chapter log](evidence/final/zoom-chapters.json). Hardware Chrome was required for the WebGL surface. Local tests used the installed browser and Playwright after the default Obscura path could not supply the needed hardware surface. No physical mobile or cross-engine claim. |

The guarded wrapper retains the inherited startup, memory, VRAM, timeout and cgroup controls. The launch scope stays separate from the single heavy-job lock. Reproduction sequence with the review listener running follows.

```bash
bash review.sh production typecheck build bake structure east probe
bash review.sh bench stress mobile network interrupt record survey extra ecology verify
bash review.sh compress transfer
python3 source-check.py
python3 summarize.py
python3 footprint.py
python3 contacts.py
python3 validate.py
python3 contact.py
```

## Limits of the evidence

The matching script compares specified local camera poses and fields of view for the diagnostic sweeps. Settled presets compare the same requested ratios. Their scenery, lighting, projections and camera floor constraints can differ. No cropping or horizon masking is used in the evidence sheets. Some low-angle views intersect foreground trees or occluding ridges. Check the elevated and crossing views as well. Video captures changes on a browser screencast cadence and preserves holds. Encoding to 30 fps is not a measured rendering rate.
