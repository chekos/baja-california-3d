# Ensenada, Baja California

[Issue #1405](https://github.com/william-wei-zhu/opencities/issues/1405) · [candidate manifest](../../../contributions/opencities/candidates/ensenada/candidate.json) · [measurements](gate.json)

**Blocked on the official speed check and the walking tour.** On OpenCities [01de663c](https://github.com/william-wei-zhu/opencities/commit/01de663c1eadb0a5dfeecdab7286503462db58c0) the place, neighbor, name, type and test checks passed. The six requested images were generated. In Chromium on Linux, SwiftShader took 1,746 ms to open with a longest pause of 8,857 ms against 200 ms. Opening data was 0.39 MB, shapes 39 MB and page memory 54 MB. The emulated phone profile used 390 × 844 CSS pixels. No physical phone was used.

![Harbor outline and five native selections](native.jpg)

## What to check on site

- The [engine review](../../../pipeline/native-review.mjs) selected the right five stops, loaded the detailed models and returned the expected camera centers. The native selection crops the mast tip and parts of the market and customs house. Check the full structures from farther away. The two views of Riviera and Caracol must remain separate, 171 m apart.
- The [port authority](https://es.puertoensenada.com.mx/malecon-y-ventana-al-mar) gives 105 m for the mast in Ventana al Mar. The OSM node carries 100 m. The geometry uses 105 m. Its base, stays and diameter are estimates. No bathymetry is implied by the flat harbor surface.
- The site stopped at its character chooser before the first visit. External avatar media were excluded from this open-data capture. No badge was verified. Missing Wikidata numbers are advisories, and no IDs were inferred.

![Six official site pictures, including the close crop of the mast](site.jpg)

[OpenCities](https://github.com/william-wei-zhu/opencities), MIT. Original procedural model work © Baja California 3D contributors, MIT. Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Mapzen Terrain Tiles, USGS and NOAA. Fuente: INEGI, Relieve continental, 2016. Microsoft Global ML Building Footprints, CDLA-Permissive-2.0. Both sheets are rendered using the OpenCities [review tool](https://github.com/william-wei-zhu/opencities/blob/01de663c1eadb0a5dfeecdab7286503462db58c0/site/scripts/pull-request.mjs).
