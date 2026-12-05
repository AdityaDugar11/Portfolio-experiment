# Kumbhalgarh material consistency

The baseline changes both architecture and illumination between regional and close inspection. The controlled render test holds the native-relative camera, projected core size, output resolution and sampling coordinates constant.

| Frame | Geometry | Lighting |
| --- | --- | --- |
| A | Regional 208× | Atlas baseline |
| B | Regional 208× | 05.7C native inspection |
| C | Native inspection | Atlas baseline |
| D | Native inspection | 05.7C native inspection |
| E | Corrected native | Atlas baseline with local shadow coverage |
| F | Corrected regional | Atlas baseline |

Switching the light on the same regional model reproduced the broad warm and bright shift. The old close sun illuminated surfaces that the atlas sun places in shadow. Its warmer key, stronger ambient contribution and higher exposure amplified that shift. The native geometry rendered under the atlas light brings the same surfaces closer, with remaining differences at small silhouettes and contact shadows. The matched atlas experiment also swaps the light direction, sun colour and strength, hemisphere colour and strength, fill, and exposure separately. Swapping direction produces the largest shifts on the light-facing stone samples. Ambient strength raises the shaded samples. The sun and exposure changes are smaller alone. These effects are scene-dependent and do not add linearly.

The corrected native profile uses the atlas key direction, warm-neutral key (`#fff1da`), sun 2.70, hemisphere 0.82, fill 0.95 and ACES exposure 0.98. It retains the 2048² near-field shadow map and narrower shadow frustum. The regional baseline keeps its 1024² map and broad coverage. Native and atlas representations retain their existing photographic channels, packed surface data and shared architectural material parameters.

[Matched lighting experiment](review/colour-profile-diagnostics.jpg) and [display-referred RGB and luminance samples](review/measurements.json) record the repeated measurements. Texture frequency, mesh detail, foliage occlusion and shadow coverage can differ between the two representations.
