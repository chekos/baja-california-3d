## What this adds

Playas de Rosarito, Baja California: 11477 buildings, 3 with a recorded height, 380 from their floors and 11094 estimated.

Addresses #1406. The tour links the hotel and traditional market to the park, municipal offices and aquatic center. The pier line reflects the mapped alignment. The outer section was reported restricted in December 2026. The map makes no claim about current access.

Only `places/mx/playas-de-rosarito/` changes. The five authored models are original MIT work. See `SOURCES.md` in that folder for the reference links and visual estimates. Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Elevation via Mapzen Terrain Tiles, USGS and NOAA. Fuente: INEGI, Relieve continental, 2016. Supplemental detections from [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), CDLA-Permissive-2.0.

**Draft under review.** The official speed check failed with software rendering. The camera selected all five models. The badge tour remains unverified. See the [check receipt](https://raw.githubusercontent.com/chekos/baja-california-3d/eec1884fc44353d5ba376479c4afa2c5808fa0ff/review/upstream/playas-de-rosarito/gate.json).

## Picture

![Playas de Rosarito overview and five detailed selections](https://raw.githubusercontent.com/chekos/baja-california-3d/eec1884fc44353d5ba376479c4afa2c5808fa0ff/review/upstream/playas-de-rosarito/site.jpg)

## Five landmarks

1. Hotel Rosarito
2. Mercado de Artesanías
3. Parque Abelardo L. Rodríguez
4. Palacio Municipal
5. Centro Acuático Rosarito

## Heights and sources

| Shape | Height | Height from | Shape from |
| --- | --- | --- | --- |
| Centro Acuático Rosarito | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/3b47d6b9585772e1a0bbe9cb7c372253eeac8386/models/playas-de-rosarito.mjs |
| Hotel Rosarito | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/3b47d6b9585772e1a0bbe9cb7c372253eeac8386/models/playas-de-rosarito.mjs |
| Mercado de Artesanías | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/3b47d6b9585772e1a0bbe9cb7c372253eeac8386/models/playas-de-rosarito.mjs |
| Palacio Municipal | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/3b47d6b9585772e1a0bbe9cb7c372253eeac8386/models/playas-de-rosarito.mjs |
| Parque Abelardo L. Rodríguez | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/3b47d6b9585772e1a0bbe9cb7c372253eeac8386/models/playas-de-rosarito.mjs |

## Load speed

```
┌─────────┬─────────────────────────┬──────────┬───────────┬───────────────────┬───────────┬─────────┬─────────────────┬─────────────┬───────┐
│ (index) │ place                   │ opens ms │ all in ms │ longest freeze ms │ shapes MB │ page MB │ data to open MB │ M triangles │ draws │
├─────────┼─────────────────────────┼──────────┼───────────┼───────────────────┼───────────┼─────────┼─────────────────┼─────────────┼───────┤
│ 0       │ 'mx/playas-de-rosarito' │ 2259     │ 105927    │ 6524              │ 19        │ 24      │ 0.22            │ 0.26        │ 21    │
└─────────┴─────────────────────────┴──────────┴───────────┴───────────────────┴───────────┴─────────┴─────────────────┴─────────────┴───────┘
Measured on AMD EPYC 9V74 80-Core Processor, Linux 6.18.64 x64, chromium 158.0.8127.0, graphics: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)
✗ mx/playas-de-rosarito is over the limit: opens ms 2259, at most 2000; longest freeze ms 6524, at most 200
```

## What I learned

A coastal map captures a dated shoreline. Distinguish the historical alignment of the Rosarito Beach Hotel pier from the restricted outer section reported in December 2026. Neither a linear symbol nor a footprint indicates public access. The state arts center on Paseo de la Cascada lies south of the map. A culture office near City Hall is a different site.

## Checks

- [x] check mx/playas-de-rosarito
- [x] neighbors mx/playas-de-rosarito
- [x] tests
- [x] typecheck
- [ ] speed
- [ ] I took the whole tour on the running site, and looked from far away and up close
- [ ] I opened every source and found the number there
- [ ] Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor
