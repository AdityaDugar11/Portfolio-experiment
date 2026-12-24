# Lighting calibration

The committed A control uses ACES Filmic, exposure 1.03, sun intensity 3.16, hemisphere 1.84 and pale exponential fog at density 0.00122. The baseline neutral preset changes the sun direction, key tint, sun intensity to 2.42 and fill to 1.82. All experimental captures keep the same geometry, viewport, camera and lens within a view. [Recorded baseline](evidence/baseline/metrics.json).

| Profile | Change from A | Observed result |
| --- | --- | --- |
| B | Disable only the custom diffuse multiplier | The paving and roof darken. Selected sandstone and plaster gains also lift their base colour in A. |
| C | Fog off only | Stronger distant architectural colour and relief. The close-up barely changes. |
| Dh | Hemisphere 1.02 only | Darker recesses and more definition under the balconies. |
| Ds | Sun 2.10 only | Reduces highlights and light/shade contrast. |
| D | Hemisphere 1.02 and sun 2.10 | Overall scene becomes too subdued. |
| E | Exposure 0.76 only | Darkens the scene without materially resolving the façade's geometry. |
| N | Neutral tone curve only | Produces a darker, warmer contrast balance for these particular input lights; ACES remains the selected profile. |
| F | No fog, no baseline gain, 1.10 fill, 2.70 key and exposure 0.91 | This first combined trial over-darkens the exterior. |
| H | Local shadow coverage only | Crisp, correctly placed read of protrusions and recesses, as opposed to lost/stepped contact detail. |

[All full-resolution A–F frames](evidence/isolation/) · [Hero isolation sheet](evidence/lighting-hero.jpg) · [Masonry isolation sheet](evidence/lighting-masonry.jpg) · [Entrance isolation sheet](evidence/lighting-suraj.jpg) · [Refinement frames](evidence/refine/).

The selected cinematic profile restores the original key intensity and exposure, picks an intermediate tested fill of 1.38, and uses a milder haze density of 0.00045. The neutral profile uses the committed neutral key direction, key tint and 2.42 intensity with the same 1.38 fill and haze. The no-fog and intermediate-fill versions were evaluated before selection. At a camera distance of about 305 m, the exponential veil's approximate mixing factor falls from about 13% to about 2%. The geometry's actual view-space depth varies.

Adaptive directional shadows keep the same sun vector. Near inspection centers the 2048² shadow map on the selected target and scales the orthographic extent and normal bias with inspection distance. At full exterior distance the original 484 m span remains. At the masonry inspection the resulting span is about 48 m, bringing much more of the existing fine detail into the shadow map. This is a light quality change confined to the standalone study. [H-only masonry](evidence/refine/masonry-H-baseline.png) · [Final masonry](evidence/verify/masonry-calibrated.png).

The final surface profile uses its own measured-material gains rather than the baseline's general multiplier and sinusoidal altitude modulation. The neutral colour specimens use 4%, 18%, 50%, and 80% linear reflectances from dark to light. The final material fixture faces east so both daylight directions illuminate the surfaces while allowing identical camera and orientation across neutral and cinematic modes.
