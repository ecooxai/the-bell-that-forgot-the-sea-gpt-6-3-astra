#!/usr/bin/env bash
# Leave the GPU available to other checks between individual shots.
set -euo pipefail
mkdir -p tmp/reel
for shape in "${@:-tall wide}"; do
  for size in $shape; do
    if [[ "$size" != tall && "$size" != wide ]]; then echo 'Use tall or wide.' >&2; exit 1; fi
    for shot in title coast quay heroes walk choice battle post keeper ending finale; do
      echo "Recording $size $shot at $(date -u +%FT%TZ)"
      flock -w 360 tmp/gpu.lock node tools/measure.mjs "film-$size-$shot" node tools/film/record.mjs "$size" "$shot"
    done
  done
done
