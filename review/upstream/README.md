# Four OpenCities candidates

**All four are waiting for the official speed check, a complete walking tour with the badge and owner review.** [Run one on an accelerated machine](RUNNER.md). Start with Mexicali. No pull requests opened.

After 48 more upstream commits, all four binary patches applied unchanged on [8922693f](https://github.com/william-wei-zhu/opencities/commit/8922693fa82557b454f6c1d50f6b383d320a60e4). The individual place and neighbor checks passed on that base. See the [static recheck, advisories and live search](upstream-update.json). Browser evidence remains tied to the earlier revision.

The 30 December browser check used [OpenCities 01de663c](https://github.com/william-wei-zhu/opencities/commit/01de663c1eadb0a5dfeecdab7286503462db58c0). Each change contains exactly 22 files under its own place, including credits. [Fresh GitHub checkouts](staging.json) reproduced all four Git trees and SHA-256 digests. All four passed the name, place, neighbor, type and test checks. All produced the six site pictures. The native camera selected 20 of 20 intended landmarks. Click a city to inspect the actual site and engine images, the scene-specific caveats and the raw result. The generated texts retain failures until reviewed again.

| Area | Opens (ms) | All in (ms) | Longest pause (ms) | Shapes (MB) | Page (MB) | Data to open (MB) | Description |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| [Mexicali](mexicali/README.md) | 1618 | 139598 | 4572 | 47 | 49 | 0.16 | [draft](mexicali/pull-request.md) |
| [Ensenada](ensenada/README.md) | 1746 | 229692 | 8857 | 39 | 54 | 0.39 | [draft](ensenada/pull-request.md) |
| [Playas de Rosarito](playas-de-rosarito/README.md) | 2259 | 105927 | 6524 | 19 | 24 | 0.22 | [draft](playas-de-rosarito/pull-request.md) |
| [Tijuana](tijuana/README.md) | 2227 | 254358 | 6541 | 60 | 29 | 0.33 | [draft](tijuana/pull-request.md) |
| [Mexico City](reference-speed.json) | 2066 | 384036 | 8874 | 50 | 32 | 0.44 | Unmodified upstream control |

The stock phone profile uses 390 × 844 CSS pixels at DPR 2 and 4× CPU slowdown. The limits are 2,000 ms to open and 200 ms per pause. On this Linux machine, Chromium 158 used SwiftShader. The [single comparison](../../pipeline/speed-reference.sh) used an unchanged upstream city with 26,000 buildings and a 3,200 m reach, similar to Mexicali's 26,324 and 3,100 m. Its engine hash matched all candidates. This demonstrates that the pauses also occur with upstream geometry. It does not identify the cause of each pause or certify the candidates on hardware. The separate London comparison remains pending.

The initial restricted site walks stopped at the chooser. A [separate Mexicali probe](avatar-check.json) allowed the site's normal avatar route for viewing. The server could not resolve the public Vercel Blob host. Four character requests and thirteen picker requests returned HTTP 500. No visits in 45 seconds, no badge. Keep the official result and repeat on a runner that can display the chooser normally.

All [four issues](claims.json) and [#1291](https://github.com/william-wei-zhu/opencities/issues/1291) remained open without comments at 08:47 UTC. The independent Tijuana draft discloses the overlap. Check again before submission. Review source exceptions in [the follow-up](source-followup.json). The original transport audit below predates the final credit updates.

## Archive audit

[Current issues, branch names and archive digests](claims.json) · [Checks at b3b11cb](archives.json) · [Citation availability](references.json)

This is an archive verification run on 30 December 2026. It covers file integrity, attribution, estimated size, and the current place and neighbor scripts. The site's full tests, speed, screenshots and in-person review have separate outcomes. Each change goes on its own branch based on [upstream main](https://github.com/william-wei-zhu/opencities/tree/b3b11cbc8953e5a284d753a5877be00e0fa471e0). The archive branches in this repository contain transport files and cannot serve as PR heads.

| Place | Issue | Archive | Opening bytes | Graphics bytes | Main review concern |
| --- | --- | --- | ---: | ---: | --- |
| Mexicali | [#1404](https://github.com/william-wei-zhu/opencities/issues/1404) | [40b74e0](https://github.com/chekos/baja-california-3d/blob/40b74e0d902839ed75f72f84eb99cfe4bb57aa30/contributions/opencities/mexicali.patch.gz) | 989,477 | 42,549,582 | La Chinesca and the cathedral are 183 m apart. Check both visits. |
| Ensenada | [#1405](https://github.com/william-wei-zhu/opencities/issues/1405) | [c437c40](https://github.com/chekos/baja-california-3d/blob/c437c40c520f223cb21a3132b3cdc768fad71aba/contributions/opencities/ensenada.patch.gz) | 919,332 | 34,393,734 | Riviera and Caracol are 171 m apart. Preserve the 105 m mast and explain the 100 m map tag. |
| Playas de Rosarito | [#1406](https://github.com/william-wei-zhu/opencities/issues/1406) | [eec4a1a](https://github.com/chekos/baja-california-3d/blob/eec4a1ad4088e11a69ed4c06fd49d0d60098c7ca/contributions/opencities/playas-de-rosarito.patch.gz) | 427,377 | 15,078,950 | Treat the mapped pier as dated geometry. Do not imply safe access. |
| Tijuana | [#1411](https://github.com/william-wei-zhu/opencities/issues/1411) | [5904225](https://github.com/chekos/baja-california-3d/blob/59042253730cce77bce669fca2d89888b03ea874/contributions/opencities/tijuana-refinements.patch.gz) | 1,259,540 | 56,565,722 | Independent entry alongside [#1291](https://github.com/william-wei-zhu/opencities/issues/1291). Keep the two tower sites distinct. |

All 88 paths matched the archives. The [checker](https://github.com/william-wei-zhu/opencities/blob/b3b11cbc8953e5a284d753a5877be00e0fa471e0/packages/opencities/src/check.mjs) and [neighbor script](https://github.com/william-wei-zhu/opencities/blob/b3b11cbc8953e5a284d753a5877be00e0fa471e0/site/scripts/check-neighbors.mjs) ran with all 349 upstream place descriptions. The place check used the actual base and public contributor handle. The source models, five distinct tour IDs, original and mobile binary files, recorded height counts and licenses are audited by [the script](../../pipeline/upstream.py). The [source notes](../../NOTICES.md) apply separately to each dataset.

## Reproduce from Git

Use Node 22 or later. Fetch the four archive branch heads named in [claims.json](claims.json) into this repository, keeping their parent history. Start with a separate clean OpenCities checkout at the inspected commit and install its locked dependencies. Run this from the atlas root. The command stages four archives together in that disposable checkout to check interactions. Run it with one slug for a single candidate.

```sh
python3 pipeline/upstream.py /path/to/opencities mexicali ensenada playas-de-rosarito tijuana --apply
```

In the checkout, the 10 MB limit applies to compressed opening files. The table uses OpenCities' own `downloadOf` for the four files counted in these exports, and `weightOfPlace` for the 250 MB graphics limit. The transmitted subset in a browser changes with its camera. A compressed Git patch has a different size again.

## Source policy

- Preserve the visible credit for [OpenCities](https://opencities.dev), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Keep city data under ODbL. The original code and authored geometry have MIT terms. Keep [the license](../../LICENSE) with reused source.
- Credit the 23 December OSM France extract and the resampled Mapzen Skadi terrain, INEGI Relieve continental 2016, USGS 3DEP, GMTED2010, SRTM and NOAA ETOPO1. The three supplemental footprint exports carry the full [Microsoft CDLA Permissive 2.0](../../licenses/CDLA-Permissive-2.0.txt) text in each `SOURCES.md`. No Overture data, commercial map traces, photographs, logos, music or avatar files are in these patches.
- The independent viewer also has a 2023 research layer in some areas, with its own ODbL and modified Copernicus Sentinel credits. OpenCities estimates heights by its own method. A recorded tag is not proof of a survey. Keep the Tijuana [OSM control geometry](../../sources/landmark-controls.geojson) credited.
- The [source check](references.json) found 72 unique URLs. Keep independent supporting references for every model. Remove or replace unavailable pages before a PR. The [source follow-up](source-followup.json) records the complete Rosarito PDF hashes, specific pages reviewed and responses for other references. No permission to reproduce reference material is inferred.

Use the [live rules](https://github.com/william-wei-zhu/opencities/blob/main/AGENTS.md#before-you-open-a-pull-request) and [submission instructions](https://github.com/william-wei-zhu/opencities/blob/main/.agents/skills/submit-pr/SKILL.md) for the release check. Preserve any warnings. A new city requires the description produced by `npm run ready -- mx/<slug>`, screenshots of the current result, a far and close inspection and a complete running-site tour. The [actual tour](https://github.com/william-wei-zhu/opencities/blob/b3b11cbc8953e5a284d753a5877be00e0fa471e0/site/scripts/pull-request.mjs#L539-L575) accepts a jump of more than one visit during flight and verifies the final badge.
