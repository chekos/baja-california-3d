# Tijuana, Baja California

[Issue #1411](https://github.com/william-wei-zhu/opencities/issues/1411) · [overlap #1291](https://github.com/william-wei-zhu/opencities/issues/1291) · [candidate manifest](../../../contributions/opencities/candidates/tijuana/candidate.json) · [measurements](gate.json)

**Blocked on the official speed check and the walking tour.** This is an independent five-stop proposal. The other open issue predates #1411. The [first public export](https://github.com/chekos/baja-california-3d/blob/64c155c4f198502ebd6c705698f4a569061d93d1/contributions/opencities/tijuana.patch.gz) does not confer exclusivity. Check for a maintainer decision or a newly added city before further action.

The unmodified site, on [01de663c](https://github.com/william-wei-zhu/opencities/commit/01de663c1eadb0a5dfeecdab7286503462db58c0), passed the place, language, neighbor, type and test checks and produced all six pictures. A 390 × 844 CSS mobile profile with Linux software rendering measured a 2,227 ms open and a 6,541 ms pause. Limits are 2,000 and 200 ms respectively. Data to open was 0.33 MB, shapes 60 MB and page memory 29 MB. No phone was tested.

![Tijuana footprint, CECUT, Casa de la Cultura, Torre, Las Torres and Estadio Caliente in the native engine](native.jpg)

## Visual checks

- The center of each [native camera](../../../pipeline/native-review.mjs) target matches its selected landmark. The CECUT view shows the sphere, radial fountain and the separate red El Cubo. The stadium view shows the open bowl, stairs and field. Geometry and colors are interpretations.
- The 1988 Torre de Agua Caliente replica and Las Torres are different stops. Each hotel tower uses a published architectural height of 89.9 m. The 110 m OSM tag is preserved separately in provenance. Other landmark heights are visual estimates.
- The additional local atlas chapters have no effect here. The proposal contains only 22 files below `places/mx/tijuana/`. The checker warns about missing Wikidata IDs, so automatic translations remain limited.
- The separate site tour reached the character picker and timed out. External avatar media are excluded from the open-data capture. There is no optional street.json, and the badge remains unverified.

![The official site’s opening shot and five close views](site.jpg)

[OpenCities](https://github.com/william-wei-zhu/opencities), MIT. Original procedural model work © Baja California 3D contributors, MIT. Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Mapzen Terrain Tiles, USGS and NOAA. Fuente: INEGI, Relieve continental, 2016. Both sheets are rendered using the OpenCities [review tool](https://github.com/william-wei-zhu/opencities/blob/01de663c1eadb0a5dfeecdab7286503462db58c0/site/scripts/pull-request.mjs).
