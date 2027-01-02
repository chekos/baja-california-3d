"""Regenerate the two city-only proposals and optionally test an isolated, clean portal checkout."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import unicodedata

BASE = Path(__file__).resolve().parent
ATLAS = BASE.parents[2]
REVIEW = ATLAS / "review/occidente/live-20270102.json"
PIN = "e4108938534f51cee0783648890a84cae385a1ec"
IDS = ("teocaltiche", "nochistlan")


def parse(file):
    return json.loads(file.read_text(encoding="utf-8"))


def content(record):
    return (json.dumps(record, ensure_ascii=False, indent=2) + "\n").encode()


def propose(key):
    proof = parse(REVIEW)
    assert proof["source"] == "f56ba076ec3048fcef114be0bc7c26afe74f7652"
    assert proof["crawler"]["plainAndVersionedHTML"] == 112
    tour = next(t for t in proof["browser"]["mobileTours"] if t["city"] == key)
    assert tour["frames"] == 12 and not tour["errors"]
    place = parse(ATLAS / f"places/{key}.json")
    receipt = parse(ATLAS / f"review/{key}/assets.json")
    stats = receipt["stats"]
    assert len(place["stops"]) == stats["models"] == 6
    assert len(place["locality"]) == 9 and place["locality"].isdigit()
    assert sum(stats["outlines"].values()) == stats["footprints"]
    assert all(stats["outlines"][source] > 0 for source in "wmg")
    assert not stats["measuredBaseHeights"]
    assert proof["links"][key] == "https://atlas.bns.studio/?lugar=" + key
    return {
        "id": key,
        "name": place["name"] + " · Atlas en relieve 3D",
        "state": place["state"],
        "kind": "atlas",
        "center": place["center"],
        "summary": place["description"] + " Recorrido a nivel de calle en WebGL 2 y mapa 2D alternativo.",
        "stats": {
            "Huellas de edificios en la capa base": stats["footprints"],
            "Recorrido virtual (m)": stats["tourMetres"],
            "Paradas": stats["models"],
        },
        "engine": "Three.js · WebGL 2",
        "live_url": proof["links"][key],
        "repo_url": "https://github.com/chekos/baja-california-3d/tree/" + proof["source"],
        "author": {"name": "chekos", "handle": "@chekos", "github": "https://github.com/chekos"},
        "data_sources": receipt["credits"],
        "license": "MIT (código y modelos propios), ODbL 1.0, CDLA Permissive 2.0. Ver NOTICES.md.",
        "status": "beta",
    }


def norm(text):
    return unicodedata.normalize("NFD", text.casefold()).encode("ascii", "ignore").decode()


def test(repo, drafts):
    def run(*cmd):
        return subprocess.run(cmd, cwd=repo, check=True, text=True, stdout=subprocess.PIPE).stdout.strip()

    def clean():
        assert run("git", "rev-parse", "HEAD") == PIN
        assert not run("git", "status", "--porcelain", "--untracked-files=all")

    clean()
    existing = {f.stem: parse(f) for f in (repo / "cities").glob("*.json") if not f.name.startswith("_")}
    assert len(existing) == 30
    for key in IDS:
        for other in existing.values():
            assert key not in norm(other["id"] + " " + other["name"])
            assert other["live_url"] != parse(drafts[key])["live_url"]
    assert sum(value["live_url"].startswith("https://atlas.bns.studio/?lugar=")
               for value in existing.values()) == 5
    for selected in ((), (IDS[0],), (IDS[1],), IDS):
        written = {}
        try:
            for key in selected:
                target = repo / "cities" / drafts[key].name
                data = drafts[key].read_bytes()
                with target.open("xb") as out:
                    out.write(data)
                written[target] = data
            assert set(run("git", "ls-files", "--others", "--exclude-standard").splitlines()) == {
                f"cities/{k}.json" for k in selected}
            valid = run(sys.executable, "-B", "scripts/validate_registry.py").splitlines()
            assert valid[-1] == f"{len(existing) + len(selected)} proyectos válidos"
            run("npm", "--prefix", "web", "run", "build")
            bundles = sorted((repo / "web/dist/assets").glob("*.js"))
            assert bundles
            js = "".join(file.read_text(encoding="utf-8") for file in bundles)
            for key, file in drafts.items():
                assert (parse(file)["live_url"] in js) == (key in selected)
            assert all(row["live_url"] in js for row in existing.values()
                       if row["live_url"].startswith("https://atlas.bns.studio/"))
            print("+".join(selected) or "base", valid[-1], "portal OK", flush=True)
        finally:
            for target, data in written.items():
                assert not target.is_symlink() and target.read_bytes() == data
                target.unlink()
        clean()


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Use Python with checks enabled")
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--write", action="store_true", help="Update only this directory's proposals")
    cli.add_argument("--test", type=Path, help="Clean detached México 3D checkout with dependencies installed")
    args = cli.parse_args()
    drafts = {key: BASE / "cities" / f"{key}.json" for key in IDS}
    for key, file in drafts.items():
        data = content(propose(key))
        if args.write:
            file.write_bytes(data)
        assert file.read_bytes() == data, file
        print(file.name, len(data), hashlib.sha256(data).hexdigest(), flush=True)
    if args.test:
        test(args.test.resolve(), drafts)
