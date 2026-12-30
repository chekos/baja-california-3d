# Mexicali hardware-gate pilot, 30 December 2026

Public data only. macOS cloud VM. No paid add-ons, no new credentials, no deployment, no upstream pull request, fork, or issue comment.

## Pins

| Item | Value |
| --- | --- |
| Atlas branch | `atlas/upstream-readiness` |
| Atlas commit | `e4b6c0eab4f25e8c8608bc1c13ac9b9bcd94b3b5` |
| Candidate place | `mx/mexicali` |
| Issue | [#1404](https://github.com/william-wei-zhu/opencities/issues/1404), open, 0 comments |
| Unchanged 22-file tree | `62b53e2e6a59ddcf00272fd39074b9a7dc80b69f` |
| Candidate diff SHA-256 | `efafb51ffbab2beb24c8f2546c491ce14efb186830a59e6d79415bb22e5e3424` |
| First staged base | `8922693fa82557b454f6c1d50f6b383d320a60e4` |
| First local candidate commit | `6ea3ce0e2a70069800a3de568a206db2e02b6406` |
| Main at gate time | `871bd65bae2a0cc0091efa1b5c84db54c338032d` |
| Local merge commit used for the gate | `bcf38569f53687f45dd6dd0618a830ed99a03965` |

The 22 file SHA-256 values still match `contributions/opencities/candidates/mexicali/candidate.json` after the main merge. Live index still has 349 entries and no `mx/mexicali`. No matching Mexicali pull request.

## Preflight

Hardware and avatar DNS were checked before the city gate.

- Machine: Apple Virtual Machine, Apple M5 Pro (Virtual), 6 cores, 10 GB, macOS 26.6.2, Darwin 25.6.0 arm64
- GPU: `AppleParavirtGPU`, Metal plugin `AppleParavirtGPUMetalIOGPUFamily`
- Chrome: 159.0.8154.113, headed tab available
- Headed and headless WebGL unmasked renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)`
- This is Metal, not SwiftShader
- Blob host `3aab9avraqevzutu.public.blob.vercel-storage.com` resolved to `54.177.0.186` in 29.2 ms at 09:06 UTC
- Local Next rewrite `http://127.0.0.1:3517/avatars/a.glb` returned HTTP 200, 1,320,148 bytes, `model/gltf-binary` after Next started at 2026-12-30T09:19:24Z
- Recheck at 2026-12-30T09:47:33Z: DNS still `54.177.0.186`; `https://opencities.dev/avatars/a.glb`, the blob URL, and the local rewrite all returned HTTP 200, 1,320,148 bytes, `model/gltf-binary`
- No avatar files were copied into this repository

## Main moved during the run

`npm run ready` first refused because main moved from `8922693f` to `871bd65b`. Review of that range:

- New places: `np/bhaktapur`, `np/dolakha`. Mexicali still absent.
- Gate scripts `ready.mjs`, `speed.mjs`, `pull-request.mjs`, `AGENTS.md`, submit-pr skill, `next.config.ts`, and `package-lock.json` were unchanged.
- `BUILDING.md` blob changed from `42a599e9` to `5f4b2a08` by one added lesson: a divided road makes one junction.
- `pipeline/stage-candidate.sh --reviewed-main` refuses that changed blob. A restage on the shared clone would also refuse because `refs/heads/baja/mexicali` already exists. The stock `ready.mjs` recovery was used instead: `git pull --no-rebase` of current main, then `npm install` and `prepare-data`. The 22 candidate files stayed unchanged.

## Stock ready

Started 2026-12-30T09:21:08Z, finished 2026-12-30T09:24:48Z. Exit 1. Did not print Ready.

- names, neighbors, check, typecheck, tests: passed
- pictures: six site pictures written
- speed inside ready: **failed**

Ready speed, phone profile, Chrome 159, Metal:

| Place | Opens ms | All in ms | Longest freeze ms | Shapes MB | Page MB | Data to open MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| mx/mexicali | 1355 | 2530 | **623** | 47 | 22 | 0.17 |

Limit exceeded: longest freeze 623 ms, at most 200.

Renderer line: `Measured on Apple M5 Pro (Virtual), Darwin 25.6.0 arm64, chrome 159.0.8154.113, graphics: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)`

Advisories kept: five landmarks have no Wikidata number; La Chinesca and the cathedral are 183 m apart.

## Stock speed, with London comparison

