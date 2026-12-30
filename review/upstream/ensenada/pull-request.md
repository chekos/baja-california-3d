## What this adds

Ensenada, Baja California: 26513 buildings, 5 with a recorded height, 18 from their floors and 26490 estimated.

Addresses #1405. Riviera and Caracol stand 171 m apart on different footprints. The waterfront includes the harbor, fish market, pier outlines and the municipal plaza. The port authority reports 105 m for the mast. The OSM node records 100 m. The modeled height uses the published value.

Only `places/mx/ensenada/` changes. The five authored models are original MIT work. See `SOURCES.md` in that folder for the reference links and visual estimates. Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Elevation via Mapzen Terrain Tiles, USGS and NOAA. Fuente: INEGI, Relieve continental, 2016. Supplemental detections from [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), CDLA-Permissive-2.0.

**Draft under review.** The official speed check failed with software rendering. The camera selected all five models. The badge tour remains unverified. See the [check receipt](https://raw.githubusercontent.com/chekos/baja-california-3d/7eb0bba84126aee65f4f7732c9c869707dec8f41/review/upstream/ensenada/gate.json).

## Picture

![Ensenada overview and five detailed selections](https://raw.githubusercontent.com/chekos/baja-california-3d/7eb0bba84126aee65f4f7732c9c869707dec8f41/review/upstream/ensenada/site.jpg)

## Five landmarks

1. Riviera de Ensenada
2. Caracol Museo de Ciencias
3. Asta de Ventana al Mar
4. Mercado Negro
5. Antigua Aduana Marítima

## Heights and sources

| Shape | Height | Height from | Shape from |
| --- | --- | --- | --- |
| Antigua Aduana Marítima | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/efea52ec9ca7231a046d5fc42a7fad7d4e87b6e5/models/ensenada.mjs |
| Asta de Ventana al Mar | 105 m | [Port authority](https://es.puertoensenada.com.mx/malecon-y-ventana-al-mar) | https://github.com/chekos/baja-california-3d/blob/efea52ec9ca7231a046d5fc42a7fad7d4e87b6e5/models/ensenada.mjs |
| Caracol Museo de Ciencias | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/efea52ec9ca7231a046d5fc42a7fad7d4e87b6e5/models/ensenada.mjs |
| Mercado Negro | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/efea52ec9ca7231a046d5fc42a7fad7d4e87b6e5/models/ensenada.mjs |
| Riviera de Ensenada | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/efea52ec9ca7231a046d5fc42a7fad7d4e87b6e5/models/ensenada.mjs |

## Load speed

```
┌─────────┬───────────────┬──────────┬───────────┬───────────────────┬───────────┬─────────┬─────────────────┬─────────────┬───────┐
│ (index) │ place         │ opens ms │ all in ms │ longest freeze ms │ shapes MB │ page MB │ data to open MB │ M triangles │ draws │
├─────────┼───────────────┼──────────┼───────────┼───────────────────┼───────────┼─────────┼─────────────────┼─────────────┼───────┤
│ 0       │ 'mx/ensenada' │ 1746     │ 229692    │ 8857              │ 39        │ 54      │ 0.39            │ 0.36        │ 25    │
└─────────┴───────────────┴──────────┴───────────┴───────────────────┴───────────┴─────────┴─────────────────┴─────────────┴───────┘
Measured on AMD EPYC 9V74 80-Core Processor, Linux 6.18.64 x64, chromium 158.0.8127.0, graphics: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)
✗ mx/ensenada is over the limit: longest freeze ms 8857, at most 200
```

## What I learned

The shoreline is the limit between land and open water. Preserve the mapped piers over the harbor. Never infer maritime depths from the low-resolution elevation grid. Use the pin on the civic esplanade for the mast itself. The port authority gives 105 m for the pole. OSM reports 100 m. Heights of neighboring buildings are independent estimates.

## Checks

- [x] check mx/ensenada
- [x] neighbors mx/ensenada
- [x] tests
- [x] typecheck
- [ ] speed
- [ ] I took the whole tour on the running site, and looked from far away and up close
- [ ] I opened every source and found the number there
- [ ] Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor
