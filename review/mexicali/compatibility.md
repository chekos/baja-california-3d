# Mexicali compatibility notes

## Atlas

The [study window](../../sources/mexicali/README.md) covers central Mexicali with the international boundary clipping the map. The local topography matters. The central 96% of the source elevations fall between 0 and 5.7 m. A floor at sea level would remove real variation in this data.

After model replacements the [independent viewer](README.md) draws 26,391 outlines. It has 14,721 estimates from the 2023 height layer and 26 estimates from mapped floor counts. The remaining 11,644 have no estimate and lie flat. The 29 tree symbols reflect individual map nodes. Missing coverage is substantial. The height, terrain, footprint and model sources are listed separately in [the asset receipt](assets.json).

The browser run covers five stops in two viewport sizes, two closer cameras, offline replay, keyboard controls, the 2D fallback and automated accessibility checks. The [small-screen replay](screens.json) tests each map pin on four emulated phone sizes, including landscape orientation. It caught a stretched zoom bar covering part of the map. Markers now avoid the current controls as well as one another. A short landscape screen may require scrolling the information panel. These are software-rendered browser tests. A physical phone, screen reader and production network remain untested.

## OpenCities

The [diff receipt](opencities.json) lists the exact files scoped to `places/mx/mexicali/` and the [upstream revision](https://github.com/william-wei-zhu/opencities/tree/1fa64e24ff311b095699b372ec57b5050f212b74). Git application, the place check and neighbor check passed. The [engine test](engine.json) opened each detailed model by its tour ID in an isolated local worktree.

- The exporter keeps 750 mapped buildings and 25,574 supplemental footprints. The engine estimates 26,297 heights by its own rules. The 2023 research estimates stay in the independent viewer. The former Escuela Cuauhtémoc has a 7 m tag and two floors. The model uses about 9 m to the parapet, with the flagpole above. Neither dimension is a verified survey.
- The upstream output uses 7,826 tree instances including the 29 mapped nodes. Generated trees in parks are visual approximations. The checker estimates 42,549,582 geometry bytes and 989,477 compressed opening bytes. The stream can select a smaller initial subset.
- [SIZES](speed.json) measured a 1,072 ms opening, 3,067 ms full load, 167 ms maximum pause, 47 MB of shapes, 50 MB of page memory and 0.53 MB of initial data. All five thresholds passed in this run under SwiftShader, Chromium 158, 4× CPU slowdown and a 390 × 844 viewport at DPR 2.
- Full upstream readiness needs the multi-city fixtures missing from the sparse worktree. The [Tijuana trial](../tijuana/compatibility.md) describes the limitations. The camera test excludes the site's avatar-based badge. Before submission, recheck open issues, pending contributions and coverage, run the full suite with hardware acceleration, and review the tour.

## México 3D

The [local draft](../../contributions/mexico-3d/baja-mexicali.draft.json) deliberately leaves `live_url` unset. This is the sole expected [schema](https://github.com/CoyStan/mexico-3d/blob/10317389e51ce548bdc5648c9814126e31ce130b/spec/city.schema.json) error. No landmark has an independently verified overall height, so the registry review contains no portable landmark submission. No deployment or external contribution has been made.
