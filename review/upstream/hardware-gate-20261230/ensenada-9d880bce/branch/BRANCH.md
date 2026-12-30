# Ensenada branch packet

This is the already tested green branch. Ready was not rerun.

| Item | Value |
| --- | --- |
| Issue | [#1405](https://github.com/william-wei-zhu/opencities/issues/1405) |
| Local branch | `baja/ensenada` |
| Intended fork branch | `chekos/ensenada` |
| Base | `da9021439ff1e51452ea404875942df13c5e748f` |
| Commit | `9d880bce4b0ef07ee2d36202572126f27857da58` |
| Place tree | `1c485983053bc065fe501be1a0c45de85d18e791` |
| Files | 22, hashes match `contributions/opencities/candidates/ensenada/candidate.json` |
| Ready | 2026-12-30T11:27:27Z to 11:30:57Z, exit 0, freeze 105 ms |
| Tour | 5/5, badge “I flew around Ensenada” |

Upstream main at this handoff is `129f44e057dee7d18620e83b841b95b8aa991439`. That later main was not used as the base. The tested branch stays on `da902143`.

Fork push to `chekos/opencities` was refused with HTTP 403 for `cursor[bot]`. Credentials were not changed.

Apply on `da902143`:

```sh
git checkout -B baja/ensenada da9021439ff1e51452ea404875942df13c5e748f
git apply --index ensenada-9d880bce.diff
git commit -m "Add Ensenada, Baja California"
```

The resulting place tree must be `1c485983053bc065fe501be1a0c45de85d18e791`. The commit SHA will differ unless the same author, committer, and timestamp are reused. The exported patch `ensenada-9d880bce.patch` records commit `9d880bce4b0ef07ee2d36202572126f27857da58`.
