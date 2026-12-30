> **Follow-up on newer main** [Current receipts and status](current/README.md). The 604651ec handoff below is historical. Its exact base guard caught the later change. Use the latest verified instructions before updating any PR.

# Handoff for the existing three pull requests

Each candidate is a descendant of its open PR and changes one directory. The tests used a temporary local integration with the official base first and the candidate second. The records name the complete Git tree, the place subtree and both parents. The temporary commit itself is for local testing only.

Keep the candidate as the first parent of the actual update so the original PR history stays intact. The second parent is the exact upstream base used by the tests. Reuse the verified tree. A different order of parents changes the commit ID without changing the tested contents. This keeps the current upstream code and the candidate city together. Pushing just the candidate would leave out the recent upstream changes.

Review the three image sets and descriptions with the owner before advancing any PR branches. Check the latest comments, PR state and main. If anything has moved, pause that update, inspect the changes and refresh the affected evidence. All three descriptions are drafts. No command in the receipt scripts pushes changes.

| PR and draft | Original head | Candidate | Place tree | Tested integration tree |
|---|---|---|---|---|
| [#1484](https://github.com/william-wei-zhu/opencities/pull/1484) · [mexicali](mexicali/draft.md) | [60b61947](https://github.com/chekos/opencities/commit/60b61947887251ceec74986555dfc3a069960411) | [2dd7e06f](https://github.com/chekos/opencities/commit/2dd7e06f3acd37fc1794ae2a8b338eee4801cf99) | `0d78bfdff0c4fa63fecee3172aad63a6702e20e8` | `0ed5534b572092ce29f70ad8479cf90983fbc571` |
| [#1494](https://github.com/william-wei-zhu/opencities/pull/1494) · [playas-de-rosarito](playas-de-rosarito/draft.md) | [22fa734e](https://github.com/chekos/opencities/commit/22fa734ed363814ebea0d90d04ca8fa48fa9575a) | [687a678a](https://github.com/chekos/opencities/commit/687a678a7662e40b919b3cda1415b76035f3e3b8) | `f70c9d428b24bb9d99d046d197170075b66f5c42` | `a897287d5e39dbbab15d884cf7bd73fcb80dc20b` |
| [#1504](https://github.com/william-wei-zhu/opencities/pull/1504) · [tijuana](tijuana/draft.md) | [bc5e0f74](https://github.com/chekos/opencities/commit/bc5e0f74803d9f505d3d45e1eb5326ace4d3b627) | [6d76e473](https://github.com/chekos/opencities/commit/6d76e4732d159df442de710e84727b5d35ba7450) | `d85b78ecf9ea3dfbbcc3dba185989517592399ba` | `a77cc92dd604e8221037c929b18a6623e4b22aec` |

The GitHub links preserve the full commit IDs. Each city’s `gate.json` contains the complete hashes and branch names.

## Read-only checks

From this review folder in the Baja repository, with the runner's scratch directory set as `D`, run the following. Python 3.9+ and recent Git are required. A plain `python3 check.py` verifies the published files offline.

```sh
shasum -a 256 -c SHA256SUMS
python3 check.py --checkout "$D/oc" --remote
```

The combined check verifies all original refs. After updating one PR, use the per-city form below on each remaining PR. The local checkout needs the three tested trees, the official base and enough fork ancestry for the check. A tree in a gate file identifies content. It is not a permanent Git ref. If the objects have been pruned, reconstruct them in an isolated checkout using the [runner](../opencities-revision/ACCELERATED.md) with the reviewed `CHECKED_MAIN`. Add `/examples/bay/bridge/lights.json` to the sparse list for that release. Check equality before proceeding.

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
python3 check.py --checkout "$oc" --remote --city "$city"
field() {
  python3 -c 'import sys,json; print(json.load(open(sys.argv[1]))["source"][sys.argv[2]])' "$city/gate.json" "$1"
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
python3 check.py --checkout "$oc" --remote --city "$city"
test "$(git -C "$oc" rev-parse "$tip^1")" = "$candidate"
test "$(git -C "$oc" rev-parse "$tip^2")" = "$base"
test "$(git -C "$oc" rev-parse "$tip^{tree}")" = "$tree"
test "$(git ls-remote "$fork" "$branch" | cut -f1)" = "$original"
git -C "$oc" push "$fork" "$tip:$branch"
test "$(git ls-remote "$fork" "$branch" | cut -f1)" = "$tip"
git ls-remote "$upstream" "refs/pull/${pr##*/}/head"
```

Confirm the PR head eventually matches the printed tip. If a push or readback is uncertain, inspect both refs before doing anything else. Use the linked city draft for the existing PR, keeping the original issue references and any subsequent context. Check the rendered images and tables after updating. Leave Ensenada and both atlas deployments alone.
