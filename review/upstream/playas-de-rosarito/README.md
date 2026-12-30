# Playas de Rosarito, Baja California

[Issue #1406](https://github.com/william-wei-zhu/opencities/issues/1406) · [candidate manifest](../../../contributions/opencities/candidates/playas-de-rosarito/candidate.json) · [measurements](gate.json)

**Blocked on the official speed check and the walking tour.** On OpenCities [01de663c](https://github.com/william-wei-zhu/opencities/commit/01de663c1eadb0a5dfeecdab7286503462db58c0) the place, neighbor, name, type and test checks passed. The six requested images were generated. In Chromium on Linux, SwiftShader took 2,259 ms to open against a 2,000 ms limit and paused for 6,524 ms against 200 ms. Opening data was 0.22 MB, shapes 19 MB and page memory 24 MB. The emulated phone profile used 390 × 844 CSS pixels. No physical phone was used.

![Pacific coast, highway and five native selections](native.jpg)

## What to check on site

- The [engine review](../../../pipeline/native-review.mjs) selected the right five stops, loaded the detailed models and returned the expected camera centers. The hotel court, covered market aisles, park pavilion, municipal façade and aquatics span are distinct. In the site layout the palace entrance and part of the pool façade are cropped at the bottom. Zoom out for the full elevations.
- The coastline and mapped footprints anchor the scene. Treat roof heights, façades and interiors as interpretive unless specifically sourced. The palace and pool are inland, separated from the beachfront.
- The site stopped at its character chooser before the first visit. External avatar media were excluded from this open-data capture. No badge was verified. Missing Wikidata numbers are advisories, and no IDs were inferred.

![Six official site pictures with the hotel at the beach and civic buildings farther inland](site.jpg)

[OpenCities](https://github.com/william-wei-zhu/opencities), MIT. Original procedural model work © Baja California 3D contributors, MIT. Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Mapzen Terrain Tiles, USGS and NOAA. Fuente: INEGI, Relieve continental, 2016. Microsoft Global ML Building Footprints, CDLA-Permissive-2.0. Both sheets are rendered using the OpenCities [review tool](https://github.com/william-wei-zhu/opencities/blob/01de663c1eadb0a5dfeecdab7286503462db58c0/site/scripts/pull-request.mjs).
