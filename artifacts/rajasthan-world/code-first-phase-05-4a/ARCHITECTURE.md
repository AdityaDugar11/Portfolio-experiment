# Phase 05.4A architecture

## Coordinates and site

The preview runs at one Three.js unit per metre and reads Chapter 02's latitude and longitude from the frozen foundation anchors. East is +X and north is −Z. The point anchors a local frame. It is not a gate or the vertical datum. The local heights are synthesized around a dry ridge rising toward the north. See [the measurement assumptions](REFERENCES.md#scale-and-uncertainty).

The summit and lower western enclosure are independent irregular contours. The rocky surface uses continuous ridge heights, multiscale fracture fields, variable shelving, and grade corrections along the two approach paths and the upper court. The west and east lower works have their own levels. Outside the site, sparse scrub and neutral ground provide an inspection backdrop.

## Exterior geometry

- The upper contour carries a continuous battered wall with mitered returns, coping, crenellation, and a restrained waist course. Round and polygonal bastions overlap the wall and extend below the sampled surface. The lower western enclosure and the unfinished eastern outwork step down from the summit.
- The north palace cluster is split into connected ranges with varied roof heights. The central open court, smaller roof courts and broad southern gun terrace keep the footprint legible from above. Projecting jharokha assemblies use brackets, sills, layered arches and open relief. The south point terminates with a simplified Chamunda precinct.
- The northeast path climbs from the arrival court round the ridge, reverses direction near the western shoulder and rises through higher thresholds. The lower west branch joins the main ascent. Portals are open geometry with an arch soffit and spandrels. Approach decks are supported by revetments and shaped ground.

## Rendering and resource ownership

The preview uses the existing Three.js and the original user-scope resource guard. Static parts are batched by material within the defenses, approach and palace assemblies. Shrub lobes use one instanced mesh. Lights and baked-on-first-frame directional shadows remain stable across inspection poses. Camera input and resize invalidate the renderer on demand. Pixel ratio is capped at 1.75 desktop and 1.5 mobile, with a 1920 × 1440 maximum drawing buffer. WebGL loss and page exit dispose of owned geometries, textures, instances, materials, shadow resources and controls.

The defense and palace materials share existing CC0 textures through calibrated sRGB albedo and linear normal/roughness maps. Runtime albedo references use the measured linear means of 0.219 and 0.158. World heights anchor the stain and bed alignment. Native-metre façade and wall UVs preserve scale between large masonry spans and close views. The known Three.js chunks are expanded before replacing the sample and normal expressions. Use of derivative-based attenuation reduces small-joint shimmer when individual courses approach the pixel scale. The browser verifier checks the submitted GLSL and the screenshots show the actual surface response.

## File map

| File | Responsibility |
| --- | --- |
| `site.ts` | Anchor, contours, ascending routes and authored terrain height field |
| `architecture.ts` | Defensive walls and bastions, approach and gate assembly, palace ranges |
| `geometry.ts` | Batched surface geometry, arch profiles, ground mesh and instanced scrub |
| `materials.ts` | Resource-owned texture loading and scale-aware surfaces |
| `preview.ts`, `index.html` | Local review scene, fixed inspection viewpoints, user-controlled orbit and fallback |
| `run-guarded.py`, `verify.mjs`, `vite.config.mts`, `tsconfig.json` | Isolated tooling, evidence capture and browser coverage |
