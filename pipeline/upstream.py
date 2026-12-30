"""Audit a city archive in a disposable OpenCities checkout. Does not push or open an issue."""
import argparse
import gzip
import hashlib
import json
import os
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
AUDIT = json.loads((ROOT / "review/upstream/claims.json").read_text())
CITIES = {row["id"].split("/")[1]: row for row in AUDIT["openCities"]["candidates"]}


def command(cwd, *cmd, stdin=None, env=None):
    return subprocess.check_output(cmd, input=stdin, cwd=cwd, env=env)


def git(cwd, *args, **kwargs):
    return command(cwd, "git", *args, **kwargs)


def oid(cwd, ref):
    return git(cwd, "rev-parse", ref).decode().strip()


def sha(content):
    return hashlib.sha256(content).hexdigest()


def read_patch(slug, archive_file=None):
    item = CITIES[slug]
    ref = item["archiveCommit"]
    if archive_file is None:
        assert oid(ROOT, ref + "^") == item["source"]
        gz = git(ROOT, "show", ref + ":" + item["archive"])
    else:
        if archive_file.stat().st_size != item["bytes"]:
            raise ValueError("Unexpected archive size")
        gz = archive_file.read_bytes()
    if len(gz) != item["bytes"] or sha(gz) != item["gzipSha256"]:
        raise ValueError("Archive digest mismatch")
    raw = gzip.decompress(gz)
    assert sha(raw) == item["patchSha256"]
    prefix = "places/" + item["id"] + "/"
    paths = []
    for line in raw.splitlines():
        if not line.startswith(b"diff --git "):
            continue
        left, right = line.decode().split()[2:]
        assert left.startswith("a/" + prefix) and right == "b/" + left[2:]
        assert ".." not in left and "\\" not in left
        paths.append(left[2:])
    assert len(paths) == len(set(paths)) == 22
    return raw, sorted(paths)


def place_audit(cwd, key, base, files):
    item = CITIES[key]
    place = "places/" + item["id"]
    patch = git(cwd, "diff", "--cached", "--binary", "--full-index", "--no-color", "--", place)
    assert sha(patch) == item["patchSha256"]
    folder = cwd / place
    meta = json.loads((folder / "place.json").read_text())
    credit = (folder / "SOURCES.md").read_text()
    assert "OpenStreetMap" in credit and "ODbL" in credit and "INEGI" in credit
    assert "chekos" in meta["maintainers"] and meta["id"] == item["id"]
    assert meta["kind"] == "city" and meta["population"] >= 5000 and meta["photos"] is None
    assert len(meta["landmarks"]) == 5
    licenses = {s["name"]: s["license"] for s in meta["sources"]}
    if "Microsoft Global ML Building Footprints" in licenses:
        assert licenses["Microsoft Global ML Building Footprints"] == "CDLA-Permissive-2.0"
        assert (ROOT / "licenses/CDLA-Permissive-2.0.txt").read_text().strip() in credit
    facts = json.loads((folder / "facts.json").read_text())
    models = [json.loads(f.read_text()) for f in sorted((folder / "models").glob("*.json"))]
    sources = {s["url"] for s in meta["sources"]}
    works = {}
    for model in models:
        assert model["source"] in sources and model["license"] == "MIT" and model["by"] == "chekos"
        rev, path = model["source"].split("/blob/")[1].rsplit("/models/", 1)
        assert oid(ROOT, rev) in {item["source"], "5e82310c990ddfd53638c0f4e93708fc92f4a16e"}
        assert git(ROOT, "show", rev + ":models/" + path) == git(ROOT, "show", item["source"] + ":models/" + path)
        name = model["id"]
        assert model["name"] in credit
        works[model["building"]] = {"id": name, "name": model["name"],
            "fullBytes": (folder / "near" / (name + ".bin")).stat().st_size,
            "mobileBytes": (folder / "near" / (name + "-small.bin")).stat().st_size}
    assert len(works) == 5
    for stop in meta["landmarks"]:
        assert facts[stop["id"]]["name"] and stop["name"] == works[stop["id"]]["name"]
    params = {**os.environ, "BASE": base, "AUTHOR": "chekos"}
    report = command(cwd, "node", "packages/opencities/bin/opencities.mjs", "check", place, env=params).decode()
    near = command(cwd, "node", "site/scripts/check-neighbors.mjs", item["id"], env=params).decode()
    stats = json.loads(command(cwd, "node", "--input-type=module", "-e", """
        import { readFileSync } from 'node:fs'
        import { weightOfPlace, MOST } from './packages/opencities/src/weight.mjs'
        import { downloadOf } from './packages/opencities/src/check.mjs'
        const folder = process.argv[1]
        const opening = ['place.json', 'scene.json', 'facts.json', 'trees.bin']
        console.log(JSON.stringify({
          graphicsBytes: weightOfPlace(folder), graphicsLimit: MOST,
          openingBytes: opening.reduce((t, k) => t + downloadOf(k, readFileSync(folder + '/' + k)), 0)
        }))
        """, place))
    return {"archiveDiffSha256": sha(patch), "paths": len(files), "placeCheck": "passed",
        "neighbors": near.strip(), "advisories": [x.strip()[2:] for x in report.splitlines() if x.strip().startswith("! ")],
        "population": meta["population"], "populationSource": meta["populationSource"], "counts": meta["counts"],
        "landmarks": {s["id"]: works[s["id"]] for s in meta["landmarks"]}, "licenses": licenses, **stats}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("checkout", type=Path)
    cli.add_argument("cities", nargs="+", choices=CITIES)
    cli.add_argument("--apply", action="store_true", help="Stage archives in a fresh checkout after checksum validation")
    args = cli.parse_args()
    cwd = args.checkout.resolve()
    base = oid(cwd, "HEAD")
    assert base == AUDIT["openCities"]["inspected"]
    assert len(set(args.cities)) == len(args.cities)
    prefix = "places/mx/"
    archive = {key: read_patch(key) for key in args.cities}
    expected = sorted(p for _, files in archive.values() for p in files)
    assert git(cwd, "diff", "--name-only") == b""
    if args.apply:
        assert git(cwd, "diff", "--cached", "--name-only") == b""
        for key, (raw, _) in archive.items():
            assert not (cwd / prefix / key).exists()
            git(cwd, "apply", "--check", "--index", stdin=raw)
        for raw, _ in archive.values():
            git(cwd, "apply", "--index", stdin=raw)
    assert sorted(git(cwd, "diff", "--cached", "--name-only").decode().splitlines()) == expected
    data = {"upstream": base, "paths": len(expected), "node": command(cwd, "node", "-v").decode().strip(),
            "catalogBefore": len(list((cwd / "places").glob("*/*/place.json"))) - len(args.cities),
            "checkerBlob": oid(cwd, base + ":packages/opencities/src/check.mjs"),
            "candidates": {k: place_audit(cwd, k, base, files) for k, (_, files) in archive.items()}}
    print(json.dumps(data, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
