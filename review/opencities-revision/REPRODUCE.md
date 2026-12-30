# Reproducing the map audit

The shortest route to the graphics and visitor checks is [the accelerated review](ACCELERATED.md). It uses the exact fork trees. No data regeneration is necessary. These additional instructions describe how the source and geometry receipts were produced.

## Source worktrees

Use disposable local directories with the following names. All commands below run from their common parent. The checks used Node.js 24.24.0, Python 3.12.16 and Shapely 2.2.0. Keep Python assertions enabled. The map binaries and their data licences stay with the place.

| Folder | Repository | Revision |
|---|---|---|
| `proof` | [Baja California 3D](https://github.com/chekos/baja-california-3d) | The commit containing this file |
| `atlas` | [Baja California 3D](https://github.com/chekos/baja-california-3d/tree/ef1ba3c15b29dcbe03988f54e6ef777ce7c9021c) | `ef1ba3c15b29dcbe03988f54e6ef777ce7c9021c` |
| `builder` | [OpenCities](https://github.com/william-wei-zhu/opencities/tree/1fa64e24ff311b095699b372ec57b5050f212b74) | The original builder at `1fa64e24ff311b095699b372ec57b5050f212b74` |
| `official` | [OpenCities](https://github.com/william-wei-zhu/opencities/tree/0e0424416ae8077020dbd130110bf3b151e54ea8) | The builder for the final street data and the pinned test base, with dependencies from the upstream lockfile |
| `tijuana`, `mexicali`, `playas-de-rosarito` | [OpenCities fork](https://github.com/chekos/opencities) | Exact named branches in [candidate-checks.json](candidate-checks.json), with the submitted heads available in their local histories |

Use a filtered clone for OpenCities. [sparse.txt](sparse.txt) lists the relevant paths for the official tests. The older builder only needs its builder sources, package files and dependencies. The three fork trees need their own place directories. Install dependencies with each repository's lockfile. The before/after tests read a few earlier commits without checking them out. For the old Rosarito selection geometry, [verify.py](verify.py) reads only `place.json` from the first geometry study. Its street data are never used as an input. The clean submission candidate descends directly from the submitted PR.

## Rebuild the reference rows

```sh
E="$PWD/proof/review/opencities-revision"
export PYTHONDONTWRITEBYTECODE=1
python3 "$E/dense.py"
node "$E/restore.mjs" "$PWD/atlas" "$PWD/builder" "$PWD"
```

[dense.py](dense.py) extracts only the three scene files from the pinned archives named in each `proof/contributions/opencities/candidates/<city>/candidate.json`. For shallow checkouts, supply `--archives /absolute/path` with those exact gzip files named `<city>.patch.gz`. The script verifies the compressed blob, uncompressed patch, credit overlay and reconstructed scene. [restore.mjs](restore.mjs) rebuilds the pre-model layer, compares original and dense row order and checks the tree buffer. It writes the intermediate scenes to `baseline/`. No latitude or longitude is taken from a screenshot.

[adapt.py](adapt.py) generates the simplified shapes, counts, notes and selection targets. To replay it in a clean, disposable fork worktree use `python3 "$E/adapt.py" . tijuana` and substitute the other slugs in turn. It reads the submitted tree from Git, removes only obsolete models matching the original PR blobs and writes to that city's directory. The optional Rosarito card is produced separately. Confirm no tracked difference after replay against the candidate.

## Street and About rows

The extract at [OpenStreetMap France](https://download.openstreetmap.fr/extracts/north-america/mexico/) rotates. The [intake ledger](intake.json) records its snapshot timestamp and SHA-256. The original command receipts there predate restoration, clipping and the upstream privacy update. Use [street-audit.json](street-audit.json) and [candidate-checks.json](candidate-checks.json) for final counts. An updated extract is a new run. Do not label it a replay.

```sh
set -eu
test "$(git -C official rev-parse HEAD)" = 0e0424416ae8077020dbd130110bf3b151e54ea8
test "$(shasum -a 256 "$PBF" | cut -d' ' -f1)" = bdde371391c161bc33e26e920392005ae5b508d55f1b9d0ae4a7332f58149458
export OPENCITIES_CACHE="$PWD/cache"
for city in tijuana mexicali playas-de-rosarito
do
  raw="$PWD/recheck/$city/places/mx/$city"
  test ! -e "$raw"
  mkdir -p "$(dirname "$raw")"
  cp -R "$city/places/mx/$city" "$raw"
  (cd official && npm run -s street -- "$raw" --extract "$PBF")
  (cd official && npm run -s about -- "$raw" --extract "$PBF")
done
python3 "$E/curate.py" "$PWD/atlas"
node "$E/name-review.mjs"
python3 "$E/verify.py"
```

Set `PBF` to an absolute path first. The upstream About workflow may consult public Wikidata. The commands ran using the same archived extract on 30 December 2026. [curate.py](curate.py) checks the retained raw lines, in order, and the region mask. Without `--apply` it only checks the city files. For a new extraction, read every required name again using current upstream instructions. Keep local review lists out of reports.

## Geometry and browser receipts

[engine-check.mjs](engine-check.mjs) uses the real upstream loader, selection, collision and terrain functions. Run `node "$E/engine-check.mjs"` with `official` at a local integration commit whose first parent is the test base. The [accelerated runner](accelerated.sh) shows how to construct that commit from the unchanged place tree. The commit's timestamp is local. Its parent IDs and integrated tree determine precisely what was tested.

[previous.py](previous.py) checks the 18 older screenshot blobs against [their public receipts](evidence/before.json) and the submitted place trees. It assembles local comparison sheets with the project's own `sheet()` helper. [capture.py](capture.py) and [static_check.py](static_check.py) describe how the archived logs from this particular cloud workspace were summarized. Their private scratch directories, absolute paths, local names lists, third-party avatars and raw tour diagnostics are excluded. Terminal trailing spaces were stripped and checkout paths replaced with a dot. Published image sheets contain the ordinary six official site views. The raw screenshots are identified by hashes in the corresponding gate record.

The local production builds use the upstream PR selection of the changed place plus eleven samples. They do not prepare the whole global catalogue. They use Node 24 and the local build outputs. Upstream CI separately selects Node 26 and an external map cache. [download.mjs](download.mjs) uses the upstream checker's `downloadOf()` function for the files in these three places. The compressed package budget, raw Git-tree size and wire bytes measured at opening cover different things. `npm run ready` invokes the official static checks, default 390 × 844 mobile performance test at DPR 2, and opening plus five stills. `DESKTOP=1 TOUR=1 npm run speed -- mx/<city>` measures a 1200 × 750 desktop view with pins. The unmodified upstream `tour()` separately attempts the five visits and badge. Pins and successful selection tests cannot establish that a visitor completed the tour.
