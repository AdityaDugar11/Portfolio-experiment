# Kumbhalgarh architectural materials

The correction clones and replaces only the six material slots used by the Kumbhalgarh architecture. The builder still receives its inherited materials and runs its original geometry, UV and seam operations. The new architectural slots are applied after those operations. The surroundings retain their separately owned base materials.

## Channels and colour

| Slot | Colour and sampling | Normal strength | Roughness bounds | AO weight |
| --- | --- | ---: | --- | ---: |
| Defensive rubble | Neutral warm-grey rubble with the existing 4.72 m horizontal period and a 5.59 m vertical period | 0.91 | 0.68–0.99 | 0.18 |
| Dressed sandstone | Golden Old Sandstone 02 at 1.66 m in both axes | 0.67 | 0.57–0.97 | 0 |
| Trim | The same sandstone scans and repeat, with a distinct lighter tint and shallower relief | 0.46 | 0.56–0.96 | 0 |
| Lime plaster | Restrained aged cream, retaining the 1.80 m period | 0.38 | 0.72–0.99 | 0 |
| Paving | Warm-grey stone with a 2.46 m period on both axes | 0.77 | 0.61–0.99 | 0.27 |
| Timber | Dark brown boards with the inherited 0.61 × 1.40 m grain period | 0.56 | 0.55–0.90 | 0 |

The horizontal rubble period stays at 4.72 m so the wrapped bastion UVs still meet on whole scan repetitions. Increasing only the vertical period makes the masonry courses less fine without rewriting UV attributes. All three channels in each family sample the same repeat. Dressed stone and trim share the same textures.

The phase replaces the earlier fixed RGB deposit with a luminance remap that preserves the scan's tonal differences. Rubble gets a more pronounced lift in its brighter bedding and a small shadow toe. Desaturation is restrained and the image still supplies the joint pattern. Sandstone, plaster and paving each use their own calibration. Mineral mottling and runoff use gently varying noise in metre-scaled coordinates. Their fine variations fade smoothly when their estimated footprint falls below the rendered resolution. The timber variation follows the grain. The shader adds surface variation in diffuse colour. Lights, AO and the BRDF handle illumination.

## Texture data and ownership

- Colour is sRGB. OpenGL normal maps and packed data use non-colour sampling. Native HTML textures use the renderer's Y flip. Regional bitmaps are flipped at decode and uploaded with the texture Y flip disabled. Data bitmaps disable colour-space conversion.
- Packed ARM uses green for roughness and red for AO where enabled. Roughness-only wood is sampled through its green channel. Blue is available in the general packed file but unused on these dielectric surfaces. AO and roughness reuse the same texture on rubble and paving.
- Regional albedos keep the existing 1,024 px cap. The added normals and ARM maps are decoded to 512 px. The native profile retains the existing 05.6C resolutions. Mipmaps and anisotropy capped at 8 apply in both profiles.
- Texture-transform clones share decoded sources and are owned by the current viewer. Texture repeats are applied to the clones, preserving the exact bindings used by the protected material branches. Texture and bitmap ownership remain within the existing teardown system.

All source images reuse the CC0 material derivatives from the previous phase. The phase adds no downloaded, repacked or paid texture assets. [Source, author and CC0 record](../code-first-phase-05-6c/ASSET_LICENSES.md) · [Verification](VERIFICATION.md)
