# The atlas pipeline

The independent atlas uses WGS84 input, a small local coordinate grid and ordinary glTF files. Only the optional export command loads OpenCities. Build each place from one definition under `places/` and its own bounded source snapshot under `sources/`. A project can use these without running the viewer.

## Reproduce

Use Node 24 (22.14 or newer with TypeScript support), npm, Git and Python 3.12. The Python tools are for data refresh and external validation. Install from the project root.

```sh
npm ci --ignore-scripts
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm test
.venv/bin/python -m unittest discover tests
```

On a branch containing places, `npm run data` assembles the local catalog and map assets in `dist/`. Use `npm run receipts` to also refresh what goes into version control. Each asset receipt records input hashes, bounds, classes of height, measured bytes and a reference for every modeled stop. Review its diff before committing. All regenerated files live under `dist/` or `work/`. No access key is needed.

Fetch optional upstream tools with `.venv/bin/python pipeline/setup.py oc mx`. These are filtered, detached checkouts pinned by commit, omitting other places' large archives. The editable atlas never depends on an upstream web service. This workflow posts nothing.

## Map contract, version 1

- Each place has a stable id, a WGS84 `[longitude, latitude]` center, a half-width `reach` in meters, a kind and an ordered list of stops. See the [two-town data and walking checks](../review/occidente/README.md) for the Jalisco and Zacatecas sources and localities. A study window is not an administrative boundary. The capture stores the actual geographic box. The national line, where relevant, is a clipping input. Study windows can expand independently.
- The signed local pairs in the vector arrays are **half meters east and north**, with the same scale factors as the OpenCities builder. Convert with `east = 111320 × cos(latitude) × Δlongitude` and `north = 111320 × Δlatitude` before quantization. This short-range approximation is for visualization. Use a surveyed projection for measurements.
- `osm.json.gz` has arrays of `[wayId, selectedTags, flatCoordinates]`. It includes whole way outlines, selected public names and street classes. No contributor identities, phone numbers, addresses or user histories are copied. This extract captures ways, so complex multipolygons can be incomplete. Capture filters structures smaller than 10 m² apart from selected sites. A size, height and stop-distance ranking limits dense maps to the configured budget. The candidate count documents the difference.
- Ground is stored separately in `terrain.json.gz`, using the north-first Mapzen Skadi grid convention. The first sample is `low + steps[0]/10` meters above the EGM96 geoid. Accumulate later differences in decimeters, row major. Sampling is bilinear, followed by rounding. The grid has 5% extra reach for edge interpolation. The atlas makes no claim to a survey of bare ground.
- `map.bin` is gzipped UTF-8 JSON. Buildings are `[sourceId, decimetersOrNull, method, class, flatCoordinates]`. Roads are `[sourceId, highway, name, flatCoordinates, bridgeFlag]`. The remaining layers use the input layout. Model replacements are removed from the base layer. Receipts count the remaining footprints separately from models.
- `tag` means the height was recorded in OSM. `municipal` indicates a Tijuana city import matching a 3.5 m multiple of its tagged levels. `levels` is a display estimate of 3.2 m per floor where only a count exists. `ml` is a modeled source estimate. `unknown` remains null. None of these imply a measured building. Consult the individual landmark sources for any published dimensions.

### Refresh an area

Use `.venv/bin/python pipeline/anchors.py places/<id>.json --record` to capture the source versions of the mapped anchors, replacements and named related objects. Run again without `--record` to verify. The ledger dates edits to ways and nodes, not construction or survey work. Record significant discrepancies with published sources in the local notes.

In areas with sparse building coverage, `footprintTiles` selects Mexico's zoom 9 quadkeys from the [Microsoft open dataset](https://github.com/microsoft/GlobalMLBuildingFootprints). Each versioned release file is pinned in `pipeline/versions.json`. The capture uses full OSM building coverage before adding this layer. It skips multi-ring and invalid detections, areas below 12 m², offshore or cross-window polygons, overlaps with mapped buildings, field and fountain exclusions, road centerlines, and duplicate detections. Where two detections overlap it prefers the larger one. The `localExclusions` field counts failures inside a coarse 500 m margin, with the first applicable exclusion recorded.

`ml.json.gz` preserves its own layer. IDs starting with `m` concatenate a nine-digit quadkey with a one-based eight-digit row number in the precise pinned Mexican release. Look up licenses per layer in the manifest and retain the complete [data agreement](../licenses/CDLA-Permissive-2.0.txt). A negative or absent source height supplies no value.

For an area with `temporal: true`, the separate height pass uses the public 2023 Open Buildings GeoTIFFs and the 4 m overview. See [attribution and license](../NOTICES.md). On a machine with GDAL 3.10 Python bindings and NumPy, run `/usr/bin/python3 pipeline/temporal.py sources/mexicali` to verify a saved result or use `--record` on an isolated branch after inspecting a new area. Run `/usr/bin/python3 tests/temporal_gdal.py` for the small sampling tests. These optional tools are unnecessary for an ordinary atlas build.

