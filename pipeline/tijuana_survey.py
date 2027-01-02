"""Extract only the Tijuana extension controls from the versioned Baja OSM snapshot."""
from hashlib import sha256
from pathlib import Path
import json
import math
import sys

import osmium

ROOT = Path(__file__).resolve().parents[1]
AREAS = {
    "hidalgo": [439652905, *range(475552614, 475552618), 545612517, 547778839, 1020650489],
    "rio": [546459818, 32612496, 415355075, *range(473944920, 473944926), 474945091,
            474947810, 546456746, 960718952, 546456744, *range(886179178, 886179185)],
    "toreo": [60323586, 743061710, *range(997536519, 997536524), 1026869903, 1173602709,
              1045100686],
    "playas": [15584519, 49431499, 461310898, 1072083567, 1072083568, 581394669, 581394676,
               541794478, 541794481, 541794484, 541794485, 541794486, 541794487, 276418826,
               560638232, 581394666, 581394668],
}
SELECTED = {i: zone for zone, ways in AREAS.items() for i in ways}
TAGS = "amenity landuse leisure natural building building:levels height min_height highway surface width bridge".split()


class Survey(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.selected = {}

    def way(self, obj):
        if obj.id not in SELECTED:
            return
        pts = [(n.lon, n.lat) for n in obj.nodes]
        closed = obj.is_closed()
        tags = {k: obj.tags[k] for k in TAGS if k in obj.tags}
        self.selected[obj.id] = {
            "type": "Feature", "id": f"w{obj.id}",
            "properties": {"zone": SELECTED[obj.id], "version": obj.version, **tags},
            "geometry": {"type": "Polygon" if closed else "LineString",
                         "coordinates": [pts] if closed else pts},
        }


def walk(features):
    north = features[461310898]["geometry"]["coordinates"]
    south = features[1072083567]["geometry"]["coordinates"]
    assert north[0][1] > north[-1][1] and south[0][1] < south[-1][1]
    join = south[-1]
    assert join in north and join == (-117.1239328, 32.5258878)
    route = north[:north.index(join)] + list(reversed(south))
    assert len(set(route)) == len(route)
    lengths = [math.hypot((y1 - y) * 111320, (x1 - x) * 111320 * math.cos(math.radians((y + y1) / 2)))
               for (x, y), (x1, y1) in zip(route, route[1:])]
    assert 1150 < sum(lengths) < 1250
    return {"type": "Feature", "id": "walk", "properties": {
        "zone": "playas", "fromWays": ["w461310898", "w1072083567"],
        "join": join, "approxMetres": round(sum(lengths))},
        "geometry": {"type": "LineString", "coordinates": route}}


def main():
    version = json.loads((ROOT / "pipeline/versions.json").read_text())["osm"]
    pbf = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / ".cache/baja.osm.pbf"
    if sha256(pbf.read_bytes()).hexdigest() != version["sha256"]:
        raise SystemExit("The source differs from the pinned extract. Review changes before updating the controls.")
    survey = Survey()
    survey.apply_file(str(pbf), locations=True)
    assert set(survey.selected) == set(SELECTED), set(SELECTED) - set(survey.selected)
    features = [survey.selected[i] for i in SELECTED]
    features.append(walk(survey.selected))
    output = ROOT / "sources/tijuana/extension.geojson"
    header = {"type": "FeatureCollection", "attribution": "© OpenStreetMap contributors, ODbL 1.0",
              "license": "https://www.openstreetmap.org/copyright", "asOf": version["asOf"],
              "sourceSha256": version["sha256"]}
    lines = [json.dumps(header, ensure_ascii=False)[:-1] + ', "features": [']
    lines.append(",\n".join(json.dumps(f, ensure_ascii=False, separators=(",", ":")) for f in features))
    output.write_text("\n".join(lines) + "\n]}\n")
    print(len(features) - 1, "ways and one joined walk", features[-1]["properties"], sha256(output.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()
