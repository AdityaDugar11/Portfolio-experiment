#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export MAGICK_THREAD_LIMIT=2 MAGICK_MEMORY_LIMIT=256MiB
timeout 75 ffmpeg -loglevel error -y -framerate 24 -i private-review/orbit/%03d.jpg -frames:v 192 -c:v libx264 -pix_fmt yuv420p -threads 2 -crf 17 -preset fast -movflags +faststart -an evidence/orbit.mp4
ffprobe -v error -show_entries stream=codec_type,codec_name,nb_frames,width,height,duration,avg_frame_rate -of json evidence/orbit.mp4 > evidence/recording.json
timeout 90 python3 review.py
