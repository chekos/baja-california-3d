# Mexicali current-main gate

Issue [#1404](https://github.com/william-wei-zhu/opencities/issues/1404). No upstream pull request was opened.

The user named `da902143` as the then-current main. At staging time, upstream main was `6a6348770b5fb361a86bcc128bc538891ebf5f9e`. The commits after `da902143` change builder and engine files. They are not docs-only. This receipt is tied to `6a634877`.

Earlier red receipts for this same 22-file tree stay in place, including the isolated ready on `bd4f234d` with freeze 448 ms. The smaller candidate receipt stays in `../small-6bbcb8c2/`. This run used the original packet tree, not the smaller candidate.

| Item | Value |
| --- | --- |
| Base | `6a6348770b5fb361a86bcc128bc538891ebf5f9e` |
| Candidate | `5f20d2816793dc558c3a9f6744ec86b7ab099eec` |
| Place tree | `62b53e2e6a59ddcf00272fd39074b9a7dc80b69f` |
| Files | 22, hashes match `contributions/opencities/candidates/mexicali/candidate.json` |
| Fork push | refused. `cursor[bot]` received HTTP 403 for `chekos/opencities`. Credentials were not changed. |

## Official ready

Started 2026-12-30T12:03:27Z, finished 12:07:00Z, exit 0. Printed **Ready**. `/mexicali` was not opened before ready. No simulator was booted. No city Chrome window was open. Load at the baseline was 1.81.

| Place | Opens ms | All in ms | Longest freeze ms | Shapes MB | Page MB | Data to open MB | M triangles | Draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| mx/mexicali | 495 | 1432 | 118 | 48 | 23 | 0.17 | 0.3 | 24 |

Renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)`.

Advisories: all five landmarks lack Wikidata numbers. Umbral de La Chinesca and Catedral de Guadalupe are 183 m apart.

## Later stock comparison

One stock `npm run speed -- mx/mexicali gb/london` ran after the tour, from 2026-12-30T12:12:57Z to 12:13:22Z, exit 0.

| Place | Opens ms | All in ms | Longest freeze ms | Shapes MB | Page MB | Data to open MB | M triangles | Draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| mx/mexicali | 501 | 1478 | 123 | 48 | 23 | 0.17 | 0.3 | 24 |
| gb/london | 1036 | 5760 | 105 | 204 | 117 | 1.74 | 2.96 | 155 |

## Visible tour

Visible Chrome at `http://127.0.0.1:3517/mexicali`. The page already held a finished tour, so the tour was started again. The counter reached 5/5 and the badge reads “I flew around Mexicali” with:

1. Umbral de La Chinesca
2. Catedral de Guadalupe
3. Escuela Cuauhtémoc
4. Rectoría de la UABC
5. Plaza Calafia

Stop 1 and stop 2 screenshots show those landmarks and labels in map view. The stop 3 screenshot shows Escuela Cuauhtémoc and its label, but the counter had already moved to 4/5 and the view is in avatar mode. Stop 4 and stop 5 screenshots show Rectoría de la UABC and Plaza Calafia with their labels, also in avatar mode. The far view shows the city grid and the Plaza Calafia label. The close view shows the stadium stands and field. macOS notification banners sit in the top-right of the screenshots.

The stock rewrite served `/avatars/a.glb`: HTTP 200, 1,320,148 bytes, `model/gltf-binary`. Avatar media was not copied into this record.

## Source, license, and credit check

Checked 2026-12-30 on this base:

- `place.json` credits OpenStreetMap ODbL-1.0, Mapzen, INEGI, Microsoft Global ML Building Footprints CDLA-Permissive-2.0, and Baja California 3D MIT. Maintainers are `chekos`.
- All five model files have `by` `chekos` and license MIT.
- OSM node 213601095 has population `854186` and `population:date` `2020`.
- OSM way 373200189 has `height` `7` and `building:levels` `2`. Its OSM name is `Casa de la Cultura`, while the place calls the landmark Escuela Cuauhtémoc.
- The Microsoft footprint file downloaded at 15,551,937 bytes and matched SHA-256 `69b90fb21e7155620c9e571342362fcdf4430f09a566b3da74ce7f60933b7511`.
- Every landmark URL in `SOURCES.md` returned 200 and named the landmark or Mexicali. The state heritage page names Cuauhtémoc, Rectoría, UABC, and Catedral. It does not name Calafia or Chinesca. Those two landmarks have their own Commons or news pages, which did open.

The 22 city files are markdown, JSON, mesh binaries, and trees. No photograph or map tile is included.

Handoff checkboxes for this version:

- [x] check, neighbors, tests, typecheck, speed
- [x] tour, far view, and close view, with the stop 3 counter caveat above
- [x] every listed source opened; the sourced numbers found were population 854186 and OSM height 7 m with 2 levels
- [x] nothing copied or traced from Google, Apple, Bing, Yelp, or Tripadvisor
