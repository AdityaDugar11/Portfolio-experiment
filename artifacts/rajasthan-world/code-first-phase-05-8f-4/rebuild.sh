#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
mkdir -p private-review assets evidence
../../../node_modules/.bin/esbuild sample.ts --bundle --platform=node --outfile=private-review/grid.cjs
timeout 25 node private-review/grid.cjs
python3 model.py
sculta="${SCULTA_CLI:-/home/adityadugar/Documents/sculta/target/release/sculta}"
for pose in structure garden proof closed; do
  /usr/bin/time -f 'elapsed=%e peak_rss_kib=%M exit=%x' timeout 45 "$sculta" eval --strict --scene --out "assets/$pose.glb" "assets/$pose.sculta" > "private-review/$pose.txt"
  grep -E '^OK|^- ky_|WARN|ERROR' "private-review/$pose.txt" >"evidence/$pose-native.txt"
done
python3 preserve.py
python3 validate.py >evidence/contact.txt
