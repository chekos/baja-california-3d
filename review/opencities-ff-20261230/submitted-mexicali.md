## Updated December 30, 2026

The city-only revision is now at `2dd7e06f3acd37fc1794ae2a8b338eee4801cf99`. The hardware and browser measurements below are for the exact city tree on upstream `604651ec`; they are not timing claims for the continually advancing upstream main. The [subsequent review](https://github.com/chekos/baja-california-3d/tree/5f991a10e064d941d188b97a4828747be245cb54/review/opencities-metal-20261230/current) repeated affected checks on `ca301582` (148 Node tests, six Python tests, place and neighbor checks, typecheck). The [fast-forward proof](https://github.com/chekos/baja-california-3d/tree/5852c3ca68d2a3afedc4548cbe48468447c8bd90/review/opencities-ff-20261230) verifies the city-only paths and unchanged workflow trees. Hosted checks and maintainer review are still pending.

## What this adds

Mexicali, Baja California: 26325 buildings, 1 with a recorded height, 26 from their floors and 26298 estimated.

Fixes #1404. The five earlier detailed models have been removed. Two posts support the gate beam, with a raised middle and an estimated 6.5 m clearance. Three paths through the opening are clear in the collision test. The cathedral has a low envelope, a simple nave and one tower. Four grouped parts leave the center of Plaza Calafia open.

The gate and cathedral use broad shapes and approximate colors informed by two photographs by ProtoplasmaKid, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), linked in the source table. No photos, textures, trim or lettering are embedded.

Street and About add 377 shops and 42 building records within the mapped area.

## Picture

![Opening and five landmarks](https://raw.githubusercontent.com/chekos/baja-california-3d/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/mexicali/views.jpg)

[Phone views](https://raw.githubusercontent.com/chekos/baja-california-3d/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/mexicali/phone.jpg) · [Five-stop badge](https://raw.githubusercontent.com/chekos/baja-california-3d/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/mexicali/badge.jpg) · [Logs and tested revisions](https://github.com/chekos/baja-california-3d/tree/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/mexicali)

## Five landmarks

1. Umbral de La Chinesca
2. Catedral de Guadalupe
3. Escuela Cuauhtémoc
4. Rectoría de la UABC
5. Plaza Calafia

## Heights and sources

| Shape | Height | Height from | Shape from |
| --- | --- | --- | --- |
| Umbral de La Chinesca |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/mexicali.json https://commons.wikimedia.org/wiki/File:Arco_chino_en_La_Chinesca,_Mexicali.jpg |
| Rectoría de la UABC |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/mexicali.json |
| Escuela Cuauhtémoc | 7 m | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/mexicali.json | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/mexicali.json |
| Catedral de Guadalupe |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/mexicali.json https://commons.wikimedia.org/wiki/File:Catedral_de_Mexicali_01.jpg |

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL 1.0). Terrain includes Mapzen Terrain Tiles via AWS and INEGI Relieve continental 2016. Additional outlines come from Microsoft Global ML Building Footprints (CDLA-Permissive-2.0). [Sources, methods and terms](https://github.com/chekos/baja-california-3d/blob/fab7a2c2b7241b78d71dc80f9f9617c135b673b0/review/opencities-revision/SOURCES.md). Empty height fields indicate no separately sourced height override.

## Load speed

```
┌─────────┬───────────────┬──────────┬───────────┬───────────────────┬───────────┬─────────┬─────────────────┬─────────────┬───────┐
│ (index) │ place         │ opens ms │ all in ms │ longest freeze ms │ shapes MB │ page MB │ data to open MB │ M triangles │ draws │
├─────────┼───────────────┼──────────┼───────────┼───────────────────┼───────────┼─────────┼─────────────────┼─────────────┼───────┤
│ 0       │ 'mx/mexicali' │ 659      │ 1671      │ 84                │ 45        │ 21      │ 0.19            │ 0.27        │ 21    │
└─────────┴───────────────┴──────────┴───────────┴───────────────────┴───────────┴─────────┴─────────────────┴─────────────┴───────┘
Measured on Apple M1 Pro, Darwin 27.2.0 arm64, chrome 159.0.8154.113, graphics: ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Pro, Unspecified Version)
✓ mx/mexicali is within every limit
```

### Comparison with London

```
┌─────────┬───────────────┬──────────┬───────────┬───────────────────┬───────────┬─────────┬─────────────────┬─────────────┬───────┐
│ (index) │ place         │ opens ms │ all in ms │ longest freeze ms │ shapes MB │ page MB │ data to open MB │ M triangles │ draws │
├─────────┼───────────────┼──────────┼───────────┼───────────────────┼───────────┼─────────┼─────────────────┼─────────────┼───────┤
│ 0       │ 'mx/mexicali' │ 502      │ 1313      │ 82                │ 45        │ 21      │ 0.19            │ 0.27        │ 21    │
│ 1       │ 'gb/london'   │ 1179     │ 8331      │ 127               │ 204       │ 118     │ 1.72            │ 2.98        │ 164   │
└─────────┴───────────────┴──────────┴───────────┴───────────────────┴───────────┴─────────┴─────────────────┴─────────────┴───────┘
Measured on Apple M1 Pro, Darwin 27.2.0 arm64, chrome 159.0.8154.113, graphics: ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Pro, Unspecified Version)
✓ mx/mexicali is within every limit
✓ gb/london is within every limit
```

The automated review checked the opening, all five detail pages and return navigation. The official tour, a visible desktop tour and a 390 × 844 Chrome touch emulation each recorded all five visits and the badge. No physical phone was tested. Optional local search returned 503 without a key. Missing Wikidata IDs leave the local names in place. An earlier software renderer exceeded the pause limit. These tables use hardware WebGL2 on the revised map.

The local production build generated 423 pages for this place and the 11 upstream samples. Site typecheck passed. The GitHub claims and developer metrics data were unavailable during the build.

## What I learned

The gate and cathedral tour anchors are 194 m apart. Both registered separately on desktop and touch emulation.

Tested city tree `0d78bfdff0c4fa63fecee3172aad63a6702e20e8` on OpenCities `604651ec9a70b02e906e12b404e0994760fe3e29`.

## Checks

- [x] check mx/mexicali
- [x] neighbors mx/mexicali
- [x] tests
- [x] typecheck
- [x] speed
- [x] The review checked all 258 new names of homes and shops, and none says who lives in a home
- [x] The automated review completed the official tour and checked far/near views
- [ ] Every source independently reopened and numeric claim personally verified; see the sources table and evidence for what was checked.
- [x] Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor
