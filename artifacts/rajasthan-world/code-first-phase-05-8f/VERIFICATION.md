# Verification

## Repository reconciliation

At the start, local clean main was eb7ffd5 (committed E.1 files), one commit ahead of origin/main at 5739e02f7518ef2fdaae6eaa5358e35fd958f612. Only remote main was listed and subsequent direct inspection returned the same remote head. The correct local committed material study was used; no Git mutations, pushes or deployments occurred. Sculta was clean at 5029d2597ae1c1408bc4baa1cb691758af8f5464; the active MCP returned an empty scene and accepted strict geometry, inspection, section and export commands. After work, it was rolled back to zero parts.

## Executed checks

- Native strict open and closed GLB exports passed. [Guarded model log](evidence/model-run.txt), [Open native](evidence/model-native.txt), [Closed native](evidence/closed-native.txt).
- Scoped TypeScript and guarded Vite build passed (large-chunk warning retained). [Typecheck](evidence/typecheck.txt), [Build](evidence/build.txt).
- Connected proof captures passed before the wider work. [Proof log](evidence/proof-run.txt).
- Final matched capture run passed with 81 full-resolution images and actual Chrome WebGL 2 on laptop RTX 5060. [Final log](evidence/final-run.txt).
- Separate hardware verification passed with 50 images, desktop controls and orbit/reset, raw optimized scene comparison, mobile-emulated touch/reset, context restoration and disposal. [Verification log](evidence/verify-run.txt). Disposal reports zero remaining geometries and textures. Physical mobile hardware was unavailable.
- Original hero reference and current baseline capture compare exactly (RGB MAE 0.0). The restored context also compares exactly against the reconstructed combined hero. All matched comparison cameras and settings pass metadata assertions. The 05.8E.1 terrain difference is deliberately identified.
- Final open and closed hinge poses are independent native exports. All 32 open boards pass >5 mm core clearance, actual closed doors intercept off-center passage rays, and open doors do not. The marked reconstructed gate admits three lateral probes and route sampling retains all original paving hits.
- The 24-frame camera-motion capture passed orbit/reset. [Motion log](evidence/motion-run.txt), [silent recording](evidence/orbit.mp4).
- [Protected-file verification](evidence/scope-verification.json) and Git diff validation cover this study and the five continuity updates. The exact [changed-file inventory](evidence/changed-files.txt) is provided.

## Actual visual outcome and limitations

The viewer is technically verified and the architectural changes are physically modeled, but the artistic reference is not matched. The full terrain remains smooth, the major ranges retain estimated massing and unfinished detail, and the modeled lower gate's historical identity is unconfirmed. Native lint still reports assembly intersections, including expected seated construction joints and unresolved decorative review items. No comprehensive structural or archaeological certification is claimed. The owner must review this candidate before any subsequent work.
