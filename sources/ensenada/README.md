# Ensenada · a coastal window

The 6.8 km square covers the inner harbor, central streets and hills north of the waterfront. This is a study window inside the urban area. It excludes much of the municipality. The [locator](../../review/ensenada/region.svg) shows the wider bay.

The [source manifest](manifest.json) records 1,022 OpenStreetMap buildings, 3,576 road segments, 451 ground features, 11 coastline ways and 25,503 additional Microsoft building detections. The [tree list](context.json) has 236 mapped nodes. The [height sample](heights.json) finds 13,372 usable whole-meter estimates before landmark replacements. The extract used 10,175,968 bytes from two public 2023 raster windows and the [byte ranges](height-ranges.json) have been replayed against the cached hashes.

The [port authority](https://es.puertoensenada.com.mx/malecon-y-ventana-al-mar) describes the waterfront and a 105 m flagpole. The OSM [point](https://www.openstreetmap.org/node/122124940) has a different value of 100 m. Preserve that original tag alongside the reference height. A pole does not need a fabricated footprint.

The coastline partitions the window into land and approximately 10.19 km² of bay and harbor water. All five anchors are on land. Thirty-two pier ways extend over or along the water. The unmodified Skadi grid includes a 5% margin and samples from −20.0 to 300.1 m. It spans terrain, seabed and mixed shore cells. Only the display grid is corrected. Samples over the mapped sea are set to zero and negative coastal land samples are clipped to zero. The shoreline still follows the original half-meter vector data. Interpolation over mixed land and water can soften the edge of a pier. It is unsuitable for navigation, tide heights or inferred depth soundings. See [SEMAR's geography of the port](https://diredimoat.semar.gob.mx/cuestionarios/cnarioEnsenada.pdf) for regional context.

Use the [reproducible capture instructions](../../docs/pipeline.md) with the place ID `ensenada`. The pins retain each source and release. See the [licenses](../../NOTICES.md) for the terms on the map, additional outlines, modeled heights, terrain and original geometry.
