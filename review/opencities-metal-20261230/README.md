# OpenCities · Hardware review

[Original source and cloud results](../opencities-revision/README.md) · [Pinned runner](../opencities-revision/ACCELERATED.md) · [Preflight and candidates](preflight.json)

The preflight on 30 December 2026 confirmed an isolated visible Chrome window with WebGL 2 on Apple M1 Pro Metal. Both GitHub and the avatar hostname resolved through the ordinary system resolver. Node.js 24.23.0 was already installed. The published atlas and the four submitted PR heads remain separate from this review.

The initial large Git request returned no checkout files in four minutes. The same sparse checkout resumed by fetching the required Git objects in smaller batches. The upstream commit, sparse rules, candidate trees and official programs are unchanged.

This is a preflight checkpoint only. It does not establish timing or tour results. Run `shasum -a 256 -c SHA256SUMS` from this folder to check the evidence.
