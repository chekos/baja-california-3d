# OpenCities review candidates

**Tijuana is on hold.** [Issue #1291](https://github.com/william-wei-zhu/opencities/issues/1291) was opened on 29 December 2026 at 20:45 UTC by another contributor to build `mx/tijuana`. It remained open at the 00:27 UTC check on 30 December 2026. The independent Tijuana study and its local export remain available here. Do not open a competing claim or pull request. After the existing work lands, compare the result and identify whether any independently verified corrections or separate landmark improvements would be useful.

The [revised Tijuana study](https://github.com/chekos/baja-california-3d/tree/68a4e591ccacba8575da8c8716f4b09d5f2e9cf9/review/alignment) changes the positions of four tower supports and three stadium buildings. The historical patches and measurements below remain tied to their original commits. Rebuilding Tijuana now uses the [corrected model source](https://github.com/chekos/baja-california-3d/blob/5e82310c990ddfd53638c0f4e93708fc92f4a16e/models/tijuana.mjs). The exporter checks seven input files against their pinned digests before attaching that link. The upstream hold applies to both versions.

## Revised Tijuana candidate

[The corrected patch, five views, receipts and repeat measurements](../../review/tijuana/revised-opencities/README.md) are on the review branch. The hold for #1291 remains in effect. Keep this version separate from the original Tijuana patch. Both add the same city paths.

Use the [pinned builder, browser and Python setup](../../docs/pipeline.md) and the two local OpenCities revisions described below. Check out `atlas/oc-tijuana-refinements` with the local branch `atlas/tijuana-refinements` at `1b7cf19a7caaabf9c0b4712fd3b295e173f21d89`. Keep all four original patch commits and the four reviewed diffs from the [collection ledger](../../review/collection/checkpoints.json) available in this checkout. The new export runs separately so its Tijuana patch cannot overwrite an earlier build.

In a fresh local checkout, regenerate the four historical diffs first. Skip this block when they already exist and match the ledger. It compares an existing file before accepting it and leaves a differing file in place.

```sh
set -e
root="$PWD"
git worktree add --detach work/clean-verify 0cd8301983380bdc3af1bb14b3cc451f9b761e17
(
  cd work/clean-verify
  mkdir -p work "$root/work/exports/opencities"
  ln -s "$root/work/oc" work/oc
  npm ci --ignore-scripts
  npm run build
  for id in tijuana mexicali ensenada playas-de-rosarito; do
    npm run opencities -- "$id"
    path="work/exports/opencities/$id.patch"
    if test -e "$root/$path"; then
      cmp "$path" "$root/$path"
    else
      cp "$path" "$root/$path"
    fi
  done
)
```

Now build the corrected export twice and open it with the native engine.

```sh
set -e
root="$PWD"
git worktree add --detach work/clean-pinned 1b7cf19a7caaabf9c0b4712fd3b295e173f21d89
(
  cd work/clean-pinned
  mkdir -p work
  ln -s "$root/work/oc" work/oc
  export NEXT_TELEMETRY_DISABLED=1 CHANNEL=chromium
  npm ci --ignore-scripts
  npm run build
  npm run opencities -- tijuana --receipt
  sha256sum work/exports/opencities/tijuana.patch >work/first-hash
  npm run opencities -- tijuana --receipt
  sha256sum --check work/first-hash
  "$root/.venv/bin/python" pipeline/oc-worktree.py tijuana
  "$root/.venv/bin/python" pipeline/oc-engine.py tijuana --record
  "$root/.venv/bin/python" pipeline/oc-speed.py tijuana --record
  preview="work/oc-preview/tijuana-$(cut -c1-12 work/first-hash)"
  for n in 2 3; do
    "$root/.venv/bin/python" pipeline/oc-speed.py tijuana
    cp "$preview/.cache/atlas-sizes.json" "work/sizes-$n.json"
  done
)
node pipeline/package-patch.mjs tijuana --revision work/clean-pinned
.venv/bin/python pipeline/verify_patches.py --revision tijuana work/clean-pinned --record
npm test
```

The uncompressed diff must match both exports. The harness uses the local browser and may produce different measurements and captures across runs. Inspect the updated receipts before retaining any changes.

## Review files

These links are immutable checkpoints in this repository. Each compressed patch targets only `places/mx/<id>/` at [OpenCities 1fa64e2](https://github.com/william-wei-zhu/opencities/tree/1fa64e24ff311b095699b372ec57b5050f212b74). The source and patch commits are also in the [collection ledger](../../review/collection/checkpoints.json).

| Place | Atlas review | Native export | Local status |
| --- | --- | --- | --- |
| Tijuana | [7268f15](https://github.com/chekos/baja-california-3d/tree/7268f1509826d5faacc543a3cb3a1fd308165eb9/review/tijuana) | [64c155c](https://github.com/chekos/baja-california-3d/blob/64c155c4f198502ebd6c705698f4a569061d93d1/contributions/opencities/tijuana.patch.gz) | Hold for #1291 |
| Mexicali | [01ec423](https://github.com/chekos/baja-california-3d/tree/01ec4238f4f61dea5f27dab58c05866b0e015bc6/review/mexicali) | [40b74e0](https://github.com/chekos/baja-california-3d/blob/40b74e0d902839ed75f72f84eb99cfe4bb57aa30/contributions/opencities/mexicali.patch.gz) | Review only |
| Ensenada | [efea52e](https://github.com/chekos/baja-california-3d/tree/efea52ec9ca7231a046d5fc42a7fad7d4e87b6e5/review/ensenada) | [c437c40](https://github.com/chekos/baja-california-3d/blob/c437c40c520f223cb21a3132b3cdc768fad71aba/contributions/opencities/ensenada.patch.gz) | Review only |
| Playas de Rosarito | [3b47d6b](https://github.com/chekos/baja-california-3d/tree/3b47d6b9585772e1a0bbe9cb7c372253eeac8386/review/playas-de-rosarito) | [eec4a1a](https://github.com/chekos/baja-california-3d/blob/eec4a1ad4088e11a69ed4c06fd49d0d60098c7ca/contributions/opencities/playas-de-rosarito.patch.gz) | Review only |
| Valle de Guadalupe | [Regional review](../../review/valle-de-guadalupe/README.md) | [No patch](valle-de-guadalupe.md) | Regional kind ineligible |

## Duplicate and compatibility check

The 30 December 2026 recheck at 00:27 UTC found 345 entries in the [live index](https://opencities.dev/places/index.json), SHA-256 `d26855723a50e1b7431dca8043c1883cc632291255f4aba6ee8cc1956c863563`. None of the seven names below matched. The [Mexico folder at 145d469](https://github.com/william-wei-zhu/opencities/tree/145d4691994e1230d36629960825926c5ed41200/places/mx) still listed only Mexico City. Searches of open issues and pull requests across both projects returned only #1291. The five area names had no matching branch names. The México 3D directory stayed at the revision below.

The [contributor instructions](https://github.com/william-wei-zhu/opencities/blob/145d4691994e1230d36629960825926c5ed41200/CONTRIBUTING.md) and [agent guide](https://github.com/william-wei-zhu/opencities/blob/145d4691994e1230d36629960825926c5ed41200/AGENTS.md) changed after our second checkout. The new reporting requirement concerns app changes and exempts city and landmark contributions. The package lock, place checker and site speed and readiness scripts have matching Git object IDs at both revisions. We ran compatibility checks on the two pins below. The latest revision was inspected remotely only.

Checked on 29 December 2026 at 22:11 UTC. The [live index](https://opencities.dev/places/index.json) had 340 entries. None matched Tijuana, Mexicali, Ensenada, Rosarito, Valle de Guadalupe, Francisco Zarco or Villa de Juárez. Its response SHA-256 was `b76551c1c89bbe83a6c97c14d53a9fcf9f6491ec1dee30eb728412d300247da5`. A missing map does not prove that work is unclaimed.

The same names were searched in open issue and PR titles, bodies and comments. The only match was the Tijuana issue above. None of the five slugs was found in upstream branch names. The [later tree](https://github.com/william-wei-zhu/opencities/tree/d01d83dd73e8633dc8fde42636179773376f1bde/places/mx) listed Mexico City. The place eligibility module had the same blob ID, `94f17d927251c537f0b5ca4a9baa2283d773bba2`, in both revisions. The [checker](https://github.com/william-wei-zhu/opencities/blob/d01d83dd73e8633dc8fde42636179773376f1bde/packages/opencities/src/check.mjs) and the [contribution instructions](https://github.com/william-wei-zhu/opencities/blob/d01d83dd73e8633dc8fde42636179773376f1bde/CONTRIBUTING.md) changed. Neither branch names nor searches establish exclusive rights to work on a city.

At [México 3D 1031738](https://github.com/CoyStan/mexico-3d/tree/10317389e51ce548bdc5648c9814126e31ce130b/cities) there were no matching registry entries, open issues, pull requests or area slugs in branch names. This is a separate registry that allows overlapping projects. Its [drafts](../mexico-3d) require approved public viewer URLs.

Recheck the live index, latest contribution rules, directory, claims and pull requests before any later external contact or submission. Get the project owner's approval first. File checks are only part of the upstream process. Review timing, the complete site tour and full readiness in a suitable environment. No claim, comment, PR or deployment is part of these exports.

## Combined check on the later checkout

All four independent exports reproduced byte for byte from the shared builder. Each archive passed a Git application check against the original pin. In a local [d01d83d checkout](https://github.com/william-wei-zhu/opencities/tree/d01d83dd73e8633dc8fde42636179773376f1bde), all four applied together. The staged 88 paths matched the reviewed file lists. Each per-city Git diff retained its checksum. The native place and neighborhood checks passed for each city. See the [machine-readable record](../../review/collection/patches.json).

The script uses a detached local worktree with the same package lock as the original pin. Its sparse checkout includes the small example indexes the neighborhood check needs. Keep the candidate branches available locally. With the dependencies, four generated patch files and two revisions present, rerun with

```sh
git -C work/oc fetch --no-tags --depth=1 --filter=blob:none origin d01d83dd73e8633dc8fde42636179773376f1bde
python3 pipeline/verify_patches.py
```

This writes to `work/collection/`. The combined worktree is for compatibility checks only. It does not combine the four city changes into a contribution. Browser checks and speed trials use the original pin.

## What ran in the sparse worktrees

The [workspace record](../../review/collection/fixtures.json) covers the four patches together on `d01d83d`. The three upstream test suites ran unmodified. In the wider checkout, 340 upstream place entries plus four candidates supplied the catalog. To limit downloads, only 30 existing scenes and four candidate scenes were checked out.

| Upstream workspace | Passed | Total | Limitation |
| --- | ---: | ---: | --- |
| Engine | 1,361 | 1,362 | The global elevation test tries every scene. It encountered the missing Bariloche file. |
| Live service | 21 | 21 | Local tests only. |
| Site | 650 | 652 | Two existence checks expect branded mail and translated link images outside the checkout. |
| Site type checks | Pass | | Includes the site scripts. |

A separate checkout containing only those 34 complete scenes passed all 11 unmodified grid tests, including elevation. These are repeated tests and are excluded from the sum above. We also verified the 21 expected image paths and blob IDs against the pinned Git tree without copying those images. The original results remain incomplete. No fixture was fabricated and no test was edited.

With the dependencies and patches from the previous section present, `python3 pipeline/fixtures.py` creates two detached sparse worktrees, verifies the patch lists and hashes, and runs the workspaces independently. It also runs the grid file against the smaller catalog. The upstream tests use local Git repositories and one shallow read of a public pull request. The logs appear in `work/oc-suite/`. To refresh the result after inspection, use `--record`. This preserves failures and exits with a nonzero status for any incomplete check.

This supplements the earlier per-city checks. The site badge tour still depends on hosted avatars outside the repository license. The open engine separately verified each of the twenty city stops. See [speed tests](../../review/collection/native.md) before preparing any submission.
