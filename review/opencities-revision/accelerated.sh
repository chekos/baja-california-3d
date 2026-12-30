#!/usr/bin/env bash
# Run on a free, accelerated machine. This tool never pushes, posts, deploys or edits another checkout.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd -P)
mode=${1:-help}
city=${2:-}
dir=${3:-}
upstream=https://github.com/william-wei-zhu/opencities.git
fork=https://github.com/chekos/opencities.git
defaultBase=0e0424416ae8077020dbd130110bf3b151e54ea8
base=${CHECKED_MAIN:-$defaultBase}
export NEXT_TELEMETRY_DISABLED=1 CHANNEL=${CHANNEL:-chrome} GIT_TERMINAL_PROMPT=0
unset SIZES DESKTOP FIRST TOUR SLOW SITE PREPARE_ONLY
fail() { printf '%s\n' "$*" >&2; exit 1; }
if [ "$mode" = help ];then
  echo 'bash accelerated.sh preflight'
  echo 'bash accelerated.sh init tijuana /absolute/path/to/new/scratch'
  echo 'bash accelerated.sh stage|serve|gate|tour|verify <city> /absolute/path/to/existing/scratch'
  exit
fi
if [ "$mode" = preflight ];then
  node -v
  npm -v
  git --version
  node --input-type=module <<'JS'
import {lookup} from 'node:dns/promises'
if(Number(process.versions.node.split('.')[0])<22)throw Error('Use a current Node.js 22 or 24')
for(const host of ['github.com','3aab9avraqevzutu.public.blob.vercel-storage.com']){
  await lookup(host)
  console.log('Resolved',host)
}
JS
  echo 'In the visible Chrome window, confirm that chrome://gpu lists accelerated WebGL2.'
  exit
