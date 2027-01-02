"""Select open Mexican building detections in places where OSM is sparse."""
import gzip
import json
import math
from collections import Counter

from shapely import STRtree
from shapely.geometry import box, Polygon, LineString
from shapely.prepared import prep

from setup import PINS, fetch


def tiles_for(bounds):
    west, south, east, north = bounds
    def xy(lon, lat):
        return (int((lon + 180) / 360 * 512),
                int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * 256))
    left, top = xy(west, north)
    right, bottom = xy(east, south)
    return sorted("".join(str((x >> i & 1) + 2 * (y >> i & 1)) for i in reversed(range(9)))
                  for x in range(left, right + 1) for y in range(top, bottom + 1))


def rows(pins, keys):
    for key in keys:
        tile = pins["mexico"][key]
        path = fetch(f"mx-{key}.csv.gz", tile["url"], tile["sha256"])
        with gzip.open(path) as stream:
            for n, line in enumerate(stream, 1):
                feature = json.loads(line)
                if feature["geometry"]["type"] != "Polygon":
                    continue
                # An atlas-local pointer to one record in a pinned release, never an OSM ID.
                yield "m" + key + str(n).zfill(8), feature["geometry"]["coordinates"], feature["properties"]


def select(stream, area, paths, to):
    def pairs(path):
        return list(zip(path[::2], path[1::2]))

    size = area["reach"] * 2
    window = Polygon(pairs(paths["coverage"])) if paths.get("coverage") else box(-size, -size, size, size)
    # Alternate wet and dry faces so a closed island inside the ocean stays dry.
    water = Polygon()
    for ring in paths.get("sea", []):
        water = water.symmetric_difference(Polygon(pairs(ring)))
    if not water.is_empty:
        window = window.difference(water)
    valid = prep(window)
    footprints = [Polygon(pairs(p)) for _, _, p in paths["buildings"]]
    # Prevent a detection replacing a known field, fountain, pond, landmark or a roadway.
    site = {s["osm"] for s in area["stops"]}
    for wid, tags, p in paths["ground"]:
        if len(p) < 8 or p[:2] != p[-2:]:
            continue
        if (wid in site or (area.get("researchTiles") and (tags.get("leisure") == "park" or tags.get("place") == "square"))
                or tags.get("leisure") in {"pitch", "swimming_pool"}
                or tags.get("natural") == "water" or tags.get("amenity") == "fountain"):
            footprints.append(Polygon(pairs(p)))
    occupied = STRtree([g for g in footprints if not g.is_empty])
    lanes = STRtree([LineString(pairs(p)) for _, t, p in paths["roads"]
                     if t["highway"] not in {"path", "steps", "footway", "cycleway"}
                     and t.get("tunnel") in {None, "no"}])
    rejected = Counter()
    added = []
    seen = set()
    for key, rings, info in stream:
        a, b = to(*rings[0][0][:2])
        if abs(a) > size + 1000 or abs(b) > size + 1000:
            continue
        pts = [to(*point[:2]) for point in rings[0]]
        if len(pts) < 4 or len(rings) != 1:
            rejected["complex"] += 1
            continue
        shape = Polygon(pts)
        if not shape.is_valid or shape.area < 4 * 12:
            rejected["smallOrInvalid"] += 1
            continue
        if not valid.covers(shape):
            rejected["outside"] += 1
            continue
        if len(occupied.query(shape, predicate="intersects")):
            rejected["osmOverlap"] += 1
            continue
        if len(lanes.query(shape, predicate="intersects")):
            rejected["street"] += 1
            continue
        canonical = shape.normalize().wkb
        if canonical in seen:
            rejected["repeated"] += 1
            continue
        seen.add(canonical)
        tags = {"building": "yes", "ml": True}
        if info.get("support"):
            tags["needsRaster"] = True
        h = info.get("height")
        if isinstance(h, (int, float)) and 0 < h < 500:
            tags["height"] = round(h, 1)
        added.append((shape, [key, tags, [v for pair in pts for v in pair]]))
    # Resolve overlapping detections on tile seams. Prefer larger shapes, then source order.
    added.sort(key=lambda x: (-x[0].area, x[1][0]))
    tree = STRtree([s for s, _ in added])
    keep = set()
    result = []
    for i, (shape, row) in enumerate(added):
        if any(j in keep and not shape.touches(added[j][0]) for j in tree.query(shape, predicate="intersects")):
            rejected["detectionOverlap"] += 1
            continue
        keep.add(i)
        result.append(row)
    result.sort(key=lambda x: x[0])
    return result, dict(sorted(rejected.items()))


def collect(area, paths, to, bounds):
    src = PINS["microsoft"]
    keys = tiles_for(bounds)
    if keys != sorted(area["footprintTiles"]):
        raise ValueError(f"Expected these footprint tiles for the study area: {keys}")
    items, skipped = select(rows(src, keys), area, paths, to)
    if not items:
        raise ValueError("No usable building detections")
    layer = {"name": "Supplementary building outlines", "source": "Microsoft Global ML Building Footprints",
             "url": src["source"], "license": src["license"], "agreement": "licenses/CDLA-Permissive-2.0.txt",
             "releaseFiles": [{"quadkey": k, **src["mexico"][k]} for k in keys],
             "count": len(items), "positiveHeights": sum("height" in t for _, t, _ in items),
             "localExclusions": skipped}
    layers = [layer]
    if area.get("researchTiles"):
        from research_outlines import rows as research_rows
        primary = {**paths, "buildings": [*paths["buildings"], *items]}
        extras, rejected = select(research_rows(area, bounds), area, primary, to)
        if not extras:
            raise ValueError("Missing supplemental research footprints")
        layers.append({"name": "Additional outline candidates", "dataset": PINS["openPolygons"],
                       "count": len(extras), "needsRaster": sum(bool(t.get("needsRaster")) for _, t, _ in extras),
                       "localExclusions": rejected})
        items.extend(extras)
    return items, layers
