# Playas de Rosarito compatibility notes

## Atlas

The [study window](../../sources/playas-de-rosarito/README.md) takes in the seaside hotel, public market, town center and sports complex. Eight mapped coast ways define the shore. A closed ring keeps a small island near the hotel pier above the ocean mask. The [overview](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/playas-de-rosarito/desktop-overview.jpg) shows the rise from the Pacific to the eastern hills. The pier trace predates reported damage. The park buildings also predate a redevelopment. See the [object versions](../../sources/playas-de-rosarito/anchors.json) and the [model references](../../sources/playas-de-rosarito/landmarks.md) for those limitations.

The [asset receipt](assets.json) records 11,472 base outlines after landmark replacement. Three have recorded height tags, 379 have floor counts and 4,602 have research estimates from 2023. The other 6,488 stay flat. No individual tree nodes were found. The trees inside the models are illustrative. The swimming pool is 25 m long with six lanes. Its interior layout is approximate. None of the five studies has a verified building height.

The independent viewer passed desktop and phone emulation, all five stops and four close views, keyboard and offline replay, a forced 2D fallback and automated accessibility checks. The [touch test](screens.json) covers every marker across four small viewports. On short screens the information panel can scroll. Navigation stays in reach and the place name now fits at 320 CSS pixels. The results are from local software rendering. A physical phone, assistive technology and production network remain untested.

## OpenCities

The [diff receipt](opencities.json) lists the files under `places/mx/playas-de-rosarito/` and the [pinned revision](https://github.com/william-wei-zhu/opencities/tree/1fa64e24ff311b095699b372ec57b5050f212b74). Git application, the place check and the neighborhood check passed. The [engine test](engine.json) confirmed that all five IDs resolve and request detailed geometry.

- The export draws 11,477 base buildings including 1,869 mapped in OSM. The native engine estimates 11,094 heights. It does not use the 2023 height layer. There are 1,353 tree symbols, of which 0 come from mapped nodes.
- The [hotel view](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/playas-de-rosarito/opencities-hotel.jpg) includes the historical pier alignment as 5 segments of one symbolic 6 m stroke. The native building counts are collected before model replacement. The upstream label shortens the park name on this viewport. Its full title is preserved in the data. The independent layer counts are collected afterward.
- The checker reports 15,078,950 geometry bytes and 427,377 compressed opening bytes. [SIZES](speed.json) measured 1,169 ms to open, 1,776 ms for a full load, a maximum pause of 208 ms, 21 MB of shapes, 52 MB of page memory and 0.69 MB of initial transfer. The pause exceeds the 200 ms threshold by 8 ms. The other four thresholds passed. Chromium used SwiftShader, a 4× CPU slowdown and a 390 × 844 viewport at DPR 2.

The model schema allows 600 characters of notes. The exporter ends long summaries at a sentence boundary and retains the complete descriptions in `SOURCES.md`. See [Tijuana](../tijuana/compatibility.md) for sparse checkout and full-suite limitations. Hardware review, site avatar tests, fresh coverage and duplicate checks and complete readiness are pending before any submission.

## México 3D

The [registry draft](../../contributions/mexico-3d/baja-playas-de-rosarito.draft.json) awaits a reviewed `live_url`. There is no hosted deployment. The ten GLBs pass glTF validation in the atlas. They are studies, and do not have verified heights for the external landmark registry.
