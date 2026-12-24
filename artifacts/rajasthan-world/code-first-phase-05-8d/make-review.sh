#!/usr/bin/env bash
# Optional licensed reference panels are local research copies passed by path.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
font=$(fc-match -f '%{file}' 'DejaVu Sans')
magick montage -font "$font" -pointsize 19 -label '%f'   evidence/A/{hero,aerial,rear}.jpg evidence/B/{hero,suraj-court,ganesh}.jpg   evidence/C/{hero,neutral,approach,suraj,suraj-court,chand,jaleb,public,ganesh,private,mansingh,rear,west-outer,left,right,aerial,lake,ridge,chhatri,jharokha,masonry,junction,chand-junction,section,chand-section,mobile}.jpg   -tile 4x -geometry 440x270+12+10 -background '#eee9e1' -fill '#29231d' -quality 91 evidence/contact-sheet.jpg

magick montage -font "$font" -pointsize 22   -label '05.8B historical hero · plain archive capture' ../code-first-phase-05-8b/private-review/frames/hero.jpg   -label '05.8D · matched lens and local sight vector' evidence/C/comparison.jpg   -tile 2x1 -geometry 780x488+14+14 -background '#eee9e1' -fill '#29231d' -quality 94 evidence/phase-05-8b-comparison.jpg

if [[ $# -eq 2 ]]; then
  magick montage -font "$font" -pointsize 19     -label 'Photograph of lake elevation · Chainwit · CC BY 4.0' "$1"     -label '05.8D · Maota and the lake-side ranges' evidence/C/lake.jpg     -label 'Photograph from Jaigarh · Shlok Modi · CC BY-SA 4.0' "$2"     -label '05.8D · west and rear palace ranges' evidence/C/rear.jpg     -tile 2x2 -geometry 640x425+13+10 -background '#eee9e1' -fill '#29231d' -quality 92 evidence/architectural-references.jpg
fi
