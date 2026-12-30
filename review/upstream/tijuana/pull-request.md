## What this adds

Tijuana, Baja California: 29870 buildings, 513 with a recorded height, 28069 from their floors and 1288 estimated.

Addresses #1411. This is an independent proposal. The existing #1291 also covers Tijuana. The [first public export](https://github.com/chekos/baja-california-3d/blob/64c155c4f198502ebd6c705698f4a569061d93d1/contributions/opencities/tijuana.patch.gz) predated both issues. I missed the claim-before-building step. Please decide how to handle the overlap. This proposal includes no work from the other issue.

At CECUT the dome, fountain, steps and El Cubo share one campus. The 1988 replica of the Torre de Agua Caliente is a separate stop from the two high-rise hotel towers. For the latter the published 89.9 m architectural heights supersede the conflicting 110 m OSM tags.

Only `places/mx/tijuana/` changes. The five authored models are original MIT work. See `SOURCES.md` in that folder for the reference links and visual estimates. Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Elevation via Mapzen Terrain Tiles, USGS and NOAA. Fuente: INEGI, Relieve continental, 2016.

**Draft under review.** The official speed check failed with software rendering. The camera selected all five models. The badge tour remains unverified. See the [check receipt](https://raw.githubusercontent.com/chekos/baja-california-3d/99cc48b0ba2abf69580b993c9db5e8eee6a5cc54/review/upstream/tijuana/gate.json).

## Picture

![Tijuana overview and five detailed selections](https://raw.githubusercontent.com/chekos/baja-california-3d/99cc48b0ba2abf69580b993c9db5e8eee6a5cc54/review/upstream/tijuana/site.jpg)

## Five landmarks

1. La Bola del CECUT
2. Casa de la Cultura
3. Torre de Agua Caliente
4. Las Torres de Agua Caliente
5. Estadio Caliente

## Heights and sources

| Shape | Height | Height from | Shape from |
| --- | --- | --- | --- |
| Casa de la Cultura | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/5e82310c990ddfd53638c0f4e93708fc92f4a16e/models/tijuana.mjs |
| La Bola del CECUT | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/5e82310c990ddfd53638c0f4e93708fc92f4a16e/models/tijuana.mjs |
| Estadio Caliente | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/5e82310c990ddfd53638c0f4e93708fc92f4a16e/models/tijuana.mjs |
| Las Torres de Agua Caliente | 89.9 m each | [Grand Hotel](https://www.skyscrapercenter.com/building/grand-hotel-tijuana/49076) and [Torres de Aguacaliente](https://www.skyscrapercenter.com/building/torres-de-aguacaliente/49075) | https://github.com/chekos/baja-california-3d/blob/5e82310c990ddfd53638c0f4e93708fc92f4a16e/models/tijuana.mjs |
| Torre de Agua Caliente | Estimate | Visual study in SOURCES.md | https://github.com/chekos/baja-california-3d/blob/5e82310c990ddfd53638c0f4e93708fc92f4a16e/models/tijuana.mjs |

## Load speed

```
┌─────────┬──────────────┬──────────┬───────────┬───────────────────┬───────────┬─────────┬─────────────────┬─────────────┬───────┐
│ (index) │ place        │ opens ms │ all in ms │ longest freeze ms │ shapes MB │ page MB │ data to open MB │ M triangles │ draws │
├─────────┼──────────────┼──────────┼───────────┼───────────────────┼───────────┼─────────┼─────────────────┼─────────────┼───────┤
│ 0       │ 'mx/tijuana' │ 2227     │ 254358    │ 6541              │ 60        │ 29      │ 0.33            │ 0.81        │ 29    │
└─────────┴──────────────┴──────────┴───────────┴───────────────────┴───────────┴─────────┴─────────────────┴─────────────┴───────┘
Measured on AMD EPYC 9V74 80-Core Processor, Linux 6.18.64 x64, chromium 158.0.8127.0, graphics: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)
✗ mx/tijuana is over the limit: opens ms 2227, at most 2000; longest freeze ms 6541, at most 200
```

## What I learned

The city centre is close to the international boundary. Clip the street lines before simplifying them. Budget for the hillside footprints near each stop. OpenStreetMap has a single outline over several separate museum volumes. The fountain quadrants locate the entrance to the dome, while the footprint of El Cubo fixes the far end of the campus.

## Checks

- [x] check mx/tijuana
- [x] neighbors mx/tijuana
- [x] tests
- [x] typecheck
- [ ] speed
- [ ] I took the whole tour on the running site, and looked from far away and up close
- [ ] I opened every source and found the number there
- [ ] Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor
