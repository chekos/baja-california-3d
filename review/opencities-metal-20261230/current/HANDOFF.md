# Fast-forward the three existing city PRs

The owner has already approved these updates. The coordinator handles the pushes. This review made no PR changes. All instructions below use the verified OpenCities base `ca30158235ec20e981168a5128f00c63cb0c87e7`. Use [trees.json](trees.json) for the original submitted commits, candidate branches and complete Git trees. Each candidate descends from its original PR. Each new integration has exactly the same per-city diff as on the [hardware review base](../README.md).

| Existing PR | Old head | Candidate | Intended Git tree |
|---|---|---|---|
| [#1484](https://github.com/william-wei-zhu/opencities/pull/1484) | 60b61947 | 2dd7e06f | `11b62b76faefb9e61955af49895c39c658a68549` |
| [#1494](https://github.com/william-wei-zhu/opencities/pull/1494) | 22fa734e | 687a678a | `7d6887dd5940df61a6495e97604a8fd512e9342d` |
| [#1504](https://github.com/william-wei-zhu/opencities/pull/1504) | bc5e0f74 | 6d76e473 | `07a85818495523cbf588930a95e19b2724143251` |

Use the candidate as first parent and the tested main as second parent. The reviewed trees are already in the dedicated checkout. The old [PR drafts](../HANDOFF.md) have the exact hardware base, map screenshots, London tables and sources. Preserve the original measurement dates and base. Add the [delta explanation](README.md) when refreshing each description. Do not use the earlier shell commands.

## Read-only checks

From this `current` folder in the Baja repository, with the runner's scratch directory set as `D`, run the following. Python 3.9+ and recent Git are required. A plain `python3 ../check.py --current` verifies the published files offline.

```sh
(cd .. && shasum -a 256 -c SHA256SUMS)
python3 ../check.py --current --checkout "$D/oc" --remote
```

The combined check verifies all original refs. After updating one PR, use the per-city form below on each remaining PR. The local checkout needs the three reviewed hardware trees and their new counterparts, the official base and enough fork ancestry for the check. A tree in a gate file identifies content. It is not a permanent Git ref. If the objects have been pruned, reconstruct them in an isolated checkout using the [runner](../../opencities-revision/ACCELERATED.md) with the reviewed `CHECKED_MAIN`. Add `/examples/bay/bridge/lights.json` to the sparse list for that release. Check equality before proceeding.

## One city at a time

The following prepares a local commit only. Use a clean shell with the public GitHub attribution already present on the candidate. Check the open PR in the browser and choose one of `tijuana`, `mexicali` or `playas-de-rosarito`. The example begins with Mexicali. Stop on any error.

```bash
set -eu
city=mexicali
fork=https://github.com/chekos/opencities.git
upstream=https://github.com/william-wei-zhu/opencities.git
oc="$D/oc"
test "$(cat "$oc/.git/baja-checkout")" = baja-review-v1
test -z "$(git -C "$oc" status --porcelain)"
python3 ../check.py --current --checkout "$oc" --remote --city "$city"
field() {
  python3 -c 'import sys,json; print(json.load(open("trees.json"))[sys.argv[1]][sys.argv[2]])' "$city" "$1"
}
candidate=$(field candidate)
original=$(field submitted)
base=$(field base)
tree=$(field integratedTree)
pr=$(field pr)
branch="refs/heads/chekos/$city"
email=$(git -C "$oc" show -s --format=%ae "$candidate")
case "$email" in
  *+chekos@users.noreply.github.com|chekos@users.noreply.github.com) ;;
  *) echo 'Check the public attribution first.' >&2; exit 1 ;;
esac
tip=$(GIT_AUTHOR_NAME=chekos GIT_AUTHOR_EMAIL="$email" \
  GIT_COMMITTER_NAME=chekos GIT_COMMITTER_EMAIL="$email" \
  git -C "$oc" commit-tree "$tree" \
  -p "$candidate" -p "$base" -m "Bring $city onto the reviewed OpenCities base")
test "$(git -C "$oc" rev-parse "$tip^{tree}")" = "$tree"
git -C "$oc" merge-base --is-ancestor "$original" "$tip"
git -C "$oc" merge-base --is-ancestor "$base" "$tip"
git -C "$oc" diff --name-status "$base" "$tip"
printf '%s %s %s\n' "$pr" "$original" "$tip"
```

## Owner-approved update only

After inspecting the files printed above, the coordinator can advance the same branch with a plain push in that shell. The credentials must already be authorized for the fork. No upstream write or force option is involved.

```bash
python3 ../check.py --current --checkout "$oc" --remote --city "$city"
test "$(git -C "$oc" rev-parse "$tip^1")" = "$candidate"
test "$(git -C "$oc" rev-parse "$tip^2")" = "$base"
test "$(git -C "$oc" rev-parse "$tip^{tree}")" = "$tree"
test "$(git ls-remote "$fork" "$branch" | cut -f1)" = "$original"
git -C "$oc" push "$fork" "$tip:$branch"
test "$(git ls-remote "$fork" "$branch" | cut -f1)" = "$tip"
git ls-remote "$upstream" "refs/pull/${pr##*/}/head"
```

Confirm the PR head eventually matches the printed tip. If a push or readback is uncertain, inspect both refs before doing anything else. Use the linked city draft for the existing PR, keeping the original issue references and any subsequent context. Check the rendered images and tables after updating. Leave Ensenada and both atlas deployments alone.
