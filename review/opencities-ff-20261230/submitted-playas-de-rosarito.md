## Updated December 30, 2026

The city-only revision is now at `687a678a7662e40b919b3cda1415b76035f3e3b8`. The hardware and browser measurements below are for the exact city tree on upstream `604651ec`; they are not timing claims for the continually advancing upstream main. The [subsequent review](https://github.com/chekos/baja-california-3d/tree/5f991a10e064d941d188b97a4828747be245cb54/review/opencities-metal-20261230/current) repeated affected checks on `ca301582` (148 Node tests, six Python tests, place and neighbor checks, typecheck). The [fast-forward proof](https://github.com/chekos/baja-california-3d/tree/5852c3ca68d2a3afedc4548cbe48468447c8bd90/review/opencities-ff-20261230) verifies the city-only paths and unchanged workflow trees. Hosted checks and maintainer review are still pending.

## What this adds

Playas de Rosarito, Baja California: 11477 buildings, 3 with a recorded height, 380 from their floors and 11094 estimated.

Fixes #1406. The hotel uses four plain volumes. Only the outline w563942707 has ten mapped levels. The Palacio Municipal and Centro Acuático use plain sections. These plain buildings omit decorative details inferred from image descriptions. The park follows mapped paths and buildings. Current construction may differ.

The market keeps generic stalls with seven mapped footways. The entrance label “ARTESANÍAS” describes the market category. [The procedural source](https://github.com/chekos/baja-california-3d/blob/3b47d6b9585772e1a0bbe9cb7c372253eeac8386/models/playas-de-rosarito.mjs) is MIT licensed. The place includes its notice.

Street and About add 144 shops and 25 building records. One unrelated advertising label was removed.

## Picture

![Opening and five landmarks](https://raw.githubusercontent.com/chekos/baja-california-3d/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/playas-de-rosarito/views.jpg)

[Phone views](https://raw.githubusercontent.com/chekos/baja-california-3d/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/playas-de-rosarito/phone.jpg) · [Five-stop badge](https://raw.githubusercontent.com/chekos/baja-california-3d/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/playas-de-rosarito/badge.jpg) · [Logs and tested revisions](https://github.com/chekos/baja-california-3d/tree/a4376eb9c9d522cb64c1058d9077d9f83fc16d48/review/opencities-metal-20261230/playas-de-rosarito)

## Five landmarks

1. Hotel Rosarito
2. Mercado de Artesanías
3. Parque Abelardo L. Rodríguez
4. Palacio Municipal
5. Centro Acuático Rosarito

## Heights and sources

| Shape | Height | Height from | Shape from |
| --- | --- | --- | --- |
| Palacio Municipal |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/playas-de-rosarito.json |
| Centro Acuático Rosarito |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/playas-de-rosarito.json |
| Acceso del Hotel Rosarito |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/playas-de-rosarito.json |
| Hotel Rosarito · A |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/playas-de-rosarito.json |
| Hotel Rosarito · B |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/playas-de-rosarito.json |
| Hotel Rosarito · C |  |  | https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/playas-de-rosarito.json |
| Mercado de Artesanías |  |  | https://github.com/chekos/baja-california-3d/blob/3b47d6b9585772e1a0bbe9cb7c372253eeac8386/models/playas-de-rosarito.mjs |

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL 1.0). Terrain includes Mapzen Terrain Tiles via AWS and INEGI Relieve continental 2016. Additional outlines come from Microsoft Global ML Building Footprints (CDLA-Permissive-2.0). [Sources, methods and terms](https://github.com/chekos/baja-california-3d/blob/fab7a2c2b7241b78d71dc80f9f9617c135b673b0/review/opencities-revision/SOURCES.md). Empty height fields indicate no separately sourced height override.

## Load speed

```
┌─────────┬─────────────────────────┬──────────┬───────────┬───────────────────┬───────────┬─────────┬─────────────────┬─────────────┬───────┐
│ (index) │ place                   │ opens ms │ all in ms │ longest freeze ms │ shapes MB │ page MB │ data to open MB │ M triangles │ draws │
├─────────┼─────────────────────────┼──────────┼───────────┼───────────────────┼───────────┼─────────┼─────────────────┼─────────────┼───────┤
│ 0       │ 'mx/playas-de-rosarito' │ 519      │ 952       │ 84                │ 19        │ 17      │ 0.22            │ 0.25        │ 22    │
└─────────┴─────────────────────────┴──────────┴───────────┴───────────────────┴───────────┴─────────┴─────────────────┴─────────────┴───────┘
Measured on Apple M1 Pro, Darwin 27.2.0 arm64, chrome 159.0.8154.113, graphics: ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Pro, Unspecified Version)
✓ mx/playas-de-rosarito is within every limit
```

### Comparison with London

```
┌─────────┬─────────────────────────┬──────────┬───────────┬───────────────────┬───────────┬─────────┬─────────────────┬─────────────┬───────┐
│ (index) │ place                   │ opens ms │ all in ms │ longest freeze ms │ shapes MB │ page MB │ data to open MB │ M triangles │ draws │
├─────────┼─────────────────────────┼──────────┼───────────┼───────────────────┼───────────┼─────────┼─────────────────┼─────────────┼───────┤
│ 0       │ 'mx/playas-de-rosarito' │ 480      │ 762       │ 83                │ 19        │ 17      │ 0.22            │ 0.25        │ 22    │
│ 1       │ 'gb/london'             │ 1182     │ 8339      │ 128               │ 204       │ 118     │ 1.72            │ 2.94        │ 154   │
└─────────┴─────────────────────────┴──────────┴───────────┴───────────────────┴───────────┴─────────┴─────────────────┴─────────────┴───────┘
Measured on Apple M1 Pro, Darwin 27.2.0 arm64, chrome 159.0.8154.113, graphics: ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Pro, Unspecified Version)
✓ mx/playas-de-rosarito is within every limit
✓ gb/london is within every limit
```

The automated review checked the opening, all five detail pages and return navigation. The official tour, a visible desktop tour and a 390 × 844 Chrome touch emulation each recorded all five visits and the badge. No physical phone was tested. Optional local search returned 503 without a key. Missing Wikidata IDs leave the local names in place. An earlier software renderer exceeded the pause limit. These tables use hardware WebGL2 on the revised map.

The local production build generated 423 pages for this place and the 11 upstream samples. Site typecheck passed. The GitHub claims and developer metrics data were unavailable during the build.

## What I learned

Checking the hotel entrance and park targets against the local terrain helped place the selection boxes above the ground.

Tested city tree `f70c9d428b24bb9d99d046d197170075b66f5c42` on OpenCities `604651ec9a70b02e906e12b404e0994760fe3e29`.

## Checks

- [x] check mx/playas-de-rosarito
- [x] neighbors mx/playas-de-rosarito
- [x] tests
- [x] typecheck
- [x] speed
- [x] The review checked all 103 new names of homes and shops, and none says who lives in a home
- [x] The automated review completed the official tour and checked far/near views
- [ ] Every source independently reopened and numeric claim personally verified; see the sources table and evidence for what was checked.
- [x] Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor
