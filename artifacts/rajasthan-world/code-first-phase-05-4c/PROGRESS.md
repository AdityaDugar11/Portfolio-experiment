# Phase 05.4C · Mehrangarh architectural reconstruction

Started from clean `main` at `3c0ccb2962dcc58d5ac6d62bdfe40d5463791a80`. The local checkout and its origin-tracking ref both reported that commit. Phase 05.4C is isolated and awaits owner visual review.

The frontal scene now has a continuous approach, substantial paired drums, an opening with static timber leaves, an elevated carved gallery and two defensive levels behind the gateway. Connected palace ranges, projecting bays, rear courts and varied roofs read above the rock shoulder. The geographic anchor and north-up orientation carry through. The monumental gate is a reference-driven addition. Documented Jai Pol retains its separate northeastern approach.

## Preview and visual evidence

From the repository root, run:

```sh
python3 artifacts/rajasthan-world/code-first-phase-05-4c/run-guarded.py preview
```

Open [frontal reconstruction](http://127.0.0.1:4080/?view=hero) or the [matched 05.4B camera](http://127.0.0.1:4080/?view=matched). The other static inspections are in the view picker. The port and Vite cache belong to this phase.

| Inspection | Hardware capture |
| --- | --- |
| Frontal reference camera | [Hero](review/hero.jpg) |
| Same pose and exposure as 05.4B | [Matched comparison sheet](review/matched-comparison.jpg), [05.4B](review/b-hero.jpg), [05.4C](review/matched.jpg) |
| Owner image versus render | [Local reference comparison](review/private.local/reference-comparison.jpg) |
| Ground-level monumental entrance and timber leaves | [Entrance](review/entrance.jpg) |
| Paired bastions and ramparts | [Bastions](review/bastions.jpg) |
| Upper palace ranges | [Palace](review/palace.jpg) |
| Court and roof terraces | [Court](review/court.jpg) |
| Cliff and masonry contact | [Foundation](review/foundation.jpg) |
| Sandstone and gallery carving | [Detail](review/detail.png) |
| Western elevated overview and north-up footprint | [West](review/rear.jpg), [Plan](review/plan.jpg) |
| Documented northeastern portal | [Jai Pol](review/jai.jpg) |
| Touch viewport | [Mobile emulation](review/mobile.jpg) |

[All inspection views](review/contact-sheet.jpg)

## Changed files and review scope

The phase directory adds the standalone viewer and tooling, the reconstructed curtain, palace and gateway module, the local heightfield and material adjustments, inspection poses, verification harness, and review evidence. The shared world specification and four continuity documents record the owner's new reference direction and the next review checkpoint. [Reconstruction decisions](ARCHITECTURE.md) · [References and licenses](REFERENCES.md) · [Actual test results and measurements](VERIFICATION.md)

The source attachment remains private, with a local review sheet excluded from Git. Original assets, production pages, earlier previews, Junagarh R2, regional terrain, and historical captures retain their committed contents. The reference comparison exposes differences in upper silhouette, courtyard placement, rock weathering, and urban density. Those remain visual-review items. Physical mobile devices and photogrammetric accuracy were outside this verification. Await the owner's review of this milestone before a further phase or integration.
