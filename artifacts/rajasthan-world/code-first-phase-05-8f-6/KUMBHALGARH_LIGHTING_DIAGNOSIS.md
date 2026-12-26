# Kumbhalgarh daylight investigation

The accepted [05.6C hero](../code-first-phase-05-6c/review/hero.jpg) uses eye (260,139.4,320), target (118,88.4,131), FOV 36.4°, ACES 1.13, a warm 3.38 sun at (247,399,559), hemisphere 1.38 and a 3072 shadow. The [05.7D comparison](../code-first-phase-05-7d/review/regional-native-colour-comparison.jpg) and [earlier lighting tests](../code-first-phase-05-7d/MATERIAL_CONSISTENCY.md) explicitly chose a different atlas key. F.5 inherits the latter direction (−660,510,−90), sun 2.70, fill 0.95, hemisphere 0.82 and ACES 0.98. This puts much of the visible front in shadow. F.5 used independent contexts. Its repeated gate sample matched, giving no positive evidence of cross-fort renderer leakage.

## Matched intervention

The F.6 adapter changes only Kumbhalgarh's sun position, color, intensity and hemisphere intensity toward the native values. It retains the atlas fill, exposure, shadow extent, PCF soft sampling, −0.0002 bias, 0.27 normal bias and 2048 desktop map. No texture edits. This is an unapproved candidate. The old native image has a different canvas crop. The following interventions use the same F.6 geometry and desktop pose.

| Capture | Mean display gray, 0–255 |
|---|---:|
| [F.5 first](evidence/baseline-3.png) and [repeat](evidence/baseline-5.png) | 70.33 each |
| [Atlas lighting replay](evidence/light-legacy.png) | 68.77 |
| [Candidate intensity with atlas direction](evidence/light-direction.png) | 81.54 |
| [Native light and exposure replay](evidence/light-native.png) | 101.84 |
| [Candidate](evidence/light-corrected.png), [cold](evidence/cold-2.png), [warm](evidence/warm-2.png) | 114.60 each |

[compare.py](compare.py) uses the rectangle x=550…598, y=466…540. Changing direction alone with candidate intensities raised the patch by 33.06 gray levels. The candidate exceeds native replay by 12.76. The native replay holds F.6 geometry and shadow configuration constant. These are sample values, not calibrated reflectance. The F.5 and F.6 layouts differ slightly.

The first reduced-motion visit and returns from Junagarh, Mehrangarh and Amber match exactly over the 390×630 crop. [Restored](evidence/restored.png) mean absolute RGB errors are 0.067, 0.058, 0.037, with maxima 40, 41, 43. See [measurements](evidence/lighting.json). No broad dark reset was reproduced. The intermittent owner observation remains unconfirmed.

05.6C marks diffuse as sRGB, keeps OpenGL normals and packed data linear and applies weathering. 05.7C reassigns repeat, color curve, roughness and AO by slot. No new environment map, baked shadow layer, normal inversion or exposure override was introduced. Original AO, vertex color, procedural mineral variation and shadow occlusion still multiply locally. The regional and approach derivatives use vertex colors and omit scans. A visible change at handoff remains possible. Shader preparation precedes attachment and shadows refresh on entry. No complete channel-by-channel ablation or first-frame GPU readback was performed. Review the candidate against native masonry before adopting it.
