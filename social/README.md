# Previews for the public Baja California atlas

[View all 41 cards](review/contact.jpg) · [Find a URL, image or model digest](review/cards.json) · [Check the release](review/verification.json)

The root represents the whole region. Five area pages, Playas de Tijuana, 33 present-day stops and a separate historic view of El Toreo each have their own title, description, canonical URL, alternative text and 1200 × 630 image. The original regional and CECUT illustrations retain their approved v3 PNG paths and bytes. The other 39 images come from the atlas geometry.

## Stage a public release locally

Use Node 24 from the repository root. For a lightweight handoff, point to the previous **public** static site directory with its 101 files. The checker only reads the files on the pinned allowlist. No credentials, npm install or renders are required for this path.

```sh
node social/release.mjs --stage "$PREVIOUS_PUBLIC_SITE"
node social/release.mjs --check work/public-social/site
```

For a fresh checkout without those assets, use the pinned lockfile and local source snapshots.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
node social/release.mjs --stage
npm test
```

Both paths verify the [previous manifest](../review/social-preview-20261230/web-two-route.sha256), original root HTML, public headers, public Worker configuration and catalog. They produce the same prebuilt package. Use a fresh output directory for another revision. Staging fails on unexpected files, mismatched bytes, missing illustrations or a stale embedded catalog.

| Local path | Purpose |
| --- | --- |
| `work/public-social/site/` | Exactly the 140 assets in [web.sha256](review/web.sha256), plus the existing public `_headers` file |
| `work/public-social/worker.mjs` | Standalone metadata handler and embedded allowlist |
| `work/public-social/cloudflare.config.ts` | Unchanged configuration for the existing public domain and ASSETS binding |

Only the release coordinator should use this package with the existing public deployment process. Keep the generated module outside the static directory. The raw build, source tree, review files and rendering tools stay out of the uploaded assets. The application body, bundles, maps, models, notices, fonts and static HTML retain the previous file hashes. No changes to any other host or access settings are required.

## Route behavior

| Link or parameter | Preview |
| --- | --- |
| [Atlas](https://atlas.bns.studio/) or `vista=region` | Approved regional illustration |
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
```

The checker uses Twitterbot's user agent with application JavaScript disabled. It inspects the actual DOM, image responses, dimensions and hashes. It also exercises the app at desktop and phone sizes, including the 2D fallback, credits dialog, walk, place switch, reload, regional map and three software WebGL2 destinations. This test uses the local ASSETS simulation. Live edge behavior, third-party cache refresh and physical devices require separate checks.

## Recreate or extend the art

The [catalog reader](catalog.mjs) enumerates the same places, districts, stops and alternate historical state as the viewer. Each new stop needs an accurate Spanish [image description](descriptions.es.json). Select the overview members and any camera adjustments in [styling.json](styling.json). Review the generated plan and adjust the locked release baseline deliberately when adding future atlas data. Never derive image paths from free-form request text.

Run the following after a full build. The renderer uses Blender 4.3.2 Cycles on the CPU, 36 samples, seed 81 and deterministic per-scene seeds. Use the browser version in [render.json](review/render.json) and the lockfile's Manrope font for typesetting. `--install` writes the local reviewed artwork and contact sheet. `--write` regenerates the checked-in card table and manifests. Neither command deploys.

```sh
node social/plan.mjs
node social/coast.mjs
blender -b --factory-startup -noaudio -t 7 --python-exit-code 1 --python social/render.py --
python3 social/print.py --install
node social/release.mjs --write
node social/release.mjs --check
npm test
```

Append `--draft --only tijuana-playas--malecon` to the Blender command for a quick proof. The installer rejects draft frames. To reproduce the final JPEG composition without modifying the tracked files, run `python3 social/print.py` with the full local frame set. Compare `work/cards/printed/` to `social/art/`. Renderer and browser versions can affect pixels. The committed cards and their recorded SHA-256 hashes are the release originals.

### Geometry, interpretation and credits

- Individual landmark studies import the atlas LOD1 geometry. The overview boards display three separate models at different scales. Their tabletop arrangement is illustrative. The Malecón detail is a larger-scale section of the same deck.
- Coastal scenes use the atlas relief and water mask, the viewer's deck and stair geometry and mapped footprints where heights are available. The display does not establish access conditions or precise dimensions. Cork, decorative vegetation, surf, pigments, lighting and the vineyard motifs are illustrative treatments.
- The approved regional and CECUT illustrations are retained verbatim. Their [originals and exports](../review/social-preview-20261230/directions/final-candidates/) are independent of the model rendering pipeline.
- [Attribution and reuse](../NOTICES.md) covers the MIT source and original geometry, © OpenStreetMap contributors under ODbL, terrain from Mapzen and INEGI, and other layers where applicable. The website preserves the full notices and font licenses. The card manifest identifies specific compressed source assets, raw mesh hashes and map windows. Each area's existing `data/<area>/receipt.json` records layer, model and reference details. No third-party photographs, sound or basemap tiles are used in the renderer.
