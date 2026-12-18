#!/usr/bin/env bash
set -euo pipefail
repo=Varisco07/spin-square
if [[ ! -d .git ]]; then
  git init -b main
  git fetch ../SpinSquare.bundle main
  git update-ref refs/heads/main FETCH_HEAD
  git read-tree main
fi
[[ $(gh api user --jq .login) == Varisco07 ]] || { echo "Accedi come Varisco07 con gh auth login"; exit 1; }
if ! gh repo view "$repo" >/dev/null 2>&1; then
  gh repo create "$repo" --public --description 'Spin Square • Puzzle game offline'
fi
git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push "https://github.com/$repo.git" main:main
if ! gh api "repos/$repo/pages" --jq .html_url; then
  gh api -X POST "repos/$repo/pages" -f 'source[branch]=main' -f 'source[path]=/' --jq .html_url
fi
