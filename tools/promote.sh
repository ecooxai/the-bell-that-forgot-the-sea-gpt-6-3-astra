#!/usr/bin/env bash
# Publish the tested release folder, retaining the previous local build.
set -euo pipefail
tag=${1:?Provide the tested tag}
if ! [[ "$tag" =~ ^[a-zA-Z][a-zA-Z0-9-]+$ ]];then exit 2;fi
dir="tmp/$tag"
if [[ "$(cat "$dir/dist/revision.txt")" != "$(git rev-parse HEAD)" ]];then echo 'Snapshot and HEAD differ.' >&2;exit 1;fi
if [[ -d dist ]];then mv dist "tmp/previous-dist-$tag-$$";fi
cp -a "$dir/dist" dist
node tools/measure.mjs "$tag-publish" bash tools/pages.sh
bash tools/verify-pages.sh
node tools/measure.mjs "$tag-attachments" node tools/verify-media.mjs
