# Reviewing all five areas

## Local and portable builds

Use Node 24.24.0 and npm 11.21.3 to reproduce the recorded release candidate. Run the standard [build](../README.md#abrir-en-local), then `npm run offline`. The local viewer requests a single area plus the active level of each model. The single-file build embeds all areas, both levels of every model, styles, fonts, the northern profile and notices. It does not contact a service. Opening an external reference still needs a connection.

In the viewer, open **Mapa regional** from the location selector, the desktop header, the help dialog or the wordmark. The local [direct link](http://127.0.0.1:4173/?lugar=tijuana&vista=region) also opens it. Moving the slider north or south changes the east-west section. Each nonempty row reports its minimum and maximum elevation. The terrain is sampled at a nominal 250 m spacing. Blank cells interrupt the line between separated land masses. Read the [metadata and data contract](../sources/norte/README.md) for coverage and projection. The red points are window centers. The three small reference labels are OSM nodes.

## Browser review and guide

The browser tests use the Python Playwright package and Chromium with WebGL 2 via SwiftShader. The PDF uses ReportLab with font subsets made from the same licensed local Fontsource packages. Use an isolated Python 3.12 environment. The tools here were checked with the versions in [requirements-review.txt](../requirements-review.txt).

```sh
python3 -m venv .review
.review/bin/python -m pip install -r requirements-review.txt
.review/bin/python -m playwright install chromium
.review/bin/python pipeline/integration.py
.review/bin/python pipeline/guide_frames.py
.review/bin/python pipeline/guide.py
```

Both browser commands accept `--chromium /path/to/chromium`. The aggregate run visits the local build at two sizes and verifies that the combined file works offline. It checks marker hit targets for each area at four small sizes and switches between places inside a single, offline HTML file. The regional test covers the direct link, launcher, controls, external data credit, place selection and selected automated accessibility rules. It compares the displayed extrema to the original grid and checks for horizontal clipping. Run `pipeline/region_qa.py` separately for that test. Rerun `pipeline/integration.py --report-only` only after the browser runs. This compares recent receipts and asset hashes against the same build.

The guide generator captures original, unedited map and WebGL views at the page's target aspect ratios with UI controls hidden. It places attribution in the page footer. No third-party photo, external texture or government document is embedded. The illustrations use the same camera parameters as the interactive atlas. The links allow comparison with the references. Chromium versions, graphics hardware and font rasterization can change screenshot bytes. Compare a new proof visually before replacing a prior one.

Review output normally goes to `work/qa/`, `work/collection/`, `work/screen-review/` and `work/guide/`. Pass `--record` to the aggregate review and guide composition commands to deliberately refresh their repository receipts. The separate city branches preserve the earlier, individual-file measurements.

### Using the PDF

Download the [Spanish phone guide](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/collection/guia-visual.pdf) and open it in a reader that supports internal PDF links. On the first page, tap a red point or the name below the map to open an area. Tap a numbered marker or its row to reach a landmark. Each page links back to its area. The external links open references for comparison, including dated images where available. All 32 pages and 46 atlas views work offline. The [receipt](../review/collection/guide.json) records each capture, the active camera, the map targets and the exact file hash.

For a new proof, regenerate the frames and review every page of `work/guide/Baja California 3D - Guia visual.pdf`. Composition checks the page count and every link destination, including URL query strings and coordinates of the 30 map links. Run the same guide composition command with `--record` after review to write `guide.json`. Replace `review/collection/guia-visual.pdf` with that reviewed PDF and run `node --test tests/collection.test.mjs` to check the hashes, camera list, target bounds and coverage of the entire catalog.

### Reduced motion and loss of WebGL

Run `python3 pipeline/resilience.py --chromium /path/to/chromium` after the combined offline build. The [additional offline test](../review/collection/resilience.json) uses a fresh context for each place, networking disabled, Chromium's 4× CPU slowdown, a device pixel ratio of 2 and a 390 × 844 viewport. The canvas uses the atlas's own density cap. This test opens the portable file, while the unthrottled times in the [comparison](../review/collection/README.md) measure local HTTP responses. Neither emulation establishes physical device performance.

The test follows all 25 stops by number, checks focus return from help, the menu and every source dialog, compares source URLs, and audits these views with axe. It then uses the browser's WebGL context loss extension. The real loss event must retain the last stop, preserve keyboard and touch navigation in 2D, and allow classification to be turned on. Use `--record` to refresh the checked-in receipt after review.

### Comparing the portable builds

The [paired measurements](../review/collection/startup.md) report first submission, base geometry, the longest startup task and the time until the first camera is settled. To repeat them, keep the original collection commit available locally. In a shallow clone, fetch just that commit first. The example assumes the current viewer and portable file are already built, the Python review environment is active and `work/first-collection` is unused.

```sh
git worktree add --detach work/first-collection 0cd8301983380bdc3af1bb14b3cc451f9b761e17
(cd work/first-collection && npm ci --ignore-scripts --no-audit --no-fund && npm run build && npm run offline)
python3 pipeline/render_check.py
python3 pipeline/startup_compare.py 'work/first-collection/work/offline/Baja California 3D.html'
```

Run the timing comparison alone. Both scripts accept `--chromium /path/to/chromium`. Each writes under `work/collection/` unless `--record` is passed. The image comparison serves both versions from memory, draws each layer with the same local browser and checks all RGBA pixels. The tower and stadium changed after the first benchmark. The timing comparison verifies the original HTML digest and takes only its viewer bundle. It writes a control in `work/startup/control.html` with the same data, geometry, fonts, CSS, credits and surrounding document as the current portable file. Every byte outside the inline viewer must match. Both renderer digests and the shared document digest are recorded. The test also checks identical backing dimensions, model geometry byte counts, triangle counts and draw calls within each area. The separate reduced-motion test also reads the actual red dot on each locator canvas and checks its center against the stop coordinates.

## External checks

See [OpenCities compatibility](../contributions/opencities/README.md) for the current hold and the local cross-branch check. With verified per-city preview trees present, `python3 pipeline/trials.py` launches the native SIZES script in a new browser for every sample. It performs three rounds through the four cities in order, one city at a time. The script verifies the patch hash, threshold counts and medians. It preserves the earlier single-run reports. Time measurements on this shared software renderer are diagnostic. Passing the file, size or camera checks does not certify the full upstream site. The [federated registry drafts](../contributions/mexico-3d) remain incomplete without an approved URL.
