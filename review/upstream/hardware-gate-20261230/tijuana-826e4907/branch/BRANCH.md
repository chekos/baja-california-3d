# Tijuana green branch packet

This is the green Tijuana branch. Ready was not rerun.

| Item | Value |
| --- | --- |
| Issue | [#1411](https://github.com/william-wei-zhu/opencities/issues/1411) |
| Overlap | [#1291](https://github.com/william-wei-zhu/opencities/issues/1291), not contacted |
| Local branch | `baja/tijuana` |
| Intended fork branch | `chekos/tijuana` |
| Base | `bd4f234d9a0c56859c179008899c92a8d1ac2852` |
| Commit | `826e4907470edd5b1f2ae46fcbcb55e04248e8c1` |
| Place tree | `179dd644b456fb4fe4c1b74291b5c9ac51257e66` |
| Files | 22, hashes match `contributions/opencities/candidates/tijuana/candidate.json` |
| Ready | 2026-12-30T11:12:59Z to 11:16:33Z, exit 0, freeze 147 ms |
| Tour | 5/5, badge “I flew around Tijuana” |

A later restage of the same tree on `6a6348770b5fb361a86bcc128bc538891ebf5f9e` failed official ready with freeze 517 ms. That red receipt stays in `../../tijuana-565b3319/`. It is not this branch.

Upstream main at this handoff is `129f44e057dee7d18620e83b841b95b8aa991439`. The green branch stays on `bd4f234d`.

Fork push to `chekos/opencities` was refused earlier with HTTP 403 for `cursor[bot]`. Credentials were not changed.

Apply on `bd4f234d`:

```sh
git checkout -B baja/tijuana bd4f234d9a0c56859c179008899c92a8d1ac2852
git apply --index tijuana-826e4907.diff
git commit -m "Add Tijuana, Baja California"
```

The resulting place tree must be `179dd644b456fb4fe4c1b74291b5c9ac51257e66`.
