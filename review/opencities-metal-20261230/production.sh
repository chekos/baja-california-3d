#!/usr/bin/env bash
# Run only on the runner's isolated, server-free checkout. One city at a time.
set -eu -o pipefail
umask 077
city=${1:?Run with a city slug}
case "$city" in tijuana|mexicali|playas-de-rosarito) ;; *) exit 2 ;; esac
here=$(cd "$(dirname "$0")" && pwd -P)
: "${D:?Set D to the runner scratch directory}"
cd "$D/oc"
test "$(cat .git/baja-checkout)" = baja-review-v1
test -z "$(git branch --show-current)"
test -z "$(git status --porcelain)"
test "$(df -k . |awk 'NR==2{print $4}')" -ge 16777216
if lsof -nP -iTCP:3517 -sTCP:LISTEN | grep -q LISTEN;then echo 'Close the local map first';exit 2;fi
log="$D/receipts/$city"
test ! -e "$log/production"
data="$here"
if [ "${REFRESH:-0}" = 1 ]; then
  data="$here/current"
  (cd "$here"; python3 -B - "$city" "$D/oc" <<'PY'
# Use only after writing and visually checking the latest gate evidence.
from pathlib import Path
from check import check_runs, check_local, read
import sys
base=Path('current')
city=sys.argv[1]
release=read(base/'release.json')
result=check_runs(base.resolve()/city,city,release)
check_local(sys.argv[2],city,result,release)
PY
  )
else
  python3 "$here/check.py" --city "$city" --checkout "$D/oc"
fi
tip=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["source"]["localIntegration"])' "$data/$city/gate.json")
git --no-lazy-fetch switch --quiet --detach "$tip"
git --no-lazy-fetch rev-parse HEAD HEAD^1 HEAD^2 'HEAD^{tree}' HEAD:places/mx/"$city" | cmp - "$log/identity.txt"
test "$(git rev-parse HEAD:package-lock.json)" = "$(cat "$D/installed-lock")"
test -z "$(git status --porcelain)"
test "$(node -p 'process.versions.node.split(".")[0]')" = 24
# Use the upstream PR build selector to prepare the city and the sample. No publishing settings.
export NEXT_TELEMETRY_DISABLED=1 GIT_TERMINAL_PROMPT=0
unset MAPS_URL VERCEL_ENV GITHUB_ENV
PREPARE_ONLY=$(node --input-type=module <<'JS'
import {need,SAMPLE} from "./site/scripts/lean.mjs"
import {execFileSync} from "node:child_process"
import assert from "node:assert/strict"
const files=execFileSync("git",["diff","--name-only","--no-renames","-z","HEAD^1","HEAD"]).toString().split("\0").filter(Boolean)
const selected=need("build",files)
assert.equal(selected.length,1+SAMPLE.length)
assert.equal(SAMPLE.length,11)
console.log(selected.join(" "))
JS
)
test "${PREPARE_ONLY%% *}" = "mx/$city"
export PREPARE_ONLY
out="$log/production"
mkdir "$out"
cp "$log/identity.txt" "$out/identity.txt"
echo "$PREPARE_ONLY" > "$out/places.txt"
date -u > "$out/began.txt"
result=0
npm run build > "$out/build.log" 2>&1 || result=$?
echo "build exit $result" | tee "$out/status.txt"
if [ "$result" -eq 0 ]; then
  npm run typecheck -w site > "$out/types.log" 2>&1 || result=$?
  echo "typecheck exit $result" | tee -a "$out/status.txt"
fi
date -u > "$out/ended.txt"
grep -E 'places ready|[Cc]ompiled successfully|Generating static pages .*\([0-9]+/[0-9]+\)|Saved .* merged pull requests|^Built without|^Error:' "$out/build.log" |tail -n12 || true
test -z "$(git status --porcelain)"
git --no-lazy-fetch rev-parse HEAD HEAD^1 HEAD^2 'HEAD^{tree}' HEAD:places/mx/"$city" | cmp - "$out/identity.txt"
exit "$result"
