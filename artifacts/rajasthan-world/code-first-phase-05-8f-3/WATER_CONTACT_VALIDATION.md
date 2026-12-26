# Maota water contact

[Contact comparisons](evidence/contact.jpg) · [Reflection-only pass](evidence/final/reflected-proof.png) · [Live data](evidence/live/metrics.json) · [Geometry](evidence/geometry.json)

The preview imports [05.8F.2 lake optics](../code-first-phase-05-8f-2/lake.ts) directly. The same 1,410-point terrain shoreline, eight-point hole and 1,418 water triangles produce 83,651.722 m² and zero invalid triangle centres. The island plinth crosses +0.04 m. Its measured contour differs from the mapped ring by at most 0.01 mm after rounding. All 2,000 perimeter checks were within 0.1 mm of water. Numerical overlap is about 0.00055 m². The bridge feet intersect the surface where intended. The land-side stair seat crosses that elevation in the bank. Promenade paving starts at +3.25 m, with its walking face at +3.41 m.

The original distance field assumed a shallow shore along the vertical island wall. [Local correction](garden.ts) blends toward a deeper optical path at masonry, attenuates contact colour slightly and restricts reflection displacement in the first 1.6 m. It fades out by 6.8 m. This avoids the earlier pale rectangle. It preserves opaque output, natural bank geometry, colour constants, Fresnel weighting, slope fields, depth absorption, sun, quality tiers and cache. The wet stone shader reads the actual mesh elevation and uses the existing wall scan for uneven darkening. Underwater attenuation is illustrative.

At the tested cameras I saw continuous water to the plinth, visible broken railing and wall reflections, and dry paths. Grazing reflections still soften at the target resolution. The terrain outside the approach is the old simplified bank. The reflection is planar, with no simulated refractive view of the footing.

Live water advanced from 2.984 to 3.674 s with the reflection pass count held at one. Reduced-motion repeats at the corner and mirror camera were pixel-identical. The animated pair differed by 3.302 mean RGB levels. The [orbit](evidence/orbit.mp4) uses a continuously changing camera and explicit water time. The [frame audit](evidence/audit.json) includes the still controls.
