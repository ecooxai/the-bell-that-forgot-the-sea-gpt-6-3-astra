#!/usr/bin/env bash
# One timestamp for both formats. Each encoder and decode check gets its own CPU/RAM log.
set -euo pipefail
tag=${1:-film}
[[ "$tag" =~ ^[a-zA-Z0-9_-]+$ ]]
export WORK_HOURS=$(node -e "console.log((Date.now()-Date.parse('2026-12-11T22:54:31Z'))/3600000)")
for shape in tall wide; do
  if [[ $shape == tall ]]; then format=1000x1200; else format=1600x1000; fi
  node tools/measure.mjs "$tag-edit-$shape" nice -n 12 node tools/film/edit.mjs "$shape" >"tmp/$tag-edit-$shape.log" 2>&1
  node tools/measure.mjs "$tag-check-$shape" nice -n 12 node tools/film/check.mjs "$format" >"tmp/$tag-check-$shape.log" 2>&1
done
