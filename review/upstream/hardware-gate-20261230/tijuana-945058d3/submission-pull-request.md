## What this adds

Tijuana, Baja California: 13305 buildings, 513 with a recorded height, 28069 from their floors and 1288 estimated.

This is a smaller city-only candidate. It keeps the five landmarks, the roads, and the street map. Buildings within 600 m of a landmark stay, plus one in four of the farther buildings. The recorded, floors and guessed counts are the dense-map figures. They do not add up to 13305, because the scene file does not store how each height was known.

Ready and the visible tour were measured on upstream main `2e8c2c9aa599e3a1d2958c616d86f115af7de1f5`. Candidate commit `945058d32d2dcfd101595861495e38a17b0c3015`. Place tree `96ba169798d258ace91a16751aacd4154120c516`. After that test, upstream main moved to `73c9cd1cc26bbb487add9720118fdd86c3a7c5fc`. This branch was not restaged.

All five landmarks lack Wikidata numbers. Issue #1291 is a separate open claim for Tijuana.

The CECUT note now cites the SIC ficha, the CECUT organization manual, and Wikimedia Commons. The earlier Jornada URL returned HTTP 403. A Jornada Baja California reprint opened and names “La Bola”. That reprint is not a CECUT record. The 36 m and 44 m figures are model estimates.

## Picture

https://raw.githubusercontent.com/chekos/baja-california-3d/4184186b7d8fbf9449a43edb0fb237c146c9c153/review/upstream/hardware-gate-20261230/tijuana-945058d3/pictures/0.jpg

## Five landmarks

1. La Bola del CECUT
2. Casa de la Cultura
3. Torre de Agua Caliente
4. Las Torres de Agua Caliente
5. Estadio Caliente

## Tour and badge

- Far view: https://raw.githubusercontent.com/chekos/baja-california-3d/4184186b7d8fbf9449a43edb0fb237c146c9c153/review/upstream/hardware-gate-20261230/tijuana-945058d3/tour/far.png
- Close view: https://raw.githubusercontent.com/chekos/baja-california-3d/4184186b7d8fbf9449a43edb0fb237c146c9c153/review/upstream/hardware-gate-20261230/tijuana-945058d3/tour/close.png
- Badge: https://raw.githubusercontent.com/chekos/baja-california-3d/4184186b7d8fbf9449a43edb0fb237c146c9c153/review/upstream/hardware-gate-20261230/tijuana-945058d3/tour/badge.png
- Stop 1: https://raw.githubusercontent.com/chekos/baja-california-3d/4184186b7d8fbf9449a43edb0fb237c146c9c153/review/upstream/hardware-gate-20261230/tijuana-945058d3/tour/stop1-cecut.png
- Stop 2: https://raw.githubusercontent.com/chekos/baja-california-3d/4184186b7d8fbf9449a43edb0fb237c146c9c153/review/upstream/hardware-gate-20261230/tijuana-945058d3/tour/stop2-casa.png
- Stop 3: https://raw.githubusercontent.com/chekos/baja-california-3d/4184186b7d8fbf9449a43edb0fb237c146c9c153/review/upstream/hardware-gate-20261230/tijuana-945058d3/tour/stop3-torre.png
- Stop 4: https://raw.githubusercontent.com/chekos/baja-california-3d/4184186b7d8fbf9449a43edb0fb237c146c9c153/review/upstream/hardware-gate-20261230/tijuana-945058d3/tour/stop4-torres.png
- Stop 5: https://raw.githubusercontent.com/chekos/baja-california-3d/4184186b7d8fbf9449a43edb0fb237c146c9c153/review/upstream/hardware-gate-20261230/tijuana-945058d3/tour/stop5-estadio.png

The first stop 3 look did not show the tower. A later look showed Torre de Agua Caliente and its label.

## Load speed

```
mx/tijuana  opens 784 ms  all in 1505 ms  longest freeze 85 ms  shapes 31 MB  page 20 MB  data 0.3 MB
```

Measured on Apple M5 Pro (Virtual), Darwin 25.6.0 arm64, chrome 159.0.8154.113, graphics: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)

## Checks

- [x] check mx/tijuana
- [x] neighbors mx/tijuana
- [x] tests
- [x] typecheck
- [x] speed
- [x] I took the whole tour on the running site, and looked from far away and up close
- [ ] I opened every source and found the number there
- [x] Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor

The Casa de la Cultura, Torre, Las Torres and Estadio citations were not all reopened in this lane. See `SOURCE-RECEIPT.md`.
