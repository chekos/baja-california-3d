> **Follow-up on newer main** [Current receipts and status](current/README.md). The 604651ec handoff below is historical. Its exact base guard caught the later change. Use the latest verified instructions before updating any PR.

# Baja California · OpenCities hardware review

[Original source and cloud results](../opencities-revision/README.md) · [Pinned runner](../opencities-revision/ACCELERATED.md) · [Preflight](preflight.json) · [Engine update](release.json)

30 December 2026. The tests use Chrome 159 on an Apple M1 Pro with hardware WebGL 2 via Metal, Node 24.23.0 and a separate public checkout. The phone layout uses Chromium touch emulation at 390 × 844, DPR 2. The desktop layout uses 1200 × 750, DPR 1. No physical phone was used.

[PR drafts, tested trees and update instructions](HANDOFF.md) · [Build receipts](production.json)

All three local readiness checks, nine five-stop tours and 30 detail-page returns passed. The GitHub activity and claims widgets lacked data during production builds. The build logs retain their warnings. These results cover the proposed revisions only. The PR heads and both atlas deployments were unchanged at handoff.

## Current release

[OpenCities 604651ec](https://github.com/william-wei-zhu/opencities/tree/604651ec9a70b02e906e12b404e0994760fe3e29) is the first build here to incorporate [#1520](https://github.com/william-wei-zhu/opencities/pull/1520). City directories are identical to the [three candidate trees](../opencities-revision/candidate-checks.json). The renderer, nearby streets and weather controls changed. Test fixtures also changed. Each run below is independent, with the candidate and London served together.

| City | Ready ms | Pause ms | First visit ms | First pause ms | With London ms | London ms | Tours with badge |
|---|---:|---:|---:|---:|---:|---:|---:|
| Tijuana | 636 | 108 | 726 | 90 | 569 | 1177 | 3 / 3 |
| Mexicali | 659 | 84 | 684 | 82 | 502 | 1179 | 3 / 3 |
| Playas de Rosarito | 519 | 84 | 654 | 75 | 480 | 1182 | 3 / 3 |

Ready and first visit report the time to open and the longest pause. The comparison times measure opening in the same process as London. Each tour had five stops. The three tours are the official test, a desktop visit and a touch-emulated phone visit.

### Tijuana

[6d76e473](https://github.com/chekos/opencities/tree/6d76e4732d159df442de710e84727b5d35ba7450/places/mx/tijuana) · [Desktop](tijuana/views.jpg) · [Phone](tijuana/phone.jpg) · [Badge](tijuana/badge.jpg) · [Measurements](tijuana/measurements.txt) · [Gate](tijuana/gate.json) · [Visible tours](tijuana/visible.json)

The camera starts over La Bola, with a clear view of the campus. The nearby streets still have buildings at the wider scale. Casa de la Cultura opens on the former school. The third selection is the single Torre de Agua Caliente. The fourth opens on Grand Hotel Tijuana. The panel shows 89.9 m and the arrival announcement names Las Torres de Agua Caliente. A wider view reveals both hotel towers on their shared base. The stadium has an open field.

The [desktop](tijuana/torres-desktop.jpg) and [phone](tijuana/torres-phone.jpg) views of the pair come from the running site with the same edit and terrain. In the original generated view only one tower fits. Four taps on zoom out on desktop and six on the phone give these wider views. The [source audit](../opencities-revision/SOURCES.md#tijuana) explains the difference from the 110 m OSM tags, the tower foundations and the 29,871 drawn structures. The two Tijuana privacy lists were identical byte for byte.

### Mexicali

[2dd7e06f](https://github.com/chekos/opencities/tree/2dd7e06f3acd37fc1794ae2a8b338eee4801cf99/places/mx/mexicali) · [Desktop](mexicali/views.jpg) · [Phone](mexicali/phone.jpg) · [Badge](mexicali/badge.jpg) · [Measurements](mexicali/measurements.txt) · [Gate](mexicali/gate.json) · [Visible tours](mexicali/visible.json)

The opening shows the two red supports and the clearance under the gate. The cathedral has a low nave and one tower. The school lies beside the northern edge of the extract. The Rectoría is a plain block, and Plaza Calafia has an open center. All five detail pages opened and returned to the map in both layouts. All 258 entries in the privacy review matched the earlier queue and were checked again.

The gate and the cathedral registered as separate stops. The earlier distance estimate used the opening camera's center. The [actual tour anchors](mexicali-anchors.json) are 194.3 m apart. The opening center is 186.5 m from the cathedral. Both estimates use a spherical Earth radius of 6,371 km.

### Playas de Rosarito

[687a678a](https://github.com/chekos/opencities/tree/687a678a7662e40b919b3cda1415b76035f3e3b8/places/mx/playas-de-rosarito) · [Desktop](playas-de-rosarito/views.jpg) · [Phone](playas-de-rosarito/phone.jpg) · [Badge](playas-de-rosarito/badge.jpg) · [Measurements](playas-de-rosarito/measurements.txt) · [Gate](playas-de-rosarito/gate.json) · [Visible tours](playas-de-rosarito/visible.json)

The hotel detail targets the entrance. The wider map frames the coast and the larger wings. The market view shows the booth rows and open aisles. The park view has sparse greenery and a short building near the label. Its full name appears in the detail panel. The Palacio Municipal and Centro Acuático are plain envelopes. The roof fills much of each close view. The [source decisions](../opencities-revision/SOURCES.md#playas-de-rosarito) document the coarse shapes and estimated heights.

The guided tours marked the park as stop three on desktop and phone. All five pages opened and returned at both sizes. All 103 entries matched the earlier privacy review and were read again. The runner used the clean branch descended from the submitted head.

## First Tijuana check

Candidate [6d76e473](https://github.com/chekos/opencities/tree/6d76e4732d159df442de710e84727b5d35ba7450/places/mx/tijuana) on [9e3ae367](https://github.com/william-wei-zhu/opencities/tree/9e3ae367a0b1a82c7aedb1844ef552551fb32e06) kept the 29,840 original dense rows. With 12 newly exposed outlines and 19 groups, it draws 29,871 structures. The official ready check passed. The separate automated tour and both visible tours each recorded five visits and the badge. All five detail pages and their return controls worked in both layouts. All 634 flagged names were read individually. The SHA-256 matches the [reviewed list](../opencities-revision/name-review.json).

| Mode | Open ms | All in ms | Longest pause ms | Shapes MB | Page MB | Opening MB |
|---|---:|---:|---:|---:|---:|---:|
| Ready | 786 | 2,531 | 107 | 59 | 24 | 0.33 |
| Tijuana with London | 597 | 1,747 | 101 | 59 | 24 | 0.33 |
| London | 1,229 | 8,880 | 134 | 204 | 118 | 1.72 |
| First visit | 768 | 2,377 | 97 | 59 | 24 | 0.33 |
| Mobile with pins | 607 | 1,773 | 99 | 59 | 45 | 0.33 |
| Desktop with pins | 222 | 678 | 0 | 60 | 46 | 0.34 |

[Six desktop views](initial/tijuana/views.jpg) · [Six phone views](initial/tijuana/phone.jpg) · [Phone badge](initial/tijuana/badge.jpg) · [Official results](initial/tijuana/gate.json) · [Logs](initial/tijuana/measurements.txt) · [Visible steps](initial/tijuana/visible.json)

The Grand Hotel detail zooms in on one of the two towers. The visitor view showed both. The [wider comparison](../opencities-revision/evidence/tijuana/preview.jpg) shows both on their base. The dome and stadium occupy much of their individual frames. The map remains fully populated at distance.

The upstream main branch then moved to [604651ec](https://github.com/william-wei-zhu/opencities/tree/604651ec9a70b02e906e12b404e0994760fe3e29) before staging Mexicali. The runner stopped as designed. The first Tijuana timings above apply only to the earlier engine. The [765 changed files](release.json) include rendering, movement and preparation changes.

## Reading the evidence

The original large Git request yielded no files in four minutes. A bounded fetch of the same 11,112 Git objects completed the exact sparse checkout. The newer upstream release needs one additional lighting fixture. The lockfile stayed the same. No limits or official scripts were edited.

`npm run ready` runs language, place, neighbors, tests, typecheck, mobile speed and six pictures. The runner separately measures each place with London and with tour pins. `FIRST=1` is the additional first-visit shader check. The desktop timing is a diagnostic. A zero means there was no recorded long task during the measurement interval. The phone speed test adds the upstream 4× CPU slowdown. The independent visible tours use unthrottled interaction.

The working checkout has no key for the optional [additional search](https://github.com/william-wei-zhu/opencities/blob/604651ec9a70b02e906e12b404e0994760fe3e29/site/src/app/api/more/route.ts). It returns HTTP 503 locally. The speed harness also requests a missing favicon. These responses were recorded separately from map and badge checks. Missing Wikidata IDs leave the supplied local landmark names in place.

The screenshots are cropped to the actual map viewport or badge, with no replacement geometry. Avatar files, contributor portraits, raw browser profiles and privacy review lists are excluded. [OpenCities](https://github.com/william-wei-zhu/opencities) supplies the viewer and interface. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Terrain includes Mapzen Terrain Tiles via AWS and INEGI Relieve continental 2016. [Additional sources, footprint and model licences](../opencities-revision/SOURCES.md).

Verify from this folder with `shasum -a 256 -c SHA256SUMS`. This branch records local tests and does not update the open pull requests.

## Local production builds

The [production results](production.json) pair each output with its full integration tree. Each local `npm run build` prepared the city plus the 11 [official PR samples](https://github.com/william-wei-zhu/opencities/blob/604651ec9a70b02e906e12b404e0994760fe3e29/site/scripts/lean.mjs) and generated 423 pages. Each `npm run typecheck -w site` then passed. Node 24.23.0 was used locally. The [hosted workflow](https://github.com/william-wei-zhu/opencities/blob/604651ec9a70b02e906e12b404e0994760fe3e29/.github/workflows/check.yml) uses Node 26 for the build and can read remote map assets. No hosted status is implied here.

- [Tijuana log](tijuana/production.txt) shows GitHub HTTP 403 and 429 on secondary metadata. The anonymous GitHub API reported zero requests remaining. The [claims route](https://github.com/william-wei-zhu/opencities/blob/604651ec9a70b02e906e12b404e0994760fe3e29/site/src/app/api/claims/route.ts) falls back to an unknown list in a production build. The [developer metrics page](https://github.com/william-wei-zhu/opencities/blob/604651ec9a70b02e906e12b404e0994760fe3e29/site/src/app/dev/metrics/page.tsx) catches missing GitHub activity.
- For [Mexicali](mexicali/production.txt) and [Rosarito](playas-de-rosarito/production.txt), the Node processes used a [scoped network setting](limited-build.sh) to avoid further GitHub API requests. Those logs preserve the resulting connection failures. All three builds saved the site's public list of 881 merged PRs. The claims list and developer activity were unavailable. These conditions affected only the local builds, after the speed and tour measurements.

To reproduce on the retained runner, see [production.sh](production.sh) and [collect-builds.py](collect-builds.py). The local script selects one tested integration at a time, confirms both parents, uses the upstream `need("build", files)` function and stops if a production receipt already exists. It requires the local integration commits in the retained checkout. For a fresh checkout, recreate and record the local integration identities first.

## Reproduce the checks

Run `python3 check.py` for all published results. Use `python3 check.py --city mexicali` for one. Add `--checkout "$D/oc"` to compare the retained Git trees with their recorded sources. The `--remote` flag additionally checks main, fork and PR refs against their recorded revisions and stops when any changes.

London uses the [official place subtree](https://github.com/william-wei-zhu/opencities/tree/604651ec9a70b02e906e12b404e0994760fe3e29/places/gb/london) `8e7e9f91d1699f6ca73dbfba74b2f50fa1129f4a`. Each server check compared its local and served `place.json` byte for byte for that city and London. The main scripts are [the original runner](../opencities-revision/accelerated.sh), the [visible interaction harness](visible.mjs), the [capture exporter](maps.mjs) and the [collector](collect.py). Only the three target cities and the London comparison are in scope. Each local server prepared one city and London.

The [draft generator](drafts.py) is tied to these exact reviewed inputs. Its manual checkboxes apply only to these three reviews. The 11 anonymous raw screenshot links in the descriptions returned the bytes of the corresponding local captures at [a4376eb9](https://github.com/chekos/baja-california-3d/tree/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230). Keep the [previous software rendering results](../opencities-revision/README.md) with this hardware evidence.
