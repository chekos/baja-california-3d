# OpenCities · Baja California review

30 December 2026 · **Hold all three PR updates for accelerated and visible tour checks.**

The three fork candidates change city data only. The published Baja atlas, México 3D registry and existing OpenCities PR heads are outside these changes. The [remote readback](evidence/review-snapshot.json) records the PR heads and branch ancestry. [Ensenada #1493](https://github.com/william-wei-zhu/opencities/pull/1493) was [audited](SOURCES.md#ensenada-audit-only) without changing its files.

| Existing PR | Fork candidate | Submitted tree vs candidate | Revised opening and five views |
|---|---|---|---|
| [Tijuana #1504](https://github.com/william-wei-zhu/opencities/pull/1504) | [6d76e473](https://github.com/chekos/opencities/tree/6d76e4732d159df442de710e84727b5d35ba7450/places/mx/tijuana) | [Diff](https://github.com/chekos/opencities/compare/bc5e0f74803d9f505d3d45e1eb5326ace4d3b627...6d76e4732d159df442de710e84727b5d35ba7450) | [Six images](evidence/tijuana/views.jpg) |
| [Mexicali #1484](https://github.com/william-wei-zhu/opencities/pull/1484) | [2dd7e06f](https://github.com/chekos/opencities/tree/2dd7e06f3acd37fc1794ae2a8b338eee4801cf99/places/mx/mexicali) | [Diff](https://github.com/chekos/opencities/compare/60b61947887251ceec74986555dfc3a069960411...2dd7e06f3acd37fc1794ae2a8b338eee4801cf99) | [Six images](evidence/mexicali/views.jpg) |
| [Playas de Rosarito #1494](https://github.com/william-wei-zhu/opencities/pull/1494) | [687a678a](https://github.com/chekos/opencities/tree/687a678a7662e40b919b3cda1415b76035f3e3b8/places/mx/playas-de-rosarito) | [Diff](https://github.com/chekos/opencities/compare/22fa734ed363814ebea0d90d04ca8fa48fa9575a...687a678a7662e40b919b3cda1415b76035f3e3b8) | [Six images](evidence/playas-de-rosarito/views.jpg) |

## What changed on the map

| Place | Structures | Recorded heights | From levels | Otherwise estimated | Street | About | Compressed map bytes |
|---|---:|---:|---:|---:|---:|---:|---:|
| Tijuana | 29,871 | 513 | 28,069 | 1,289 | 848 | 94 | 1,209,410 |
| Mexicali | 26,325 | 1 | 26 | 26,298 | 377 | 42 | 935,519 |
| Playas de Rosarito | 11,477 | 3 | 380 | 11,094 | 144 | 25 | 390,791 |

Each map is under the [10 MiB compressed limit](evidence/download.json). The Street and About files load separately. All 1,369 retained shops and 161 building records have [upstream extraction receipts](street-audit.json). The [name review](name-review.json) covers every final entry flagged by the upstream privacy helper. [Candidate tests](candidate-checks.json) check structure counts, source and geometry. [Engine tests](engine-checks.json) verify selection on all 15 stops, the tower and hotel bases and clearance through La Chinesca. Estimated colors, rooflines, heights and any exceptions are documented in [the source review](SOURCES.md).

### Tijuana

The [earlier view](https://raw.githubusercontent.com/chekos/baja-california-3d/4184186b7d8fbf9449a43edb0fb237c146c9c153/review/upstream/hardware-gate-20261230/tijuana-945058d3/pictures/4.jpg) had detailed towers and a reduced background. The revision restores **all 29,840 original dense rows in order**. Removing the previous models also exposes 12 other OSM outlines. Those 29,852 plain rows and 19 separate groups reconcile to 29,871 structures.

[![The two towers over their common podium](evidence/tijuana/preview-small.webp)](evidence/tijuana/preview.jpg)

The standard detail view centers on Grand Hotel Tijuana and crops out the second tower. The wider view above confirms both 89.9 m towers sit on the 20 m podium. The [six ordinary views](evidence/tijuana/views.jpg) also show the plain CECUT dome, the Casa de la Cultura outline, the separate 1988 Torre de Agua Caliente and the opening in Estadio Caliente. Cladding, decorative elements and seating from the earlier models are absent by design. The dome and the stadium fill most of their detail frames.

### Mexicali

[![Simple gate across the road in La Chinesca](evidence/mexicali/preview-small.webp)](evidence/mexicali/preview.jpg)

Compare the [submitted gate](https://raw.githubusercontent.com/chekos/baja-california-3d/8a7e4ba38dd5b04d686e58416065bfede9c10470/review/upstream/hardware-gate-20261230/mexicali-5f20d281/pictures/0.jpg), [first plain study](evidence/first-mexicali/views.jpg) and [current views](evidence/mexicali/views.jpg). The current gate has red supports, an open center and a dark stepped top. The cathedral's single tower and low nave are distinct. The school retains its footprint beside the northern map boundary. The Rectoría is a simple mass. Calafia's four sections leave the center open. The first two stops are only 186 m apart. Check both arrivals personally, even if one flight records both.

### Playas de Rosarito

[![Hotel, beach and pier](https://raw.githubusercontent.com/chekos/opencities/687a678a7662e40b919b3cda1415b76035f3e3b8/places/mx/playas-de-rosarito/preview-small.webp)](https://raw.githubusercontent.com/chekos/opencities/687a678a7662e40b919b3cda1415b76035f3e3b8/places/mx/playas-de-rosarito/preview.jpg)

[Submitted hotel](https://raw.githubusercontent.com/chekos/baja-california-3d/8a7e4ba38dd5b04d686e58416065bfede9c10470/review/upstream/hardware-gate-20261230/rosarito-cdb17572/pictures/1.jpg) · [Revised views](evidence/playas-de-rosarito/views.jpg)

The hotel detail page zooms closely into the entrance wing. The wide card above shows its relation to the separate L-shaped tower, pier and beach. Market aisles remain visible in the second stop. The park view is sparse, with mapped green space and a generic building. The extract does not establish which recent park works are complete. The civic and aquatic centers are deliberately plain silhouettes. No inferred tile bands, glazing strips, logos or historic park scene appear.

Only Rosarito includes both card sizes in the fork. The Tijuana and Mexicali cards are supplementary review pictures. The official [camera and file ledger](evidence/additional-views.json) records the original output of `site/scripts/pictures.mjs`. Nothing was composited into the scenes. The user interface and engine are from [OpenCities](https://github.com/william-wei-zhu/opencities) under its project terms. Map attribution is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. Terrain comes from Mapzen Terrain Tiles via AWS, INEGI Relieve continental 2016, USGS 3DEP, GMTED2010, SRTM and NOAA ETOPO1. Supplemental Mexicali and Rosarito footprints are from Microsoft Global ML Building Footprints under CDLA-Permissive-2.0. Rosarito's original procedural market is MIT licensed. [Per-place source and image credits](SOURCES.md) · [Verified source links](evidence/source-links.json)

## Measured results

Each place passed its own production build, place, language and neighbor checks, package tests and typecheck. The builds used the official PR selection of one changed place plus eleven sample places with Node 24. The logs retain npm's proxy configuration warning and optional GitHub-backed data failures for the developer tools and claims listing. [Reproduction notes](REPRODUCE.md) distinguish these local runs from hosted CI.

| Official mobile speed test | Tested base | Opens ms | All in ms | Longest pause ms | Shapes MB | Page MB | Opening MB | Tour |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| [Tijuana](evidence/tijuana/gate.json) | [1fd566a7](https://github.com/william-wei-zhu/opencities/tree/1fd566a70f745f06d8feba6b3712cc5cb8e8a80c) | 1,929 | 128,386 | 3,946 | 59 | 33 | 0.33 | 0/5 |
| [Mexicali](evidence/mexicali/gate.json) | [0e042441](https://github.com/william-wei-zhu/opencities/tree/0e0424416ae8077020dbd130110bf3b151e54ea8) | 2,015 | 175,241 | 6,116 | 44 | 50 | 0.19 | 0/5 |
| [Playas de Rosarito](evidence/playas-de-rosarito/gate.json) | [9e3ae367](https://github.com/william-wei-zhu/opencities/tree/9e3ae367a0b1a82c7aedb1844ef552551fb32e06) | 2,013 | 81,192 | 6,067 | 17 | 36 | 0.22 | 0/5 |

The limits are 2,000 ms to open and 200 ms for the longest pause. The other limits are 250 MB of geometry, 150 MB for the page and 2.5 MB to open. The default mobile profile uses a 390 × 844 viewport at DPR 2 and the official 4× CPU slowdown. The measurements came from Chromium 158 on Linux with SwiftShader. No physical phone or accelerated browser was available here. **The default speed result is red for all three.**

| Desktop with tour pins | Opens ms | All in ms | Longest pause ms | Shapes MB | Page MB | Opening MB |
|---|---:|---:|---:|---:|---:|---:|
| [Tijuana](evidence/tijuana/desktop.txt) | 498 | 44,366 | 2,408 | 60 | 56 | 0.34 |
| [Mexicali](evidence/mexicali/desktop.txt) | 469 | 32,337 | 3,119 | 45 | 39 | 0.19 |
| [Playas de Rosarito](evidence/playas-de-rosarito/desktop.txt) | 854 | 17,082 | 2,629 | 18 | 20 | 0.26 |

The desktop profile uses 1200 × 750 and does not enforce mobile limits. A zero exit from this diagnostic only indicates a completed measurement. The separate official visitor test reached **0/5** in each city. The site needed external avatar files and the server logged 17 failed avatar proxy requests per city with `getaddrinfo EAI_AGAIN`. Contributor icons failed separately. The official checker also warned that several landmarks lack Wikidata IDs for translation. These use their supplied local names. The generated screenshots confirm the five detail pages, while the walking tour, badge and manual mobile visit remain open.

### Comparisons and limits

- The [original accelerated receipts](evidence/before.json) match all three submitted place trees. Their official mobile opening and pause timings in milliseconds were 784 and 85 for Tijuana, 495 and 118 for Mexicali, and 530 and 134 for Rosarito. These are older Apple M5 Pro virtual Metal results for different geometry on different upstream bases. They cannot establish a performance change on the current branches.
- Earlier Linux/SwiftShader tests on `01de663c` measured [dense Tijuana](../upstream/tijuana/gate.json) at 0.81 million triangles, 29 draws and 60 MB of shapes. The restored revision measured 0.79 million, 28 draws and 59 MB while keeping every far building. The older [Mexicali](../upstream/mexicali/gate.json) and [Rosarito](../upstream/playas-de-rosarito/gate.json) receipts also include their timing failures. These earlier measurements have a different builder and engine revision.
- The [unchanged Mexico City baseline](../upstream/reference-speed.json) also exceeded the pause limit on this software renderer at 8,874 ms. The [first revised Mexicali attempt](evidence/first-mexicali/gate.json) is kept separately. A slow baseline cannot waive the gate.
- Tijuana's full run preceded the new manual privacy prompt. The same tree then passed [2,395 tests and all four fast checks](evidence/tijuana/subsequent-checks.json) and a [422-page build](evidence/tijuana/subsequent-build.txt) on `0e042441`. Its reviewed queue was reproduced using that version's official helper. The later checks did not remeasure speed.
- Rosarito's [first production build](evidence/playas-de-rosarito/earlier-build.txt) succeeded on `0e042441`. Main advanced during that build. The check stopped before measuring it. The new upstream changes affected eight other places and three art scripts. The recorded Rosarito gate uses the later reviewed base.

### Next review

[Accelerated instructions](ACCELERATED.md) · [PR-specific source notes](REVISION-NOTES.md) · [Reproducibility](REPRODUCE.md)

Use a free session with accelerated WebGL2 and working avatar DNS. Follow current upstream instructions, recheck the private names queue locally and complete each visible tour on desktop and in a phone layout. Confirm all five arrivals and the badge before deciding on any PR update.

To verify the files locally, run `shasum -a 256 -c SHA256SUMS` and `python3 audit.py` in this directory. The optional `python3 audit.py --remote` checks whether the public refs still match this snapshot. A later approved branch update will naturally change those refs.
