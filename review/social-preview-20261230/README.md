# Social preview and discoverability (public Atlas only)

Source: exact publicly deployed web manifest in ../public-portfolio-20261230/web.sha256.
The CECUT image uses the authentic Atlas rendering in ../tijuana/desktop-cecut.jpg, not synthetic promotional art. Map credits remain visible. Editable card.html reads the same built Fraunces/Manrope fonts from dist; render in a 1200×630 browser viewport. The app icon SVG derives from the existing brand mark; PNGs are rendered at 512 and downscaled.

No change to map JavaScript, geometry, data, routing, body, or private preview. The public homepage is canonical for query-state URLs; all of them share the same editorial card for now. Metadata, robots, sitemap, and manifest are static so crawlers get them without JavaScript. This branch targets the public Atlas only; never publish these public canonical/indexing tags as a private-preview release.

Gate: static metadata tests, 88 unchanged existing assets, all nine new files, body byte equality, full manifest and Cloudflare prebuilt dry run. Actual live scraper caching/ranking is controlled by third parties.

## Live receipt

Deployed source/social assets at commit 18024a678b571cbbab0f176da4bc18a302397fa9 to the existing public assets-only Worker on 2026-12-30, current version 4fb1847a-b2c0-4e93-b7ef-2dc6b559798d. Cloudflare reports ten changed/new uploads and 88 unchanged. Exact query URL with Twitterbot/1.0 user agent returned the committed HTML; image HTTP 200 image/png 520830 bytes and exact SHA; private baja.bns.studio remained Access HTTP 302. Live asset readback in live-assets.json; Cloudflare prepends managed robots directives permitting search and preserving sitemap. No actual X post or caching claim.

## Editorial revision, v2

Owner observed the first card at actual Twitter feed size: type and URL too small, low accent contrast and unnecessary colored footer. Black-and-white editorial layout, oversized title and URL (40 px at source), bigger Tijuana label, closer crop of authentic CECUT scene. Reviewed at 588 px width. Retain v1 for caches, serve versioned v2 image for new previews. Source: card-v2.html and app/social/atlas-cecut-v2.png; updated release manifest web-v2.sha256. No other assets or page body changed.

V2 commit 869b2b880daacd0f56b1c3104441e43ab26c4792 deployed to existing public Worker version a261b6d7-0134-4889-b6f0-5adb794d3b8f. Two static files uploaded (index.html, share-v2), 97 already present. Twitterbot on root and new exact `?lugar=tijuana&parada=cecut&v=2` returned v2 image metadata; image HTTP 200 image/png, 486440 bytes, exact byte equality. The old query URL still showed v1 on an edge cache HIT immediately following deployment; share v2 URL to avoid this and X's own cache. Previous image stays available; private atlas still HTTP 302. No post sent.
