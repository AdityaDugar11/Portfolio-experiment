# Phase 05.8E.1 — multi-scale PBR material study

**Owner approval pending.** 05.8D was visually rejected, and 05.8E's material foundation remains unapproved. This isolated study responds to the request for surface realism at multiple distances.

Reused the local committed 05.8E pipeline. Refined broad weathering, photographic variation, micro normal and roughness response, and terrain surface blending in the standalone viewer. Architecture, routes and topography retain the existing files. Regional integration and Phase 05.8F await an explicit owner decision.

## Preview

From the repository root:

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-8e-1/run-guarded.py preview
```

Open http://127.0.0.1:4095/ in hardware-enabled Chrome. Replace `preview` with `stop` to close the guarded scope. The 05.8E control, independent surface layers, two calibrated lighting profiles, distance presets, orbit and reset are available.

## Reports

- [Material audit](MATERIAL_AUDIT.md)
- [Multi-scale material system](MULTISCALE_MATERIAL_SYSTEM.md)
- [Texture provenance](TEXTURE_PROVENANCE.md)
- [Visual comparisons](VISUAL_COMPARISON.md)
- [Performance](PERFORMANCE.md)
- [Verification](VERIFICATION.md)

[Changed-file inventory](evidence/changed-files.txt) · [Scope verification](evidence/scope-verification.json) · [Matched hero](evidence/matched-hero.jpg) · [Motion recording](evidence/orbit.mp4).

The full-fort artistic target remains unmet. See the visual comparison for the outstanding terrain and architectural realism limitations. No commit, push, deployment or regional integration was performed.
