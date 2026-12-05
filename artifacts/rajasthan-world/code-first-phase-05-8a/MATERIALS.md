# Amber Fort materials

Amber uses the existing CC0 photographic scans through the shared Phase 05.6C loader. Tints and roughness values belong to Amber's material instances. All viewing presets share those instances. Colour textures are sRGB. Normal and packed roughness maps carry non-colour data. Red AO and green roughness share the same texture where the original pack supplies those channels.

| Surface | Appearance |
| --- | --- |
| Palace wall and cut stone | Golden lime plaster and honey sandstone with different texture frequencies, normal strengths and weathering. Plaster uses the softer relief of stucco. |
| Trim | Ivory-tinted scanned ashlar with lower normal amplitude. |
| Defensive stone | Brown-grey rubble with articulated joints, higher normal strength and packed AO. |
| Courtyard paving | Grey-brown individual flagstones and packed AO. The broad decks use the photograph directly to avoid procedural banding across long surfaces. |
| Timber | Smaller-grained brown wood used at projecting balconies. |
| Painted insets | Muted mineral-green scalar dielectric used in the simplified Ganesh Pol relief. |
| Landscape | Rock and soil scans blended against deterministic guide colours. The lake uses restrained static wind ripple shading. |

Architectural albedo, packed channels and OpenGL normals retain mipmaps and up to 8× anisotropy. Warm directional light and a cooler fill convey relief. The texture-to-metre mappings stay at the material and UV layer, independent of camera choice. See the [asset licenses](ASSET_LICENSES.md).
