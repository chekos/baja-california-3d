# Isolated ready on bd4f234d

The leftover tour Chrome was gone after the VM wake. The booted iPhone 27.2 simulator was not started by this pilot and was still using CPU, so it was shut down before the official run. Default Chrome stayed idle with no city tab. Port 3517 was free. Load at the start of ready was 1.76 on 6 cores.

One unmodified `npm run ready -- mx/mexicali` ran on current main `bd4f234d9a0c56859c179008899c92a8d1ac2852`. The original 22-file tree stayed `62b53e2e6a59ddcf00272fd39074b9a7dc80b69f`. Ready started 2026-12-30T10:50:23Z and finished 10:54:02Z, exit 1.

| Place | Opens ms | All in ms | Longest freeze ms | Shapes MB | Page MB | Data to open MB | M triangles | Draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| mx/mexicali | 1272 | 2809 | **448** | 48 | 23 | 0.17 | 0.3 | 24 |

Renderer: `ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)`.

The 200 ms limit was not relaxed. Ready was not repeated.

## Profile

Of 26,310 buildings, 25,574 are anonymous photo footprints with id 0. The other 736 are mapped OpenStreetMap ways. The five landmarks are models, not those anonymous houses. 14,274 anonymous houses stand more than 1,500 m from the nearest landmark. Mexico City on the same engine has 25,690 buildings and none of them are anonymous.

Node mesh build for the original place took about 182 ms and 46 MB of shapes. The same measurement for the later smaller candidate took about 85 ms and 23 MB.

Later stock speed runs of the original place, after this red ready, passed: freeze 75 ms, then first-visit freeze 77 ms, then comparison freeze 145 ms. Those later passes do not replace the official ready result.
