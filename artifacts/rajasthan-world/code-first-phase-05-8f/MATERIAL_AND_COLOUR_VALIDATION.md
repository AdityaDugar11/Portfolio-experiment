# Material and colour validation

The existing photographic PBR pipeline and physical scale-aware projection are retained. New geometry explicitly assigns golden ochre plaster to gateway and service wall cores, cream to selected carved surrounds and cornices, sandstone to structural trims and foundation masonry, paving to retained roofs/courts, and separately assigned wood and aged iron. Iron has a scalar metallic 0.65 and roughness 0.78. The neutral and cinematic lighting profiles use the same settings inherited from 05.8E. The lighter 05.8E terrain restores surrounding context. No global saturation or shadow trick is used.

The nearly identical earlier layer panels were investigated by adding a true same-palette base control. All three added contribution flags are off in this mode, with the photographic PBR maps, colour, UV, exposure, lighting and terrain held constant. In each diagnostic only the selected added contribution is active. The verified shader cache invalidation from 05.8E.1 prevents stale uniform state. The comparison uses actual geometry.

## Numerical contribution

RGB mean absolute difference against the same-palette base, range 0–255, at identical resolution and cameras:

| Camera | Macro | Medium | Micro | Combined |
| --- | ---: | ---: | ---: | ---: |
| Hero | .3741 | .2271 | .0075 | .5008 |
| Suraj façade | 2.6371 | 1.0589 | .3515 | 2.8560 |
| Masonry | 2.2062 | .8771 | .4561 | 2.3923 |

[Hero layer evidence](evidence/layers-hero.jpg) · [Suraj layer evidence](evidence/layers-suraj-facade.jpg) · [Masonry layer evidence](evidence/layers-masonry.jpg) · [Measurements](evidence/image-measurements.json).

Micro detail is almost entirely filtered at aerial distance, as expected for centimetre-scale grain. Macro and medium effects are also modest at that distance. The strongest visual improvements come from actual recessed cuts, brackets, the doors and different materials, while many surfaces still appear overly uniform. Preserving physically plausible contribution is more important than forcing conspicuous diagnostic differences.

[Hero neutral/cinematic](evidence/lighting-hero.jpg) · [Façade neutral/cinematic](evidence/lighting-suraj-facade.jpg) · [Masonry neutral/cinematic](evidence/lighting-masonry.jpg).
