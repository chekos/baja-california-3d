"""Assemble a reviewed, place-only candidate. No push or PR operation."""
from argparse import ArgumentParser
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from upstream import CITIES, ROOT, git, oid, read_patch, sha


def assemble(slug, dest, archive_file=None):
    if not __debug__:
        raise RuntimeError("Validation requires normal Python without -O")
    folder = ROOT / "contributions/opencities/candidates" / slug
    record = json.loads((folder / "candidate.json").read_text())
    archive, paths = read_patch(slug, archive_file)
    patch = (folder / "credits.diff").read_bytes()
    assert record["place"] == CITIES[slug]["id"]
    assert record["archiveCommit"] == CITIES[slug]["archiveCommit"]
    assert sha(patch) == record["creditDiffSha256"]
    assert sha(archive) == record["archiveDiffSha256"]
    assert list(record["files"]) == paths
    # Produce the exact same diff without cloning the entire world map or modifying a checkout.
    with TemporaryDirectory() as tmp:
        git(tmp, "init", "-q")
        for change in (archive, patch):
            git(tmp, "apply", "--check", "--index", "-", stdin=change)
            git(tmp, "apply", "--index", "-", stdin=change)
        assert git(tmp, "ls-files").decode().splitlines() == paths
        for path, receipt in record["files"].items():
            data = (Path(tmp) / path).read_bytes()
            assert receipt == {"bytes": len(data), "sha256": sha(data)}, path
        tree = git(tmp, "write-tree").decode().strip()
        assert oid(tmp, tree + ":places/" + record["place"]) == record["placeTree"]
        data = git(tmp, "diff", "--binary", "--full-index", "--cached", "--no-color")
        assert sha(data) == record["candidateDiffSha256"] and len(data) == record["candidateDiffBytes"]
    if dest:
        with dest.open("xb") as target:
            target.write(data)
    return record


if __name__ == "__main__":
    ap = ArgumentParser(description=__doc__)
    ap.add_argument("slug", choices=list(CITIES))
    ap.add_argument("--out", type=Path, help="a new, uncompressed .patch file")
    ap.add_argument("--archive", type=Path, help="optional matching .patch.gz from the pinned public archive")
    args = ap.parse_args()
    r = assemble(args.slug, args.out, args.archive)
    print(r["place"], len(r["files"]), "files", r["candidateDiffSha256"], "for", r["base"])
