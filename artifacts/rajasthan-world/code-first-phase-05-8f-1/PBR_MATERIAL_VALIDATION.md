# PBR material validation

[Surface and light comparison](evidence/light.jpg) · [measured shader layers](evidence/audit.json) · [hardware captures and channel metadata](evidence/final/metrics.json).

Native assignments identify families. Sculta GLB alone does not supply the finished photographic response. Three.js restores existing maps by material name after import. Albedo decodes from sRGB, normal and ARM use data space. Red stores AO and green supplies roughness where available. Timber uses its roughness derivative without fictitious AO. Hardware uses scalar roughness 0.78 and metalness 0.65 as an oxidised mixed surface. No displacement changes door tolerances. The original terrain retains its light ground response.

| Family | Physical repeat in m | Nominal colour texels/m |
|---|---:|---:|
| Exposed retaining stone | 3.00 | 683 |
| Dressed surround | 2.00 | 1,024 |
| Ochre / pale lime | 2.50 / 2.10 | 410 / 488 |
| Roof / paving | 2.90 / 2.60 | 353 / 394 |
| Timber across / along | 0.76 / 1.80 | 1,347 / 569 |
| Fresco / muted inlay | 1.70 / 1.90 | 602 / 539 |

The independent browser check converts the signed UV determinant back into square metres and compares it to dominant-plane area for each sampled triangle. It covers 296,256 faces across ten mapped families, excluding near-degenerate projected areas below 0.0002 m² in doubled-area units. Zero reversed charts. Worst relative error 0.962%. Repeated geometry uses the first transform within equal-scale batches. UV coordinates were finite. Normal components use positive tangent-space scales and OpenGL-style source maps. The sign check verifies chart handedness. It cannot certify the physical depth of every pore. Sixfold anisotropy, trilinear mip filtering, repeat wrapping and colour-space checks are in [review.py](review.py).

The first material test showed harsh dark patches. The revised shader attenuates them, breaks up the runoff mask and reduces indirect-light suppression. A static height atlas samples roof shelter. The macro layer uses relative base height, component exposure and long vertical drainage. Existing stone courses, scanned wall variation and partial plaster loss supply middle scales. Finer filtered normals and roughness variation supply pores. The Ganesh lime finish adds an original muted eight-lobe stencil on the court-facing portion. No photographed decoration was copied.

Mean absolute RGB differences in 8-bit levels relative to the same colour calibration with layers off are 0.694 / 0.207 / 0.007 for macro / medium / micro at the matched hero. At pedestrian distance they are 4.952 / 0.761 / 0.652. These measure visibility, not historical fidelity. [Pedestrian](evidence/final/detail-proof.png) · [painted gateway](evidence/final/painting-proof.png) · [roof](evidence/final/chhatri-proof.png). Real repair boundaries, cracks, specific drains and wear patterns are not surveyed. Some surfaces still look evenly finished.
