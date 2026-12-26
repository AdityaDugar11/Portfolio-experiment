# Shoreline contact and limits

[Mapped outlines](../code-first-phase-05-8d/assets/osm-outlines.json) · [implementation](lake.ts) · [top-down comparison](evidence/water.jpg) · [Kesar Kyari](evidence/final/kesar-proof.png)

The 43 mapped lake points remain the alignment reference. Rounded offsets and low-amplitude irregularity break the long straight facets. Displacement is attenuated near the island. The local terrain copy transitions over a narrow bank strip and slopes below water inside the polygon. Vertex colour darkens on the wet margin. This work changes no regional DEM or historical source. The water plane remains at local height 0.04 m.

The cut follows each indexed ground triangle. Shared crossing keys stitch a closed ring, and the same edge interpolation determines the level crossing on both triangles. The renderer triangulates that loop around the eight original garden platform vertices. The measured result has one 1,410-point outer loop, 1,418 vertices and 1,418 triangles. Maximum departure from the source boundary is 3.194 m rounded up. The triangulated surface covers 83,651.72173 m² against 83,651.72185 m² from the model polygons. This describes the generated preview only. No triangle centroid falls inside the island. [Runtime results](evidence/final/metrics.json) · [shore close-up](evidence/final/margin-proof.png).

The 512 × 1024 mask rasterizes the new outline and masonry hole with a 48 m transition. Offshore distance drives a shallow-to-deep optical approximation, roughly 0.16 to 5 m. No measured water depth, historical lake level or bathymetric survey is claimed. Remaining limits include the 2.5 m local ground grid, interpolated wet band, simplified garden bridge, sparse bank vegetation and the finite terrain beyond the south arm.
