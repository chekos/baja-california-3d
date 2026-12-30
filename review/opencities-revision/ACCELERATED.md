# Accelerated review of the fork candidates

Use a free hardware slot with a visible Chrome window. The default upstream pin is [1fd566a7](https://github.com/william-wei-zhu/opencities/tree/1fd566a70f745f06d8feba6b3712cc5cb8e8a80c). Read the [current contribution guide](https://github.com/william-wei-zhu/opencities/blob/main/CONTRIBUTING.md), [agent instructions](https://github.com/william-wei-zhu/opencities/blob/main/AGENTS.md) and [submission workflow](https://github.com/william-wei-zhu/opencities/blob/main/.agents/skills/submit-pr/SKILL.md) again if the upstream ref changes. The runner prints a comparison link. After reviewing the change, set `CHECKED_MAIN` to its exact SHA in both terminals.

The runner only reads public remotes. It combines the candidate place directory with the upstream base in a dedicated detached scratch checkout. It verifies the old PR head, fork commit, ancestry and place tree from [candidate-checks.json](candidate-checks.json). Git commits for these local integrations are disposable. Record the tree and its two parents, which identify the code and data tested.

## First terminal

Use Node.js 24, recent Git and installed Chrome. From the directory containing this file, run the preflight first. It checks DNS with Node's ordinary resolver. Confirm hardware acceleration for WebGL2 in the visible `chrome://gpu` page. Stop if either preflight fails.

```sh
bash accelerated.sh preflight
export D="$HOME/baja-oc-review-20261230"
export CITY=tijuana
bash accelerated.sh init "$CITY" "$D"
bash accelerated.sh stage "$CITY" "$D"
bash accelerated.sh serve "$CITY" "$D"
```

`init` expects a new folder. Use it once. The shallow filtered clone includes the upstream test fixtures, city scenes, the 11 build samples and the London comparator. Allow several GB of local disk. No deployment, paid model, search key or token transfer is needed.

## Second terminal

From this same directory, with no other map or heavy workload open, run the following commands separately.

```sh
export D="$HOME/baja-oc-review-20261230"
export CITY=tijuana
bash accelerated.sh verify "$CITY" "$D"
bash accelerated.sh gate "$CITY" "$D"
bash accelerated.sh tour "$CITY" "$D"
```

- The official `npm run ready` captures the opening and five selections and evaluates the default mobile speed limits. The script also runs the documented London comparison, plus phone and desktop profiles with tour pins. Only the standard mobile check enforces timing limits. `TOUR=1` shows pins without flying the visitor tour.
- The separate tour command calls the project's unmodified review function. It checks the five visits and badge in a 1200 × 750 viewport. Keep any diagnostic showing third-party avatars local.
- After measurements, open `http://localhost:3517/<slug>` in a visible Chrome window. Perform the five-stop visitor tour on desktop and again with a phone viewport and touch emulation. Verify each arrival, the badge, all five linked detail views, far and close views, and return navigation. Record the actual browser, viewport, start/end time, number reached and any failed stop. Do not describe emulation as a physical phone test.
- Tijuana should show the dome, two hotel towers, the separate Torre de Agua Caliente and a clear stadium pitch. In Mexicali check the opening under the gate, the nearby cathedral and the open Calafia ring. In Rosarito inspect the entrance, market aisles, park target and both civic envelopes.

Stop the local server after each place. Change `CITY` in both terminals to `mexicali` and then `playas-de-rosarito`, repeating from `stage`. Check `$D/receipts/$CITY` for the actual program results. Preserve failures, including London results, separately from each city's verdict. An exit code, the official readiness statement, a clean tree, the visitor tour and owner review are independent requirements. Inspect evidence for personal paths or account details before sharing any part of it. This runner never submits a PR.
