#!/bin/bash
set -eu
cd "$(dirname "$0")"
magick ../code-first-phase-05-8f/evidence/final/hero-proof.png -background '#172320' -gravity south -splice 0x255 -gravity northwest -font /usr/share/fonts/google-noto-vf/NotoSans[wght].ttf -pointsize 20 -fill '#ffdf94' -stroke '#382511' -strokewidth 2 \
 -draw 'circle 449,335 467,335 circle 645,394 663,394 circle 829,514 847,514 circle 1250,558 1268,558 circle 997,601 1015,601 circle 923,401 941,401 circle 793,429 811,429' \
 -stroke none -fill '#172320' -draw "text 442,342 '1' text 638,401 '2' text 822,521 '3' text 1243,565 '4' text 990,608 '5' text 916,408 '6' text 786,436 '7'" \
 -fill '#ffdf94' -pointsize 27 -annotate +42+1024 'AMBER    /    05.8F     •     LAKE ELEVATION     /     BEFORE RECONSTRUCTION' \
 -font /usr/share/fonts/google-noto-vf/NotoSans[wght].ttf -pointsize 23 -fill white -annotate +42+1087 '1    Man Singh    /    slab obscures the corner drums' -annotate +42+1125 '2    Jas range    /    upper volume lacks a setback' -annotate +42+1163 '3    Kacheri    /    blind slots and a heavy lid' -annotate +42+1201 '4    Jaleb    /    unbroken roof competes with Suraj' -annotate +815+1087 '5    Lower gate    /    exposed end at the bend' -annotate +815+1125 '6    West service range    /    uniform court elevation' -annotate +815+1163 '7    Inner threshold    /    shallow ceremonial hierarchy' -quality 94 evidence/discrepancies.jpg
