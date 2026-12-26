# Eight technical pillars

| Pillar | Status in 05.8F.3 |
|---|---|
| Procedural modeling | Implemented. Native Sculta platform, wall seats, span, stairs, gallery, pierced rails, patterns and raised borders. |
| PBR Materials | Implemented and retained. Shared photographic channels, meter-scale projection, weathered lime and stone, calibrated soil and wet toe. |
| Instancing | Retained. The architectural pass packs 120 instance batches within 301 batches. Bed clusters and tree layers are separate runtime instances. |
| Shadow Mapping | Retained. Directional PCF soft shadows, 2048 desktop or 1024 narrow. Close fitting follows the existing lighting profiles. The palace shelter atlas retains its original footprint. |
| Water Shader | Implemented. The previous optics, animated field and cache are reused with a local correction at vertical quay edges. |
| Emissive Lightning | Intentionally inactive. No luminous garden materials or new lights. |
| Particle Systems | Deferred and disabled. No emitters. |
| Bloom & color grading | Grading retained, bloom disabled. Existing ACES exposure and neutral diagnostic profile. |

[Previous status](../code-first-phase-05-8f-2/EIGHT_TECHNICAL_PILLARS.md) · [Viewer](preview.ts) · [Measurements](evidence/final/metrics.json)
