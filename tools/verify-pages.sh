#!/usr/bin/env bash
set -euo pipefail
repo='ecooxai/the-bell-that-forgot-the-sea-gpt-6-3-astra'
base=$(gh api "repos/$repo/pages" --jq '.html_url')
rev=$(git rev-parse HEAD)
timeout=180
until [[ "$(curl -fsSL --max-time 10 "${base}revision.txt?r=${rev:0:10}" 2>/dev/null || true)" == "$rev" ]]; do
  if (( SECONDS > timeout )); then
    gh api "repos/$repo/pages/builds/latest" --jq '{status,error,updated_at}'
    echo 'Timed out waiting for Pages.' >&2
    exit 1
  fi
  sleep 6
done
echo "Live $rev at $base"
URL="$base" flock -w 180 tmp/gpu.lock npm test
