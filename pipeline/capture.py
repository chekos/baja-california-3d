"""Create portable, sanitized map snapshots. Run only when onboarding or refreshing a place."""
import argparse
import collections
import gzip
import json
import math
import re
from pathlib import Path

import numpy as np
import osmium
from shapely.geometry import LineString, Point, Polygon, box
from shapely.prepared import prep
from shapely.ops import polygonize, unary_union

from setup import ROOT, PINS, fetch, sha, extract_for

M = 111320
KEYS = set("""building building:part building:levels height min_height roof:height roof:shape
    highway oneway lanes maxspeed bridge tunnel layer junction natural leisure landuse
    water waterway amenity tourism historic railway man_made surface ref sport width
    aeroway admin_level boundary wikidata""".split())
ROADS = set("""motorway motorway_link trunk trunk_link primary primary_link secondary
    secondary_link tertiary tertiary_link living_street unclassified pedestrian residential
    road track service footway cycleway path steps""".split())
AREAS = {"leisure": {"park", "garden", "pitch", "stadium", "golf_course", "swimming_pool", "nature_reserve"},
         "natural": {"water", "wood", "beach", "scrub", "grassland", "sand", "wetland"},
         "landuse": {"forest", "grass", "recreation_ground", "cemetery", "meadow", "orchard", "vineyard", "farmland"},
         "amenity": {"parking", "university", "college", "fountain"},
         "man_made": {"pier", "breakwater"}, "waterway": {"river", "stream", "canal", "dock", "drain"},
         "railway": {"rail"}, "aeroway": {"runway", "taxiway"}}


def flat(points):
    return [round(v) for point in points for v in point]


def pairs(row):
    return list(zip(row[::2], row[1::2]))


def pack(path, data):
    encoded = json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()
    path.write_bytes(gzip.compress(encoded, compresslevel=9, mtime=0))
    return {"file": path.name, "bytes": path.stat().st_size, "sha256": sha(path)}


def projection(center):
    lon, lat = center
    k = math.cos(math.radians(lat)) * M

    def to(x, y):
        return round((x - lon) * k * 2), round((y - lat) * M * 2)

    def back(x, y):
        return lon + x / (2 * k), lat + y / (2 * M)
    return to, back


def terrain(center, reach, grid):
    """Sample Skadi in WGS84, north first. Quantize to decimeters after interpolation."""
    _, back = projection(center)
    ax = np.linspace(-reach * 2, reach * 2, grid)
    x, y = back(*np.meshgrid(ax, ax[::-1]))
    z, items = sample_skadi(x, y)
    dm = np.round(z * 10).astype(int)
    return {"half": reach, "across": grid, "low": int(dm.min()) / 10,
            "steps": np.diff(dm.ravel(), prepend=dm.min()).tolist()}, items


def sample_skadi(x, y):
    """Sample any rectangular lon/lat grid in the pinned tiles."""
    z = np.full(x.shape, np.nan)
    items = []
    for lon in np.unique(np.floor(x).astype(int)):
        for lat in np.unique(np.floor(y).astype(int)):
            tile = f"N{lat:02d}W{-lon:03d}"
            src = PINS["terrain"]
            url = src["url"].format(tile=tile, row=tile[:3])
            digest = src["sha256"][tile]
            items.append({"tile": tile, "url": url, "sha256": digest})
            f = fetch(tile + ".hgt.gz", url, digest)
            data = np.frombuffer(gzip.decompress(f.read_bytes()), dtype=">i2").reshape((3601, 3601))
            mask = (np.floor(x) == lon) & (np.floor(y) == lat)
            col, row = (x[mask] - lon) * 3600, (lat + 1 - y[mask]) * 3600
            i, j = col.astype(int).clip(0, 3599), row.astype(int).clip(0, 3599)
            a, b = col - i, row - j
            z[mask] = ((1 - b) * ((1 - a) * data[j, i] + a * data[j, i+1])
                       + b * ((1 - a) * data[j+1, i] + a * data[j+1, i+1]))
    if not np.all(np.isfinite(z)) or z.min() < -2000 or z.max() > 4000:
        raise ValueError("Coverage gap or invalid terrain")
    return z, items


