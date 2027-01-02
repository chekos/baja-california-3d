# Mexicali · study window

The 6.2 km square covers the historic core, Rectoría and the Centro Cívico.
The two international boundary ways keep the foreground and street graph
on the Mexican side. The regional locator deliberately names Calexico to
make this edge clear. The study window omits the eastern suburbs, industrial
corridors and the rural valley. It has no administrative status.

The terrain grid has a 3 m median, with the central 96% of samples from
0 to 5.7 m above the EGM96 datum. Heights below zero can occur in the
gridded source. Do not clip them to sea level. Compare the plain and hot,
dry setting described in the [urban plan](https://www.mexicali.gob.mx/24/pdf/AdministracionUrbana/pducp2025.pdf#page=10)
and [INEGI municipal geography](https://www.inegi.org.mx/contenidos/app/mexicocifras/datos_geograficos/02/02002.pdf#page=3).
Only individual tree nodes are drawn in the atlas. There are 29 in this
extract and the tree layer is very incomplete.

The [base receipt](manifest.json) covers 821 OSM outlines, 4,378 street
segments and 25,574 extra Microsoft footprints. The [modeled height layer](heights.json)
has 14,723 estimates before model replacement. Each is a relative value
sampled inside an outline using [the 2023 research data](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_Research_open-buildings-temporal_v1).
The source release and [exact compressed ranges](height-ranges.json) are
pinned. No survey precision is implied. Where a mapped tower, church or
gate has multiple levels, the median cannot establish its peak. The
authored models replace the corresponding features. Their own reference
notes describe dimensions and uncertainty. [Licenses](../../NOTICES.md)
apply separately to the code, authored models and map layers.

Run the base and context captures in [the documented sequence](../../docs/pipeline.md)
with the Mexicali area definition. Use `/usr/bin/python3 pipeline/temporal.py sources/mexicali`
to recheck the bounded 2023 raster pass. The viewer does not request the
original raster objects.
