# Ensenada compatibility notes

## Atlas

The [study window](../../sources/ensenada/README.md) contains 11 mapped coastline sections and 32 pier ways. The relief file preserves the source grid, including submerged samples and the interpolation margin. The viewer sets the mapped water to sea level before interpolating across the shore. Look for the harbor arms in [the overview](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/ensenada/desktop-overview.jpg) and for the narrow docks in [the view across Ventana al Mar](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/ensenada/phone-asta.jpg). The water surface cannot be used for navigation.

After replacements the [independent viewer](README.md) draws 26,518 outlines. Five have height tags, 18 have floors and 13,368 use research estimates from 2023. The remaining 13,127 stay flat. The [asset receipt](assets.json) distinguishes the five original models from these base layers. The mast follows the port authority's published height. The four buildings use approximate vertical dimensions. The Caracol study combines a mapped outline with the published descriptions of the access, glazing and massing. The university's PDF endpoint was unavailable during review. Only the indexed descriptions could be checked.

The browser run covers five stops, four closer cameras, offline replay, keyboard controls, the 2D fallback and automated accessibility checks. The [small-screen replay](screens.json) tested all five markers on four touch viewport sizes. The shortest portrait viewport requires scrolling the information panel. Timings are single runs on a local software renderer. No physical phone, screen reader or production network has been tested.

## OpenCities

The [diff receipt](opencities.json) identifies the files under `places/mx/ensenada/` and the [upstream revision](https://github.com/william-wei-zhu/opencities/tree/1fa64e24ff311b095699b372ec57b5050f212b74). Git application, the place check and the neighborhood check passed. The [engine test](engine.json) confirmed that all five IDs resolve and request detailed geometry.

- The export draws 26,513 base buildings including 1,010 mapped in OSM. The native engine estimates 26,490 heights. It does not use the 2023 height layer. There are 1,084 tree symbols, of which 236 come from mapped nodes.
- The first native screenshot lacked the narrow docks. Its painter only accepts polygons. The exporter now retains three mapped outlines and adds 43 segments for the 29 open ways as 6 m symbolic strokes. See [the native mast view](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/ensenada/opencities-asta.jpg). These widths are a map style.
- The checker reports 34,393,734 geometry bytes and 919,332 compressed opening bytes. [SIZES](speed.json) measured 1,130 ms to open, 2,545 ms for a full load, a maximum pause of 187 ms, 39 MB of shapes, 41 MB of page memory and 1.14 MB of initial transfer. All five thresholds passed in this run. Chromium used SwiftShader, a 4× CPU slowdown and a 390 × 844 viewport at DPR 2.

The [Tijuana trial](../tijuana/compatibility.md) records the limitations of the full test suite in a sparse worktree. The avatar tour remains untested. Check the current coverage, issues and pull requests, repeat the full suite and review the five views on hardware before submitting.

## México 3D

The [mast package](../../landmarks/baja-ensenada/asta) passes the pinned schema and GLB checks. Its overall height is 105 m according to the [port authority](https://es.puertoensenada.com.mx/malecon-y-ventana-al-mar). The [OSM anchor](https://www.openstreetmap.org/node/122124940) records 100 m. The mast is shown without a flag in keeping with the [May 2014 harbor photograph](https://commons.wikimedia.org/wiki/File:Cruiseport_Village,_Bahia_Ensenada,_Ensenada,_B.C.,_Mexico_-_panoramio_%28cropped%29.jpg). The model follows this documented condition. The diameter and base are approximate.

The [local registry draft](../../contributions/mexico-3d/baja-ensenada.draft.json) has one pending field, `live_url`. No viewer has been deployed or submitted for registration.
