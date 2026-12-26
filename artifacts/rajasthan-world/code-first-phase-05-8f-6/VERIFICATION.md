# Verification and operation

From the repository root, use the existing Python, Node and Vite installation. The guard binds only loopback on port 4106. Keep preview running in its own terminal.

```sh
D=artifacts/rajasthan-world/code-first-phase-05-8f-6
python "$D/run-guarded.py" status
python "$D/run-guarded.py" build
python "$D/run-guarded.py" preview
```

[Open the isolated preview](http://127.0.0.1:4106/). Stop only this verified supervisor from the repository root.

```sh
python artifacts/rajasthan-world/code-first-phase-05-8f-6/run-guarded.py stop
```

The F.5 listener on 4102 was already running. It was left alone. The F.6 stop/restart path was exercised when repairing stale cached HTML in the loopback server. The guarded scripts use separate preview and exclusive heavy scopes. Tests were run sequentially. An occupied heavy lock refused overlapping work and the jobs were retried only after release. The last recording peaked at 1611.8 MiB in a 2000 MiB scope with at least 4169 MiB system RAM available. No lock was removed.

## Executed checks

- Safe Git fetch, HEAD and working tree checks passed. Browser baseline was captured from the existing 4102 preview. Obscura with private network allowed showed the fallback. Hardware Chrome was required for real WebGL2, timer queries and screencasting.
- Guard profiles build and typecheck passed. The latter covers TS and MTS. Vite warns that the 642.49 kB entry exceeds 500 kB before gzip. JS was exercised in Chrome.
- The bake profile produced eight derivatives. The second pass changed snapped coordinates to sample means after a visibly terraced result. The final binary files are included. Bake uses exclusive file creation. It is unnecessary for normal startup.
- The verify profile exercised all four exteriors and three same-camera levels, regional orbit, annotated inspection views, Kumbhalgarh light controls, [garden](evidence/garden.png) and map return. An early Amber disposal test found a stale resize callback. The adapter was corrected and the complete rerun passed.
- The bench profile completed cold and warm ordered routes. There were no HTTP errors among recorded F.6 resources. The separate historical Page 01 check encountered the missing portrait noted in PERFORMANCE.md. Run python summarize.py inside the milestone to recalculate summary.json.
- The mobile profile ran the [390×844 viewport](evidence/mobile-map.png), reduced-motion selections, [context restoration](evidence/restored.png) and [rapid changes](evidence/rapid.json). The stress profile ran normal-motion interruptions and verified identity of the canvas, repeated Amber disposal and [mobile motion](evidence/mobile-motion.png). The test viewport did not emulate a mobile GPU or verify touch hardware.
- The record profile used Chrome Page.startScreencast with timestamped acknowledgements and the installed system FFmpeg. FFprobe confirmed a silent H.264 stream, 1280×800, 907 encoded frames, 30.233 s. [Timestamps](evidence/navigation-times.json) preserve the 1016 input samples. A separate first run is retained. Sampled frames were inspected.
- python audit.py and python compare.py inside this folder produced station and image measurements. These scripts read existing files. Browser verification jobs write to this milestone's evidence directory. Preserve reviewed captures before rerunning. The record job refuses an existing output MP4.
- From the repository root use sha256sum --quiet -c "$D/evidence/protected.sha256". From the milestone directory use sha256sum --quiet -c evidence/assets.sha256 after building. [Git status](evidence/git-status.txt) and [scope](evidence/changed-files.txt) exclude ignored generated build products.

Continuous slow and fast production scroll tests were outside this button-driven proof. Restricted orbit and travel are reversible by returning to the map. No production code, preview baseline, portrait, soundtrack, registry, original source or texture was edited. Physical-device behavior, true display latency, complete mesh collision and long-session memory stability remain unverified.
