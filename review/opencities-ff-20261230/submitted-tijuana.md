## Updated December 30, 2026

The city-only revision is now at `6d76e4732d159df442de710e84727b5d35ba7450`. The hardware and browser measurements below are for the exact city tree on upstream `604651ec`; they are not timing claims for the continually advancing upstream main. The [subsequent review](https://github.com/chekos/baja-california-3d/tree/5f991a10e064d941d188b97a4828747be245cb54/review/opencities-metal-20261230/current) repeated affected checks on `ca301582` (148 Node tests, six Python tests, place and neighbor checks, typecheck). An additional Tijuana hardware run on `ca301582` opened in 622 ms with a 103 ms longest pause and completed all five stops. The [fast-forward proof](https://github.com/chekos/baja-california-3d/tree/5852c3ca68d2a3afedc4548cbe48468447c8bd90/review/opencities-ff-20261230) verifies the city-only paths and unchanged workflow trees. Hosted checks and maintainer review are still pending.

## What this adds

Tijuana, Baja California: 29871 buildings, 513 with a recorded height, 28069 from their floors and 1289 estimated.

Fixes #1411. This is an independent contribution. The [first public export](https://github.com/chekos/baja-california-3d/tree/64c155c4f198502ebd6c705698f4a569061d93d1) predates the separate #1291 claim for the same place. I missed the claim-before-building step; maintainers can decide how to handle the overlap, and no work from the other claim is incorporated.

All 29,840 original building rows are present again, including the 16,565 previously omitted. Removing the earlier detailed models reveals 12 more outlines. Those 29,852 plain rows and 19 distinct groups give 29,871 structures. Both hotel towers reach the 89.9 m architectural height in the two linked records. The OSM tags read 110 m. The separate Torre de Agua Caliente is stop three.

Plain sections replace the five detailed models. CECUT has a simple spherical cinema. The main hall excludes the museum and El Cubo. Four grouped sections leave the Estadio Caliente pitch clear. Street and About add 848 shops and 94 building records.

## Picture

![Opening and five landmarks](https://raw.githubusercontent.com/chekos/baja-california-3d/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/tijuana/views.jpg)

[Phone views](https://raw.githubusercontent.com/chekos/baja-california-3d/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/tijuana/phone.jpg) · [Five-stop badge](https://raw.githubusercontent.com/chekos/baja-california-3d/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/tijuana/badge.jpg) · [Logs and tested revisions](https://github.com/chekos/baja-california-3d/tree/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/tijuana) · [Both towers](https://raw.githubusercontent.com/chekos/baja-california-3d/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/tijuana/torres-desktop.jpg) · [Towers on phone](https://raw.githubusercontent.com/chekos/baja-california-3d/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/tijuana/torres-phone.jpg)

## Five landmarks

1. La Bola del CECUT
2. Casa de la Cultura
3. Torre de Agua Caliente
4. Las Torres de Agua Caliente
5. Estadio Caliente

## Heights and sources

| Shape | Height | Height from | Shape from |
| --- | --- | --- | --- |
| La Bola del CECUT |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/tijuana.json https://www.cecut.gob.mx/oit/pdf/manual_organizacion_.pdf |
| Torres de Aguacaliente | 89.9 m | https://www.skyscrapercenter.com/building/torres-de-aguacaliente/49075 | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/tijuana.json |
| Grand Hotel Tijuana | 89.9 m | https://www.skyscrapercenter.com/building/grand-hotel-tijuana/49076 | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/tijuana.json |
| Centro Cultural Tijuana |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/tijuana.json |
| El Cubo |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/tijuana.json |
| Museo de las Californias |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/tijuana.json |
| Casa de la Cultura |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/tijuana.json |
| Torre de Agua Caliente |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/tijuana.json |

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL 1.0). Terrain includes Mapzen Terrain Tiles via AWS and INEGI Relieve continental 2016. [Sources, methods and terms](https://github.com/chekos/baja-california-3d/blob/fab7a2c2b7241b78d71dc80f9f9617c135b673b0/review/opencities-revision/SOURCES.md). Empty height fields indicate no separately sourced height override.

## Load speed

```
┌─────────┬──────────────┬──────────┬───────────┬───────────────────┬───────────┬─────────┬─────────────────┬─────────────┬───────┐
│ (index) │ place        │ opens ms │ all in ms │ longest freeze ms │ shapes MB │ page MB │ data to open MB │ M triangles │ draws │
├─────────┼──────────────┼──────────┼───────────┼───────────────────┼───────────┼─────────┼─────────────────┼─────────────┼───────┤
│ 0       │ 'mx/tijuana' │ 636      │ 1729      │ 108               │ 59        │ 24      │ 0.33            │ 0.79        │ 30    │
└─────────┴──────────────┴──────────┴───────────┴───────────────────┴───────────┴─────────┴─────────────────┴─────────────┴───────┘
Measured on Apple M1 Pro, Darwin 27.2.0 arm64, chrome 159.0.8154.113, graphics: ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Pro, Unspecified Version)
✓ mx/tijuana is within every limit
```

### Comparison with London

```
┌─────────┬──────────────┬──────────┬───────────┬───────────────────┬───────────┬─────────┬─────────────────┬─────────────┬───────┐
│ (index) │ place        │ opens ms │ all in ms │ longest freeze ms │ shapes MB │ page MB │ data to open MB │ M triangles │ draws │
├─────────┼──────────────┼──────────┼───────────┼───────────────────┼───────────┼─────────┼─────────────────┼─────────────┼───────┤
│ 0       │ 'mx/tijuana' │ 569      │ 1690      │ 93                │ 59        │ 24      │ 0.33            │ 0.79        │ 30    │
│ 1       │ 'gb/london'  │ 1177     │ 8376      │ 128               │ 204       │ 118     │ 1.72            │ 2.95        │ 154   │
└─────────┴──────────────┴──────────┴───────────┴───────────────────┴───────────┴─────────┴─────────────────┴─────────────┴───────┘
Measured on Apple M1 Pro, Darwin 27.2.0 arm64, chrome 159.0.8154.113, graphics: ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Pro, Unspecified Version)
✓ mx/tijuana is within every limit
✓ gb/london is within every limit
```

The automated review checked the opening, all five detail pages and return navigation. The official tour, a visible desktop tour and a 390 × 844 Chrome touch emulation each recorded all five visits and the badge. No physical phone was tested. Optional local search returned 503 without a key. Missing Wikidata IDs leave the local names in place. An earlier software renderer exceeded the pause limit. These tables use hardware WebGL2 on the revised map.

The local production build generated 423 pages for this place and the 11 upstream samples. Site typecheck passed. The GitHub claims and developer metrics data were unavailable during the build.

## What I learned

Counting individual sections as separate buildings overstates the total. Grouping the stadium as one structure also keeps the pitch open.

Tested city tree `d85b78ecf9ea3dfbbcc3dba185989517592399ba` on OpenCities `604651ec9a70b02e906e12b404e0994760fe3e29`.

## Checks

- [x] check mx/tijuana
- [x] neighbors mx/tijuana
- [x] tests
- [x] typecheck
- [x] speed
- [x] The review checked all 634 new names of homes and shops, and none says who lives in a home
- [x] The automated review completed the official tour and checked far/near views
- [ ] Every source independently reopened and numeric claim personally verified; see the sources table and evidence for what was checked.
- [x] Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor
