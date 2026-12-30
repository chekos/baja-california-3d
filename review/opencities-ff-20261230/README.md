# City-only fast-forwards

Use the existing candidates directly. This supersedes the integration-commit instructions in [the earlier handoff](../opencities-metal-20261230/current/HANDOFF.md). The PRs can advance with an ordinary fast-forward of only the city edits. No changes to workflows, authorizations or upstream files are needed.

[Exact commit IDs, GitHub comparisons and paths](comparison.json) · [Read-only reproduction with a temporary local Git checkout](verify.sh) · [Previous browser evidence](../opencities-metal-20261230/current/README.md)

| PR | Current submission at comparison | Candidate | Tree on ca301582 | Tree on 40214a8e |
|---|---|---|---|---|
| [#1504](https://github.com/william-wei-zhu/opencities/pull/1504) | bc5e0f7480 | 6d76e4732d | 07a8581849 | a953efb781 |
| [#1484](https://github.com/william-wei-zhu/opencities/pull/1484) | 60b6194788 | 2dd7e06f3a | 11b62b76fa | 02450fe8dc |
| [#1494](https://github.com/william-wei-zhu/opencities/pull/1494) | 22fa734ed3 | 687a678a76 | 7d6887dd59 | ecd1781799 |

GitHub and a history-deepened local Git checkout agree on all three merge bases. Every commit advancing the prior head only changes its own city directory. For each city, `git merge-tree --write-tree` on ca301582 yields the exact reviewed tree. The same command on 40214a8e produces exactly the same city-only delta in paths, object IDs and modes. Its overall tree differs because of [56 newer upstream commits](https://github.com/william-wei-zhu/opencities/compare/ca30158235ec20e981168a5128f00c63cb0c87e7...40214a8e844a0252a501460818a9012f1daa679d), including engine and validation changes. Retain the measured base on the hardware receipts. No timing claims for 40214a8e. The upstream workflow tree is unchanged by the automatic merge, and the original fork workflow tree is unchanged on each candidate.

Run `bash verify.sh` with recent Git for both pinned comparisons. For an approved update, select just one entry from comparison.json, confirm the open PR, its original head, the current base and the matching candidate SHA. Check the city-only diff and ancestry in the local checkout. Advance the existing branch with `git push https://github.com/chekos/opencities.git "$candidate:refs/heads/chekos/$city"` without force. If the current branch, candidate or base has changed, inspect the new state first. Verify the resulting head and hosted merge commit's two parents and tree against the corresponding row. No PR changes were made by these checks.
