# Second Mexicali ready, 30 December 2026

The first red ready and the later green London comparison stay in the parent folder. This folder is the one fresh ready on current main.

## Restage

Current main is `75cc6b75b4a0ff63c84cad245f005bca37e231b4`.

`pipeline/stage-candidate.sh --reviewed-main` refused: `AGENTS.md` and `BUILDING.md` changed. Those files were reviewed before the candidate was applied:

- `AGENTS.md` adds that a shared style takes the country's usual roofs. The pull-request rules are otherwise the same.
- `BUILDING.md` adds the divided-road lesson and the furnished-square lesson.
- `.agents/skills/submit-pr/SKILL.md`, `ready.mjs`, `speed.mjs`, `pull-request.mjs`, `next.config.ts`, and `package-lock.json` are unchanged.
- Live index has 354 places. Mexicali, Tijuana, Ensenada, and Playas de Rosarito are absent. Issues #1404, #1411, #1405, #1406, and #1291 are open with 0 comments. No matching open pull request.

The exact 22-file candidate was then applied with `pipeline/candidate.py`. Place tree `62b53e2e6a59ddcf00272fd39074b9a7dc80b69f`. Candidate commit `a01fe5f8a37e19541792999bf4cd9b81d4f97dfb` on base `75cc6b75b4a0ff63c84cad245f005bca37e231b4`.

## Ready

Started 2026-12-30T10:06:03Z, finished 2026-12-30T10:09:56Z. Exit 1. Did not print Ready.

Renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)`.

| Place | Opens ms | All in ms | Longest freeze ms | Shapes MB | Page MB | Data to open MB | M triangles | Draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| mx/mexicali | 1483 | 3391 | **538** | 48 | 23 | 0.17 | 0.3 | 24 |

Limit exceeded: longest freeze 538 ms, at most 200. Opens, shapes, page, and data stayed inside their limits.

## Investigation, without another ready or speed run

The freeze is the longest `longtask` after the city mount starts. It is a time, not a size.

Geometry barely moved from the first hardware run: 0.29 M triangles and 23 draws then, 0.30 M triangles and 24 draws now. Shapes went from 47 MB to 48 MB. Those sizes remain far under 250 MB. The unchanged 22 files do not add a large new mesh.

The same candidate already measured 148 ms freeze on the later stock speed run. The two ready runs measured 623 ms and 538 ms. That spread is measurement variance, not a stable city-size failure.

Two environment facts sit beside this ready:

1. The previous visible Chrome tour window was still open on `/mexicali`. When Next restarted at 2026-12-30T10:05:50Z, that tab requested `/mexicali?building=w194043382` before ready started. Ready itself still launches its own Playwright Chrome.
2. After ready, the machine load averages were 8.61, 9.42, and 8.06 on 6 cores, and the leftover Chrome GPU helper was still busy.

The new engine also paints Mexican roof and tank defaults on this `style: city` place. The new pictures show those roofs and black tanks. That is a visual change from current main, not a candidate edit.

No second ready and no second speed run were made.

## Gate

Not ready. Other cities were not started. No upstream pull request was opened.