def clip_faces(edges, reach, anchor):
    """Split the study square with real ways, keeping the face containing a point on land."""
    half = reach * 2
    frame = box(-half, -half, half, half)
    clipped = [LineString(pairs(line)).intersection(frame) for _, _, line in edges]
    faces = list(polygonize(unary_union([frame.boundary, *clipped])))
    hit = next((g for g in faces if g.covers(Point(anchor))), None)
    if hit is None or (edges and len(faces) == 1):
        raise ValueError("Boundary does not partition study area. Review input or anchor.")
    return hit, [g for g in faces if g is not hit]


def extract(path, place):
    to, _ = projection(place["center"])
    reach = place["reach"]
    radius = round(reach * 2.2)
    core = 2 * reach
    limit = place.get("maxBuildings", 30000)
    focuses = [to(*p.get("sample", p["at"])) for p in place["stops"]]
    named = {wid for p in place["stops"] for wid in [p["osm"], *p.get("named", [])]}
    wanted = {wid for p in place["stops"] for wid in [p["osm"], *p.get("replace", [])]}
    rows = collections.defaultdict(list)
    pool = []
    source = osmium.FileProcessor(path).with_locations().with_filter(
        osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter(*sorted(KEYS)))
    for way in source:
        if len(way.nodes) < 2:
            continue
        first = way.nodes[0].location
        if not first.valid():
            continue
        x, y = to(first.lon, first.lat)
        dist = max(abs(x), abs(y))
        tags = way.tags
        boundary = tags.get("admin_level") == "2" and tags.get("boundary") == "administrative"
        coast = tags.get("natural") == "coastline"
        if dist > radius * 3 and not (boundary or coast or "waterway" in tags):
            continue
        wid = "w" + str(way.id)
        building = "building" in tags and tags["building"] != "no"
        if building and (dist > radius + 500 or not way.is_closed()):
            continue
        if boundary:
            kind = "border"
        elif coast:
            kind = "coast"
        elif building:
            kind = "buildings"
        elif tags.get("highway") in ROADS and tags.get("area") != "yes":
            kind = "roads"
        elif any(tags.get(k) in allowed for k, allowed in AREAS.items()) or wid in wanted:
            kind = "ground"
        else:
            continue
        pts = []
        for node in way.nodes:
            if node.location.valid():
                point = to(node.lon, node.lat)
                if not pts or pts[-1] != point:
                    pts.append(point)
        if len(pts) < 2:
            continue
        xs, ys = zip(*pts)
        bound = radius * 2 if coast else radius
        if min(xs) > bound or max(xs) < -bound or min(ys) > bound or max(ys) < -bound:
            continue
        safe = {k: v for k, v in tags if k in KEYS}
        if place.get("kind") == "region":
            if tags.get("intermittent") == "yes" and ("waterway" in tags or tags.get("natural") == "water"):
                safe["intermittent"] = "yes"
            if tags.get("landuse") == "vineyard" and tags.get("crop") in {"grape", "grapes"}:
                safe["crop"] = tags["crop"]
        # No addresses, personal names, contacts, links or mapper metadata in a snapshot.
        if kind == "roads" or wid in named:
            if "name" in tags:
                safe["name"] = tags["name"]
        if tags.get("source", "").startswith("Ayuntamiento de Tijuana"):
            safe["municipal"] = True
        item = [wid, safe, flat(pts)]
        if not building:
            rows[kind].append(item)
            continue
        if len(pts) < 4:
            continue
        x, y = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        if max(abs(x), abs(y)) > core:
            continue
        area = abs(sum(p*q - r*s for (p, s), (r, q) in zip(pts, pts[1:]))) / 8
        if area < 10 and wid not in wanted:
            continue
        focal = min(math.hypot(x - a, y - b) for a, b in focuses) / 2
        h = re.match(r"[0-9.]+", tags.get("height", ""))
        high = float(h[0]) if h and h[0].replace(".", "", 1).isdigit() else 0
        score = (wid in wanted, focal < 210, not safe.get("municipal"),
                 area**0.62 * (1 + min(high, 140) / 22) * (1 + 3 / (1 + (focal / 500)**2)))
        pool.append((score, item))
    # Keep explicitly requested point landmarks distinct from outlines. The
    # source may map a flagpole, viewpoint or monument as one point.
    requested = {key for key in named if key.startswith("n")}
    if requested:
        ids = [int(key[1:]) for key in sorted(requested)]
        proc = osmium.FileProcessor(path, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(ids))
        for node in proc:
            key = "n" + str(node.id)
            x, y = to(node.location.lon, node.location.lat)
            if max(abs(x), abs(y)) > core:
                raise ValueError("Point landmark outside the study window")
            tags = {k: v for k, v in node.tags if k in KEYS or k == "name"}
            rows["points"].append([key, tags, [x, y]])
        if requested != {key for key, *_ in rows["points"]}:
            raise ValueError("Point landmark absent from extract")
    inland = to(*place.get("inland", place["center"]))
    coverage = box(-core, -core, core, core)
    if place.get("border"):
        coverage, _ = clip_faces(rows["border"], reach, inland)
        if coverage.area >= (4*reach)**2:
            raise ValueError("Expected international boundary")
        rows["coverage"] = flat(coverage.exterior.coords)
    if place.get("coast"):
        _, sea = clip_faces(rows["coast"], reach, inland)
        rows["sea"] = [flat(g.exterior.coords) for g in sea]
    prepared = prep(coverage)
    if place.get("kind") == "region":
        # The broad capture buffer can include coast or arroyos wholly outside
        # a rural window. Keep full source ways that touch the rendered extent.
        for group in ("ground", "coast"):
            visible = []
            for row in rows.get(group, []):
                pts = pairs(row[2])
                shape = Polygon(pts) if len(pts) > 3 and pts[0] == pts[-1] else LineString(pts)
                if prepared.intersects(shape):
                    visible.append(row)
            if visible:
                rows[group] = visible
            else:
                rows.pop(group, None)
    pool = [(score, row) for score, row in pool if prepared.covers(Point(*row[2][:2]))]
    # Keep whole buildings at the edge. Clip crossing road segments using the same mask.
    clipped = []
    for wid, tags, path in rows["roads"]:
        line = LineString(pairs(path))
        if prepared.covers(line):
            clipped.append([wid, tags, path])
        elif prepared.intersects(line):
            part = coverage.intersection(line)
            for segment in getattr(part, "geoms", [part]):
                if segment.geom_type == "LineString" and segment.length >= 2:
                    clipped.append([wid, tags, flat(segment.coords)])
    rows["roads"] = clipped
    chosen = sorted(pool, key=lambda a: a[0], reverse=True)[:limit]
    rows["buildings"] = sorted([item for _, item in chosen], key=lambda item: item[0])
    return dict(rows), len(pool)


