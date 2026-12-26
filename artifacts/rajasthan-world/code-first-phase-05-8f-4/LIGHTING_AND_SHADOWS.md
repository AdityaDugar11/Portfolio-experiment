# Daylight, contact and display

[Lighting pairs](evidence/lighting.jpg) · [Sun mask and AO](evidence/channels.jpg) · [Orbit](evidence/orbit.mp4)

The inherited K profile uses a warm #ffe0b0 directional key at 3.16, sky/ground hemisphere at 1.38, exposure 1.03, ACES filmic and sRGB output. Kn uses the existing neutral sun at 2.42. The daylight direction, exposure, sky and tone curve match within each pair. There is no second grade, global bloom, added emitter, blur or vignette. The lighter plaster and quieter saturation move contrast into the actual materials. The surrounding ridge and sky are still visibly simplified.

[Shadow fitting](preview.ts) translates the sun and its target by the same vector. The garden overview uses a fixed 158 m square around the garden instead of the inherited 484 × 474 m palace frustum. The 2048 map therefore samples roughly 77 mm per texel in the overview and at best 9 mm in close views. Phone emulation keeps 1024. Close bounds step in 4 m half-width increments with a 9 m minimum. Normal bias is at most 61 mm here versus 260 mm for the distant palace. Depth bias is −0.000024. Filtering remains PCFSoft. Wide orbit keeps one shadow projection. Transitions between ranges can still pop and narrow rail shadows lose definition at distance.

[Local relief](garden.ts) renders garden stone height once, then samples twelve directions out to 466 mm for indirect diffuse attenuation. This helps the stair foot, parapet seats and curbs in shade. Overhangs can over-occlude because only the top surface is stored. The 1536 × 2304 single-channel target halves each dimension for mobile. Its depth buffer also costs memory. It is regenerated after context restoration and released at teardown. The existing palace shelter pass remains separate.
