"""Build a dated planning overlay from a published administrative coordinate table.

This recipe is specific to Ensenada's 2018 program. The zonification KMZ is used
only to check interpretation. None of its coordinates, styles or images are saved.
"""
import argparse
import json
import re
import subprocess as sp
import zipfile
from xml.etree import ElementTree as ET

import osmium
import shapely
from shapely.geometry import Point, Polygon, mapping

from setup import ROOT, PINS, fetch, sha


def document(info):
    cached = ROOT / "work/imip" / info["file"]
    if cached.exists():
        if sha(cached) != info["sha256"]:
            raise ValueError("Unexpected document version")
        return cached
    return fetch("imip-" + info["file"], info["url"], info["sha256"])


def transform(pairs, src, dst):
    data = "".join(f"{x} {y}\n" for x, y in pairs)
    text = sp.check_output(["gdaltransform", "-s_srs", src, "-t_srs", dst],
                           input=data, text=True)
    result = [tuple(map(float, line.split()[:2])) for line in text.splitlines()]
    if len(result) != len(pairs):
        raise ValueError("Incomplete coordinate transformation")
    return result


def parse_table(text):
    parsed = re.findall(r"\b(\d{1,3})\s+(\d{6}\.\d{4})\s+(\d{7}\.\d{4})\b", text)
    ordered = sorted((int(i), float(x), float(y)) for i, x, y in parsed)
    if [i for i, x, y in ordered] != list(range(1, 268)):
        raise ValueError("Check column order, duplicates and missing vertices")
    points = [(x, y) for _, x, y in ordered]
    if points[0] != points[-1] or not Polygon(points).is_valid:
        raise ValueError("Invalid sector perimeter")
    return points


def reference(kmz):
    # Read a single, hash-pinned local KML member. Ignore descriptions and links.
    with zipfile.ZipFile(kmz) as zipped:
        if zipped.getinfo("doc.kml").file_size > 2_000_000:
            raise ValueError("Unexpected KML size")
        doc = ET.fromstring(zipped.read("doc.kml"))

    def coords(item):
        return [tuple(map(float, v.split(",")[:2])) for v in item.findtext(".//{*}coordinates").split()]

    parts = [Polygon(coords(p.find("{*}outerBoundaryIs")),
                     [coords(r) for r in p.findall("{*}innerBoundaryIs")])
             for p in doc.findall(".//{*}Polygon")]
    if len(parts) != 118:
        raise ValueError("Unexpected set of comparison zones")
    fixed = sum(not p.is_valid for p in parts)
    outline = shapely.union_all(shapely.make_valid(parts))
    if not outline.is_valid or outline.geom_type != "Polygon":
        raise ValueError("Unexpected comparison shape")
    return outline, fixed


def settlements(config, table, crosscheck):
    src = PINS["osm"]
    path = fetch("baja.osm.pbf", src["url"], src["sha256"])
    ids = {s["node"]: s["name"] for s in config["settlements"]}
    places = {}
    proc = osmium.FileProcessor(path, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(list(ids)))
    for n in proc:
        if n.tags.get("place") not in {"town", "village", "hamlet"}:
            raise ValueError("Check settlement type")
        pt = Point(n.location.lon, n.location.lat)
        hit = table.covers(pt)
        if crosscheck.covers(pt) != hit:
            raise ValueError("Ambiguous locality " + ids[n.id])
        places[n.id] = dict(node=n.id, name=ids[n.id], sourceName=n.tags["name"],
                            at=[pt.x, pt.y], within2018=hit)
    if set(places) != set(ids):
        raise ValueError("Settlement missing from source")
    return [places[i] for i in ids]


def build(config):
    inputs = config["inputs"]
    doc = document(inputs["table"])
    text = sp.check_output(["pdftotext", "-layout", "-f", "8", "-l", "11", doc, "-"], text=True)
    points = parse_table(text)
    projected = Polygon(points)
    wgs = [tuple(round(x, 7) for x in p) for p in transform(points, config["reference"], "EPSG:4326")]
    poly = Polygon(wgs)
    if not poly.is_valid or abs(projected.area / 10000 - config["publishedHa"]) > 30:
        raise ValueError("Verify program area and simplification")
    check, fixed = reference(document(inputs["referenceOnly"]))
    # The table retains a subset of vertices. Check their offsets in meters. The
    # complete boundary between those vertices is allowed to curve substantially.
    exterior = Polygon(transform(list(check.exterior.coords), "EPSG:4326", config["reference"]))
    max_vertex = max(Point(p).distance(exterior.boundary) for p in points)
    max_edge = projected.hausdorff_distance(exterior)
    overlap = exterior.intersection(projected).area / exterior.union(projected).area
    if not exterior.is_valid or max_vertex > 10 or abs(exterior.area / 10000 - config["publishedHa"]) > 1:
        raise ValueError("Check projection and source versions against the municipal reference")
    labels = settlements(config, poly, check)
    meta = dict(name=config["name"], year=config["year"], publishedHa=config["publishedHa"],
                simplifiedHa=round(projected.area / 10000, 2), source=config["inputs"]["table"]["url"] + "#page=8",
                scope="Approximate 2018 program area. No survey, property, appellation or jurisdictional use.",
                projectionAssumption=config["reference"], tableRows=len(points),
                referenceCheck=dict(method="projected exterior rings in meters",
                                    intersectionOverUnion=round(overlap, 5),
                                    maxVertexOffsetM=round(max_vertex, 2),
                                    discreteHausdorffM=round(max_edge, 2),
                                    fixedComparisonPolygons=fixed))
    return dict(type="FeatureCollection", features=[
        dict(type="Feature", properties=meta, geometry=mapping(poly)),
        *(dict(type="Feature", properties={k: v for k, v in p.items() if k != "at"},
               geometry=dict(type="Point", coordinates=p["at"])) for p in labels)
    ])


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--record", action="store_true")
    args = cli.parse_args()
    dest = ROOT / "sources/valle-de-guadalupe"
    cfg = json.loads((dest / "scope.json").read_text())
    result = build(cfg)
    output = dest / "sector.geojson"
    doc = json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n"
    if args.record:
        output.write_text(doc)
    if output.read_text() != doc:
        raise ValueError("Regional scope has changed")
    print(sha(output), result["features"][0]["properties"])
    print([(p["properties"]["name"], p["properties"]["within2018"]) for p in result["features"][1:]])
