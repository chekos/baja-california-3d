# OpenCities handoff for an accelerated runner

**No pull requests have been opened.** Use the machine's real graphics acceleration and a visible Chrome tab for the visitor tour. The stock speed test must pass. These commands have no push, fork, issue, PR or deployment operation. The commands assume Bash, Git, Python 3, curl, Node 22 or later and Chrome. Run only one map at a time.

Target [william-wei-zhu/opencities on main](https://github.com/william-wei-zhu/opencities/tree/main), browser run on [01de663c](https://github.com/william-wei-zhu/opencities/commit/01de663c1eadb0a5dfeecdab7286503462db58c0). [Static compatibility](upstream-update.json) was rechecked on [8922693f](https://github.com/william-wei-zhu/opencities/commit/8922693fa82557b454f6c1d50f6b383d320a60e4). Check the [live index](https://opencities.dev/places/index.json), place directory, each linked issue and [open PRs](https://github.com/william-wei-zhu/opencities/pulls) first. Recheck the [rules](https://github.com/william-wei-zhu/opencities/blob/main/AGENTS.md#before-you-open-a-pull-request) and [submission skill](https://github.com/william-wei-zhu/opencities/blob/main/.agents/skills/submit-pr/SKILL.md) if main has changed. Stop on a newly added city or a maintainer decline. Tijuana has two issues, [#1411](https://github.com/william-wei-zhu/opencities/issues/1411) and the separate [#1291](https://github.com/william-wei-zhu/opencities/issues/1291). Acknowledge that overlap only in our own submission.

| Title | Issue | Source branch in the checkout | Exact 22-file tree | Description |
| --- | --- | --- | --- | --- |
| Add Mexicali, Baja California | [#1404](https://github.com/william-wei-zhu/opencities/issues/1404) | [baja/mexicali](../../contributions/opencities/candidates/mexicali/candidate.json) | `62b53e2e6a59ddcf00272fd39074b9a7dc80b69f` | [draft](mexicali/pull-request.md) |
| Add Ensenada, Baja California | [#1405](https://github.com/william-wei-zhu/opencities/issues/1405) | [baja/ensenada](../../contributions/opencities/candidates/ensenada/candidate.json) | `1c485983053bc065fe501be1a0c45de85d18e791` | [draft](ensenada/pull-request.md) |
| Add Playas de Rosarito, Baja California | [#1406](https://github.com/william-wei-zhu/opencities/issues/1406) | [baja/playas-de-rosarito](../../contributions/opencities/candidates/playas-de-rosarito/candidate.json) | `68b1c6894962e3501d5422e27a3d168cd9ee4d2a` | [draft](playas-de-rosarito/pull-request.md) |
| Add Tijuana, Baja California | [#1411](https://github.com/william-wei-zhu/opencities/issues/1411) | [baja/tijuana](../../contributions/opencities/candidates/tijuana/candidate.json) | `179dd644b456fb4fe4c1b74291b5c9ac51257e66` | [draft](tijuana/pull-request.md) |

## First run

The example selects Mexicali. Use a separate clean checkout for each subsequent city. Where an adequate checkout is already installed, reuse it at current main and run the staging step directly. The atlas needs only metadata and the small reviewed delta. One archived city patch is fetched from its exact public revision and checked before use. Each manifest lists the binary diff SHA-256 and all 22 individual SHA-256 values.

```sh
slug=mexicali
git clone --filter=blob:none --no-checkout --no-tags --single-branch --branch atlas/upstream-readiness https://github.com/chekos/baja-california-3d.git atlas-handoff
git -C atlas-handoff sparse-checkout set --no-cone '/pipeline/' '/review/upstream/claims.json' '/contributions/opencities/candidates/'
git -C atlas-handoff checkout
git clone --filter=blob:none --no-checkout --no-tags --single-branch --branch main https://github.com/william-wei-zhu/opencities.git "oc-$slug"
git -C "oc-$slug" sparse-checkout set --no-cone --stdin < atlas-handoff/pipeline/runner-sparse.txt
git -C "oc-$slug" checkout
bash atlas-handoff/pipeline/stage-candidate.sh "$slug" "oc-$slug"
```

The sparse list includes the real site, upstream test fixtures, all scene files needed for the tests and the London comparator. Allow several GB with dependencies. Reuse the same public atlas metadata for subsequent slugs. [Four clean GitHub rehearsals](staging.json) reproduced all 88 paths and the four exact binary diffs on separate branches. A local shared clone of a previously filtered checkout failed at tree construction due to an absent, unrelated symlink object. Use a real filtered clone. The script refuses an existing branch, existing place, a dirty checkout or an unreviewed upstream main. It stages the diff and leaves it for inspection.

If main has moved again, use the comparison link printed by the script. Read the current contributing rules and submission skill. Inspect changes to the site, builder and neighboring maps, check for new test fixture requirements, and repeat the live place and issue lookup. Only after that review, run the same stage command with `--reviewed-main` followed by the exact 40-character main SHA you checked. The script verifies 17 rule and dependency blobs even with that option. A changed blob requires an updated review packet. Never carry forward the older gate result as a pass.

```sh
cd "oc-$slug"
git status --short
git diff --cached --stat
git diff --cached -- "places/mx/$slug/place.json" "places/mx/$slug/SOURCES.md"
git commit -m "Add Mexicali, Baja California"
npm ci
git status --short
export PREPARE_ONLY="mx/$slug gb/london" NEXT_TELEMETRY_DISABLED=1
npm run -s prepare-data -w site
(cd site && ../node_modules/.bin/next dev -H 127.0.0.1 -p 3517)
```

Use the matching title for another city. With that process running, in a second terminal at the OpenCities checkout, run the unaltered checks. On a Mac with installed Chrome, use the documented Chrome channel. If Chrome is unavailable use the upstream Playwright browser instructions.

```sh
slug=mexicali
export CHANNEL=chrome
npm run ready -- "mx/$slug"
npm run speed -- "mx/$slug" gb/london
```

The full gate must print **Ready**. If the profile reports a software renderer or any limit is exceeded, preserve its output. The size-only CI check is insufficient. Keep the original gate result in the review record. The London comparison needs the same engine and browser. Once the separate issue checks, official checks, tour and visual review all succeed, refresh the candidate text with the newly generated description and results. The current drafts deliberately preserve failed runs.

| Area | Local page | Gate | Generated description |
| --- | --- | --- | --- |
| Mexicali | [open](http://localhost:3517/mexicali) | `npm run ready -- mx/mexicali` | `.cache/ready/mx-mexicali/pull-request.md` |
| Ensenada | [open](http://localhost:3517/ensenada) | `npm run ready -- mx/ensenada` | `.cache/ready/mx-ensenada/pull-request.md` |
| Playas de Rosarito | [open](http://localhost:3517/playas-de-rosarito) | `npm run ready -- mx/playas-de-rosarito` | `.cache/ready/mx-playas-de-rosarito/pull-request.md` |
| Tijuana | [open](http://localhost:3517/tijuana) | `npm run ready -- mx/tijuana` | `.cache/ready/mx-tijuana/pull-request.md` |

## Before the tour

Use a network on which the stock site can resolve its public Vercel Blob destination in [the Next.js rewrite](https://github.com/william-wei-zhu/opencities/blob/01de663c1eadb0a5dfeecdab7286503462db58c0/site/next.config.ts#L66). Look at the site server log and the browser network panel during the normal tour if the picker stalls. The [additional Mexicali probe](avatar-check.json) found 17 HTTP 500 responses and DNS error `EAI_AGAIN` on this Linux runner. Do not change the application, add placeholders, bypass the picker or include its media in any submission.

The [single stock control](reference-speed.json) also failed on that runner. Never copy this control's results into a target's performance table. The [city table](README.md) shows the actual results. The upstream speed script chooses its graphics backend. Check the final graphics line on the new runner even when Chrome is installed.

## In the visible browser

1. Open the appropriate local page. Click **Tour the top 5 landmarks**. If prompted, select the offered avatar and start. Leave multiplayer off. The normal site serves the avatar for viewing. Keep those media and personal portraits out of the patch and evidence.
2. Check the first arrival, then **Next** until all five are visited and the badge is visible. Check each landmark separately even when the counter advances twice during a flight. Compare the distant map, approaches and close views with the five named sources. A successful camera selection alone earns no badge.
3. Retain actual timings, warnings, and evidence for every checked box. Confirm owner review on the same version. Check the intended fork branch and existing pull requests immediately before any submission. A branch in this packet becomes a local Git branch. A separate authorized push is required for GitHub.
