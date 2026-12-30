# Mexicali, Baja California

[Issue #1404](https://github.com/william-wei-zhu/opencities/issues/1404) · [candidate manifest](../../../contributions/opencities/candidates/mexicali/candidate.json) · [checks and exact image digests](gate.json)

**Blocked on the official speed check and the walking tour.** The unmodified current checker, neighbors, language check, typecheck and tests passed on OpenCities [01de663c](https://github.com/william-wei-zhu/opencities/commit/01de663c1eadb0a5dfeecdab7286503462db58c0). All six requested pictures were generated. With a 390 × 844 CSS phone profile on Chromium and SwiftShader, opening took 1,618 ms, while the longest pause was 4,572 ms against a limit of 200 ms. Data to open was 0.16 MB, shapes 47 MB and page memory 49 MB. This is software rendering on Linux. No phone was tested.

The first run on [b3b11cbc](https://github.com/william-wei-zhu/opencities/commit/b3b11cbc8953e5a284d753a5877be00e0fa471e0) failed a test for omitted About-page assets and measured a 4,481 ms pause. Restoring the original site files fixed that test. The next run on the same base measured 6,720 ms. The current run uses the upstream default Next.js development server and its Tailwind integration. Camera directions now fit the five buildings after a close opening shot. The changes did not solve the pause.

![Mexicali overview and five selections rendered by the OpenCities engine](native.jpg)

## What each test proves

- The [native camera review](../../../pipeline/native-review.mjs) loaded all five near models and selected the correct IDs. The five selected targets and returned centers coincide. The overview shows the map ending at the border.
- The site's separate avatar tour reached its character picker and timed out before the first visit. Its non-redistributable hosted avatars were excluded from this open-data review. The client also requested optional street-level detail that this candidate does not supply. No walking badge was verified.
- The check warns that La Chinesca and the cathedral are 183 m apart. Verify each on arrival. The missing Wikidata labels remain advisories. No ID has been guessed.

![Six images from the official readiness run](site.jpg)

[OpenCities](https://github.com/william-wei-zhu/opencities), MIT. Original procedural model work © Baja California 3D contributors, MIT. Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Mapzen Terrain Tiles, USGS and NOAA. Fuente: INEGI, Relieve continental, 2016. Microsoft Global ML Building Footprints, CDLA-Permissive-2.0. Both sheets are rendered using the OpenCities [review tool](https://github.com/william-wei-zhu/opencities/blob/01de663c1eadb0a5dfeecdab7286503462db58c0/site/scripts/pull-request.mjs).
