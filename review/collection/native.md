# OpenCities repeatability check

These measurements apply to the four independent OpenCities exports. The atlas uses a separate renderer and its own browser tests. Valle de Guadalupe is a regional tour without a native export.

We ran the pinned [SIZES](https://github.com/william-wei-zhu/opencities/tree/1fa64e24ff311b095699b372ec57b5050f212b74) workflow three times per city in the same order, one browser at a time. Chromium 158 used SwiftShader software rendering on shared Linux x64 with a simulated 390 × 844 phone, device pixel ratio 2, 4× CPU slowdown and a local server. Results do not establish performance on a physical phone or over a cellular network.

| Export | Median open · ms | Longest freeze in each trial · ms | Over 200 ms | Median shapes / page · MB | Data to open · MB |
| --- | ---: | --- | ---: | ---: | ---: |
| Tijuana | 1,385 | 1,354 · 202 · 6,695 | 3/3 | 60 / 69 | 0.96 |
| Mexicali | 1,288 | 227 · 174 · 256 | 2/3 | 47 / 60 | 0.53 |
| Ensenada | 1,095 | 269 · 188 · 200 | 1/3 | 39 / 45 | 1.14 |
| Playas de Rosarito | 1,129 | 173 · 162 · 300 | 1/3 | 21 / 45 | 0.69 |

All 12 trials met the 250 MB shapes, 150 MB page and 2.5 MB opening data limits. The first Tijuana run took 2,074 ms to open, the only trial over two seconds. Seven trials exceeded the freeze budget. The spread for Tijuana warrants tracing on a hardware-accelerated browser before deciding which geometry or loading behavior to change. Treat the speed check as open for every export. Each trial is retained, including the 6,695 ms outlier. The four original single-run reports remain in the individual area directories.

[Raw measurements and patch hashes](native-trials.json) · [Reproduction steps](../../docs/collection.md#external-checks) · [Cross-check and submission holds](../../contributions/opencities/README.md)
