# The masonry and Maota

[Sections](evidence/sections.svg) · [Contact views](evidence/contact.jpg) · [Underwater and section views](evidence/foundation.jpg) · [Moving inspection](evidence/waterline.mp4) · [Geometry results](evidence/geometry.json)

At the model datum +0.04 m only the plinth, bridge span and shore seat cross the water plane. Lowest promenade geometry is +3.25 m. The source ring and exported cut differ by at most 0.0000101 m. The rendered water triangles overlap the plinth by 0.0005454 m² in aggregate within numeric tolerance. The entire rim passed 2,000 boundary probes. There are 1,418 lake triangles and zero invalid centroids. The two pose comparisons include exact triangle arrays for the seven retained supports and cores.

| Bearing surface | Base, m | Probes | Minimum penetration, m | Unsupported |
|---|---:|---:|---:|---:|
| 05.8F.2 platform | −2.30 | 103,442 | −1.86 | 103,442 |
| Retained spread | −4.86 | 106,745 | 0.70 | 0 |
| Span feet | −4.76 | 520 | 1.5747 | 0 |
| Shore seat | −1.10 | 510 | 1.3926 | 0 |

The earlier 1.86 m clear gap was corrected in 05.8F.3. All 107,775 new bearing probes and 18 vertical junction chains passed, including the stair tops, entry, return and bridge. This checks a modeled bed and estimated substructure. It is neither a survey nor a structural certification.

The [inherited lake](../code-first-phase-05-8f-2/lake.ts) and [quay depth adjustment](../code-first-phase-05-8f-3/garden.ts) run unchanged on both sides. Fresnel, ripple slopes, absorption, bank distance and adaptive cached reflections retain the existing calibration. The new material reads the actual shader plane height. Its lower edge varies with site-space noise, then mineral crust gives way to warm render. Submerged faces attenuate below the datum. The underwater cut hides water for inspection. The reflection view uses the live shader.

I saw no open seam, rectangular fringe, paving penetration or unsupported edge in the sampled views and moving pass. Fine reflected balusters still soften and shimmer at low angles. The [live run](evidence/live/metrics.json) checked changing water time with cached reflections and a frozen clock under reduced motion. Repeated reduced-motion corner and mirror frames are pixel-identical.
