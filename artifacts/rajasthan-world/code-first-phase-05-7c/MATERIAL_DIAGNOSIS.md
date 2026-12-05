# Kumbhalgarh material diagnosis

The owner found the 05.7B regional architecture more legible and rejected its colour and texture treatment. The starting checkpoint was `f643b816c486069870012956ad7ba487bc100c33`. Phase 05.7C uses the 208× provisional overview and existing native inspection profile.

## Source differences

05.7B's regional loader samples seven 1K photographic albedos, and the architectural Standard materials use a shared roughness of 0.96. The earlier native 05.6C response has material-specific albedo, normal and packed responses, and AO on rubble and paving. The 05.7B regional shader also blends as much as 30 percent of the rubble albedo toward a constant mineral colour. Dressed stone, paving and plaster receive smaller versions of the same blend. The constant weakens the differences between the source scan's stones and mortar. Its removal also takes away some of the visible brightness of the dark wall scan.

## Controlled hardware renders

All regional diagnostic frames use the same 05.7B channel, camera, scale, geometry, output size, exposure, lighting and tone mapping. The comparison runner changes only the test session's material assignment.

| Control | Material change | Observation |
| --- | --- | --- |
| A | Original 05.7B colour and deposit | Dark, nearly flat bastion faces. Similar brown values through walls, trim and paving. |
| B | Constant deposit disabled | More scan variation, with darker stone in shadow. The deposit was doing some lifting as well as flattening. |
| C | Original albedo with mapped normals and roughness | Relief and grazing highlights return, with modest changes at the regional camera. The core still reads dark. |
| D | Accepted 05.6C PBR parameters and weathering mapped into metres on the regional geometry | More useful stone separation than C. The standalone colour response still needs calibration under the wider lighting. |
| E | Calibrated architectural PBR in 05.7C | Warm-grey rubble, warmer dressed ashlar, ivory trim and plaster, with paving and timber retain separate responses. |

The supplementary normal-only, roughness-only and AO controls show different contributions. Normal relief is most visible on faces with readable lighting, roughness changes the distribution of highlights, and modest packed AO adds local depth. In this view the source 2K colour map makes a much smaller difference than the deposits or the weathered colour response. The source weathering control restores meaningful mineral variation and lighter bedding. The correction keeps the approved global lighting, camera, tone mapping and exposure, which continue to set the brightness in deep regional shadow.

The actual bitmap/readback control samples the 1K regional rubble image and the 2K HTML-loaded source at a common 32 × 32 resolution. With the image rows reversed once, the pixel samples agree more closely. The software flags apply that same orientation once on the GPU. Source bitmap colour space, repeat and normal conventions therefore remain important checks even though they were not the origin of the brown cast.

[Main A–E comparison](review/material-diagnostic-comparison.jpg) · [Independent channel controls](review/material-channel-controls.jpg) · [Matched rubble close-up](review/rubble-masonry-comparison.jpg)

## Measured image differences

A fixed gate-and-bastion rectangle at the regional contact camera yielded a mean 8-bit RGB change of 6.68 when the deposit was disabled. Normal alone changed the albedo-only image by 0.91 levels and roughness alone by 1.17. Adding AO to normal plus roughness changed it by 0.65, and substituting the higher-resolution albedo within that comparison changed it by 0.74. Adding the 05.6C weathering to its otherwise matched PBR setup changed it by 6.10. These are absolute image-space differences in one patch, with the same regional shadow and tone mapping throughout.

In the same left-bastion patch from the owner’s approach preset, mean displayed RGB moved from approximately (93, 70, 43) to (120, 95, 66). The grayscale standard deviation rose from 8.8 to 13.0 levels, consistent with the more distinct courses and joints visible in the matched render. These are display measurements rather than physical colour readings.
