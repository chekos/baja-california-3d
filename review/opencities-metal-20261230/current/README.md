# OpenCities review on ca301582

[Changed files and unchanged Git objects](release.json) · [Previous hardware review](https://github.com/chekos/baja-california-3d/tree/7b6e00a8bd914b517d5616b67e1c665b6ed5a61c/review/opencities-metal-20261230)

The final upstream ref check caught [15 new files or revisions](https://github.com/william-wei-zhu/opencities/compare/604651ec9a70b02e906e12b404e0994760fe3e29...ca30158235ec20e981168a5128f00c63cb0c87e7) after all three cities passed on 604651ec. [PR 1503](https://github.com/william-wei-zhu/opencities/pull/1503) changed Butter opening diagnostics. [PR 1545](https://github.com/william-wei-zhu/opencities/pull/1545) changed city review permissions and the queue. The full upstream place and package trees, site components, contribution rules, speed tests and viewer routes have identical Git IDs across the two revisions. Site code and four test files changed, and the ready workflow requires the newest main as an ancestor.

This run uses the same [three candidate heads](../../opencities-revision/candidate-checks.json), the same physical Mac, an isolated Chrome profile, Node 24 and the same desktop and phone layouts. The runner stages one place at a time with London. Phone tests use Chromium touch emulation at 390 × 844 and DPR 2. No physical phone was tested. No upstream code or limits were modified. No city directory, deployment or PR branch is edited by these receipts.

The three new integrations are under review. No approval or release status follows from the 604651ec results. Use those earlier timings only for the version they describe.
