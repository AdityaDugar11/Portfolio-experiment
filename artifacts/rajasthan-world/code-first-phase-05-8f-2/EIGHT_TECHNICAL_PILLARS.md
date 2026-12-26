# Eight technical pillars

| Pillar | Status | Decision and evidence |
|---|---|---|
| Procedural modeling | Implemented | Native vertical sheets, shoulders, turn drums, landing and selective apron cut. [Native source](assets/proof.sculta) · [contact probes](evidence/contact.json) |
| PBR Materials | Implemented and retained | Developed side UVs with a shared elevation datum and restored colour, normal, roughness and AO channels. [Validation](MATERIAL_CONTINUITY.md) |
| Instancing | Retained | 101 instanced groups in 282 batches. Doors remain separate. [Raw comparison](PERFORMANCE.md) |
| Shadow Mapping | Retained | Calibrated directional PCF soft shadows and shelter atlas, 2048 desktop and 1024 narrow-screen. The [stationary junction](evidence/live/joint.png) remained unchanged on repeat. |
| Water Shader | Implemented | [Maota optics](WATER_SHADER.md), [terrain intersection](SHORELINE_VALIDATION.md), one cached reflection and [motion](evidence/water-motion.mp4). |
| Emissive Lightning | Intentionally inactive | No daylight surface serves as a luminous source. No added emissive effect. |
| Particle Systems | Deferred and disabled | Zero particles or emitters. Any future dust would need owner scope, deterministic scheduling, depth interaction, an adaptive limit and a reduced-motion off switch. |
| Bloom & color grading | Grading retained, bloom disabled | Same calibrated ACES exposure and neutral diagnostic option as the control. No bloom, tint overlay or global darkening. [Neutral water](evidence/final/low-neutral-proof.png) |
