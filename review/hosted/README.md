# Hosted atlas and México 3D checks · 30 December 2026

The public atlas passed seven routes in each of two layouts on both Chromium 158 and WebKit 26.5. Both engines also completed the 19-step phone tour. Each of the five submitted registry files passed the official validator and a separate production portal build.

| Public route | Chromium desktop | WebKit phone | Submitted entry | Full build |
| --- | --- | --- | --- | --- |
| [Tijuana](https://atlas.bns.studio/?lugar=tijuana) | [View](chromium/desktop-tijuana.jpg) | [View](webkit/phone-tijuana.jpg) | [#32](https://github.com/CoyStan/mexico-3d/pull/32) | [Log](builds/tijuana.txt) |
| [Mexicali](https://atlas.bns.studio/?lugar=mexicali) | [View](chromium/desktop-mexicali.jpg) | [View](webkit/phone-mexicali.jpg) | [#33](https://github.com/CoyStan/mexico-3d/pull/33) | [Log](builds/mexicali.txt) |
| [Ensenada](https://atlas.bns.studio/?lugar=ensenada) | [View](chromium/desktop-ensenada.jpg) | [View](webkit/phone-ensenada.jpg) | [#34](https://github.com/CoyStan/mexico-3d/pull/34) | [Log](builds/ensenada.txt) |
| [Playas de Rosarito](https://atlas.bns.studio/?lugar=playas-de-rosarito) | [View](chromium/desktop-playas-de-rosarito.jpg) | [View](webkit/phone-playas-de-rosarito.jpg) | [#35](https://github.com/CoyStan/mexico-3d/pull/35) | [Log](builds/playas-de-rosarito.txt) |
| [Valle de Guadalupe](https://atlas.bns.studio/?lugar=valle-de-guadalupe) | [View](chromium/desktop-valle-de-guadalupe.jpg) | [View](webkit/phone-valle-de-guadalupe.jpg) | [#36](https://github.com/CoyStan/mexico-3d/pull/36) | [Log](builds/valle-de-guadalupe.txt) |
| [Malecón de Playas de Tijuana](https://atlas.bns.studio/?lugar=tijuana&zona=playas&parada=malecon) | [View](chromium/desktop-tijuana-playas.jpg) | [View](webkit/phone-tijuana-playas.jpg) | Tijuana route | — |
| [Tijuana in 2D](https://atlas.bns.studio/?lugar=tijuana&motor=2d) | [View](chromium/desktop-fallback.jpg) | [View](webkit/phone-fallback.jpg) | Tijuana route | — |

## Browser evidence

[Chromium data](chromium/public.json) and [WebKit data](webkit/public.json) record each URL, renderer, first stop, viewport, response, source count, credits and screenshot checksums. The repository keeps the desktop captures from Chromium and phone captures from WebKit, including credit dialogs for [Tijuana](webkit/phone-tijuana-credits.jpg), [Playas](webkit/phone-tijuana-playas-credits.jpg) and [Valle](webkit/phone-valle-de-guadalupe-credits.jpg).

- Fresh, signed-out contexts used the public hostname and verified HTTPS. The seven entry responses and both license files matched the checked-in bytes. Six distinct map streams loaded per layout. The direct route checks rejected external HTTP requests, authentication headers and non-GET requests. Each profile opened credits and sources. External source destinations were inspected as links only.
- Linux used its configured HTTPS proxy for hostname resolution. Direct `getaddrinfo` returned EAI_AGAIN. No IP override or TLS exception was used. Chromium needed the existing system-trusted public CA certificates in a disposable NSS profile. WebKit used system trust. The site CSP remained in force. The checker polls readiness from the driver because the in-page Playwright waiter uses dynamic evaluation. It repeats a read if a region change replaces the document mid-read.
- Desktop was 1360 × 860. The Playwright iPhone 13 profile used 390 × 664 CSS pixels at DPR 3 with reduced motion. Both ran with software graphics. These results do not establish physical iPhone, cellular network or hardware GPU performance.

### Tour highlights

[CECUT plaza](webkit/phone-tour/cecut-plaza.jpg) · [Orbit](webkit/phone-tour/cecut-orbit.jpg) · [Las Torres](webkit/phone-tour/las-torres.jpg) · [Plaza Río](webkit/phone-tour/plaza-rio.jpg) · [Mercado Hidalgo](webkit/phone-tour/mercado-hidalgo.jpg) · [El Toreo today](webkit/phone-tour/toreo.jpg) · [Approximate historical view](webkit/phone-tour/toreo-historico.jpg) · [Coastal walk](webkit/phone-tour/malecon.jpg) · [Plaza Monumental](webkit/phone-tour/monumental.jpg)

Each tour distinguished Torre de Agua Caliente from Las Torres, checked the 89.9 m and 110 m references, selected Valle on the regional map and returned via the other chapters. The walk reached 25 m and 1,186 m, then switched to the flat map. The 2D fallback opened at CECUT. No sampled state showed a renderer warning, horizontal overflow or collision between the tested controls.

## Registry evidence

The [exact submitted Git blobs](pr-files.json) match the [build report](registry.json) and [earlier submission record](../../portfolio/mexico-3d/submission-receipt.json). Each worktree started from [the same official revision](https://github.com/CoyStan/mexico-3d/tree/10317389e51ce548bdc5648c9814126e31ce130b) and added one JSON. The starter dry run, schema and official validator passed. Each worktree contained 25 valid projects. Locked dependencies were installed once with lifecycle scripts disabled. TypeScript and Vite built the full portal five times, with the proposed ID and live URL found together in a compiled script every time. The working tree check still showed only that JSON after each build.

The logs retain the npm environment warning and the Vite warning about the large map chunk. Trailing whitespace is stripped. These are checks of submitted changes at the recorded base. The upstream maintainers decide whether to merge them.

## Reproduce

From a checkout of this branch, verify the stored evidence offline with Python and Git.

```sh
python3 review/hosted/verify.py
```

For a fresh check use the repository's Python environment with Playwright 1.62.0, Pillow 13.0.0 and jsonschema 4.25.1, plus curl, Git and Node 24. Set `ATLAS_BROWSER` to the matching executable if needed. The portal checker stops if the upstream main revision has changed. Fresh runs write under `work/delivery/`.

```sh
ATLAS_ENGINE=webkit python3 portfolio/checks/browser.py
ATLAS_ENGINE=chromium python3 portfolio/checks/browser.py
python3 portfolio/checks/registry.py --origin https://atlas.bns.studio
```

## Attribution

Screenshots show the [independent atlas source](https://github.com/chekos/baja-california-3d/tree/e1d3b81b5b347595acfcbc90ef8973abde2decb1) with © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Terrain includes INEGI, Relieve continental, 2016 via Mapzen. Where credited, the atlas uses Microsoft Global ML Building Footprints, Google Research Open Buildings 2.5D Temporal V1 including modified Copernicus Sentinel data (2023), and the IMIP planning reference. See the [source and license notes](../../site/NOTICES.md), [third-party texts](../../site/THIRD_PARTY.txt) and [public delivery evidence](https://github.com/chekos/baja-california-3d/tree/dd179f1721ef699bebbcbf44600d1d502528006e/review/public-portfolio-20261230).
