# Playas de Tijuana

The area is a linked district of Tijuana. Its own center and camera keep the shoreline in real geographic space without adding a continuous 10 km strip of fabricated geometry or a sixth regional city.

The 2.2 km square uses a clipped international boundary and a separate Pacific mask. The 2026-12-23 extract contains 8,979 building footprints and 788 street and path segments. The 1,186 m virtual walk branches from Paseo Costero onto the southern Malecón at their shared vertex. It stays within Mexican coverage and off the water mask. Conditions can change during construction. This is a visual study, not a route for real-world navigation.

## Reproduce

Run `.venv/bin/python pipeline/playas.py` to verify the checked-in snapshot, physical continuity of the walk and international and coastal masks. Append `--capture` to regenerate from the matching cached Baja PBF and Skadi tile specified in [the manifest](manifest.json) using the same capture code as the atlas. The source PBF URL rolls forward. If the pinned file is unavailable, use the versioned small extracts here.

## Credits

- Map features, route, street names, masks and anchors © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, via OpenStreetMap France.
- Elevation resampled from [Mapzen Terrain Tiles, Skadi](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), tile N32W118, via AWS. Fuente: [INEGI](https://www.inegi.org.mx/inegi/terminos.html), Relieve continental, 2016. USGS 3DEP, GMTED2010 and SRTM, NOAA ETOPO1. Gridded relief does not resolve individual steps, seawalls or rail heights.
- [Plaza Monumental reference](https://commons.wikimedia.org/wiki/File:TijuanaPlazaDeTorosByPhilKonstantin.JPG), Phil Konstantin, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The picture is cited for the two seating bands and open frame. No photo is included or projected onto the model.
- Scripts and original procedural design under MIT. See the [geometry controls](../tijuana/extension.md) for the other sites and assumptions.
