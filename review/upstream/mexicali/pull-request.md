## What this adds

Mexicali, Baja California: 26324 buildings, 1 with a recorded height, 26 from their floors and 26297 estimated.

Addresses #1404. The tour starts at the gate to La Chinesca, follows the historic center past the cathedral and the old school and ends at Plaza Calafia. The gate spans a road. The map keeps the valley’s negative elevations and clips the north edge at the international boundary. Check the two first stops separately, 183 m apart.

Only `places/mx/mexicali/` changes. The five authored models are original MIT work. See `SOURCES.md` in that folder for the reference links and visual estimates. Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Elevation via Mapzen Terrain Tiles, USGS and NOAA. Fuente: INEGI, Relieve continental, 2016. Supplemental detections from [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), CDLA-Permissive-2.0.

**Draft under review.** The official speed check failed with software rendering. The camera selected all five models. The badge tour remains unverified. See the [check receipt](https://raw.githubusercontent.com/chekos/baja-california-3d/ffc0bdec09d7d1faa92b6331bc04cc138b66a32a/review/upstream/mexicali/gate.json).

## Picture

![Mexicali overview and five detailed selections](https://raw.githubusercontent.com/chekos/baja-california-3d/ffc0bdec09d7d1faa92b6331bc04cc138b66a32a/review/upstream/mexicali/site.jpg)

## Five landmarks

1. Umbral de La Chinesca
2. Catedral de Guadalupe
3. Escuela Cuauhtémoc
4. Rectoría de la UABC
5. Plaza Calafia

## Heights and sources

| Shape | Height | Height from | Shape from |
| --- | --- | --- | --- |
| Umbral de La Chinesca | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/01ec4238f4f61dea5f27dab58c05866b0e015bc6/models/mexicali.mjs |
| Plaza Calafia | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/01ec4238f4f61dea5f27dab58c05866b0e015bc6/models/mexicali.mjs |
| Catedral de Guadalupe | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/01ec4238f4f61dea5f27dab58c05866b0e015bc6/models/mexicali.mjs |
| Escuela Cuauhtémoc | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/01ec4238f4f61dea5f27dab58c05866b0e015bc6/models/mexicali.mjs |
| Rectoría de la UABC | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/01ec4238f4f61dea5f27dab58c05866b0e015bc6/models/mexicali.mjs |

## Load speed

```
┌─────────┬───────────────┬──────────┬───────────┬───────────────────┬───────────┬─────────┬─────────────────┬─────────────┬───────┐
│ (index) │ place         │ opens ms │ all in ms │ longest freeze ms │ shapes MB │ page MB │ data to open MB │ M triangles │ draws │
├─────────┼───────────────┼──────────┼───────────┼───────────────────┼───────────┼─────────┼─────────────────┼─────────────┼───────┤
│ 0       │ 'mx/mexicali' │ 1618     │ 139598    │ 4572              │ 47        │ 49      │ 0.16            │ 0.29        │ 23    │
└─────────┴───────────────┴──────────┴───────────┴───────────────────┴───────────┴─────────┴─────────────────┴─────────────┴───────┘
Measured on AMD EPYC 9V74 80-Core Processor, Linux 6.18.64 x64, chromium 158.0.8127.0, graphics: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)
✗ mx/mexicali is over the limit: longest freeze ms 4572, at most 200
```

## What I learned

The border bends through a very flat section of the valley. Retain negative terrain samples. The three close landmarks in the historic core need calls to their actual coordinates on a locator. Keep the span of the Chinesca gate clear for the road. Supplement the sparse mapped footprints with separate open building detections. No estimated peak should replace a published observation.

## Checks

- [x] check mx/mexicali
- [x] neighbors mx/mexicali
- [x] tests
- [x] typecheck
- [ ] speed
- [ ] I took the whole tour on the running site, and looked from far away and up close
- [ ] I opened every source and found the number there
- [ ] Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor
