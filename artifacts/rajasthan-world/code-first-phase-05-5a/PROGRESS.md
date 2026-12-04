# Phase 05.5A Mehrangarh regional integration

Ready for owner visual review. The owner accepted the 05.4D standalone exterior as the workable source for this regional test. Review of the 05.5A regional appearance and display scale is pending.

The starting working tree was clean on local `main`. Local HEAD, the local `origin/main` tracking ref and independently queried remote `main` all pointed to `d0636db81d675d4ca32ebcb5f4c7bf5edf26e51a`, which contains the committed 05.4D exterior.

Run from the repository root.

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-5a/run-guarded.py preview
```

[Regional overview](http://127.0.0.1:4082/) · [Both forts and scale selection](http://127.0.0.1:4082/?view=both) · [Elevated frontage](http://127.0.0.1:4082/?view=frontal) · [Ground inspection](http://127.0.0.1:4082/?view=approach)

## Owner review

- [Regional contact sheet](review/regional-contact-sheet.jpg) includes the original regional baseline, the integrated overview, the hill, approaches, north-up placement and mobile emulation.
- [Matched scale comparison](review/scale-comparison.jpg) uses identical camera, lighting and viewport for 135×, 170× and 205×.
- [Standalone and integrated comparison](review/architectural-comparison.jpg) uses the same 05.4D frontal pose in native coordinates. The regional setting, hill transition and shaders account for environmental differences.
- [Close sandstone sample](review/masonry.jpg) shows the visible block variation retained in the integrated mesh. [Jai Pol](review/jai.jpg) remains separate from the [interpreted east frontage](review/approach.jpg).

## Provisional regional scale

| Candidate | Display footprint in atlas units | Observed trade-off |
| --- | --- | --- |
| 135× | 66 × 50 | The ridge occupies less regional space. The frontage and palace layers read smaller beside Junagarh in the matched view. |
| 170× | 83 × 63 | The ridge-to-wall silhouette is readable while Junagarh retains comparable visual prominence. Both compounds leave ample intervening terrain. |
| 205× | 100 × 76 | The cliff and projecting walls read more clearly. The mountain casts a heavier shadow and takes a larger share of the terrain between the two camera subjects. |

170× is the provisional recommendation. The scale enlarges the display only. Both anchors, the native geometry and the existing Junagarh scale carry through. [Terrain, scale and rendering architecture](ARCHITECTURE.md)

## Scope and remaining limitations

The integrated hill preserves its steep rock and connects to the atlas roof with graded shoulders. Rock and soil tones remain distinct near the cliff foot. The two short approach tie-ins are scenic grades based on the raster. They are especially visible from above. The unchanged atlas lighting produces deeper shadows over the hill in the wide map than in the frontal inspection. The whole state's span makes fine architectural features subpixel in that view. The regional close cameras and standalone match provide the detailed inspection.

This milestone adds `index.html`, `preview.ts`, `ground.ts`, `mehrangarh.ts`, the local Vite and TypeScript configs, the guarded runner, the hardware verifier, the contact-sheet script, these records and render evidence in `review/`. It also updates `docs/PAGE_02_WORLD_SPEC.md` and the continuity current state, decision log, handover and roadmap. The production pages, frozen terrain and anchors, Junagarh R2 exterior and existing integration, 05.4A–D source and captures, and original materials remain protected. [Technical verification](VERIFICATION.md) · [References](REFERENCES.md)
