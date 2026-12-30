# Green city branch refs

Ready was not rerun for this handoff. Each branch keeps the base pinned when its green ready ran. Upstream main at handoff is `129f44e057dee7d18620e83b841b95b8aa991439`. Main moved after those tests. The tested branches were not restaged onto the newer main.

Fork pushes to `chekos/opencities` were refused with HTTP 403 for `cursor[bot]`. Credentials were not changed. No upstream pull request was opened.

| City | Green commit | Tested base | Place tree | Packet |
| --- | --- | --- | --- | --- |
| Mexicali | `5f20d2816793dc558c3a9f6744ec86b7ab099eec` | `6a6348770b5fb361a86bcc128bc538891ebf5f9e` | `62b53e2e6a59ddcf00272fd39074b9a7dc80b69f` | `mexicali-5f20d281/` |
| Tijuana | `826e4907470edd5b1f2ae46fcbcb55e04248e8c1` | `bd4f234d9a0c56859c179008899c92a8d1ac2852` | `179dd644b456fb4fe4c1b74291b5c9ac51257e66` | `tijuana-826e4907/branch/` |
| Ensenada | `9d880bce4b0ef07ee2d36202572126f27857da58` | `da9021439ff1e51452ea404875942df13c5e748f` | `1c485983053bc065fe501be1a0c45de85d18e791` | `ensenada-9d880bce/branch/` |
| Playas de Rosarito | `cdb175728fe5eac90db2abf55c9cd3ba0993e1fc` | `da9021439ff1e51452ea404875942df13c5e748f` | `68b1c6894962e3501d5422e27a3d168cd9ee4d2a` | `rosarito-cdb17572/branch/` |

Tijuana on `6a634877`, commit `565b3319105f3c5298ad36d981acd86ffb29001a`, failed official ready with freeze 517 ms. That red receipt is kept and is not a green branch.
