# Ensenada hardware gate

Issue [#1405](https://github.com/william-wei-zhu/opencities/issues/1405). No upstream pull request was opened.

| Item | Value |
| --- | --- |
| Base | `da9021439ff1e51452ea404875942df13c5e748f` |
| Candidate | `9d880bce4b0ef07ee2d36202572126f27857da58` |
| Place tree | `1c485983053bc065fe501be1a0c45de85d18e791` |
| Files | 22, hashes match `contributions/opencities/candidates/ensenada/candidate.json` |

## Official ready

Started 2026-12-30T11:27:27Z, finished 11:30:57Z, exit 0. Printed **Ready**. Load at start was 1.94. No simulator was booted. No city Chrome tab was open. `/ensenada` was not opened before ready.

| Place | Opens ms | All in ms | Longest freeze ms | Shapes MB | Page MB | Data to open MB | M triangles | Draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| mx/ensenada | 485 | 1566 | 105 | 39 | 22 | 0.4 | 0.38 | 26 |

Renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)`.

Advisories: all five landmarks lack Wikidata numbers. Riviera de Ensenada and Caracol Museo de Ciencias are 171 m apart, so arriving at one may check off both.

## Visible tour

Visible Chrome at `http://127.0.0.1:3517/ensenada`. The counter reached 5/5 and the badge card reads “I flew around Ensenada” with:

1. Riviera de Ensenada
2. Caracol Museo de Ciencias
3. Asta de Ventana al Mar
4. Mercado Negro
5. Antigua Aduana Marítima

The counter jumped from Riviera to Caracol while the camera was still at Riviera. The saved files named `stop2-caracol-museo-de-ciencias.png` and `stop4-mercado-negro.png` show later stops. Separate looks at `?building=w1072389353` and `?building=w393302887` showed Caracol and Mercado Negro with their labels. Those screenshots are `caracol-museo-de-ciencias-visible.png` and `mercado-negro-visible.png`.
