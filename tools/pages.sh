#!/usr/bin/env bash
# Deploy a previously measured and smoke-tested dist as a static GitHub Pages branch.
# Uses a temporary index, leaving the active development worktree untouched.
set -euo pipefail
repo='ecooxai/the-bell-that-forgot-the-sea-gpt-6-3-astra'
url="https://github.com/$repo.git"
cd "$(git rev-parse --show-toplevel)"
branch="$(git branch --show-current)"
if [[ "$branch" != 'gpt-6.3-astra-legendary-rpg' ]]; then echo 'Incorrect development branch.' >&2; exit 1; fi
if [[ ! -s dist/index.html || ! -d dist/assets ]];then echo 'Please build the site.' >&2; exit 1; fi
if ! git diff --quiet --cached;then echo 'Commit staged changes first.' >&2;exit 1;fi
if ! git remote get-url origin >/dev/null 2>&1; then
  gh repo create "$repo" --public --description 'The Bell That Forgot the Sea · An original 3D party RPG in the floating islands of Aoi'
  git remote add origin "$url"
fi
if [[ "$(git remote get-url origin)" != "$url" ]];then echo 'Unexpected remote.' >&2;exit 1;fi
github_git(){
  git -c credential.helper= -c 'credential.helper=!gh auth git-credential' "$@"
}
github_git push -u origin "$branch"
source_id=$(git rev-parse HEAD)
touch dist/.nojekyll
printf '%s\n' "$source_id" > dist/revision.txt
prior=$(github_git ls-remote --heads origin refs/heads/gh-pages | cut -f1)
args=()
if [[ -n "$prior" ]]; then
  github_git fetch origin refs/heads/gh-pages:refs/remotes/origin/gh-pages
  args=(-p "$prior")
fi
mkdir -p tmp
idx="$PWD/tmp/pages-index-$$"
trap 'rm -f "$idx"' EXIT
publish_index() {
  GIT_INDEX_FILE="$idx" git --work-tree="$PWD/dist" "$@"
}
publish_index read-tree --empty
publish_index add --all --force -- .
tree=$(publish_index write-tree)
if git ls-tree --name-only "$tree" | grep -Eq '^(src|node_modules|tmp|task.md|.env|agent|.git|.github)$';then
  echo 'Non-site files detected in build folder.' >&2;exit 1
fi
site=$(git commit-tree "$tree" "${args[@]}" -m "Publish Aoi from ${source_id:0:8}")
github_git push origin "$site:refs/heads/gh-pages"
if ! gh api "repos/$repo/pages" --silent >/dev/null 2>&1;then
  gh api --method POST "repos/$repo/pages" -f 'source[branch]=gh-pages' -f 'source[path]=/' --silent
fi
gh api "repos/$repo/pages" --jq '{html_url,status,source}'
printf 'Source %s\nPublished tree %s\n' "$source_id" "$site"
