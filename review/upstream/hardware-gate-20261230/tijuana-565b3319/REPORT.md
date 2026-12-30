# Tijuana current-main gate

Issue [#1411](https://github.com/william-wei-zhu/opencities/issues/1411). Separate open claim [#1291](https://github.com/william-wei-zhu/opencities/issues/1291) remains. No upstream pull request was opened, and the other claimant was not contacted.

The user named `da902143` as the then-current main. At staging time, upstream main was `6a6348770b5fb361a86bcc128bc538891ebf5f9e`. The commits after `da902143` change builder and engine files, including `gables.mjs`, `collide.ts`, `road-marks.ts`, and `shaders.ts`. They are not docs-only. Rule blobs for `AGENTS.md`, `BUILDING.md`, `ready.mjs`, `speed.mjs`, and the submit-pr skill were unchanged from the packet review. This receipt is tied to `6a634877`.

The earlier green receipt on `bd4f234d` stays in `../tijuana-826e4907/`. It is not a pass on this base.

| Item | Value |
| --- | --- |
| Base | `6a6348770b5fb361a86bcc128bc538891ebf5f9e` |
| Candidate | `565b3319105f3c5298ad36d981acd86ffb29001a` |
| Place tree | `179dd644b456fb4fe4c1b74291b5c9ac51257e66` |
| Files | 22, hashes match `contributions/opencities/candidates/tijuana/candidate.json` |
| Fork push | refused. `cursor[bot]` received HTTP 403 for `chekos/opencities`. Credentials were not changed. |

## Official ready

Started 2026-12-30T11:54:20Z, finished 11:57:59Z, exit 1. Did not print Ready. `/tijuana` was not opened before ready. No simulator was booted. No city Chrome window was open. Load at the baseline was 1.76.

| Place | Opens ms | All in ms | Longest freeze ms | Shapes MB | Page MB | Data to open MB | M triangles | Draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| mx/tijuana | 924 | 3202 | 517 | 61 | 25 | 0.34 | 0.82 | 30 |

Renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)`.

The limit is 200 ms. Ready was not repeated.

## Later stock comparison

One stock `npm run speed -- mx/tijuana gb/london` ran after the red ready, from 2026-12-30T11:58:20Z to 11:58:45Z, exit 0.

| Place | Opens ms | All in ms | Longest freeze ms | Shapes MB | Page MB | Data to open MB | M triangles | Draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| mx/tijuana | 536 | 1659 | 116 | 61 | 25 | 0.34 | 0.81 | 30 |
| gb/london | 919 | 5538 | 89 | 204 | 117 | 1.74 | 2.97 | 156 |

Both places were within every limit on that later measurement. That comparison does not replace the red official ready.

## Pictures and tour

Ready pictures `0.jpg` through `5.jpg` show La Bola del CECUT, Casa de la Cultura, Torre de Agua Caliente, Las Torres de Agua Caliente, and Estadio Caliente, with the credit line for OpenStreetMap, Mapzen, INEGI, and Baja California 3D.

A new visible tour was not taken on `6a634877`, because the official ready did not pass. The earlier tour on `bd4f234d` remains in `../tijuana-826e4907/tour/`: far city overview, close Estadio Caliente, and the badge “I flew around Tijuana”.

## Source, license, and credit check

Checked 2026-12-30 on this base:

- `place.json` credits OpenStreetMap ODbL-1.0, Mapzen, INEGI, and Baja California 3D MIT. Maintainers are `chekos`.
- All five model files have `by` `chekos` and license MIT.
- OSM node 4145201092 has population `1810645` and `population:date` `2020`.
- Both skyscrapercenter tower pages returned 200 and contain `89.9`.
- SIC Casa de la Cultura, Commons pages for Casa de la Cultura, Torre de Agua Caliente, the twin towers, El Cubo, and Estadio Caliente, the Xolos stadium page, Zeta, and AFN Tijuana returned 200 and named the landmark.
- Commons `File:Cecut.jpg` returned 200 and names Cecut and Tijuana.
- Both CECUT PDFs downloaded as PDFs. Extracted text did not show the cited phrases, so those two pages are opened but not confirmed.
- Jornada returned HTTP 403.

The generated ready body leaves these boxes unticked, and this record leaves them unticked:

- speed
- I took the whole tour on the running site, and looked from far away and up close
- I opened every source and found the number there

Nothing in the 22 city files is a copied photograph or map tile. Landmark models are the MIT procedural files named in `SOURCES.md`.
