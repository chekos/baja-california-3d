# Share cards for Atlas en relieve 3D

[Avenida Revolución](art/tijuana--avenida-revolucion.jpg) · [56 routes and model digests](review/cards.json) · [Baja release verification](../review/tijuana-extension/revolucion-live.json) · [Previous release](review/live-20261230/README.md)

The original Baja California root remains the entry point. Seven area pages, Playas de Tijuana, 46 current stops and one historical reconstruction of El Toreo have individual Spanish metadata and 1200 × 630 images. All 42 earlier cards retain their original artwork. The two new overviews and twelve individual images use the actual atlas models. [Teocaltiche](art/teocaltiche.jpg) and [Nochistlán](art/nochistlan.jpg) each have six stops and their own walking route. Check the staged site before assuming new links are live.

## Stage a public release locally

Use Node 24 from the repository root. The full build uses the pinned lockfile and local source snapshots. An existing stage can be verified without rebuilding by passing its site directory to `node social/release.mjs --check`.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
node social/release.mjs --stage
npm test
```

Of the [previous 149 assets](review/previous-42.sha256), 142 are identical, including map and model files, all existing artwork, favicons and fonts. New shared files cover the catalog, markup, CSS, JavaScript, web manifest, sitemap and notices. The release check verifies the catalog, hashes, compressed meshes, public headers and Worker configuration. Start with a fresh stage for another revision.

| Local path | Purpose |
| --- | --- |
| `work/public-social/site/` | Exactly the 194 assets in [web.sha256](review/web.sha256), plus the existing public `_headers` file |
| `work/public-social/worker.mjs` | Standalone metadata handler and embedded allowlist |
| `work/public-social/cloudflare.config.ts` | Unchanged configuration for the existing public domain and ASSETS binding |

Only the release coordinator should use this package with the existing public deployment process. Keep the generated module outside the static directory. The raw build, source tree, review files and rendering tools stay out of the uploaded assets. No changes to any other host or access settings are required.

### Build Output for the existing public Worker

The optional packaging step uses the official Cloudflare Build Output writer to copy the verified files and unbundled Worker into `work/atlas-prebuilt`. It checks the full set after writing. This directory contains the public configuration, one module and its ASSETS binding. No credentials are required for the local checks.

```sh
npm install --prefix work/revu/tools --ignore-scripts --no-audit --no-fund cf@1.4.0 @cloudflare/build-output-utils@1.0.5
node social/prebuilt.mjs
(cd work/atlas-prebuilt && ../revu/tools/node_modules/.bin/cf deploy --prebuilt --no-provision --dry-run)
```

## Route behavior

The [La Revu link](https://atlas.bns.studio/?lugar=tijuana&parada=avenida-revolucion) shares a single canonical card across its five views. The viewer restores the selected point from `tramo`, the camera from `vista`, and distance and direction from `m` and `rumbo`.

| Link or parameter | Preview |
| --- | --- |
| [Atlas](https://atlas.bns.studio/) or `vista=region` | Approved regional illustration |
| `?lugar=teocaltiche&parada=mercado` | El Mercado Municipal de Teocaltiche |
| `?lugar=nochistlan&parada=los-arcos` | A modeled central section of Los Arcos |
| [Tijuana](https://atlas.bns.studio/?lugar=tijuana) | Collection of three Tijuana models |
| [CECUT](https://atlas.bns.studio/?lugar=tijuana&parada=cecut&v=4) | Approved CECUT illustration with the version parameter stripped from the canonical URL |
| [Playas de Tijuana](https://atlas.bns.studio/?lugar=tijuana&zona=playas) | District collection |
| [Malecón](https://atlas.bns.studio/?lugar=tijuana&zona=playas&parada=malecon) | Shore and deck detail. A district walk also resolves here |
| [El Toreo today](https://atlas.bns.studio/?lugar=tijuana&parada=toreo) and [the 1957–2007 reconstruction](https://atlas.bns.studio/?lugar=tijuana&parada=toreo&vista=historia) | Two separate images. Forced 2D returns to the current site, following the viewer |
| [Ensenada](https://atlas.bns.studio/?lugar=ensenada&parada=mercado) and [Rosarito](https://atlas.bns.studio/?lugar=playas-de-rosarito&parada=mercado) | Distinct markets sharing the same stop ID |

The app defaults to Tijuana for a missing place. A known Playas stop can select the district implicitly. Ambiguous, malformed, unknown and conflicting destinations fall back to the region. Canonical links use a fixed public origin, strictly ordered destination parameters and the historical qualifier only where applicable. Tracking parameters, camera choices, walking position and share versions cannot create new cards. The implementation selects complete records from the catalog. Visitor strings are never inserted into the HTML.

GET and HEAD at `/` and `/index.html` get the same metadata for people and crawlers. HTML is returned with `Cache-Control: no-store` and stale static validators removed. Every new artwork URL includes a digest of the image. The browser receives the same application body for all records. After in-app navigation, the browser URL identifies the state that a crawler will request. The viewer updates its own tab title as before. Cached copies on social platforms may persist independently. Test a fresh URL with a version parameter when needed.

## Check the staged Worker in a browser

With Python Playwright 1.62.0 and an installed Chromium, run the following command. An optional `ATLAS_CHROMIUM` variable selects the executable. The script starts a loopback-only test server and closes it and the isolated browser on exit.

```sh
python3 social/check-browser.py
npm run offline -- tijuana mexicali ensenada playas-de-rosarito valle-de-guadalupe
npm run offline -- tijuana
python3 pipeline/revolucion_qa.py --extras
```

The checker uses Twitterbot's user agent with application JavaScript disabled. It inspects the actual DOM, image responses, dimensions and hashes. It also exercises the app at desktop and phone sizes, including the 2D fallback, credits dialog, walk, place switch, reload, regional map and three software WebGL2 destinations. This test uses the local ASSETS simulation. Live edge behavior, third-party cache refresh and physical devices require separate checks.

## Recreate or extend the art

The [two-town recipe](../review/occidente/README.md#tarjetas) documents the 14 new images, higher sample counts and focused rerenders. The [catalog reader](catalog.mjs) enumerates the same places, districts, stops and alternate historical state as the viewer. Each new stop needs an accurate Spanish [image description](descriptions.es.json). Select the overview members and any camera adjustments in [styling.json](styling.json). Review the generated plan and adjust the locked release baseline deliberately when adding future atlas data. Never derive image paths from free-form request text.

Run the following after a full build. The renderer uses Blender 4.3.2 Cycles on the CPU, 36 samples, seed 81 and deterministic per-scene seeds. Use the browser version in [render.json](review/render.json) and the lockfile's Manrope font for typesetting. `--install` writes the reviewed artwork. The contact sheet stays in ignored scratch. `--write` regenerates the checked-in card table and manifests. Neither command deploys.

```sh
node social/plan.mjs
node social/coast.mjs
blender -b --factory-startup -noaudio -t 7 --python-exit-code 1 --python social/render.py --
python3 social/print.py --install
node social/release.mjs --write
node social/release.mjs --check
npm test
```

To check a hosted build, run `python3 social/verify-public.py` for all route and asset hashes, then `python3 pipeline/revolucion_qa.py --public` for the interactive checks. Where a network requires an existing HTTPS proxy, add `--system-proxy` to the browser command. Use a browser configured for that network’s trust store and keep certificate verification enabled.

The avenue miniature uses 96 samples. To reproduce it alone, use `--only tijuana--avenida-revolucion --samples 96` after the Blender separator, then `python3 social/print.py --only tijuana--avenida-revolucion`. The `--add` option installs a single new key in an otherwise complete collection and refuses to overwrite existing cards.

Append `--draft --only tijuana-playas--malecon` to the Blender command for a quick proof. The installer rejects draft frames. To reproduce the final JPEG composition without modifying the tracked files, run `python3 social/print.py` with the full local frame set. Compare `work/cards/printed/` to `social/art/`. Renderer and browser versions can affect pixels. The committed cards and their recorded SHA-256 hashes are the release originals.

### Geometry, interpretation and credits

- Individual landmark studies import the atlas LOD1 geometry. The overview boards display three separate models at different scales. Their tabletop arrangement is illustrative. The Malecón detail is a larger-scale section of the same deck.
- The avenue scene uses the full-resolution Arco model and its mapped setting. Thirteen neighboring footprints and eight tree positions come from the Tijuana map. Unknown building heights remain flat. The road surface and trees are illustrative. [Provenance and limitations](../sources/tijuana/revolucion.md).
- Coastal scenes use the atlas relief and water mask, the viewer's deck and stair geometry and mapped footprints where heights are available. The display does not establish access conditions or precise dimensions. Cork, decorative vegetation, surf, pigments, lighting and the vineyard motifs are illustrative treatments.
- The approved regional and CECUT illustrations are retained verbatim. Their [originals and exports](https://github.com/chekos/baja-california-3d/tree/841fbffa8df7c719407d4890f55906498baf880f/review/social-preview-20261230/directions/final-candidates/) are independent of the model rendering pipeline.
- [Attribution and reuse](../NOTICES.md) covers the MIT source and original geometry, © OpenStreetMap contributors under ODbL, terrain from Mapzen and INEGI, and other layers where applicable. The website preserves the full notices and font licenses. The card manifest identifies specific compressed source assets, raw mesh hashes and map windows. Each area's existing `data/<area>/receipt.json` records layer, model and reference details. No third-party photographs, sound or basemap tiles are used in the renderer.
