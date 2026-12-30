# Review on ca301582

[Safe update commands](HANDOFF.md) · [Exact trees](trees.json) · [Eligibility](eligibility.json) · [Test results](tests.txt) · [Changed paths and unchanged Git objects](release.json)

**All three candidate diffs are eligible for city review.** Every raw Git diff against the new base is identical to the corresponding diff against [604651ec](../README.md), including file modes, contents and paths. The eight commits change [15 paths](https://github.com/william-wei-zhu/opencities/compare/604651ec9a70b02e906e12b404e0994760fe3e29...ca30158235ec20e981168a5128f00c63cb0c87e7), including the hidden `.agents/skills/land/SKILL.md`. Places, packages, app routes, viewer components, speed and readiness tools are unchanged.

- [Butter](https://github.com/william-wei-zhu/opencities/pull/1503) now logs low GPU state during opening without discarding that sample. It previously discarded openings with at least 100 ms low. Any low time in a flight still invalidates the sample. The opening rule is provisional. The non-probe timeout increased from 7,200 to 14,400 seconds. Only Butter and its test import the GPU state module. These hardware runs used the official ready and speed tools, without Butter. Their thresholds and validity are unchanged.
- [City review](https://github.com/william-wei-zhu/opencities/pull/1545) changes permission handling for place-specific builder and art scripts. None of the three diffs includes code outside its place. The upstream functions `kindOf`, `onlyPlaces`, `pathReasons`, `dataReasons`, `mayClear` and `clearedBy` ran against the actual files and list of 365 upstream places. All three qualify for review by the seven city reviewers. No author self-clearance or new status mark was inferred. Hosted checks and human review remain pending on new commits.
- The four affected Node test files plus the Butter, posting and place-lane tests passed all 148 tests. All six Python launcher tests passed. An initial sandbox blocked a public Git fixture and a loopback listener. The unchanged suite passed with those resources available. Initial manual check invocations used a local directory as BASE and then omitted the places prefix. The logged corrected calls match the official runner. Place and neighbor checks passed on all three updated trees. Site typecheck passed.

| City | Files | Ready open / pause on 604651ec | Evidence |
|---|---:|---:|---|
| Tijuana | 17 | 636 / 108 ms | [Earlier](../tijuana/gate.json) · [New-base run](tijuana/gate.json) · [Towers](tijuana/torres-phone.jpg) |
| Mexicali | 13 | 659 / 84 ms | [Hardware](../mexicali/gate.json) · [Phone](../mexicali/phone.jpg) |
| Playas de Rosarito | 20 | 519 / 84 ms | [Hardware](../playas-de-rosarito/gate.json) · [Phone](../playas-de-rosarito/phone.jpg) |

The nine hardware tours and three production builds are from 604651ec. Before the scope narrowed, Tijuana also passed full readiness on ca301582 at 622 / 103 ms, including [London](tijuana/measurements.txt), three more badges and all [54 visible events](tijuana/visible.json). The other cities retain the original browser evidence. No production builds were repeated for the review-only changes. Each local build on 604651ec reported its optional metadata limitations.

From the runner checkout, with `P` pointing to the parent evidence folder, run `node --input-type=module < "$P/current/eligible.mjs"` for the read-only scope check. The [tree reconstruction](trees.py) uses Git tree objects from the reviewed checkouts. See [sources and credits](../../opencities-revision/SOURCES.md). No atlas deployment, registry entry or Ensenada file changed.
