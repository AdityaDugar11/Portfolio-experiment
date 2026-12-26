# Exterior flight proof

[Continuous browser recording](evidence/navigation.mp4) · [Map](evidence/verify-map.png) · [Orbit](evidence/orbit.png) · [Return](evidence/return.png) · [Interrupted](evidence/interrupted-map.png)

The route interpolates the target toward the geographic site, chooses the shorter azimuth, holds world up and interpolates radius logarithmically. A smoothstep curve decelerates at each stop. The map leg takes 1.15 s, the approach 0.76 s and the final inspection 0.62 s. A 210 ms framebuffer dissolve at a matched pose softens each tier switch. The framebuffer is transient and never serves as a fort. Leaving detail pulls back through the approach before retargeting. Map return takes about 2.06 s from detail. Controls resume at the end. Reduced motion skips travel and dissolves.

Re-interruption starts from the current camera with a new abort signal. The recording includes orbit, all four selections, map returns, garden and quick changes. The first run is archived separately as journey.mp4. Captures are silent, timestamped Chrome screencasts. System FFmpeg converts the frame timeline to 30 Hz playback. Identical frames during stalls or idle intervals can repeat. Playback rate does not measure browser FPS.

The predefined exterior poses, restricted polar angle and minimum orbit radius reduce penetration risk. There is no complete swept-volume collision test. Free orbit, manual tier buttons, narrow screens, garden exit and transitions across ridges need more validation. The camera can pause during synchronous work. The proof does not implement a scroll journey, chapter choreography, interiors, underwater effects or final controls.
