"""Rebuild La Revu's mapped controls. No route inferred from address numbers."""
from hashlib import sha256
import json
from pathlib import Path
import sys

import osmium

ROOT = Path(__file__).resolve().parents[1]
# Ordered north to south. Follow the west carriageway on the divided block.
AXIS = (781862207, 781862202, 781862206, 781862204, 1462193219, 361686015, 694978738, 694978742)
JUNCTIONS = (1233426019, 45215370, 787828172, 778541225, 777897273, 787828170, 1474063940, 790033967)
SITES = (545606516, 707049891, 475597256, 545327488, 707049853, 971768373)
MARKS = (4414025210, 5011197699, 9546320105)
PUBLIC = "name highway oneway surface height building leisure amenity historic".split()


def feature(obj, kind, coords, **extra):
    return {"type": "Feature", "id": ("n" if obj.is_node() else "w") + str(obj.id),
            "properties": {"version": obj.version, **{k: obj.tags[k] for k in PUBLIC if k in obj.tags}, **extra},
            "geometry": {"type": kind, "coordinates": coords}}


class Survey(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.found = {}
        self.ways = {}

    def node(self, obj):
        if obj.id in MARKS:
            self.found[obj.id] = feature(obj, "Point", [obj.location.lon, obj.location.lat])

    def way(self, obj):
        if obj.id not in AXIS + JUNCTIONS + SITES:
            return
        coords = [[p.lon, p.lat] for p in obj.nodes]
        closed = obj.is_closed()
        self.ways[obj.id] = [p.ref for p in obj.nodes]
        self.found[obj.id] = feature(obj, "Polygon" if closed else "LineString",
                                     [coords] if closed else coords)


def collect(survey):
    found, ways = survey.found, survey.ways
    assert set(found) == set(AXIS + SITES + JUNCTIONS + MARKS)
    start, = set(ways[AXIS[0]]).intersection(ways[JUNCTIONS[0]])
    end, = set(ways[AXIS[-1]]).intersection(ways[JUNCTIONS[-1]])
    axis = []
    for i, wid in enumerate(AXIS):
        item = found[wid]
        assert item["properties"]["name"] == "Avenida Revolución"
        part = ways[wid]
        a = part.index(start) if i == 0 else 0
        b = part.index(end) + 1 if i == len(AXIS) - 1 else len(part)
        assert not axis or axis[-1] == part[a]
        axis.extend(part[a + bool(axis):b])
        item["geometry"]["coordinates"] = item["geometry"]["coordinates"][a:b]
        item["properties"].update(sequence=i, firstVertex=a, lastVertex=b-1)
        yield item
    assert len(set(axis)) == len(axis)
    prev = -1
    for wid in JUNCTIONS:
        ref, = set(axis).intersection(ways[wid])
        index = axis.index(ref)
        assert index > prev
        prev = index
        item = found[wid]
        item["properties"].update(sharedNode=ref, axisVertex=index)
        # Keep only the intersection of the cross street with the displayed line.
        item["geometry"] = {"type": "Point", "coordinates": item["geometry"]["coordinates"][ways[wid].index(ref)]}
        yield item
    assert ways[545606516][0] in axis
    assert found[707049891]["properties"]["height"] == "9.4"
    for key in SITES + MARKS:
        yield found[key]


def main():
    source = json.loads((ROOT / "pipeline/versions.json").read_text())["osm"]
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / ".cache/baja.osm.pbf"
    assert sha256(path.read_bytes()).hexdigest() == source["sha256"], "Review changed data before rebuilding."
    survey = Survey()
    survey.apply_file(str(path), locations=True)
    head = {"type": "FeatureCollection", "attribution": "© OpenStreetMap contributors, ODbL 1.0",
            "license": "https://www.openstreetmap.org/copyright", "asOf": source["asOf"],
            "sourceSha256": source["sha256"]}
    lines = [json.dumps(item, ensure_ascii=False, separators=(",", ":")) for item in collect(survey)]
    out = ROOT / "sources/tijuana/revolucion.geojson"
    out.write_text(json.dumps(head, ensure_ascii=False)[:-1] + ', "features": [\n' + ",\n".join(lines) + "\n]}\n")
    print(len(lines), "controls", sha256(out.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()
