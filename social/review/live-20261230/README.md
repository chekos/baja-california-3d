# Live release — December 30, 2026

The owner explicitly approved publishing all 41 cards. The existing Public Atlas Worker was deployed, version `164fef7e-f97a-49bb-abc4-0e21e6c41009`, from `3f90b41a43b176abc76df6a3143d47d6b87cafe1`. Cloudflare reported 39 new assets uploaded, 101 already uploaded, and only the ASSETS binding. No other Worker, host, map data or Access policy changed.

Before deployment, Node 24 checked all 140 manifest files, plus the existing headers and exact Worker configuration. The cf 1.4.0 prebuilt dry run passed. The prepared manifest SHA-256 is `90dfcb582b2ab08d031d8f720e4be7b574f088e8e1b83c72a287233b3df93d80`; the Worker SHA-256 is `019447e522804fd277825ba4ddeb8676ba3cc672b7a43de80213c0a569094e46`.

[Fresh v=5 requests](versioned.json) and [ordinary destination links](unversioned.json) each verified all 41 exact HTML responses, preserved body, OG/Twitter image and canonical URL, HTTP 200, and distinct exact image SHA-256/byte count using Twitterbot. Some requests initially saw old regional responses during propagation; both full reruns passed. Five static assets (JS, CSS, catalog, PWA manifest, sitemap) are byte-identical to the staged prior release. Cloudflare's managed robots.txt additions retain wildcard search access and the sitemap. Private preview returned HTTP 302 to its Access login. No public purge was needed. External social networks may retain their own previous card cache; use a fresh share version if needed.

The approved regional and CECUT illustrations remain byte-identical. All remaining cards use the existing Atlas model geometry as illustrative compositions. No physical device or actual Twitter posting/cache claim.

## Reproduce the crawler checks

From the repo root, stage with `node social/release.mjs --stage PATH_TO_PRIOR_PUBLIC_PAYLOAD`. Copy `check.mjs` and `check.py` to `work/live-verify/`; run `node work/live-verify/check.mjs > work/live-verify/expected.json` and then `python3 work/live-verify/check.py` (fresh URLs). The unversioned receipt used the same checks without the appended v=5 query. These are read-only HTTP GETs; results may change after later deployments.
