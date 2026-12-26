#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export MAGICK_THREAD_LIMIT=2 MAGICK_MEMORY_LIMIT=256MiB OPENBLAS_NUM_THREADS=1
for source in motion waves; do
  name=orbit
  if [ "$source" = waves ];then name=water-motion;fi
  timeout 75 ffmpeg -loglevel error -y -framerate 24 -i private-review/"$source"/%03d.jpg -frames:v 144 -c:v libx264 -pix_fmt yuv420p -threads 2 -crf 16 -preset fast -movflags +faststart -an evidence/"$name".mp4
  ffprobe -v error -show_entries stream=codec_type,codec_name,nb_frames,width,height,duration,avg_frame_rate -of json evidence/"$name".mp4 >evidence/"$name"-stream.json
done
timeout 45 python3 inspect_native.py >evidence/contact.txt
timeout 110 python3 review.py
