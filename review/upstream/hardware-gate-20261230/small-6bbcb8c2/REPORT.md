# Smaller Mexicali candidate

Separate from the original 22-file candidate. Same center, reach 3100, roads, mapped buildings, trees and five landmarks. Anonymous houses within 1,100 m of a landmark were kept, plus one in four of the farther anonymous houses. 14,772 farther anonymous houses were dropped. Drawn count went from 26,324 to 11,552.

| Item | Value |
| --- | --- |
| Base | `bd4f234d9a0c56859c179008899c92a8d1ac2852` |
| Original candidate | `82c0cbd0e647edb58180190d6f2fad3b50fe49f1` |
| Original tree | `62b53e2e6a59ddcf00272fd39074b9a7dc80b69f` |
| Smaller candidate | `6bbcb8c271be2c8035f2613dc5d442495a3b44a7` |
| Smaller tree | `4bb36c2b99406ab273d6118a54c0c5eb5706576c` |

## Official ready

Started 2026-12-30T10:58:47Z, finished 11:02:19Z, exit 0. Printed **Ready**.

| Place | Opens ms | All in ms | Longest freeze ms | Shapes MB | Page MB | Data to open MB | M triangles | Draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| mx/mexicali | 449 | 1145 | 75 | 25 | 19 | 0.23 | 0.3 | 22 |

Renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)`.

## Comparison after ready

Stock `npm run speed -- mx/mexicali gb/london`:

| Candidate | Place | Opens ms | All in ms | Longest freeze ms | Shapes MB |
| --- | --- | ---: | ---: | ---: | ---: |
| Smaller | mx/mexicali | 635 | 1375 | 151 | 25 |
| Smaller | gb/london | 1063 | 6666 | 106 | 204 |
| Original | mx/mexicali | 601 | 1580 | 145 | 48 |
| Original | gb/london | 953 | 6016 | 97 | 204 |

## Visible tour

Visible Chrome at `http://127.0.0.1:3517/mexicali`. No avatar picker. Multiplayer stayed off. All five stops matched on screen:

1. Umbral de La Chinesca
2. Catedral de Guadalupe
3. Escuela Cuauhtémoc
4. Rectoría de la UABC
5. Plaza Calafia

The badge card appeared and reads “I flew around Mexicali” with those five names. The badge image was blank for about 10 to 15 seconds before it drew. The stop 5 visited toast was covered by the completion dialog. Screenshots are in `tour/`.

The tour Chrome window was closed after the badge was captured.
