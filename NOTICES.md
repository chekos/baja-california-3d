# Attribution and reuse

## Vector data

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
OSM extracts and adapted databases in this project are offered under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
Use the source snapshots and transformation scripts in this repository to
obtain the corresponding data. State extract via
[OpenStreetMap France](https://download.openstreetmap.fr/extracts/north-america/mexico/).
The replication timestamp and checksum in [versions.json](pipeline/versions.json)
identify the input. The distributor rotates its latest URL.

The export for [OpenCities](https://opencities.dev) uses its MIT builder.
When using that export retain the following visible credit, along with the
terrain and other sources listed with the place.

Map: [OpenCities](https://opencities.dev), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), data under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).

## Valle de Guadalupe planning reference

The independent [2018 overlay](sources/valle-de-guadalupe/README.md) comes
from the numerical table in the [published administrative program](https://imipens.org/download/3277/#page=17).
Administrative texts fall under [Mexico's LFDA, article 14 VIII](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFDA.pdf#page=5).
The [IMIP copy](https://imipens.org/download/3274/#page=8) supplies the numbers.
The projection, outline and explanatory text are independent interpretations.
Only the official publication is authoritative. The municipal zoning file is
a verification reference only. Neither that file nor its geometry, styles or
images is distributed. Settlement locations are from OpenStreetMap. Retain
the ODbL attribution when sharing the combined data.

## Supplemental building outlines

Where a source manifest lists Microsoft, untagged areas also use clipped
[Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints).
The [CDLA Permissive 2.0 agreement](licenses/CDLA-Permissive-2.0.txt) must
accompany shared data. This repository includes the license text and the
web and offline builds include it in their notices. No source imagery is
distributed. The atlas omits overlaps with existing buildings and street
centerlines. Footprints are machine detections and may have errors.
The combined database is provided under ODbL 1.0. Keep both notices.

The Teocaltiche and Nochistlán layers also use
[Google Research Open Buildings v3](https://sites.research.google/gr/open-buildings/),
distributed as GeoParquet by [HDX on Source Cooperative](https://source.coop/hdx/google-open-buildings).
The source offers an [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)
option, selected here. The combined vector data and the filtered extracts
remain under ODbL 1.0. Preserve Microsoft’s CDLA agreement as well.
Source prefixes are w (OpenStreetMap way), m (Microsoft tile and record)
and g (Google Research S2 cell, row group, row and polygon part).
The HDX file date describes the repack, not the capture of a building.
The map retains OSM first, then non-intersecting Microsoft detections.
For gaps the atlas tests Google polygons with score ≥0.70. Below 0.843,
the [cell 843 threshold for an estimated 80% precision](https://storage.googleapis.com/open-buildings-data/v3/score_thresholds_s2_level_4.csv),
a footprint also needs a qualifying 2023 raster estimate. This cross-check
does not establish the accuracy of any one town, outline or height.
Intermediate detections in ml.json.gz include candidates the map omits.
The pipeline records the selected byte ranges and scores in versions.json.

## Modeled building heights

Where listed in an area receipt, [Google Research, Open Buildings 2.5D
Temporal V1](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_Research_open-buildings-temporal_v1)
provides relative height and building presence estimates. We use the
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) option.
Contains modified Copernicus Sentinel data (2023). The atlas samples
the June 2023 product, thresholds the presence band and takes medians
inside mapped outlines. See [the project overview](https://sites.research.google/gr/open-buildings/temporal/)
and the dataset notes on effective resolution and errors. No satellite
images or consumer maps are bundled.

## Terrain

[Mapzen Terrain Tiles, Skadi](https://github.com/tilezen/joerd/blob/master/docs/formats.md)
via AWS. [Source and licensing details](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
Fuente: INEGI, Relieve continental, 2016. [Libre uso de la información del INEGI](https://www.inegi.org.mx/inegi/terminos.html).
United States 3DEP and global GMTED2010 and SRTM courtesy of the U.S.
Geological Survey. Global ETOPO1 terrain data from NOAA.
The atlas crops, resamples and rounds the grid. These transformations are
ours. INEGI does not endorse this atlas. Elevations are for visual context.

## Software and original models

Original software and independently authored model geometry use the MIT
license in [LICENSE](LICENSE). Data licenses remain separate. There is no
licence here to reuse third-party photography, branding, audio or imagery.
The optional build tools run from pinned, separate checkouts. Their notices
are preserved in [licenses](licenses).

Two Tijuana studies use [the pinned OSM outlines](sources/landmark-controls.geojson)
for the ends of the Torre de Agua Caliente supports and three Estadio Caliente
side buildings. Credit © OpenStreetMap contributors and keep the ODbL 1.0
notice with those works. The source database and transformation are available as
[GeoJSON](sources/landmark-controls.geojson) and [code](models/control-frame.mjs).
The vertical profiles, colours and architectural details are interpretations.

The viewer includes [Three.js](https://github.com/mrdoob/three.js) under MIT.
Manrope, Fraunces and IBM Plex Mono are bundled locally from Fontsource under
the SIL Open Font License 1.1. The web build copies their copyright and
license notices into `dist/THIRD_PARTY.txt` along with the Three.js notice.
The downloadable HTML includes the same texts.

### Mexicali · El Cocinero Chino

Óscar Ortega Corral created the sculpture in La Chinesca. The Atlas marks the site with an original culinary map symbol (MIT) and credits the artist. The sculpture is not reproduced or relicensed. The [mapped point and references](sources/mexicali/cocinero.md) include [OpenStreetMap node 13648432432](https://www.openstreetmap.org/node/13648432432), © OpenStreetMap contributors under ODbL 1.0. The share image combines that symbol, the Atlas gate and attributed street data.