def capture(place, dest):
    dest.mkdir(parents=True, exist_ok=True)
    src, path = extract_for(place)
    if osmium.FileProcessor(path).header.get("osmosis_replication_timestamp") != src["asOf"]:
        raise ValueError("OSM timestamp mismatch")
    reach = place["reach"]
    half = round(reach * 1.05)
    grid = min(425, round(half / 16) + 1)
    hills, tiles = terrain(place["center"], half, grid)
    features, candidates = extract(path, place)
    _, back = projection(place["center"])
    sw, ne = back(-2 * reach, -2 * reach), back(2 * reach, 2 * reach)
    receipt = {"version": 1, "id": place["id"], "center": place["center"], "reach": reach,
               "bbox": [round(v, 7) for v in (*sw, *ne)], "osm": src, "terrain": tiles,
               "candidates": candidates, "features": {k: len(v) for k, v in features.items()
                                                     if k != "coverage"},
               "artifacts": [pack(dest / "osm.json.gz", features), pack(dest / "terrain.json.gz", hills)]}
    if place.get("collection"):
        receipt["collection"] = place["collection"]
    if place.get("footprintTiles"):
        from footprints import collect
        if candidates > len(features["buildings"]):
            raise ValueError("Use all mapped buildings before adding supplementary detections")
        to, _ = projection(place["center"])
        extra, layer = collect(place, features, to, (*sw, *ne))
        receipt["extraLayers"] = [layer]
        receipt["artifacts"].append(pack(dest / "ml.json.gz", extra))
    (dest / "manifest.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps(receipt, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("place", type=Path)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    area = json.loads(args.place.read_text())
    capture(area, args.out or ROOT / "sources" / area["id"])