Because the ready speed failed, the stock comparison ran once. Started 2026-12-30T09:26:46Z, finished 2026-12-30T09:27:12Z. Exit 0.

| Place | Opens ms | All in ms | Longest freeze ms | Shapes MB | Page MB | Data to open MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| mx/mexicali | 545 | 1480 | 148 | 47 | 22 | 0.17 |
| gb/london | 1059 | 6790 | 102 | 203 | 117 | 1.74 |

Both within every limit on this later run. Same renderer. The original ready result is kept as the gate result. Ready was not rerun to chase a pass.

## Tests

`npm test` after the tour, for counts only:

- opencities: 1469 pass, 0 fail
- opencities-live: 21 pass, 0 fail
- site: 678 pass, 0 fail

## Visible five-stop tour

Visible Chrome tab at `http://127.0.0.1:3517/mexicali`. Multiplayer left off. No avatar chooser appeared on this run; the tour started and checked off stops on arrival.

| Stop | Landmark | Building | Count after arrival |
| --- | --- | --- | --- |
| 1 | Umbral de La Chinesca | w1230836990 | 1 of 5 |
| 2 | Catedral de Guadalupe | w558315991 | 2 of 5 |
| 3 | Escuela Cuauhtémoc | w373200189 | 3 of 5, then inspected again |
| 4 | Rectoría de la UABC | w194026755 | 4 of 5 |
| 5 | Plaza Calafia | w194043382 | 5 of 5 |

Each landmark was opened separately after the fifth visit. The dialog said **You visited all five!** The badge image `/badges/mexicali.jpg` decoded at 2400×1260 and reads “I flew around Mexicali” with the five names. Tour times are in `tour-keep/tour-log.txt`, starting 2026-12-30T09:41:06Z.

## Gate outcome

Not green. The official `npm run ready -- mx/mexicali` result remains **Not ready** because the first hardware speed measurement exceeded the 200 ms pause limit. The later stock speed run passed, the six pictures exist, and the visible tour reached the badge. Coordinator handles any upstream pull request.

## Remaining issues

1. Ready speed pause 623 ms against 200 ms. Later speed pause 148 ms. Cause of the first pause is not identified.
2. Packet blob check cannot restage on `871bd65b` until `BUILDING.md` is reviewed into a new packet.
3. Wikidata advisories and the 183 m Chinesca/cathedral spacing remain.
4. Owner review of this hardware run is still needed.
5. No upstream pull request was opened.

## Second ready on current main

A later fresh ready on `75cc6b75b4a0ff63c84cad245f005bca37e231b4` is in `ready2-75cc6b75/`. It also printed Not ready: longest freeze 538 ms. The first red result above is unchanged.

## Isolated ready on bd4f234d

After the leftover tour Chrome was gone and the idle simulator was shut down, one clean ready on `bd4f234d9a0c56859c179008899c92a8d1ac2852` is in `ready3-bd4f234d/`. The original 22-file candidate still printed Not ready: longest freeze 448 ms. That red receipt is kept.

## Smaller candidate

A separate candidate, `6bbcb8c271be2c8035f2613dc5d442495a3b44a7`, keeps the same map and five landmarks and drops 14,772 farther anonymous houses. Its official ready printed Ready: freeze 75 ms, shapes 25 MB. The visible tour reached 5/5 and the badge. Receipts are in `small-6bbcb8c2/`. No upstream pull request was opened.

## Tijuana

Tijuana `#1411` was staged on the same `bd4f234d` base. The exact 22-file tree `179dd644b456fb4fe4c1b74291b5c9ac51257e66` printed Ready: freeze 147 ms. The visible tour reached 5/5 and the badge. Receipts are in `tijuana-826e4907/`. Issue `#1291` remains a separate claim. After the Tijuana tour, main moved to `da902143`.

## Ensenada

Ensenada `#1405` was staged on `da902143` after the packet `AGENTS.md` blob was refreshed. The exact 22-file tree `1c485983053bc065fe501be1a0c45de85d18e791` printed Ready: freeze 105 ms. The visible tour reached 5/5 and the badge. Receipts are in `ensenada-9d880bce/`.

## Playas de Rosarito

Rosarito `#1406` was staged on the same `da902143` base. The exact 22-file tree `68b1c6894962e3501d5422e27a3d168cd9ee4d2a` printed Ready: freeze 134 ms. The visible tour reached 5/5 and the badge. Receipts are in `rosarito-cdb17572/`. No upstream pull request was opened.
