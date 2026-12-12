#!/usr/bin/env bash
# Twenty seconds of the exported actors, loaded from their actual GLB files.
# Run after models.mjs build. Each short job releases the shared GPU lock.
set -euo pipefail
export W=1600 H=844 FPS=24 GPU="${GPU:-intel}" BACKEND="${BACKEND:-webgpu}"
export MODEL_OUT="${MODEL_OUT:-tmp/models}"
d=tmp/atelier/turntable
name="$MODEL_OUT/Aoi-Turntable-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS"
mkdir -p "$d"
if [[ "${1:-}" != "encode" ]]; then
  for a in 0 120 240 360; do
    START="$a" END=$((a+120)) flock -w 180 tmp/gpu.lock node tools/measure.mjs "turntable-$a" node tools/models.mjs film
  done
fi
node tools/measure.mjs turntable-encode ffmpeg -hide_banner -v error -y -filter_threads 2 -filter_complex_threads 2 \
  -framerate 24 -start_number 0 -threads 2 -i "$d/frame%04d.jpg" -i "$d/credits.png" \
  -filter_complex "[0:v]format=yuv420p,split=2[raw][stage];[stage]pad=w=1600:h=1000:x=0:y=0:color=black[c];[c][1:v]overlay=x=0:y=844:repeatlast=1[display]" \
  -map "[raw]" -frames:v 480 -c:v libx264 -threads 2 -preset veryfast -crf 16 -pix_fmt yuv420p -movflags +faststart "$name.mp4" \
  -map "[display]" -frames:v 480 -c:v libx264 -threads 2 -preset veryfast -crf 16 -pix_fmt yuv420p -movflags +faststart "$name-Showcase.mp4"
for file in "$name.mp4" "$name-Showcase.mp4"; do
  ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,nb_frames,r_frame_rate,duration -of compact "$file"
done
