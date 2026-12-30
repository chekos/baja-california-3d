# Ensenada source verification

Checked 2026-12-30, and the numerical pages were opened again the same day. Ready was not rerun. The green branch stays commit `9d880bce4b0ef07ee2d36202572126f27857da58` on base `da9021439ff1e51452ea404875942df13c5e748f`, tree `1c485983053bc065fe501be1a0c45de85d18e791`.

## Credits and models

- `place.json` maintainers: `chekos`.
- Sources: OpenStreetMap ODbL-1.0, Mapzen, INEGI, Microsoft Global ML Building Footprints CDLA-Permissive-2.0, Baja California 3D MIT.
- All five model files have `by` `chekos` and license MIT.
- The 22 city files contain no photograph or map tile.

## Numbers found

- OSM node 122136160: population `330652`, `population:date` `2020`.
- Port page `https://es.puertoensenada.com.mx/malecon-y-ventana-al-mar`: “asta de 105 m de alto”.
- OSM node 122124940: `height` `100`. The OSM name is `Bandera Monumental`.
- Microsoft footprint file SHA-256 matched `329da862e5761bcc79083de65f1582679936cf309da200fc00b90e475203b25a`. The same file was downloaded again on 2026-12-30 and the hash matched again.
- DOF note 5177030, reopened 2026-12-30, names Centro Social, Cívico y Cultural Riviera de Ensenada. It says the main entrance presents “una sucesión de tres arcos en forma abocinada, decrecientes en tamaño” and that “los cuerpos octagonales y hexagonales dominan en la composición”. The note does not use the word “nested”.

## Sources that did not open

- INBA PDF: HTTP 403.
- Loguer Caracol page: HTTP 403.
- Universidad de Sonora PDF: timed out.

The 2009 state report PDF opened and contains “Museo del Caracol”.

## Checkboxes

- [x] check, neighbors, tests, typecheck, speed, from the earlier ready on `da902143`
- [x] tour, far view, and close view, from the earlier visible tour. The counter checked off Caracol while the camera was still at Riviera. Later looks showed Caracol and Mercado Negro.
- [ ] I opened every source and found the number there
- [x] Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor
