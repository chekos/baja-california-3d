# Playas de Rosarito source verification

Checked 2026-12-30, and the numerical pages were opened again the same day. Ready was not rerun. The hotel page still says “17-story Pacífico”, “eight-story” Coronado and “three-story Playas”. The 2010 blog says “alberca semiolímpica (de 25 metros)”. Places2Swim still says “25m, 6 lanes”. The green branch stays commit `cdb175728fe5eac90db2abf55c9cd3ba0993e1fc` on base `da9021439ff1e51452ea404875942df13c5e748f`, tree `68b1c6894962e3501d5422e27a3d168cd9ee4d2a`.

## Credits and models

- `place.json` maintainers: `chekos`.
- Sources: OpenStreetMap ODbL-1.0, Mapzen, INEGI, Microsoft Global ML Building Footprints CDLA-Permissive-2.0, Baja California 3D MIT.
- All five model files have `by` `chekos` and license MIT.
- The 22 city files contain no photograph or map tile.

## Numbers found

- OSM node 3602376339: population `100660`, `population:date` `2020`, official name Playas de Rosarito.
- Hotel rooms page: “17-story Pacífico”, “eight-story” Coronado tower, “three-story Playas”.
- OSM way 563942707: `building:levels` `10`.
- 2010 blog: Centro Acuático de Rosarito has a semi-Olympic pool of 25 meters.
- Places2Swim: `25m, 6 lanes`.
- Zeta headline: Hotel Rosarito will demolish 75% of its pier.
- Microsoft footprint file SHA-256 matched `8224db7a1a8283b96a079f8aecfd8bfb24bea624c747744b7a74883c762b596f`. The same file was downloaded again on 2026-12-30 and the hash matched again.
- The 2010 blog first returned HTTP 429 on this recheck. A retry opened “alberca semiolímpica (de 25 metros)”.

## Sources that did not confirm

- Tijuana en Ruta market page: HTTP 403.
- Municipal PDFs for the park and the Palacio, and the Ecos PDF, downloaded. Extracted text did not contain the landmark names.
- The 2023 works-report PDF downloaded. Extracted text did not yield a readable pool sentence.

## Checkboxes

- [x] check, neighbors, tests, typecheck, speed, from the earlier ready on `da902143`
- [x] tour, far view, and close view. Each stop screenshot shows that landmark and its label.
- [ ] I opened every source and found the number there
- [x] Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor
