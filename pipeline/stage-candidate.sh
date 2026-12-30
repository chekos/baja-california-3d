#!/usr/bin/env bash
# Stage a single verified patch on a clean, current OpenCities checkout.
# Does not install dependencies, push, call a hosting service or open a PR.
set -euo pipefail
slug="${1:?choose mexicali, ensenada, playas-de-rosarito or tijuana}"
oc="$(cd "${2:?path to a clean OpenCities checkout}" && pwd)"
atlas="$(cd "$(dirname "$0")/.." && pwd)"
case "$slug" in mexicali|ensenada|playas-de-rosarito|tijuana) ;; *) echo "Unknown place" >&2; exit 2;; esac
cd "$oc"
test -d packages/opencities && test -f site/scripts/ready.mjs && test -f .agents/skills/submit-pr/SKILL.md
test -z "$(git status --porcelain)"
head=$(git rev-parse HEAD)
latest=$(git ls-remote --exit-code https://github.com/william-wei-zhu/opencities.git refs/heads/main | cut -f1)
test "$head" = "$latest" || { echo "Start at the latest upstream main, $latest" >&2;exit 2; }
branch="baja/$slug"
if git show-ref --quiet --verify "refs/heads/$branch"; then
    echo "Review the existing local $branch before proceeding" >&2
    exit 2
fi
test ! -e "places/mx/$slug"
test -z "$(git ls-tree HEAD -- "places/mx/$slug")"
work="$(mktemp -d)"
cd "$atlas"
folder="contributions/opencities/candidates/$slug"
field() { node -p "require('./$folder/candidate.json').$1"; }
base="$(field base)"
test "$base" = "$head" || {
    echo "The latest main moved from $base. Review the rules and live claims before applying to $head." >&2
    exit 2
}
archive="$(field archive)"
rev="$(field archiveCommit)"
expected="$(field placeTree)"
echo "Review files in $work"
if git cat-file -e "$rev^" 2>/dev/null; then
    git show "$rev:$archive" > "$work/archived.patch.gz"
else
    curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' --max-time 120 --max-filesize 3000000 \
        "https://raw.githubusercontent.com/chekos/baja-california-3d/$rev/$archive" -o "$work/archived.patch.gz"
fi
python3 pipeline/candidate.py "$slug" --archive "$work/archived.patch.gz" --out "$work/$slug.patch"
cd "$oc"
git apply --check --index "$work/$slug.patch"
git switch -c "$branch"
git apply --index "$work/$slug.patch"
tree="$(git write-tree)"
test "$(git rev-parse "$tree:places/mx/$slug")" = "$expected"
test "$(git diff --cached --name-only | wc -l)" -eq 22
test -z "$(git diff --cached --name-only | grep -v "^places/mx/$slug/" || true)"
git diff --cached --stat
echo "Verified $branch, $expected. Review, commit, then run npm run ready -- mx/$slug."
