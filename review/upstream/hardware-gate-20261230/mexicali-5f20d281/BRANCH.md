# Mexicali green branch packet

This is the green Mexicali branch. Ready was not rerun for this handoff.

| Item | Value |
| --- | --- |
| Issue | [#1404](https://github.com/william-wei-zhu/opencities/issues/1404) |
| Local branch | `baja/mexicali` |
| Intended fork branch | `chekos/mexicali` |
| Base | `6a6348770b5fb361a86bcc128bc538891ebf5f9e` |
| Commit | `5f20d2816793dc558c3a9f6744ec86b7ab099eec` |
| Place tree | `62b53e2e6a59ddcf00272fd39074b9a7dc80b69f` |
| Files | 22, hashes match `contributions/opencities/candidates/mexicali/candidate.json` |
| Ready | 2026-12-30T12:03:27Z to 12:07:00Z, exit 0, freeze 118 ms |
| Tour | 5/5, badge “I flew around Mexicali” |

The ready was pinned to `6a634877` at the start of that run. Upstream main at this handoff is `129f44e057dee7d18620e83b841b95b8aa991439`. The tested branch stays on `6a634877`.

Fork push to `chekos/opencities` was refused with HTTP 403 for `cursor[bot]`. Credentials were not changed.

The patch and manifest are `mexicali-5f20d281.patch`, `mexicali-5f20d281.diff`, and `manifest.json` in this folder.

Apply on `6a634877`:

```sh
git checkout -B baja/mexicali 6a6348770b5fb361a86bcc128bc538891ebf5f9e
git apply --index mexicali-5f20d281.diff
git commit -m "Add Mexicali, Baja California"
```

The resulting place tree must be `62b53e2e6a59ddcf00272fd39074b9a7dc80b69f`.
