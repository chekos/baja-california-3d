# Smaller Tijuana branch packet

This is the smaller Tijuana branch that printed Ready on `2e8c2c9a`. It is not the dense tree.

| Item | Value |
| --- | --- |
| Issue | [#1411](https://github.com/william-wei-zhu/opencities/issues/1411) |
| Overlap | [#1291](https://github.com/william-wei-zhu/opencities/issues/1291), not contacted |
| Local branch | `baja/tijuana-small` |
| Intended fork branch | `chekos/tijuana` |
| Base | `2e8c2c9aa599e3a1d2958c616d86f115af7de1f5` |
| Commit | `945058d32d2dcfd101595861495e38a17b0c3015` |
| Commit tree | `8f514c1f2e1289ef565d132ba4ff7a18cc815f11` |
| Place tree | `96ba169798d258ace91a16751aacd4154120c516` |
| Files | 22 |
| Ready | 2026-12-30T12:58:43Z to 13:02:15Z, exit 0, freeze 85 ms |
| Tour | 5/5, badge “I flew around Tijuana” |

The dense green branch remains commit `826e4907` on `bd4f234d`, place tree `179dd644`. The dense red ready on `6a634877`, freeze 517 ms, remains in `../../tijuana-565b3319/`.

After this ready and tour, upstream main moved to `73c9cd1cc26bbb487add9720118fdd86c3a7c5fc`. This packet stays on `2e8c2c9a`.

Fork push to `chekos/opencities` was refused with HTTP 403 for `cursor[bot]`. Credentials were not changed.

Apply on `2e8c2c9a`:

```sh
git checkout -B baja/tijuana-small 2e8c2c9aa599e3a1d2958c616d86f115af7de1f5
git apply --index tijuana-945058d3.diff
git commit -m "Add a smaller Tijuana candidate with corrected CECUT sources"
```

The resulting place tree must be `96ba169798d258ace91a16751aacd4154120c516`. Applying this diff on a clean export of `2e8c2c9a` reproduced commit tree `8f514c1f2e1289ef565d132ba4ff7a18cc815f11`.
