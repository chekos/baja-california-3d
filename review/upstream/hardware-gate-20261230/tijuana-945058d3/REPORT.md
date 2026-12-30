# Smaller Tijuana hardware gate

Issue [#1411](https://github.com/william-wei-zhu/opencities/issues/1411). Separate open claim [#1291](https://github.com/william-wei-zhu/opencities/issues/1291) was not contacted. No upstream pull request was opened.

This candidate is separate from the dense tree `179dd644b456fb4fe4c1b74291b5c9ac51257e66`. The dense green receipt on `bd4f234d` and the red receipt on `6a634877` stay in place. The original dense atlas candidate hashes still match.

| Item | Value |
| --- | --- |
| Base | `2e8c2c9aa599e3a1d2958c616d86f115af7de1f5` |
| Candidate | `945058d32d2dcfd101595861495e38a17b0c3015` |
| Commit tree | `8f514c1f2e1289ef565d132ba4ff7a18cc815f11` |
| Place tree | `96ba169798d258ace91a16751aacd4154120c516` |
| Files | 22, city files only |

The candidate keeps the five landmarks, all 3,912 roads, trees and parts. It keeps buildings within 600 m of a landmark, plus one in four farther buildings. The building list went from 29,840 to 13,275. Mapped and drawn counts are 13,305. The recorded, floors and guessed counts stay at the dense-map figures 513, 28,069 and 1,288, because `scene.json` does not store height class. Those three counts do not add up to the drawn count. `LESSONS.md` says this.

## Official ready

Started 2026-12-30T12:58:43Z, finished 13:02:15Z, exit 0. Printed **Ready**. Main at the start and at the end of ready was `2e8c2c9a`. `/tijuana` was not opened before ready. A leftover iPhone 27.2 simulator was shut down before this run. Load at the baseline check was 1.83.

| Place | Opens ms | All in ms | Longest freeze ms | Shapes MB | Page MB | Data to open MB | M triangles | Draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| mx/tijuana | 784 | 1505 | 85 | 31 | 20 | 0.3 | 0.79 | 27 |

Renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)`. Chrome 159.0.8154.113.

The earlier dense ready on `6a634877` failed with freeze 517 ms. That red receipt remains in `../tijuana-565b3319/`. A later speed pass does not replace it.

## Visible tour

Visible Chrome at `http://127.0.0.1:3517/tijuana`. The counter reached 5/5. The badge card reads “I flew around Tijuana” with:

1. La Bola del CECUT
2. Casa de la Cultura
3. Torre de Agua Caliente
4. Las Torres de Agua Caliente
5. Estadio Caliente

Each saved stop screenshot shows that landmark and its label. The first stop 3 look landed on the tower, and the tower and its label were out of frame. A later look showed the white tower, red roof, and the label Torre de Agua Caliente. The badge modal covered Estadio Caliente until it was closed. The far view shows the street map, parks, and the checked tour marks. The close view shows Estadio Caliente, nearby roads and buildings. macOS notifications sit in the upper right of the screenshots and do not cover the landmarks.

## After the test

After the ready and the tour, upstream main moved to `73c9cd1cc26bbb487add9720118fdd86c3a7c5fc`, which adds Santa Barbara. This receipt stays tied to `2e8c2c9a`. Ready was not rerun.

Fork push to `chekos/opencities` was refused with HTTP 403 for `cursor[bot]`. Credentials were not changed. The diff applied on `2e8c2c9a` reproduced commit tree `8f514c1f` and place tree `96ba1697`.
