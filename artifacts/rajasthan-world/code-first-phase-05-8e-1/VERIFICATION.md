# Verification

## Repository reconciliation

At the start, the local clean main was 5739e02f7518ef2fdaae6eaa5358e35fd958f612, ahead of origin/main at 3deb1a24724fb467ec8008b22f1788e12c765fed by one commit. The only remote branch listed was main. The checked-in 05.8E directory is present in the local commit tree. Subsequent direct git ls-remote returned 5739e02f7518ef2fdaae6eaa5358e35fd958f612 on remote main. No Git mutation was performed by this study. The existing latest local implementation supplied the baseline.

## Executed checks

- Guarded scoped TypeScript passed. [Log](evidence/typecheck.txt).
- Guarded Vite build passed, with expected large-chunk warning. [Log](evidence/build.txt).
- Desktop hardware Chrome with actual RTX 5060 renderer and WebGL 2 passed across 50 screenshots and interactive orbit/reset, controls and context restoration. [Log](evidence/verify-run.txt).
- Mobile-emulated touch rotation and reset passed. Physical mobile verification was unavailable.
- Context recovery restores the same hero pixels. Disposal reports zero resident geometries and textures.
- Raw and optimized hero RGB MAE is .000519 of 255; masonry .000019. Historical E.1 control versus 05.8E hero is exactly 0.0. All sixteen matched pairs passed exact camera and lighting metadata assertions.
- The 24-frame orbit capture passed orbit/reset assertions. Its silent H.264 MP4 is 1200 × 750, two seconds, and 609,084 bytes. [Log](evidence/motion-run.txt).
- Initial GLSL compilation identified a reserved word and missing roughness declaration; both were corrected. Another trial revealed stale custom texture uniforms after material switching in Three.js r174. Invalidating material variants on diagnostic changes corrected the raw/optimized and restoration mismatch. Earlier trial captures remain historical evidence under this phase.
- Protected tracked-file and git diff checks are recorded in [scope verification](evidence/scope-verification.json).

[Final metrics](evidence/verify/metrics.json) · [Image checks](evidence/image-measurements.json).

## Limitations

The material and environment shader refinements remain subject to visual approval. Actual architectural reconstruction, geometric terrain improvement, door construction and physical mobile validation are deferred. Technical verification establishes renderer and diagnostic behavior; the full-fort artistic target remains unmet.
