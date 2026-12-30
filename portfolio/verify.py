"""Verify the pinned public site without contacting any live service."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
SOURCE = 'e1d3b81b5b347595acfcbc90ef8973abde2decb1'
TREE = '60c3a5cbba83faa3f723501852ac3466935c7a1e'
PIN = 'a4986a81f299244c4e53439be39f74ab1518729e555fc591fd911c1acd7d2705'
EVIDENCE = ROOT / "review/tijuana-extension"
sys.path.insert(0, str(ROOT / "pipeline"))
from verified_site import manifest, check


def inspect(site):
    site = site.absolute()
    reference = (EVIDENCE / "web.sha256").read_bytes()
    check(hashlib.sha256(reference).hexdigest() == PIN, "unreviewed manifest")
    files = list(site.rglob("*"))
    check(site.resolve() == site and all(not p.is_symlink() and
          (p.is_dir() or p.is_file()) for p in files), "unexpected links or special files")
    raw, names = manifest(site)
    check(raw == reference and len(names) == 89, "site differs from source build")
    check(sorted(p.relative_to(site).as_posix() for p in files if p.is_file()) == names,
          "unexpected site files")
    check((site / "NOTICES.md").read_bytes() == (ROOT / "NOTICES.md").read_bytes(),
          "source notices differ")
    licenses = (site / "THIRD_PARTY.txt").read_text()
    for label in ["Community Data License Agreement - Permissive - Version 2.0",
                  "three.js authors", "Baja California 3D contributors",
                  "Manrope Project Authors", "Fraunces Project Authors", "IBM Corp."]:
        check(label in licenses, "missing license " + label)
    check(licenses.count("OPEN FONT LICENSE") == 3 and licenses.count("MIT License") == 2,
          "software or font notices")
    check((ROOT / "LICENSE").read_text().strip() in licenses, "missing project license")
    sensitive = re.compile(
        rb"(?i)(?:-----BEGIN [A-Z ]*PRIVATE KEY|github_pat_[a-z0-9_]{32,}|gh[pousr]_[a-z0-9]{32,}|"
        rb"AKIA[A-Z0-9]{16}|authorization:\s*bearer |[?&](?:token|access_token|api_key|signature)=|"
        rb"/(?:Users|home|workspace|private/tmp)/[A-Za-z0-9._-]+/|localhost[:/]|127\.0\.0\.1[:/]|"
        rb"cloudflareaccess\.com|\.workers\.dev|\.internal/|private-preview|\.local/|"
        rb"sendBeacon\s*\(|googletagmanager|google-analytics\.com|static\.cloudflareinsights\.com|"
        rb"posthog\.com|sentry\.io|WebSocket\s*\(|XMLHttpRequest\s*\()")
    hosts = set()
    maps = models = byte_count = 0
    for name in names:
        b = (site / name).read_bytes()
        byte_count += len(b)
        if name.endswith(".bin"):
            b = gzip.decompress(b)
        check(not sensitive.search(b), "unexpected sensitive string or network feature " + name)
        for match in re.findall(rb'https?://([a-zA-Z0-9.:-]+)', b):
            hosts.add(match.decode().lower())
        if name.endswith(".glb.bin"):
            models += 1
            check(b[:4] == b"glTF" and len(b) == int.from_bytes(b[8:12],"little"), name)
            obj = json.loads(b[20:20 + int.from_bytes(b[12:16],"little")])
            check(not obj.get("images") and all("uri" not in m for m in obj.get("buffers",[])),
                  "non-local model resource " + name)
        if name.endswith("/map.bin"):
            maps += 1
        if name.endswith((".html", ".svg", ".css")):
            check(not re.search(rb'''(?i)(?:src\s*=\s*["']|url\(\s*["']?|@import\s*["'])(?:https?:)?//''', b),
                  "remote resource " + name)
    check((maps, models, byte_count) == (6, 60, 12948371), "package size or layout")
    layers = {}
    for name in [n for n in names if n.endswith("/receipt.json")]:
        area = name.split("/")[1]
        credits = json.loads((site / name).read_bytes())["attribution"]["layers"]
        text = json.dumps(credits)
        needed = ["OpenStreetMap contributors","ODbL-1.0","Mapzen","INEGI","USGS","NOAA"]
        if area not in ("tijuana","tijuana-playas"):
            needed.extend(["Microsoft","CDLA-Permissive-2.0","Google Research","Copernicus"])
        if area == "valle-de-guadalupe":
            needed.append("imipens.org")
        check(all(k in text for k in needed), "credits " + area)
        layers[area] = [r["source"] for r in credits]
    check(len(layers) == 6, "area credits")
    browser = {}
    for key in ["chromium","webkit"]:
        item = json.loads((EVIDENCE / (key + ".json")).read_bytes())
        check(item["passed"] and not item["errors"] and item["manifestSHA256"] == PIN
              and item["localGETs"] == 89 and len(item["samples"]) == 19, "browser evidence " + key)
        browser[key] = {"version": item["version"], "localGETs": item["localGETs"],
                        "views": len(item["samples"]), "errors": len(item["errors"])}
    return {"source": SOURCE, "tree": TREE, "manifestSHA256": PIN,
            "files": len(names), "bytes": byte_count, "maps": maps, "glbLevels": models,
            "sourceCredits": layers, "referenceAndNamespaceHosts": sorted(hosts),
            "priorBrowserResultsForIdenticalManifest": browser}


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("site", type=Path, nargs="?", default=ROOT / "site")
    args = ap.parse_args()
    print(json.dumps(inspect(args.site), indent=2, ensure_ascii=False))
