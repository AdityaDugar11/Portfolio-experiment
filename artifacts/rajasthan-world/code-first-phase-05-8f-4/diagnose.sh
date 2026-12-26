#!/bin/bash
set -eu
cd "$(dirname "$0")"
font=/usr/share/fonts/google-carlito-fonts/Carlito-Bold.ttf
args=()
i=0
for xy in "808 743" "1135 611" "730 307" "903 466" "496 771" "1041 444" "346 100"; do
 read -r x y <<<"$xy"
 ((i+=1))
 args+=(-stroke white -strokewidth 2 -fill '#20352e' -draw "circle $x,$y $x,$((y+21))" -stroke none -fill white -annotate "+$((x-7))+$((y+9))" "$i")
done
magick ../code-first-phase-05-8f-3/evidence/final/kyari-proof.png -font "$font" -pointsize 26 "${args[@]}" -background '#faf7ed' -gravity northwest -extent 1600x1190 -fill '#20352e' -annotate +35+1018 '05.8F.3   /   Reference study      •      Decisions for the next pass' -pointsize 23 -annotate +35+1067 $'1    Uniform orange wall    →    lime, runoff and wet toe\n2    Repeated rings    →    uneven leaf cover within each cell\n3    Round crowns    →    branching and broken silhouettes\n4    Blank paths    →    stone joints and eased edges' -annotate +824+1067 $'5    Comb-like rails    →    seated posts and profiled fretwork\n6    Weak shadows    →    tighter garden light bounds\n7    Sparse hills    →    retain frozen terrain and flag the limitation' -quality 95 evidence/diagnosis.jpg
# Pair the baseline findings with the same coordinates on the final browser capture.
if [[ -f evidence/final/kyari-proof.png ]]; then
  magick evidence/final/kyari-proof.png -font "$font" -pointsize 26 "${args[@]}" -background '#faf7ed' -gravity northwest -extent 1600x1190 -fill '#20352e' -annotate +35+1018 '05.8F.4   /   Render inspection      •      Changes and remaining limits' -pointsize 23 -annotate +35+1067 $'1    Pale lime, vertical deposits and local losses above water\n2    Irregular sprays, still visibly modular in plan\n3    Staggered branch forks and a broken canopy outline\n4    Jointed slabs, recessed soil and eased lips' -annotate +824+1067 $'5    Pedestal feet, narrow stems and profiled posts\n6    Local sun bounds and stone height sampling at junctions\n7    Regional terrain unchanged, still a strong scale cue' -quality 95 evidence/resolution.jpg
fi
