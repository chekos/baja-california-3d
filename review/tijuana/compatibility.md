# Tijuana compatibility notes

## Independent viewer

The [five stops](README.md) pass the local browser review. The [hardware and software conditions](browser.json) matter. This is a software graphics environment with one local load per viewport. A phone capture is an emulation. The independent viewer measured 594 ms to first render submission on the phone-sized viewport, 919 ms for scene preparation and a 355 ms longest startup task. The desktop measurements were 1,197 ms, 2,714 ms and 622 ms, respectively. The startup stalls remain a performance target. No production URL is required to reproduce this review.

## OpenCities

[Current status and review images](https://github.com/chekos/baja-california-3d/tree/e4b6c0eab4f25e8c8608bc1c13ac9b9bcd94b3b5/review/upstream/tijuana). The separate [Tijuana issue #1411](https://github.com/william-wei-zhu/opencities/issues/1411) discloses the earlier [#1291](https://github.com/william-wei-zhu/opencities/issues/1291). The independent candidate still needs the official speed test, the walk and badge, and review. The rest of this section records the earlier export.

The [patch receipt](opencities.json) gives the exact file list and digest. The prepared diff contains only files under `places/mx/tijuana/`. It was built by upstream revision [1fa64e2](https://github.com/william-wei-zhu/opencities/tree/1fa64e24ff311b095699b372ec57b5050f212b74). Rechecking it in a detached local worktree incorporating [5ebfd7c](https://github.com/william-wei-zhu/opencities/tree/5ebfd7c28645ceb34de2ef5cf8a122fd2f37b4ff) left its contents intact. Neither checkout was pushed.

- The upstream checker and Git application check passed. The upstream exporter retained 29,870 buildings and 2,938 mapped trees. Its own estimation rules add trees and estimate 1,288 building heights. The independent viewer preserves unknown height as null.
- The native checker estimates 56,533,606 bytes of geometry against its 250 MB limit. The compressed opening files it checks total 1,257,244 bytes. A streamed load can select a different subset.
- The importer flagged a discrepancy for Las Torres. Both [tower 49076](https://www.skyscrapercenter.com/building/grand-hotel-tijuana/49076) and [tower 49075](https://www.skyscrapercenter.com/building/torres-de-aguacaliente/49075) have a published 89.9 m architectural height. The original OSM tags of 110 m remain in the snapshot. The authored model uses the published height.
- [The SIZES diagnostic](speed.json) was run on the final patch on a local static build with Chromium 158.0.8127.0, SwiftShader, a 390 × 844 CSS viewport, DPR 2 and 4× CPU throttling on Linux x64. Observed 1,101 ms to open, 3,539 ms to complete, 60 MB of shapes, 66 MB of page memory and 0.96 MB of opening JSON data. The 223 ms pause exceeds the 200 ms target. Full readiness remains unverified.
- An earlier trial of `npm run ready -- mx/tijuana` passed names, neighbors, place checks and type checking. The full upstream suite failed in the sparse checkout. For example, the global grid test reads every city's scene. A complete site run would require unrelated assets left out of this bounded review.
- That readiness attempt reached a six-minute local cutoff during its browser phase. A separate trial of the site tour stopped at the avatar chooser. The optional avatar media have distinct licensing terms and are excluded from this integration.
- [The native camera check](engine.json) loaded each detailed model and located all five stops via the open engine in a fresh, pinned worktree. These captures retain attribution. The camera check does not establish completion of the site's avatar-based badge. A 38 m difference between the CECUT anchor and the engine's bounding-box center reflects the eastward extent of the main museum buildings.
- The first export omitted the inland ground mask that the upstream CLI supplies outside the scene builder. That hid streets and parks. This version restores the mask, blends foundation levels into neighboring grid cells and keeps generated trees off those foundations. A visual inspection of the stadium prompted the last two changes. The original grid and all mapped trees are preserved.
- The final patch passed per-place validation, neighbors and site type checks in a second review worktree including [5ebfd7c](https://github.com/william-wei-zhu/opencities/tree/5ebfd7c28645ceb34de2ef5cf8a122fd2f37b4ff).

Before submission, check live entries, issues, open PRs and the latest contribution rules. Repeat full readiness, speed and screenshots with the complete upstream fixtures and hardware acceleration. Resolve performance, review the tour and get publication approval first.

## México 3D

[Updated registry draft including both districts](../upstream/mexico-3d/baja-tijuana.draft.json) and [the review steps](../upstream/mexico-3d/README.md). The original draft below covers the five-stop study.

The [draft](../../contributions/mexico-3d/baja-tijuana.draft.json) was checked against [the pinned registry schema](https://github.com/CoyStan/mexico-3d/blob/10317389e51ce548bdc5648c9814126e31ce130b/spec/city.schema.json). Its one expected validation error is a null `live_url`. The [Las Torres package](../../landmarks/baja-tijuana/las-torres) passed the landmark schema and binary comparison to the build. The other four studies lack verified overall heights and remain in the independent atlas. The registry still requires an approved public site.
