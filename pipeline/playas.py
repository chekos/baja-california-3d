"""Reproduce and verify the clipped Playas district from the existing atlas inputs."""
from hashlib import sha256
import gzip
import json
import sys

from shapely.geometry import LineString, Polygon, Point

from capture import capture, ROOT, pairs, projection

AREA = json.loads((ROOT / "extensions/tijuana/playas.json").read_text())
DEST = ROOT / "sources" / AREA["id"]


def check():
    manifest = json.loads((DEST / "manifest.json").read_text())
    for f in manifest["artifacts"]:
        raw = (DEST / f["file"]).read_bytes()
        assert len(raw) == f["bytes"] and sha256(raw).hexdigest() == f["sha256"]
    base = json.loads(gzip.decompress((DEST / "osm.json.gz").read_bytes()))
    study = Polygon(pairs(base["coverage"]))
    wet = Polygon(pairs(base["sea"][0]))
    to, _ = projection(AREA["center"])
    assert study.is_valid and wet.is_valid and len(base["sea"]) == 1
    assert wet.contains(Point(to(-117.13, 32.53)))
    assert study.covers(Point(to(-117.12158, 32.53353)))
    assert not study.covers(Point(to(-117.12, 32.537)))
    assert all(study.buffer(1).covers(LineString(pairs(v))) for _, _, v in base["roads"])
    assert len(base["buildings"]) == manifest["candidates"]
    for key in ("roads", "ground", "coast", "border", "buildings"):
        for ident, tags, _ in base[key]:
            assert not any(t.startswith(("addr:", "contact:", "operator", "website")) for t in tags)
            if key not in ("roads",) and "name" in tags:
                assert ident in {s["osm"] for s in AREA["stops"]}
    controls = json.loads((ROOT / "sources/tijuana/extension.geojson").read_text())
    walk = next(f for f in controls["features"] if f["id"] == "walk")
    path = LineString([to(*p) for p in walk["geometry"]["coordinates"]])
    assert study.covers(path) and path.disjoint(wet)
    metres = walk["properties"]["approxMetres"]
    # Half-metre capture grid introduces small length differences.
    assert abs(path.length / 2 - metres) < 3
    paths = [LineString(pairs(x)) for key, _, x in base["roads"] if key in walk["properties"]["fromWays"]]
    assert len(paths) == 2 and paths[0].union(paths[1]).buffer(1).covers(path)
    print(f"{len(base['buildings'])} footprints, {len(base['roads'])} roads, {metres} m walk ({path.length / 2:.1f} m on the quantized grid)")


if __name__ == "__main__":
    if "--capture" in sys.argv:
        capture(AREA, DEST)
    check()
