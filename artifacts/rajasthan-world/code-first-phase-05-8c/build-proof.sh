#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
sculta="${SCULTA_CLI:-/home/adityadugar/Documents/sculta/target/release/sculta}"
mkdir -p evidence
/usr/bin/time -f 'elapsed=%e peak_rss_KiB=%M exit=%x' timeout 40 "$sculta" eval --strict --scene gateway.sculta > evidence/geometry.txt 2> evidence/eval-time.txt
/usr/bin/time -f 'elapsed=%e peak_rss_KiB=%M exit=%x' timeout 40 "$sculta" eval --strict --scene --out gateway.glb gateway.sculta > evidence/export.txt 2> evidence/export-time.txt
for spec in 'gateway-studio iso shaded' 'front front shaded' 'side right shaded' 'section iso section'; do
  read -r name view mode <<<"$spec"
  timeout 30 "$sculta" render --strict --scene --out "evidence/$name.png" --view "$view" --mode "$mode" --size 1440 --aa gateway.sculta > /dev/null
done
timeout 30 "$sculta" lint --strict --json gateway.sculta > evidence/contact-lint.json
timeout 30 "$sculta" inspect gateway.glb > evidence/glb-native-inspect.txt
