#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
sculta="${SCULTA_CLI:-/home/adityadugar/Documents/sculta/target/release/sculta}"
python model.py detail
# Use the retained clay source instead of regenerating the historical blockout.
for stage in clay detail; do
  /usr/bin/time -f 'elapsed=%e peak_rss_kib=%M exit=%x'     timeout 35 "$sculta" eval --strict --scene --out "assets/$stage.glb" "assets/$stage.sculta"     >"evidence/rebuild-$stage.txt" 2>"evidence/rebuild-$stage-time.txt"
done
