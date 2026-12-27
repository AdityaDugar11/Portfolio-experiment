# The Living Signal · Rajasthan · 05.8F.9

**27 December 2026 · Isolated owner review · Unapproved and unfrozen**

[Open the integrated preview](http://127.0.0.1:4109/) · [Four forts at three distances](evidence/final/contact-sheet.jpg) · [Continuous recording](evidence/final/navigation.mp4) · [Wall and orbit inspection](evidence/final/inspection.jpg)

The selected fort now keeps the detailed architecture through the Regional, Approach and Detail views. The first transition from the map still changes ground, haze and vegetation. Performance improved on several routes. Warm Kumbhalgarh, Amber and long frames remain outside target.

## Inspect the changes

The [17 screenshot findings](OWNER_SCREENSHOT_DEFECT_INVENTORY.md) establish the starting issues. Paired sheets show F.8 on the left and F.9 on the right. Compare [Regional](evidence/final/matched-regional.jpg), [Approach](evidence/final/matched-approach.jpg), [Detail](evidence/final/matched-detail.jpg) and [map and loading views](evidence/final/regional.jpg). The 64 [matched diagnostic poses](evidence/final/matched-poses.json) use the same requested coordinates. The preset sheets compare equivalent controls. The light and ground can differ where the rendering path changed.

| Area | Findings and choices | Evidence |
|---|---|---|
| Junagarh | Separate material identifiers and paving height restore stone, roofs and courtyard contrast. Existing native detail retained. The far ground still differs. | [Approach](evidence/final/matched-approach.jpg) |
| Mehrangarh | Two misaligned extensions crossed the eastern road. New parapet returns share its edge and footing samples. All 13,872 tested road points cleared the rock. The wider landscape looks grey in some views. | [Six angles](evidence/final/mehrangarh.jpg) |
| Kumbhalgarh | The old local terrain ended under peripheral works. Broader support, graded approaches, deeper foundations and a revised Vijay Pol turn address the gaps. Each representation passed 537,918 samples across five wall runs, six roads and 136 drums. Sampling cannot certify every joint, building or walkable route. | [Map](evidence/final/kumbhalgarh-map.jpg) · [Intermediate](evidence/final/kumbhalgarh-mid.jpg) · [Native](evidence/final/kumbhalgarh-native.jpg) · [Temple crossing](evidence/final/ridge-crossing-native.png) |
| Amber | The older and integrated scenes shared the same lake shader. Reducing reflected weight and filtering the smaller target soften the mirror while retaining the garden reflection. A low first draw still pauses. Outlying terrain remains soft. | [Five water angles](evidence/final/water.jpg) |
| Statewide | Terrain shading replaces blue strips. The Banas guide starts at the observed endpoint before local clipping. Its actual spring remains uncertain. No extension was added. Four procedural tree forms use instanced cells and terrain masks. | [Ecology and channels](evidence/final/ecology.jpg) · [Source comparison](evidence/final/river-source.json) |

The [recording](evidence/final/navigation.mp4) covers both zoom directions, orbit, close inspection and interrupted navigation. Approximate forward and reverse start times in seconds are Junagarh 1.93 / 3.63, Mehrangarh 13.61 / 15.33, Kumbhalgarh 25.30 / 27.49 and Amber 39.08 / 41.35. All eight sweeps reached their intended distance tier on the selected native scene. [Chapter data](evidence/final/zoom-chapters.json) · [Sampled frames](evidence/final/film.jpg). Chrome emitted 703 frames over 53.28 seconds. The 53.57-second encode retains holds. The largest gap between captured frames was about 1.44 seconds. Use the separate benchmark for frame timing.

## Engineering choices for review

- [Architecture and terrain](ARCHITECTURAL_CONTINUITY.md) explain the projected detail thresholds, initial 155 ms blend, shared renderer and one selected native assembly. Existing mapped stone, PBR shading, mipmaps, normals, roughness and shadowing remain. Local grading and retaining returns are interpretations. The display scales and geographic anchors were preserved.
- [Vegetation](VEGETATION.md) documents the 2,665 regional trees and 3,135 smaller hillside plants. Ecology and placement are approximate. Close foliage can appear flat or obstruct inspection. [Water](HYDROLOGY.md) documents the schematic widths and static wet margins. A channel can still appear to climb a slope. There is no hydraulic model.
- Worker grids, bounded image reuse, asynchronous compilation and reflection scheduling trade extra transfer and preparation for shorter switches. Instanced cutouts and existing materials avoid another impostor or texture pipeline. No local lamps required falloff changes. Sunlight remains directional. No luminous surfaces, emissive maps, particles, trails, bloom or motion blur were added. Further compression, dynamic resolution and extra post-processing were deferred to preserve comparison quality and avoid additional processing.
- [Provenance](PROVENANCE.md) records existing rights and sources. No new third-party runtime assets, paid resources or dependencies. Cost ₹0.

## Measurements and boundaries

[Timing distributions, stress and budgets](PERFORMANCE.md) · [Verification and actual contributors](VERIFICATION.md) · [Changed files from the original F.8 push](evidence/final/changed-files.txt) · [Protected files](evidence/final/protected-check.txt)

Guarded scoped TypeScript, prototype and production regression builds passed with Vite size warnings. Hardware Chrome on the RTX 5060 retained one canvas over 12 directed switches. Reduced motion, interruptions, resize, touch emulation and WebGL restoration were exercised. No physical phone was tested. Page 01 still requests a missing portrait. Its source, production Page 02, historic work, canonical content and frozen geography remain untouched.

Cold F.8 → F.9 selections took 1.671 → 1.245 s, 2.559 → 1.743 s, 3.041 → 2.271 s and 3.555 → 3.078 s in the order above. Final map transfer was 4.809 MB including HTML in a separate cold run. The two warm Kumbhalgarh results and all three Amber results missed 2.5 s. The worst normal frame gap was 353.5 ms. Memory pressure occurred without an out-of-memory event. The stress sample had more free memory than the baseline. Long-run stability is unproven.

The lead integrated the client, completed structural and water work and ran the checks. Three specialists contributed structural investigation, procedural vegetation implementation and water tracing. Main began clean at d8105b0b21149501b55197486bc25b7bf24285c7. The owner’s intervening checkpoint moved main and origin/main to 8872483df2328e5b7b1dffb004625d7746a86741. Finishing edits and evidence are local. No agent commit, push or deployment.

## Guarded controls

Run each command separately. Check status first. Start only when stopped. The preview holds its terminal, so use another terminal for status or stop.

```bash
cd /home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-8f-9
python3 run-guarded.py status
python3 run-guarded.py preview
python3 run-guarded.py stop
```

Stopped at F.9 review. The owner’s decisions on visual continuity, interpreted geometry, ecological approximations and performance trade-offs remain pending. No further fort, interiors, cinematic journey, production integration or freeze.