fi
case "$city" in tijuana|mexicali|playas-de-rosarito) ;; *) fail 'Select one of the three revision candidates.';; esac
case "$dir" in /*) ;; *) fail 'Give an absolute path to a dedicated scratch folder.';; esac
[[ "$base" =~ ^[a-f0-9]{40}$ ]] || fail 'Use a reviewed upstream commit.'
record() { node -p 'require(process.argv[1])[process.argv[2]][process.argv[3]]' "$here/candidate-checks.json" "$city" "$1"; }
head=$(record head)
original=$(record prior)
placeTree=$(record placeTree)
branch=$(record branch)
number=$(basename "$(record pr)")
id=mx/$city
place=places/$id
log="$dir/receipts/$city"
remote() { git ls-remote "$1" "$2" | awk -v ref="$2" '$2==ref { print $1 }'; }
remote_check() {
  local live
  live=$(remote "$upstream" refs/heads/main)
  if [ "$live" != "$base" ];then
    echo "Read the current rules and changes first: https://github.com/william-wei-zhu/opencities/compare/$base...$live" >&2
    fail "Expected $base. Got $live. Only after review, set CHECKED_MAIN to the new SHA."
  fi
  [ "$(remote "$fork" "refs/heads/$branch")" = "$head" ] || fail 'The candidate has moved. Refresh the evidence.'
  [ "$(remote "$upstream" "refs/pull/$number/head")" = "$original" ] || fail 'The submitted PR head has moved. Reconcile it before testing.'
}
if [ "$mode" = init ];then
  test ! -e "$dir" || fail 'Scratch path already exists.'
  remote_check
  mkdir "$dir"
  git clone --no-checkout --depth=1 --single-branch --branch main --filter=blob:none "$upstream" "$dir/oc"
  cd "$dir/oc"
  [ "$(git rev-parse HEAD)" = "$base" ] || fail 'Main changed during clone.'
  printf 'baja-review-v1\n' > .git/baja-checkout
  git sparse-checkout init --no-cone
  cat "$here/sparse.txt" > .git/info/sparse-checkout
  git checkout -q --detach "$base"
  test -z "$(git status --porcelain)"
  npm ci --no-audit --no-fund
  git rev-parse HEAD:package-lock.json > "$dir/installed-lock"
  exit
fi
cd "$dir/oc"
test "$(cat .git/baja-checkout)" = baja-review-v1 || fail 'Wrong checkout.'
test "$(git remote get-url origin)" = "$upstream"
test -z "$(git branch --show-current)" || fail 'Use the dedicated detached checkout.'
clean() { test -z "$(git status --porcelain)" || fail 'Local changes found. Preserve and inspect them.'; }
clean
if [ "$mode" = stage ];then
  remote_check
  if ! git cat-file -e "$base^{commit}" 2>/dev/null;then git fetch --depth=1 --filter=blob:none --no-tags origin main; fi
  git switch -q --detach "$base"
  test "$(git rev-parse HEAD)" = "$base"
  if git cat-file -e "$base:$place" 2>/dev/null;then fail "Upstream already contains $place.";fi
  if [ "$(git rev-parse HEAD:package-lock.json)" != "$(cat "$dir/installed-lock")" ];then
    npm ci --no-audit --no-fund
    git rev-parse HEAD:package-lock.json > "$dir/installed-lock"
  fi
  git fetch -q --depth=10 --no-tags --filter=blob:none "$fork" "refs/heads/$branch"
  test "$(git rev-parse FETCH_HEAD)" = "$head"
  git merge-base --is-ancestor "$original" "$head"
  test "$(git rev-parse "$head:$place")" = "$placeTree"
  test -z "$(git diff --name-only "$original" "$head" | grep -v "^$place/" || true)"
  # Only the candidate directory goes onto the current upstream tree.
  printf '/%s/\n' "$place" | git sparse-checkout add --stdin
  git read-tree --prefix="$place/" -u "$placeTree"
  git diff --cached --check
  tree=$(git write-tree)
  test "$(git rev-parse "$tree:$place")" = "$placeTree"
  commit=$(git -c user.name='Atlas QA' -c user.email='review@localhost.invalid' commit-tree "$tree" -p "$base" -p "$head" -m "Local integration of $city with upstream for testing")
  git switch -q --detach "$commit"
  mkdir -p "$log"
  git rev-parse HEAD HEAD^1 HEAD^2 'HEAD^{tree}' HEAD:"$place" | tee "$log/identity.txt"
  export PREPARE_ONLY="$id gb/london"
  npm run -s prepare-data -w site | tee "$log/prepare.log"
  clean
  exit
fi
test "$(git rev-parse HEAD^1)" = "$base"
test "$(git rev-parse HEAD^2)" = "$head"
test "$(git rev-parse "HEAD:$place")" = "$placeTree"
test -z "$(git diff --name-only HEAD^1 HEAD |grep -v "^$place/" || true)"
test -f "site/public/places/$id/place.json"
test -f "site/public/places/gb/london/place.json"
export PREPARE_ONLY="$id gb/london"
if [ "$mode" = verify ];then git rev-parse HEAD HEAD^1 HEAD^2 'HEAD^{tree}' HEAD:"$place";exit;fi
if [ "$mode" = serve ];then
  echo "Open http://localhost:3517/$city for the visible visitor tour after measurement."
  cd site
  exec ../node_modules/.bin/next dev -H 127.0.0.1 -p 3517
fi
case "$mode" in gate|tour) ;; *) fail 'Unknown mode.' ;; esac
remote_check
curl -q -fsS --noproxy '*' "http://localhost:3517/places/$id/place.json" | cmp - "site/public/places/$id/place.json"
mkdir -p "$log"
run=$(mktemp -d "$log/$mode-XXXXXX")
date -u > "$run/began.txt"
git rev-parse HEAD HEAD^1 HEAD^2 'HEAD^{tree}' HEAD:"$place" > "$run/identity.txt"
echo "Local results in $run"
result=0
if [ "$mode" = gate ];then
  # The default speed gate runs inside ready. Preserve a failure even if later diagnostics pass.
  npm run ready -- "$id" 2>&1 | tee "$run/ready.log" || result=$?
  clean
  test "$(git rev-parse FETCH_HEAD)" = "$base" || fail 'Main moved during readiness.'
  if [ -f ".cache/ready/mx-$city/pull-request.md" ]; then
    cp -R ".cache/ready/mx-$city" "$run/ready"
  fi
  if grep -qiE 'SwiftShader|llvmpipe|software rasterizer' "$run/ready.log";then fail 'Software rendering detected. Stop and use an accelerated session.';fi
  npm run speed -- "$id" gb/london 2>&1 | tee "$run/comparison.log" || result=$?
  TOUR=1 npm run speed -- "$id" 2>&1 | tee "$run/mobile-pins.log" || result=$?
  DESKTOP=1 TOUR=1 npm run speed -- "$id" 2>&1 | tee "$run/desktop-pins.log" || result=$?
else
  # Use the official review function. Save the badge/diagnostic locally only.
  CITY="$city" OUT="$run" node --input-type=module -e '
    import {tour,placeAt} from "./site/scripts/pull-request.mjs"
    const id="mx/"+process.env.CITY
    const r=await tour("http://localhost:3517",id,placeAt(process.cwd(),id).landmarks.length,process.env.OUT)
    console.log(JSON.stringify(r))
    if(!r.ok||r.seen!==5)process.exitCode=1
  ' | tee "$run/tour.json" || result=$?
fi
clean
date -u > "$run/ended.txt"
echo "exit $result" | tee "$run/result.txt"
exit "$result"
