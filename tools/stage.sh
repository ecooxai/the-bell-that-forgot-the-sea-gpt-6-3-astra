#!/usr/bin/env bash
# Compile an immutable, committed snapshot with its optional generated media.
# Run at the project root. Staging never checks out a different git branch.
set -euo pipefail
tag=${1:?Provide a fresh tag e.g. r06}
port=${2:?Provide a local preview port}
if ! [[ "$tag" =~ ^[a-zA-Z][a-zA-Z0-9-]+$ && "$port" =~ ^[0-9]{4,5}$ ]];then exit 2;fi
dir="tmp/$tag"
rev=$(git rev-parse HEAD)
mkdir -p tmp
mkdir "$dir"
git archive "$rev" | tar -xf - -C "$dir"
mkdir -p "$dir/public"
if [[ -d public/media ]];then cp -a public/media "$dir/public/";fi
printf '%s\n' "$rev" > "$dir/release-id"
node tools/measure.mjs "$tag-build" bash -c 'cd "$1" && npm run compile' bash "$dir"
cp "$dir/release-id" "$dir/dist/revision.txt"
cd "$dir"
exec ../../node_modules/.bin/vite preview --host 127.0.0.1 --port "$port" --strictPort
