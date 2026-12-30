#!/usr/bin/env bash
# Measure one known city with the stock upstream site. Use a clean checkout
# with dependencies installed, the target browser and all city source files.
set -euo pipefail
oc="$(cd "${1:?path to clean OpenCities checkout}" && pwd)"
log="${2:?path for local server log}"
base=01de663c1eadb0a5dfeecdab7286503462db58c0
test "$(git -C "$oc" rev-parse HEAD)" = "$base"
test -z "$(git -C "$oc" status --porcelain)"
test "$(git -C "$oc" ls-tree -r --name-only "$base" places/mx/mexico-city/ | wc -l)" -eq "$(find "$oc/places/mx/mexico-city/" -type f | wc -l)"
git -C "$oc" rev-parse HEAD HEAD:places/mx/mexico-city
cd "$oc"
export PREPARE_ONLY="mx/mexico-city" NEXT_TELEMETRY_DISABLED=1 SITE=http://localhost:3517
unset TOUR DESKTOP SIZES SLOW FIRST
npm run -s prepare-data -w site
node --input-type=module -e 'import {createHash} from "node:crypto"; import {readFileSync} from "node:fs"; console.log(createHash("sha256").update(readFileSync("site/public/opencities.js")).digest("hex"))'
( cd site && exec ../node_modules/.bin/next dev -H 127.0.0.1 -p 3517 ) > "$log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do
  if curl --silent --noproxy '*' --fail --max-time 3 -o /dev/null "$SITE/places/mx/mexico-city/place.json"; then break; fi
  if ! kill -0 "$server" 2>/dev/null; then echo "Site stopped";exit 1;fi
  sleep 1
done
curl --silent --noproxy '*' --fail --max-time 100 -o /dev/null "$SITE/mexico-city"
date -u
rc=0
npm run speed -- mx/mexico-city || rc=$?
echo "speed exit $rc"
date -u
test -z "$(git status --porcelain)"
exit "$rc"
