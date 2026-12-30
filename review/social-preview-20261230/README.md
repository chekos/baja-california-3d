# Social preview and discoverability (public Atlas only)

Source: exact publicly deployed web manifest in ../public-portfolio-20261230/web.sha256.
The CECUT image uses the authentic Atlas rendering in ../tijuana/desktop-cecut.jpg, not synthetic promotional art. Map credits remain visible. Editable card.html reads the same built Fraunces/Manrope fonts from dist; render in a 1200×630 browser viewport. The app icon SVG derives from the existing brand mark; PNGs are rendered at 512 and downscaled.

No change to map JavaScript, geometry, data, routing, body, or private preview. The public homepage is canonical for query-state URLs; all of them share the same editorial card for now. Metadata, robots, sitemap, and manifest are static so crawlers get them without JavaScript. This branch targets the public Atlas only; never publish these public canonical/indexing tags as a private-preview release.

Gate: static metadata tests, 88 unchanged existing assets, all nine new files, body byte equality, full manifest and Cloudflare prebuilt dry run. Actual live scraper caching/ranking is controlled by third parties.