The raster script reads only the needed height and presence blocks by HTTPS byte range. Each input window, offset, length and digest is in `height-ranges.json`. The per-area limit is 85 MB. The score is uncalibrated. The local inclusion rule requires at least two interior cell centers and at least half of all interior centers with a score of 0.65 or higher and a height between 2 and 100 m. Whole-meter medians are estimates above ground from 2023. They can miss changes, merge adjacent roofs or miss narrow elements. They never replace an OSM height, floor count or model. They have their own sidecar to avoid attaching an inferred value to a source way. OpenCities generates its own estimates without this input.

The checked-in snapshots are the durable input. The statewide PBF rotates. `pipeline/setup.py osm` checks its SHA-256 and rejects silent changes. To process a new epoch, review the source license, replication time, checksum and feature changes in an isolated branch. Update `pipeline/versions.json`, then run the following with the place id you are working on.

```sh
.venv/bin/python pipeline/capture.py places/tijuana.json
.venv/bin/python pipeline/context.py places/tijuana.json
npm run receipts
```

The optional capture downloads only missing, pinned terrain tiles. The default cache path is `.cache/`. Updating a source pin requires refreshing affected snapshots together. The scripts do not download commercial imagery.

For a region that exceeds 40 million 4 m cells, `pipeline/temporal.py` processes horizontal strips. Each outline belongs to the strip containing its southern edge. Overlap extends far enough north to include the entire building. Version 2 of the range receipt lists the sub-windows in order. The 85 MB cap still applies to their combined reads. The program releases each grid before opening the next.

The Valle snapshot uses [a separately documented 2018 sector](../sources/valle-de-guadalupe/README.md). The map reads only its checked geographic coordinates, label points and date. Its color ramp and northwest hillshade come from the unmodified elevation grid. Road strokes expand to stay legible at regional scales. Vineyard hatching is symbolic and does not record row direction, parcel ownership or operating status. The inspector links the mapped land use to its OSM way.

## Landmarks

Each authoring module exports a dictionary of model constructors indexed by stop id. `pipeline/geometry.mjs` emits uncompressed, indexed GLB 2.0 with baked meter coordinates (+X east, +Y up, -Z north), a grade anchor at y=0 and stable integer material panels. Its two mesh resolutions share one origin. The generator enforces the 300,000 byte base level budget, validates both levels with Khronos glTF Validator and checks any published height against the highest vertex. Source notes distinguish spatial control from estimated proportions. An independently documented physical height is required for the México 3D landmark manifest. A study can still be inspected and improved.

## Contributions

Run `npm run opencities -- tijuana --receipt` after `npm run data`. The adapter sends OSM ways, mapped tree nodes and terrain through the pinned upstream scene builder. Where Microsoft footprints are present, it also uses the builder’s anonymous house list and includes the full CDLA text in the generated sources. The exporter leaves those heights to the engine. It prepares the initial scene, then runs its GLB importer and per-place checker. It removes municipality-derived height multiples before that builder classifies floors. The builder can generate its own approximations, including unmeasured heights and trees. The generated `work/exports/opencities/<id>.patch` is a binary-safe Git diff restricted to one place. The command tests application against the pinned index without changing it. The Git tree of this atlas, receipts and build commands reproduce the diff. Running with the same OS, Git, Node and dependency versions avoids compression differences.

For a region, get agreement on an appropriate classification first. A cluster of settlements does not automatically satisfy the single-city rule. For any prospective submission, recheck the live directory, branches, open issues and pull requests, confirm approval to contact the project, update the tool pin if needed, review the tour and run the current upstream `npm run ready -- mx/<id>`. A successful file check alone does not establish page speed or visual fidelity.

The México 3D adapter produces small drafts with a deliberately null `live_url`. Check a draft with `.venv/bin/python pipeline/registry.py tijuana`. It fails if any other field violates the pinned schema. Once a live viewer has been approved, use `--approved-url` with its exact HTTPS deep link, including `?lugar=tijuana`. The script writes a schema-validated file for review under `work/exports/mexico-3d/cities/`. Verify that it opens and run the upstream registry and portal tests in a separate review checkout before submission. Do not submit a draft or a fabricated link.

## Viewer and review evidence

After installing the Node dependencies, run `npm run build` to write the static viewer in `dist/` and `npm run preview` for a server bound to loopback. Each place shares the same renderer. A query can specify `?lugar=tijuana&parada=cecut&vista=calle`. The map view accepts `vista=mapa` and `alturas=1`. Force a WebGL-free run with `motor=2d`. The viewer reads only its local bundle. It opens source pages only when a reader follows a reference.

The area receipt reports both portable GLB sizes and web sizes. Portable models remain uncompressed. The browser requests their gzip variants with the suffix `.glb.bin`. Serve both these files and `map.bin` as opaque binary bytes. The viewer runs `DecompressionStream` itself. Keep the notices with any copy of the build. The downloadable HTML produced by `npm run offline -- tijuana` includes the same data, model files, fonts and licensing texts, without an HTTP dependency.

The rendered terrain flattens foundations inside each documented pad and blends into the surrounding samples. Readouts on the ground use the original elevation grid. Mapped trees are instanced symbols. The `context` stage builds a regional locator from a larger clip of the same OSM extract to make edges and excluded neighborhoods visible. Tree arrays are [node ID, half meters east, half meters north, palm flag]. These positions are individually tagged, with generic heights and canopy shapes.

