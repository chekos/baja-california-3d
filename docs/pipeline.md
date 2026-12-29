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

- Each place has a stable id, a WGS84 `[longitude, latitude]` center, a half-width `reach` in meters, a kind and five stops. A study window is not an administrative boundary. The capture stores the actual geographic box. The national line, where relevant, is a clipping input. Study windows can expand independently.
- The signed local pairs in the vector arrays are **half meters east and north**, with the same scale factors as the OpenCities builder. Convert with `east = 111320 × cos(latitude) × Δlongitude` and `north = 111320 × Δlatitude` before quantization. This short-range approximation is for visualization. Use a surveyed projection for measurements.
- `osm.json.gz` has arrays of `[wayId, selectedTags, flatCoordinates]`. It includes whole way outlines, selected public names and street classes. No contributor identities, phone numbers, addresses or user histories are copied. This extract captures ways, so complex multipolygons can be incomplete. Capture filters structures smaller than 10 m² apart from selected sites. A size, height and stop-distance ranking limits dense maps to the configured budget. The candidate count documents the difference.
- Ground is stored separately in `terrain.json.gz`, using the north-first Mapzen Skadi grid convention. The first sample is `low + steps[0]/10` meters above the EGM96 geoid. Accumulate later differences in decimeters, row major. Sampling is bilinear, followed by rounding. The grid has 5% extra reach for edge interpolation. The atlas makes no claim to a survey of bare ground.
- `map.bin` is gzipped UTF-8 JSON. Buildings are `[sourceId, decimetersOrNull, method, class, flatCoordinates]`. Roads are `[sourceId, highway, name, flatCoordinates, bridgeFlag]`. The remaining layers use the input layout. Model replacements are removed from the base layer. Receipts count the remaining footprints separately from models.
- `tag` means the height was recorded in OSM. `municipal` indicates a Tijuana city import matching a 3.5 m multiple of its tagged levels. `levels` is a display estimate of 3.2 m per floor where only a count exists. `ml` is a modeled source estimate. `unknown` remains null. None of these imply a measured building. Consult the individual landmark sources for any published dimensions.

### Refresh an area

The checked-in snapshots are the durable input. The statewide PBF rotates. `pipeline/setup.py osm` checks its SHA-256 and rejects silent changes. To process a new epoch, review the source license, replication time, checksum and feature changes in an isolated branch. Update `pipeline/versions.json`, then run the following with the place id you are working on.

```sh
.venv/bin/python pipeline/capture.py places/tijuana.json
npm run receipts
```

The optional capture downloads only missing, pinned terrain tiles. The default cache path is `.cache/`. Updating a source pin requires refreshing affected snapshots together. The scripts do not download commercial imagery.

## Landmarks

Each authoring module exports a dictionary of model constructors indexed by stop id. `pipeline/geometry.mjs` emits uncompressed, indexed GLB 2.0 with baked meter coordinates (+X east, +Y up, -Z north), a grade anchor at y=0 and stable integer material panels. Its two mesh resolutions share one origin. The generator enforces the 300,000 byte base level budget, validates both levels with Khronos glTF Validator and checks any published height against the highest vertex. Source notes distinguish spatial control from estimated proportions. An independently documented physical height is required for the México 3D landmark manifest. A study can still be inspected and improved.

## Contributions

Run `npm run opencities -- tijuana --receipt` after `npm run data`. The adapter sends only OSM ways and terrain through the pinned upstream scene builder, then runs its GLB importer and per-place checker. It removes municipality-derived height multiples before that builder classifies floors. The builder can generate its own approximations, including unmeasured heights and trees. The generated `work/exports/opencities/<id>.patch` is a binary-safe Git diff restricted to one place. The command tests application against the pinned index without changing it. The Git tree of this atlas, receipts and build commands reproduce the diff. Running with the same OS, Git, Node and dependency versions avoids compression differences.

For a region, get agreement on an appropriate classification first. A cluster of settlements does not automatically satisfy the single-city rule. For any prospective submission, recheck the live directory, branches, open issues and pull requests, confirm approval to contact the project, update the tool pin if needed, review the tour and run the current upstream `npm run ready -- mx/<id>`. A successful file check alone does not establish page speed or visual fidelity.

The México 3D adapter produces small drafts with a deliberately null `live_url`. Check a draft with `.venv/bin/python pipeline/registry.py tijuana`. It fails if any other field violates the pinned schema. Once a live viewer has been approved, use `--approved-url` with its exact HTTPS deep link, including `?lugar=tijuana`. The script writes a schema-validated file for review under `work/exports/mexico-3d/cities/`. Verify that it opens and run the upstream registry and portal tests in a separate review checkout before submission. Do not submit a draft or a fabricated link.
