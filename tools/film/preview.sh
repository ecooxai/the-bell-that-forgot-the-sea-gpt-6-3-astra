#!/usr/bin/env bash
set -euo pipefail
folder=${1:-public/media}
out=${2:-tmp/reel/checks}
for size in 1000x1200 1600x1000;do
  clip="$folder/Aoi-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS-$size-Showcase.mp4"
  if [[ "$size" == "1600x1000" ]];then scale=400:250;grid=3x3;extra='+eq(n,1338)';else scale=300:360; grid=4x2;extra='';fi
  ffmpeg -v error -threads 2 -y -i "$clip" -filter_threads 2 -vf "select='eq(n,30)+eq(n,173)+eq(n,252)+eq(n,590)+eq(n,659)+eq(n,834)+eq(n,940)+eq(n,1124)$extra',scale=$scale,tile=$grid:padding=2:color=black" -frames:v 1 -q:v 2 "$out/$size-review.jpg"
done
ffmpeg -v error -y -threads 2 -ss 27 -i "$folder/Aoi-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS-1000x1200-Showcase.mp4" -vf 'crop=1000:132:0:1068' -frames:v 1 -q:v 2 "$out/credits.jpg"
