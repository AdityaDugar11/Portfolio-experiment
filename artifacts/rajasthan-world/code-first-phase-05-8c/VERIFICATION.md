# Phase 05.8C verification

## Official smoke test

The exact five-hole flange from the checked-out agent setup guide ran with `sculta eval --strict` in `/tmp/sculta-setup-check.6B4Q7y`. Exit 0, 328 vertices, 672 faces, `WT=ok NM=0 B=0 g=5`, six section loops, six planes and five cylindrical bores. The three non-empty files were 24,804-byte GLB, 31,890-byte PNG and 69,873-byte SVG. Native `sculta inspect` reopened the GLB and returned the same mesh invariants. The isolated temporary directory is retained for inspection. [Native stdout](evidence/smoke/eval.txt) · [Re-import](evidence/smoke/inspect.txt) · [Render](evidence/smoke/flange.png) · [Blueprint](evidence/smoke/flange.svg) · [Active session MCP](MCP_VERIFICATION.md).

## Gateway structure

- Grounded masonry, landing and first tread pass strict assertions. The raised threshold is 0.20 m with a 0.10 m intermediate step. The landing and tread share deliberate embedded contact, and the landing seats at the jambs.
- The structural wall is 5.40 m deep through the gate, 2.35 m at the wings. Sampled minimum/first-percentile/median thickness is 0.359/0.511/3.855 m across the core, including recesses. A 3.30 × 4.05 m clear envelope passes through the passage. Section at 2.00 m has two separated piers, and at 7.40 m it has one continuous wall loop.
- Strict evaluation created 18 named solids and 114 placed copies. The model contains no approximate Boolean operations. Export metadata and native inspection report watertight geometry, zero non-manifold edges, zero boundary edges and positive winding. The wing and main wall share a single fused core. The assembled contact graph connects all 132 mesh nodes.
- The contact report records 214 intersections and seven flush contacts. Separate trim, brackets, roof members, plinths and threshold pieces intentionally embed into their hosts. Tight overlap remains at belt course ends where they enter the arch trim. The gallery plinth triggers a 46.7:1 aspect-ratio warning. The full lint result is flagged and the connected contact graph is bookkeeping. Visual review of the native section and close-ups supports junction continuity at the tested corner while revealing simplified facing and an exposed, schematic cut end. [Geometry transcript](evidence/geometry.txt) · [Contact report](evidence/contact-lint.json) · [Section](evidence/section.png) · [Junction](evidence/junction.png).

## Measurements

CLI timing is for a new local process. Gateway evaluation and evaluation plus export are separate runs; their difference is too noisy to infer pure export time. Separate MCP-only gateway export took 28 ms wall including the tool round trip and returned a byte-identical GLB. The strict smoke CLI took 5.27 ms in-engine and used 9,952 KiB peak RSS. The gateway run reported 477.21 ms and 15,624 KiB peak RSS. Evaluation plus GLB export took 0.39 s wall and 22,736 KiB peak RSS. The startup command `sculta --version` took 0.50–0.85 ms over seven samples. Build time and peak build memory were not measured because both release binaries already existed. The isolated old gateway uses the original construction function and a separate Node GLB exporter. Browser comparisons share the same view and renderer. [CLI timing](evidence/eval-time.txt) · [Export timing](evidence/export-time.txt) · [MCP samples](MCP_VERIFICATION.md).

| Chrome WebGL 2 view | Draw calls | Texture count including shadow | First submitted draw from preview init | One warmed GPU sample |
| --- | ---: | ---: | ---: | ---: |
| Elevated clay | 133 | 1 | 592.3 ms | 1.697 ms |
| Elevated photographic | 133 | 10 | 579.0 ms | 1.846 ms |
| Matched current gate and returns | 133 | 1 | 113.3 ms | 1.913 ms |
| Matched original Phase 05.8B gate | 7 | 1 | 49.1 ms | 0.530 ms |
| Mobile viewport, photographic | 133 | 10 | 624.9 ms | 2.115 ms |

One RTX 5060 desktop session provided these samples. First draw is main-thread render submission, with a separate post-draw animation-frame stamp. Timing varies across views and runs and does not represent sustained FPS or mobile hardware. The photo run loaded 3,939,238 encoded bytes including the GLB. The unbatched Sculta scene submitted more draw calls and triangles than the earlier six-material-batch gate (28,996 versus 8,696 model triangles). Scope and detail differ, and the current result demonstrates an architectural authoring option without demonstrating a runtime performance gain. [Full browser metrics](evidence/browser.json).

## Browser and protected files

Obscura reached the loopback preview with `--allow-private-network` and reported `webgl2:false`. Playwright with existing Chrome verified WebGL 2 first on headless SwiftShader, then on the RTX 5060 through Wayland. Final screenshots are 1440 × 900 desktop and 412 × 839 mobile emulation. Native elevations, elevated studio render and section are 1440 × 1440. The isolated preview has fixed camera views with no scroll choreography. Production scrolling was outside the change. [Contact sheet](evidence/contact-sheet.png).

[Protected file audit](evidence/protected-files.json) records the before/after hash comparison. [Changed file inventory](evidence/changed-files.txt) distinguishes the phase's deliverables and continuity edits from pre-existing Phase 05.8B work.
