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
# A new place can land while a browser run is in progress. Accept a reviewed
# main with identical rule, lockfile and gate blobs, never carry over a result.
reviewed=$(node -p "require('./pipeline/runner-base.json').reviewedBase")
test "$base" = "$(node -p "require('./pipeline/runner-base.json').gateBase")"
if test "$head" != "$reviewed"; then
    if test "${3:-}" != "--reviewed-main" || test "${4:-}" != "$head"; then
        echo "Review the changed files, release rules, open issues and city list first." >&2
        echo "https://github.com/william-wei-zhu/opencities/compare/$reviewed...$head" >&2
        echo "After review, repeat with --reviewed-main $head to stage only." >&2
        exit 2
    fi
fi
python3 - "$oc" "$head" <<'PY'
import json, subprocess, sys
from pathlib import Path

expected = json.loads(Path("pipeline/runner-base.json").read_text())["unchangedBlobs"]
paths = subprocess.check_output(["git", "-C", sys.argv[1], "ls-tree", "-r", sys.argv[2], "--", *expected], text=True)
actual = {p: info.split()[2] for info, p in (line.split("\t") for line in paths.splitlines())}
changed = [name for name in expected if expected[name] != actual.get(name)]
if changed:
    raise SystemExit("Review and refresh the changed submission files first: " + ", ".join(changed))
PY
echo "Staging on $head. Previous browser evidence is for $base. Run the complete official gate."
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
