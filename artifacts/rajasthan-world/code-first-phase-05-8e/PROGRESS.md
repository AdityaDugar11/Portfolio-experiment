# Phase 05.8E — material and lighting study

**Status: delivered for owner review; visual approval pending.** Phase 05.8D was visually rejected by the owner.

Reproduced the committed viewer, isolated haze, material gain, light intensities, exposure, tone mapping and shadow resolution, then calibrated eight reusable surfaces in a lit fixture and the same architecture. Added independent material channels, full detail and a water diagnostic to a standalone preview using the existing model and terrain.

The close-range material response is clearer and warmer. The full exterior remains schematic compared with the artistic reference; the entrance and environment plans document unresolved geometry and scale cues. This study does not establish an acceptable final Amber reconstruction.

## Review

- [Visual diagnosis](VISUAL_FAILURE_DIAGNOSIS.md)
- [Lighting](LIGHTING_CALIBRATION.md)
- [Materials](MATERIAL_DIAGNOSTICS.md)
- [LOD](LOD_DIAGNOSTICS.md)
- [Entrance plan](ENTRANCE_RECONSTRUCTION_PLAN.md)
- [Environment plan](ENVIRONMENT_REFINEMENT_PLAN.md)
- [Verification](VERIFICATION.md)
- [Contact sheet](evidence/contact-sheet.jpg)

Run from the repository root:

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-8e/run-guarded.py preview
```

Open http://127.0.0.1:4094/ in hardware-enabled Chrome. Stop with the same command replacing `preview` with `stop`. The preview starts with the proposed calibrated setting; baseline and diagnostic settings remain selectable. The owner must approve the foundation before architecture work resumes.
