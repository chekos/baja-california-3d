# Playas de Rosarito branch packet

This is the already tested green branch. Ready was not rerun.

| Item | Value |
| --- | --- |
| Issue | [#1406](https://github.com/william-wei-zhu/opencities/issues/1406) |
| Local branch | `baja/playas-de-rosarito` |
| Intended fork branch | `chekos/playas-de-rosarito` |
| Base | `da9021439ff1e51452ea404875942df13c5e748f` |
| Commit | `cdb175728fe5eac90db2abf55c9cd3ba0993e1fc` |
| Place tree | `68b1c6894962e3501d5422e27a3d168cd9ee4d2a` |
| Files | 22, hashes match `contributions/opencities/candidates/playas-de-rosarito/candidate.json` |
| Ready | 2026-12-30T11:40:45Z to 11:44:14Z, exit 0, freeze 134 ms |
| Tour | 5/5, badge “I flew around Playas de Rosarito” |

Upstream main at this handoff is `129f44e057dee7d18620e83b841b95b8aa991439`. That later main was not used as the base. The tested branch stays on `da902143`.

Fork push to `chekos/opencities` was refused with HTTP 403 for `cursor[bot]`. Credentials were not changed.

Apply on `da902143`:

```sh
git checkout -B baja/playas-de-rosarito da9021439ff1e51452ea404875942df13c5e748f
git apply --index playas-de-rosarito-cdb17572.diff
git commit -m "Add Playas de Rosarito, Baja California"
```

The resulting place tree must be `68b1c6894962e3501d5422e27a3d168cd9ee4d2a`. The commit SHA will differ unless the same author, committer, and timestamp are reused. The exported patch `playas-de-rosarito-cdb17572.patch` records commit `cdb175728fe5eac90db2abf55c9cd3ba0993e1fc`.
