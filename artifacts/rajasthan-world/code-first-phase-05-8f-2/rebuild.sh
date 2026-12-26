#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
mkdir -p private-review assets evidence
../../../node_modules/.bin/esbuild sample.ts --bundle --platform=node --outfile=private-review/grid.cjs
timeout 25 node private-review/grid.cjs
python model.py
sculta="${SCULTA_CLI:-/home/adityadugar/Documents/sculta/target/release/sculta}"
/usr/bin/time -f 'elapsed=%e peak_rss_kib=%M exit=%x' timeout 45 "$sculta" eval --strict --scene --out assets/proof.glb assets/proof.sculta > evidence/model-native.txt 2> evidence/model-time.txt
/usr/bin/time -f 'elapsed=%e peak_rss_kib=%M exit=%x' timeout 45 "$sculta" eval --strict --scene --out assets/closed.glb assets/closed.sculta > evidence/closed-native.txt 2> evidence/closed-time.txt
