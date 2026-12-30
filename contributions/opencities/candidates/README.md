# City candidates for OpenCities

Each directory identifies a single proposed branch in a fork of [OpenCities](https://github.com/william-wei-zhu/opencities). A Git tree and hashes identify the **exact content**. A proposed branch is not a submitted pull request. See the [claims and upstream checks](../../../review/upstream/README.md) and the per-place evidence before submitting anything.

| Place | Issue | Proposed branch |
| --- | --- | --- |
| Mexicali | [#1404](https://github.com/william-wei-zhu/opencities/issues/1404) | `baja/mexicali` |
| Ensenada | [#1405](https://github.com/william-wei-zhu/opencities/issues/1405) | `baja/ensenada` |
| Playas de Rosarito | [#1406](https://github.com/william-wei-zhu/opencities/issues/1406) | `baja/playas-de-rosarito` |
| Tijuana | [#1411](https://github.com/william-wei-zhu/opencities/issues/1411) | `baja/tijuana` |

Tijuana overlaps the earlier open [#1291](https://github.com/william-wei-zhu/opencities/issues/1291). The independent candidate makes no claim of exclusivity. Respect the maintainers’ decision about duplicates. New atlas experiments belong in their own branch.

## Reproduce a candidate

Use a complete checkout of this atlas with its remote branches fetched. The archive is read from its recorded Git commit. This avoids a second copy of the city data and keeps the initial export unchanged. The small `credits.diff` pins each model reference, includes the MIT notice and records source limitations. It also gives each landmark a documented OpenCities `facing` direction taken from its atlas camera. Without it, a close opening view can leave the next selection looking down at a small portion of the roof. The checker verifies the original compressed and decompressed archive, applies both diffs in a temporary repository, then verifies every output byte and the place tree.

```sh
git fetch origin '+refs/heads/atlas/oc-*:refs/remotes/origin/atlas/oc-*'
python3 pipeline/candidate.py mexicali --out /tmp/mexicali.patch
```

Use a separate, clean OpenCities checkout on the latest main. Check the place directory, the live index, open claims and PRs again. If the recorded base changed, review the new instructions and repeat the checks there. For example, in that checkout run

```sh
git switch -c baja/mexicali upstream/main
git apply --check --index /tmp/mexicali.patch
git apply --index /tmp/mexicali.patch
git diff --cached --check
git diff --cached --stat
git commit -m 'Add Mexicali, Baja California'
git rev-parse HEAD:places/mx/mexicali
npm run ready -- mx/mexicali
```

Compare the printed subtree to `placeTree` in `candidate.json`. Follow the upstream [submission instructions](https://github.com/william-wei-zhu/opencities/blob/main/.agents/skills/submit-pr/SKILL.md), including an actual Ready result, full tour, source and picture review, before opening a pull request. The commands here do not push a branch, contact anyone or change a deployment.
