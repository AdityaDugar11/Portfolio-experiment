# The Living Signal · Amber 05.8F.2

**Isolated structural and water review. Awaiting explicit owner visual approval.** The owner acknowledged substantial architectural improvement in 05.8F.1 but withheld final approval. No freeze, 05.8G, chapter entrance selection, storytelling, animation or regional integration followed.

[Walls](evidence/walls.jpg) · [gateway connections](evidence/approach.jpg) · [clay](evidence/clay.jpg) · [hero](evidence/hero.jpg) · [Maota](evidence/water.jpg) · [near water](evidence/surface.jpg) · [mobile](evidence/mobile.jpg) · [orbit](evidence/orbit.mp4) · [moving water](evidence/water-motion.mp4)

## Run the standalone preview

```sh
python3 /home/adityadugar/Documents/Projects/Portfolio-experiment/artifacts/rajasthan-world/code-first-phase-05-8f-2/run-guarded.py preview
```

Open [the preview](http://127.0.0.1:4099/). The default panorama frames the ascent and lake together. The original [hero](http://127.0.0.1:4099/?view=hero) and [Maota elevation](http://127.0.0.1:4099/?view=maota) remain separate presets. Compare [05.8F.1 water](http://127.0.0.1:4099/?view=low&model=before) with [05.8F.2 water](http://127.0.0.1:4099/?view=low), then inspect the [lower guard](http://127.0.0.1:4099/?view=upstream), [Chand return](http://127.0.0.1:4099/?view=returns), [clay section](http://127.0.0.1:4099/?view=through&stage=clay&profile=Kn) and [estimated depth](http://127.0.0.1:4099/?view=overhead&water=depth). Drag to orbit. Reset returns to the current preset. Use the same guarded command with `stop` to stop the preview. Verification ended with the server stopped.

## Changes and evidence

1. [Diagnosis](STRUCTURAL_DIAGNOSIS.md) and [annotated baseline](evidence/diagnosis.jpg) trace ridge exposure, shoulder gaps, broken coping and the unsupported lower road.
2. [Wall continuity](WALL_CONTINUITY.md) and [complete warning ledger](STRUCTURAL_LINT_RESOLUTION.md) document 17 continuous runs, local bedding, selective court cut, 143 bearings and discrete swing probes. Three old end overlaps were removed. The new 36-part selection has 66 interpreted bearing overlaps and one unresolved slender ridge cap. This is a scoped inspection.
3. [Material continuity](MATERIAL_CONTINUITY.md), [water shader](WATER_SHADER.md), [shoreline](SHORELINE_VALIDATION.md), [eight pillars](EIGHT_TECHNICAL_PILLARS.md) and [rights](ASSET_LICENSES.md) document the common masonry datum, moving freshwater surface and shared terrain contour.
4. [Performance](PERFORMANCE.md) and [verification](VERIFICATION.md) cover the real GPU, matched renders, live movement, emulation and cleanup. [Inventory](evidence/changed-files.txt) · [hash check](evidence/protected-check.txt) · [Git validation](evidence/git-validation.txt).

[Authoring program](model.py) · [MCP junctions](assets/junctions.sculta) · [open source](assets/proof.sculta) · [closed source](assets/closed.sculta) · [open GLB](assets/proof.glb) · [closed GLB](assets/closed.glb) · [viewer](preview.ts). Full PBR channels and lake optics are restored in the browser.

## Review judgment

The ridge walls now sit on the slope. The rear return, lower guard and new stair landing make the approach easier to follow. At low angles the reflected palace breaks into ripples, and the overhead view shows a varied olive basin and irregular bank. The shore still has a relatively uniform wet strip, the garden and adjacent ground remain schematic, and the short landing and outer returns are estimates. Hard masonry edges and the unresolved cap deserve review. Full-refresh GPU p95 rose from 2.804 to 7.249 ms at the original hero. No physical phone or full-world benchmark was performed.

Starting local and remote main were d011f47. Two independent commits appeared during the work. Both local and remote main were b41edb3 at the final inspection. The complete working result includes further uncommitted changes. No assistant commit, push or deployment was made. All historical previews, accepted forts, production pages, regional terrain, original textures, navigation and active registry remain unchanged. Chapter 09 is Jaigarh, replacing Taragarh in canon. Registry migration remains pending. Stop here for the owner's decision.
