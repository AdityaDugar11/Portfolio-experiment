# Phase 04.2 · Junagarh Fort

The street approach models the east frontage and Karan Pol bridge. Suraj Pol is a separate West-facing gateway study of the interior apron, with its nested arches and elephant guardians. Phase 04.2 is ready for the static architecture review. [Architectural evidence, proportions, estimates and asset licenses](REFERENCE_STUDY.md)

## Live review

- [Street exterior](http://127.0.0.1:4072/)
- [Karan Pol bridge](http://127.0.0.1:4072/?view=approach)
- [Suraj Pol](http://127.0.0.1:4072/?view=gateway)
- [Sandstone and carving detail](http://127.0.0.1:4072/?view=detail)

Drag to orbit within the reference section. Use the wheel or pinch to zoom. Reload to restore the matched camera. Portrait screens crop the widest view toward the gate. The views are static until the visitor interacts.

## Comparison plates

| View | Photo and WebGL capture | Browser capture |
| --- | --- | --- |
| East frontage | [Exterior comparison](review/07-exterior-comparison.png) | [Exterior](review/01-exterior-render.png) |
| Karan Pol | [Karan comparison](review/08-karan-comparison.png) | [Karan bridge](review/02-karan-render.png) |
| Suraj Pol | [Suraj comparison](review/09-suraj-comparison.png) | [Suraj apron](review/03-suraj-render.png) |
| Carved sandstone | [Inner arch, medallions and recessed grille](review/04-sandstone-detail.png) | [Detail](review/04-sandstone-detail.png) |
| 390 × 844 | [Exterior on mobile](review/06-mobile-exterior.png) | [Suraj on mobile](review/05-mobile-suraj.png) |

## Files and commands

- [exterior.ts](exterior.ts) builds the street view, curtain, bastions, Karan Pol, bridge and visible palace ranges. [suraj.ts](suraj.ts) builds Suraj Pol, the adjoining masonry and the guardian pair.
- [masonry.ts](masonry.ts) supplies ashlar, voussoirs, decorated and pierced profiles and turned masonry. [geometry.ts](geometry.ts) adapts the archived Phase 04.1 batch and profile utilities for this package.
- [cameras.ts](cameras.ts) records the matched perspectives and inverse projection. [materials.ts](materials.ts) reuses the licensed scans and layers position-dependent weathering. [preview.ts](preview.ts), [index.html](index.html), [env.d.ts](env.d.ts), [vite.config.mts](vite.config.mts) and [tsconfig.json](tsconfig.json) provide the standalone browser entry point.
- [verify-browser.mjs](verify-browser.mjs) captures and checks the live views. [compare.py](compare.py) assembles photo and render plates. The two source JPEGs are in [references](references/) and the captures and plates are in [review](review/).

Run these commands in the Phase 04.2 folder using the repository’s existing dependencies. Set PLAYWRIGHT_MODULE or CHROME_PATH if the installed Playwright module or Chrome is elsewhere.

```sh
../../../node_modules/.bin/vite --config vite.config.mts
```

In another shell from this folder:

```sh
../../../node_modules/.bin/tsc -p tsconfig.json
node verify-browser.mjs
python compare.py
../../../node_modules/.bin/vite build --config vite.config.mts --outDir /tmp/junagarh-042/dist
```

## Validation

TypeScript and the isolated Vite production build passed. Vite reported a 570 kB minified chunk and warned about external output directory cleanup. Chrome and Playwright loaded all four desktop views, verified canvas dimensions, checked wheel zoom in both directions and pointer orbit, captured mobile views at 390 × 844 with reduced motion, and loaded the poster with WebGL disabled. Render-time requests excluded the photographic references and comparison plates. The prototype was tested with desktop Chrome and its mobile emulation. Static camera composition and remaining visible differences were checked against the three photo plates. The phase added one sibling directory beside the Phase 04.1 backup and reused its licensed stone maps as read-only inputs. The working tree contains no tracked portfolio or backup edits.

The architectural model is a visual reconstruction from photographs with provisional depths. Roof tiers, flanking walls, carving, sculpture anatomy and the gate-to-gate path remain the main review points. The next milestone awaits owner approval of this static study before HyperFrames or portfolio integration.
