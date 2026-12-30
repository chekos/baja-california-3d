# Tijuana hardware gate

Issue [#1411](https://github.com/william-wei-zhu/opencities/issues/1411). Separate open claim [#1291](https://github.com/william-wei-zhu/opencities/issues/1291) remains. No upstream pull request was opened.

| Item | Value |
| --- | --- |
| Base | `bd4f234d9a0c56859c179008899c92a8d1ac2852` |
| Candidate | `826e4907470edd5b1f2ae46fcbcb55e04248e8c1` |
| Place tree | `179dd644b456fb4fe4c1b74291b5c9ac51257e66` |
| Files | 22, hashes match `contributions/opencities/candidates/tijuana/candidate.json` |

## Official ready

Started 2026-12-30T11:12:59Z, finished 11:16:33Z, exit 0. Printed **Ready**. Load at start was 1.18. No simulator was booted. No city Chrome tab was open. `/tijuana` was not opened before ready.

| Place | Opens ms | All in ms | Longest freeze ms | Shapes MB | Page MB | Data to open MB | M triangles | Draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| mx/tijuana | 596 | 1726 | 147 | 61 | 25 | 0.34 | 0.82 | 30 |

Renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)`.

## Visible tour

Visible Chrome at `http://127.0.0.1:3517/tijuana`. No avatar picker. Multiplayer stayed off. The counter reached 5/5 and the badge card reads “I flew around Tijuana” with:

1. La Bola del CECUT
2. Casa de la Cultura
3. Torre de Agua Caliente
4. Las Torres de Agua Caliente
5. Estadio Caliente

The first stop 3 screenshot showed the panel and counter, but the tower was out of frame. A separate look at `?building=w972113425` showed the white tower, red roof, and the label Torre de Agua Caliente. The badge image was blank for about 10 to 15 seconds before it drew.

After the ready and tour, upstream main moved to `da9021439ff1e51452ea404875942df13c5e748f`. `AGENTS.md` changed. Ready and speed scripts did not. This receipt stays tied to `bd4f234d`.
