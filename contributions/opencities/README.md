# OpenCities review candidates

## Current claims · 30 December 2026

The four independent candidate issues are [Mexicali #1404](https://github.com/william-wei-zhu/opencities/issues/1404), [Ensenada #1405](https://github.com/william-wei-zhu/opencities/issues/1405), [Playas de Rosarito #1406](https://github.com/william-wei-zhu/opencities/issues/1406) and [Tijuana #1411](https://github.com/william-wei-zhu/opencities/issues/1411). The [claim ledger](../../review/upstream/claims.json) pins the source, archive and checksums for each. No issue is evidence that a PR has passed review.

Tijuana has an existing independent claim. Our first public archive predates it, but we missed the upstream step of filing an issue before building. Our separate issue discloses the overlap. It gives us no exclusive right to the city. Respect any maintainer decision. Use the [revised archive](https://github.com/chekos/baja-california-3d/blob/59042253730cce77bce669fca2d89888b03ea874/contributions/opencities/tijuana-refinements.patch.gz) for this candidate.

## Historical preflight · superseded by the claim ledger

[Issue #1291](https://github.com/william-wei-zhu/opencities/issues/1291) was opened on 29 December 2026 at 20:45 UTC by another contributor to build `mx/tijuana`. It remained open at the 00:00 UTC check on 30 December 2026. The independent Tijuana study and its local export remain available here. After the existing work lands, compare the result and identify whether any independently verified corrections or separate landmark improvements would be useful.

The [revised Tijuana study](https://github.com/chekos/baja-california-3d/tree/68a4e591ccacba8575da8c8716f4b09d5f2e9cf9/review/alignment) changes the positions of four tower supports and three stadium buildings. The historical patches and measurements below remain tied to their original commits. Rebuilding Tijuana now uses the [corrected model source](https://github.com/chekos/baja-california-3d/blob/5e82310c990ddfd53638c0f4e93708fc92f4a16e/models/tijuana.mjs). The exporter checks seven input files against their pinned digests before attaching that link. The current issue covers the revised geometry.

## Review files

These links are immutable checkpoints in this repository. Each compressed patch targets only `places/mx/<id>/` at [OpenCities 1fa64e2](https://github.com/william-wei-zhu/opencities/tree/1fa64e24ff311b095699b372ec57b5050f212b74). The source and patch commits are also in the [collection ledger](../../review/collection/checkpoints.json).

| Place | Atlas review | Native export | Local status |
| --- | --- | --- | --- |
| Tijuana | [7268f15](https://github.com/chekos/baja-california-3d/tree/7268f1509826d5faacc543a3cb3a1fd308165eb9/review/tijuana) | [64c155c](https://github.com/chekos/baja-california-3d/blob/64c155c4f198502ebd6c705698f4a569061d93d1/contributions/opencities/tijuana.patch.gz) | Original export, superseded |
| Mexicali | [01ec423](https://github.com/chekos/baja-california-3d/tree/01ec4238f4f61dea5f27dab58c05866b0e015bc6/review/mexicali) | [40b74e0](https://github.com/chekos/baja-california-3d/blob/40b74e0d902839ed75f72f84eb99cfe4bb57aa30/contributions/opencities/mexicali.patch.gz) | Review only |
| Ensenada | [efea52e](https://github.com/chekos/baja-california-3d/tree/efea52ec9ca7231a046d5fc42a7fad7d4e87b6e5/review/ensenada) | [c437c40](https://github.com/chekos/baja-california-3d/blob/c437c40c520f223cb21a3132b3cdc768fad71aba/contributions/opencities/ensenada.patch.gz) | Review only |
| Playas de Rosarito | [3b47d6b](https://github.com/chekos/baja-california-3d/tree/3b47d6b9585772e1a0bbe9cb7c372253eeac8386/review/playas-de-rosarito) | [eec4a1a](https://github.com/chekos/baja-california-3d/blob/eec4a1ad4088e11a69ed4c06fd49d0d60098c7ca/contributions/opencities/playas-de-rosarito.patch.gz) | Review only |
| Valle de Guadalupe | [Regional review](../../review/valle-de-guadalupe/README.md) | [No patch](valle-de-guadalupe.md) | Regional kind ineligible |

## Duplicate and compatibility check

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
