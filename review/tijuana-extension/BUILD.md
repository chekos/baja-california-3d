# Reproduce the Tijuana extension

[Version with the browser evidence](https://github.com/chekos/baja-california-3d/tree/c34d70bd14bbe553ca256147f884029dac9f5567) · [Application source](https://github.com/chekos/baja-california-3d/tree/c8ad23014b06c19b56acd8b0be761891f335f6ef) · [Visual review](README.md)

Use Node 24, npm, Git and Python 3.12 in a clean checkout. The source tree already includes the bounded inputs. No data download or public hosting step is required. Use the compiled site for testing. The standalone HTML includes every area and is intended for offline review.

```sh
git clone --filter=blob:none --single-branch --branch atlas/tijuana-cuatro https://github.com/chekos/baja-california-3d.git baja-review
cd baja-review
git switch --detach c34d70bd14bbe553ca256147f884029dac9f5567
npm ci --ignore-scripts
npm test
npm run build
python3 pipeline/verified_site.py dist work/owner-review --compare review/tijuana-extension/web.sha256
(cd work/owner-review && shasum -a 256 -c ../../review/tijuana-extension/web.sha256)
python3 -m http.server 4173 --bind 127.0.0.1 --directory work/owner-review
```

The command refuses an existing destination. Keep the comparison manifest outside the browser directory. Linux users can also use `sha256sum -c`. If your platform produces a different hash, compare individual files before accepting another build.

| Output | Files | Bytes | SHA-256 of manifest or offline file |
| --- | ---: | ---: | --- |
| [Web](web.sha256) | 89 | 12948371 | `a4986a81f299244c4e53439be39f74ab1518729e555fc591fd911c1acd7d2705` |
| [Full build](static.sha256) | 151 | 39697114 | `89f6d0073cded4fc8a26c5f984df70b605a4e952b2013ec1202c344c5d1a74a2` |
| `npm run offline` | 1 | 16792878 | `24979732f16d09d1541a600daf3fbc3989cf1b957977d7321d224e26eef4b82e` |

The 89-file directory contains the five atlas entries plus one coastal district, including six gzipped maps, 60 gzipped GLB levels, the scripts, fonts, credits and small context files. The full build adds the raw uncompressed model files and two manifests for reuse. Serve the `.bin` streams unchanged. The JavaScript handles gzip decoding itself. Do not mark these files as already decoded or rewrite missing files to HTML.

## Routes on the local server

- [CECUT](http://127.0.0.1:4173/?lugar=tijuana) → [plaza](http://127.0.0.1:4173/?lugar=tijuana&parada=cecut&vista=calle) → [Las Torres](http://127.0.0.1:4173/?lugar=tijuana&parada=las-torres).
- [Plaza Río](http://127.0.0.1:4173/?lugar=tijuana&parada=plaza-rio&vista=calle) → [Mercado Hidalgo](http://127.0.0.1:4173/?lugar=tijuana&parada=mercado-hidalgo&vista=calle).
- [El Toreo today](http://127.0.0.1:4173/?lugar=tijuana&parada=toreo) → [historic study](http://127.0.0.1:4173/?lugar=tijuana&parada=toreo&vista=historia) → [Plaza Monumental](http://127.0.0.1:4173/?lugar=tijuana&zona=playas&parada=monumental).
- [Malecón, facing north](http://127.0.0.1:4173/?lugar=tijuana&zona=playas&parada=malecon&vista=paseo&m=565&rumbo=norte) → [junction on the map](http://127.0.0.1:4173/?lugar=tijuana&zona=playas&parada=malecon&vista=paseo&plano=1&m=866).
- [Valle de Guadalupe](http://127.0.0.1:4173/?lugar=valle-de-guadalupe) → [Tijuana map only](http://127.0.0.1:4173/?lugar=tijuana&motor=2d).

## Check the browser package

Run these from the checkout above in a second terminal. Browser scripts create isolated loopback servers. Make sure the Playwright browser dependencies are available. The Linux WebKit run used its bundled headless WPE executable via `--executable` because the optional GTK display libraries were absent. The Chromium runs used the corresponding installed Chromium binary with SwiftShader. Use `--chromium` on the matrix and offline scripts or `--executable` on the browser check if a local path is necessary.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt -r requirements-review.txt
.venv/bin/python -m playwright install chromium webkit
.venv/bin/python pipeline/playas.py
.venv/bin/python pipeline/extension_smoke.py work/owner-review --engine webkit
.venv/bin/python pipeline/extension_smoke.py work/owner-review --engine chromium
.venv/bin/python pipeline/extension_qa.py --profiles desktop phone narrow --out work/verified
.venv/bin/python pipeline/extension_qa.py --profiles phone --chapters links playas --motion no-preference --out work/motion
npm run offline
.venv/bin/python pipeline/extension_offline.py
```

The browser check loads the actual generated files, compares every local response with the package and verifies six map streams and 60 GLB headers. It checks the color of the center of La Bola in one known viewport after the first right turn, a regression against a nearby tree obscuring the dome. The profile check inspects link targets in the source panels without opening external pages. It tests both modes of El Toreo, the regional route and the 2D fallback. It has no cookies, credentials or external requests. A physical phone and real network remain separate checks.

The accompanying [report generator](../../pipeline/extension_report.py) can refresh the receipts and local gallery after inspecting a new result. It writes to this directory. Use an isolated branch and a clean application source commit. The OpenCities candidates follow a separate upstream readiness process.