Reproduce a browser review after building the viewer and offline HTML. Use a fresh virtual environment or install the review dependency alongside the capture tools.

```sh
.venv/bin/python -m pip install -r requirements-qa.txt
.venv/bin/python -m playwright install chromium
.venv/bin/python pipeline/qa.py tijuana
```

Pass `--chromium /path/to/chromium` to use a compatible local browser. By default the test writes into `work/qa/<id>/`. Append `--record` only to replace the tracked screenshots and then run `node pipeline/review.mjs tijuana` to regenerate the illustrated review. The report checks hashes against the screenshots and the compiled asset receipt. Browser captures are tied to the project revision that made them. Revisit that place's branch for the corresponding CSS, JavaScript, catalog and HTML. Later branches can add new places to the catalog.

Two viewports complete the tour with reduced motion. A separate local-file test completes it with motion on and networking disabled. Timings record map decode, the first render command and completion of the background building batches. The largest startup task is observed through the Long Tasks API. Measurements exclude display latency and the operating system's graphics allocations. Heap and geometry buffers can overlap. Treat results as local diagnostic measurements. Inspect all views manually, including on a physical phone, before any public launch.

For the four phone layouts, run `npm run offline -- mexicali` and `.venv/bin/python pipeline/screens.py "work/offline/Baja California 3D - Mexicali.html" --area mexicali`. The test checks controls in portrait and landscape, taps every marker and reports short panels that can scroll. To test the entire atlas, build it with `npm run offline`, pass `"work/offline/Baja California 3D.html"` and omit `--area`. That also tests the offline place selector through the catalog. View captures and the HTML file hash under `work/screen-review/`.

Use `/usr/bin/python3 pipeline/profile.py places/ensenada.json riviera --turn -47 --reach 80 --grid` with the GDAL setup and pinned ranges. This prints local coordinates along the building axes and the nearest sampled cells in a 4 m grid. Avoid using these estimates to certify a tower, peak or façade. Omit `--grid` for a geometry-only check. Scanlines for the independent viewer use the original coast ways. Both it and the native export display the sea surface at zero while retaining the input Skadi elevations in the source snapshot.

## Branches and review

Capture numerical results in `review/<id>/`. Keep test screenshots, archives, traces, videos and temporary exports under ignored `work/`. The [historical review ledger](../review/archived-20261230.json) references earlier media by immutable release and digest. The approved share images are runtime assets under `social/art/`. The matching `atlas/oc-<id>` branch, when present, adds a compressed place-only patch in `contributions/opencities/` for review against the recorded upstream pin. Keep these generated patch branches separate from the atlas source. Revalidate a patch against the current upstream branch in a separate checkout before opening any pull request.

### Local OpenCities trial

Prepare a detached, sparse test tree from the pinned checkout and the generated patch. This can be run on a POSIX system with Git, Node 24 and Chromium. The helper creates hard links for the locally installed dependencies. Keep the worktrees on one filesystem and do not run package installation in the preview tree. If an older trial exists, use a fresh workspace to preserve the earlier evidence.

```sh
.venv/bin/python pipeline/setup.py oc
npm run build
npm run opencities -- tijuana
.venv/bin/python pipeline/oc-worktree.py tijuana
.venv/bin/python pipeline/oc-engine.py tijuana
ATLAS_BROWSER=/absolute/path/to/chromium node pipeline/oc-tour.mjs tijuana
```

The helper verifies the patch and checks neighbors, then runs the pinned project's prepare-data step for that one place. It prepares an isolated local commit which is never pushed. The engine test checks that the terrain mask and road network exist, then visits all five landmarks and checks the high-detail responses without an avatar. The tour script runs the upstream automated visit on loopback with software WebGL, blocking optional remote media. It writes `work/oc-tour/<id>/result.json` and a local diagnostic screenshot. It does not change the site, relax tour timeouts or claim that a failure is a pass.

For size diagnostics, run `.venv/bin/python pipeline/oc-speed.py tijuana`. The wrapper supplies a loopback server to the upstream `site/scripts/speed.mjs` with `SIZES` mode. Use the browser revision installed for that project's Playwright package. The optional `--record` flag saves the output in the review folder. This tests a software renderer. The upstream ready command also needs the entire site and its test fixtures. Read the place's compatibility notes before interpreting results.

On a candidate branch created from the place checkpoint, run `node pipeline/package-patch.mjs tijuana`. It checks the generated patch against the expected SHA-256 and the pinned Git index. To inspect that compressed branch artifact from a separate clean OpenCities checkout, use `gzip -dc /path/to/tijuana.patch.gz | git apply --check`. Do not send it while approval or upstream checks are outstanding.

## Future work

The atlas currently contains no audio. If a later place study includes sound, keep a reusable asset or emitter definition separate from the geographic zone, and keep listener position and orientation with the active camera. Make playback optional. [How to make your 3D worlds sound better](https://developers.openai.com/blog/how-to-make-your-3d-worlds-sound-better) is a design reference for that later work.
