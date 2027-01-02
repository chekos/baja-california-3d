"""Reconstruct optional upstream checkouts without downloading every city."""
from pathlib import Path
import argparse
import hashlib
import json
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PINS = json.loads((ROOT / "pipeline/versions.json").read_text())
CACHE = ROOT / ".cache"


def sha(path):
    with Path(path).open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def fetch(name, url, digest):
    """Never replace an old source with new bytes hidden behind a latest URL."""
    CACHE.mkdir(exist_ok=True)
    dest = CACHE / name
    if not dest.exists():
        tmp = dest.with_suffix(dest.suffix + ".partial")
        subprocess.run(["curl", "--fail", "--show-error", "--silent", "--location",
                        "--proto", "=https", "--retry", "2", "-o", str(tmp), url], check=True)
        if sha(tmp) != digest:
            raise ValueError(f"{url} changed. Expected {digest}, got {sha(tmp)}. "
                             "Use committed regional inputs or review a new release before repinning.")
        tmp.replace(dest)
    if sha(dest) != digest:
        raise ValueError(f"{dest} is not the reviewed version")
    return dest


def extract_for(area):
    """Bind a study to a specific state extract. Preserve the original Baja pin."""
    key = area.get("extract")
    source = PINS["stateExtracts"][key] if key else PINS["osm"]
    return source, fetch((key or "baja") + ".osm.pbf", source["url"], source["sha256"])


def checkout(key):
    src = PINS["upstream"][key]
    dst = ROOT / "work" / key
    dst.parent.mkdir(exist_ok=True)

    def git(*args):
        subprocess.run(["git", *args], cwd=dst, check=True)

    if not dst.exists():
        dst.mkdir()
        git("init", "-q")
        git("remote", "add", "origin", src["repository"])
        git("config", "remote.origin.promisor", "true")
        git("config", "remote.origin.partialclonefilter", "blob:none")
        git("fetch", "--depth=1", "--filter=blob:none", "origin", src["revision"])
        git("sparse-checkout", "set", "--no-cone", "/*", "!/*/", *src["paths"])
        git("checkout", "--detach", src["revision"])
    actual = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=dst, text=True).strip()
    if actual != src["revision"]:
        raise ValueError(f"{dst} has revision {actual}, expected {src['revision']}")
    if key == "oc":
        subprocess.run(["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund"],
                       cwd=dst, check=True)
    print(key, actual)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sources", nargs="+", choices=("oc", "mx", "osm"))
    for name in parser.parse_args().sources:
        if name == "osm":
            item = PINS[name]
            print(fetch("baja.osm.pbf", item["url"], item["sha256"]))
        else:
            checkout(name)
