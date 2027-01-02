"""Extract modeled heights from bounded windows of the public 2023 research rasters.

Use a Python with GDAL and NumPy. Only the city-sized selected results and a byte-range
receipt belong in Git. Each source URL identifies a static object, no API key required.
"""
import argparse
from collections import Counter
import gzip
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import tempfile

import numpy as np
from osgeo import gdal, osr

from setup import ROOT, PINS, CACHE, sha, fetch

gdal.UseExceptions()
CELL = 4
MIN_SCORE = 0.65  # Uncalibrated relative presence score, not a probability.
BANDS = {2: "building_height", 3: "building_presence"}
CFG = PINS["openBuildings"]
MAX_TRANSFER = 85_000_000


def projection(config=CFG):
    src = osr.SpatialReference()
    src.ImportFromEPSG(4326)
    src.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    dst = osr.SpatialReference()
    dst.ImportFromEPSG(int(config.get("grid", "EPSG:32611").split(":")[1]))
    return osr.CoordinateTransformation(src, dst)


def download(url, start, length, name, expected):
    if not url.startswith("https://storage.googleapis.com/open-buildings-temporal-data/v1/geotiffs/"):
        raise ValueError("Unexpected dataset")
    cache = CACHE / "temporal"
    cache.mkdir(exist_ok=True)
    path = cache / (name + "-" + str(start) + "-" + str(length) + ".part")
    end = start + length - 1
    if not path.exists():
        tmp = path.with_suffix(".tmp")
        header = subprocess.check_output([
            "curl", "--fail", "--silent", "--show-error", "--proto", "=https",
            "--retry", "2", "--range", f"{start}-{end}", "--max-filesize", str(length),
            "--dump-header", "-", url, "-o", str(tmp)], text=True)
        if not re.search(rf"^content-range: bytes {start}-{end}/[0-9]+", header, re.I | re.M):
            raise ValueError("Server did not send the requested byte range")
        if tmp.stat().st_size != length or (expected and sha(tmp) != expected):
            raise ValueError("Height tile changed")
        tmp.replace(path)
    fingerprint = sha(path)
    if path.stat().st_size != length or (expected and expected != fingerprint):
        raise ValueError("Unexpected tile content")
    return path, [start, length, fingerprint]


def windows(bounds, config=CFG):
    cfg = config["index"]
    path = fetch(cfg["file"], cfg["url"], cfg["sha256"])
    manifest = json.loads(path.read_text())
    assert [b["id"] for b in manifest["bands"][1:3]] == list(BANDS.values())
    assert len(manifest["tilesets"]) == 1
    tiles = manifest["tilesets"][0]
    assert tiles["crs"] == config.get("grid", "EPSG:32611")
    west, south, east, north = bounds
    for tile in tiles["sources"]:
        a = tile["affineTransform"]
        left, top = int(a["translateX"]), int(a["translateY"])
        assert a["scaleX"] == -a["scaleY"] == .5
        right = left + tile["dimensions"]["width"] * .5
        bottom = top - tile["dimensions"]["height"] * .5
        if east <= left or west >= right or south >= top or north <= bottom:
            continue
        url = (manifest["uriPrefix"] + tile["uris"][0]).replace("gs://", "https://storage.googleapis.com/")
        x1 = max(0, math.floor((west-left)/CELL))
        y1 = max(0, math.floor((top-north)/CELL))
        x2 = math.ceil((min(right, east)-left)/CELL)
        y2 = math.ceil((top-max(bottom, south))/CELL)
        yield {"url": url, "origin": [left, top], "window": [x1, y1, x2-x1, y2-y1]}


def band4(ds, index):
    b = ds.GetRasterBand(index)
    if b.GetDescription() != BANDS[index]:
        raise ValueError("Wrong band")
    return next(b.GetOverview(i) for i in range(b.GetOverviewCount())
                if b.GetOverview(i).XSize * CELL == ds.RasterXSize * .5)


def ranges(ds, window):
    x, y, w, h = window
    for index in BANDS:
        band = band4(ds, index)
        tw, th = band.GetBlockSize()
        for j in range(y//th, (y+h-1)//th + 1):
            row = []
            for i in range(x//tw, (x+w-1)//tw + 1):
                off = band.GetMetadataItem(f"BLOCK_OFFSET_{i}_{j}", "TIFF")
                size = band.GetMetadataItem(f"BLOCK_SIZE_{i}_{j}", "TIFF")
                if off and size and int(size):
                    row.append((int(off), int(off)+int(size)))
            if row:
                start, end = min(a for a, _ in row), max(b for _, b in row)
                if end-start > 6_500_000:
                    raise ValueError("Review file layout and transfer budget")
                yield start, end-start


def crop(tile, reviewed, budget, limit=MAX_TRANSFER):
    url = tile["url"]
    cached = {(s, n): digest for s, n, digest in (reviewed or {}).get("ranges", [])}
    receipt = {**tile, "ranges": []}

    def add(stream, start, length):
        budget[0] += length
        if budget[0] > limit:
            raise ValueError("Reduce the area or split into bounded settlement windows")
        path, item = download(url, start, length, Path(url).stem, cached[(start, length)] if reviewed else None)
        receipt["ranges"].append(item)
        stream.seek(start)
        stream.write(path.read_bytes())
        stream.flush()

    # Sparse file. The gaps are never transferred, decoded or added to Git.
    with tempfile.NamedTemporaryFile(suffix=".tif", dir=CACHE) as stream:
        add(stream, 0, 262144)
        ds = gdal.Open(stream.name)
        assert list(ds.GetGeoTransform()[::3]) == tile["origin"]
        plan = list(ranges(ds, tile["window"]))
        ds = None
        for start, length in plan:
            add(stream, start, length)
        if reviewed and receipt != reviewed:
            raise ValueError("Raster receipt mismatch")
        ds = gdal.Open(stream.name)
        data = [band4(ds, i).ReadAsArray(*tile["window"]) for i in BANDS]
        ds = None
    return receipt, data


def raster(bounds, reviewed, limit=MAX_TRANSFER, config=CFG):
    west, south, east, north = bounds
    columns = math.ceil((east-west)/CELL)
    rows = math.ceil((north-south)/CELL)
    if rows*columns > 40_000_000:
        raise ValueError("Select a smaller sampling window")
    data = np.full((2, rows, columns), -99, dtype=np.float32)
    budget = [0]
    pieces = []
    for tile in windows(bounds, config):
        prior = reviewed[len(pieces)] if reviewed else None
        receipt, fragment = crop(tile, prior, budget, limit)
        pieces.append(receipt)
        x, y, w, h = tile["window"]
        left, top = tile["origin"]
        dx = (left-west)//CELL+x
        dy = (north-top)//CELL+y
        patch = data[:, dy:dy+h, dx:dx+w]
        valid = (fragment[1] > patch[1]) & (fragment[0] > 0)
        for block, layer in zip(patch, fragment):
            block[valid] = layer[valid]
        print(Path(tile["url"]).name, tile["window"], budget[0], "bytes read so far", flush=True)
    if not pieces or (reviewed and reviewed != pieces):
        raise ValueError("Source coverage or selection changed")
    return pieces, data, budget[0]


def bbox(window, transform):
    w, s, e, n = window
    pts = transform.TransformPoints([(x, y) for x in [w, e] for y in [s, n]])
    x, y, _ = zip(*pts)
    return [CELL * int(v) for v in [math.floor(min(x)/CELL), math.floor(min(y)/CELL),
                                    math.ceil(max(x)/CELL), math.ceil(max(y)/CELL)]]


def estimate(polygon, grid):
    """Whole meters only, inside the outline, and leave weak observations blank."""
    xs, ys = zip(*polygon)
    lo_x, lo_y = max(0, math.floor(min(xs))), max(0, math.floor(min(ys)))
    hi_x, hi_y = min(grid.shape[2], math.ceil(max(xs))), min(grid.shape[1], math.ceil(max(ys)))
    if lo_x >= hi_x or lo_y >= hi_y:
        return None, "outside"
    x = np.arange(lo_x, hi_x)[None, :] + .5
    y = np.arange(lo_y, hi_y)[:, None] + .5
    inside = np.zeros((hi_y-lo_y, hi_x-lo_x), dtype=bool)
    x0, y0 = polygon[-1]
    for x1, y1 in polygon:
        if y0 != y1:
            inside ^= ((y0 > y) != (y1 > y)) & (x < x0 + (x1-x0)*(y-y0)/(y1-y0))
        x0, y0 = x1, y1
    h, score = grid[:, lo_y:hi_y, lo_x:hi_x][:, inside]
    if len(h) < 2:
        return None, "tooSmall"
    keep = (score >= MIN_SCORE) & (h >= 2) & (h <= 100)
    if keep.sum() < max(2, len(h)/2):
        return None, "weakCoverage"
    return int(np.rint(np.median(h[keep]))), "estimated"


def strips(bounds):
    """Split wider rural captures without cutting through an outline or growing the in-memory grid."""
    w, s, e, n = bounds
    max_rows = 40_000_000 // math.ceil((e-w)/CELL)
    if max_rows < 1:
        raise ValueError("Area too wide")
    if n-s > max_rows*CELL:
        # Equal groups leave room for the overlap.
        max_rows = math.ceil((n-s) / (CELL * math.ceil((n-s)/(max_rows*CELL))))
    for bottom in range(s, n, max_rows*CELL):
        yield [w, bottom, e, min(n, bottom + max_rows*CELL)]


def capture(folder, record=False):
    receipt = json.loads((folder / "manifest.json").read_text())
    config = PINS["temporalSources"].get(receipt.get("collection"), CFG)
    coords = projection(config)
    bounds = bbox(receipt["bbox"], coords)
    location = folder / "height-ranges.json"
    prior = None if record else json.loads(location.read_text())
    inputs = [a for a in receipt["artifacts"] if a["file"] in {"osm.json.gz", "ml.json.gz"}]
    for f in inputs:
        if sha(folder / f["file"]) != f["sha256"]:
            raise ValueError("Footprints changed after capture")
    raw = json.loads(gzip.decompress((folder / "osm.json.gz").read_bytes()))["buildings"]
    if any(f["file"] == "ml.json.gz" for f in inputs):
        raw.extend(json.loads(gzip.decompress((folder / "ml.json.gz").read_bytes())))
    ox, oy = receipt["center"]
    k = 222640 * math.cos(math.radians(oy))
    heights = {}
    counts = Counter()
    parts = list(strips(bounds))
    groups = [[] for _ in parts]
    for key, tags, p in raw:
        if any(tag in tags for tag in ("height", "building:levels")):
            counts["alreadyTagged"] += 1
            continue
        wgs = [(ox+x/k, oy+y/222640) for x, y in zip(p[::2], p[1::2])]
        poly = coords.TransformPoints(wgs)
        low = min(y for _, y, _ in poly)
        idx = next((i for i, a in enumerate(parts) if low < a[3]), len(parts)-1)
        groups[idx].append((key, poly))

    fragments = []
    size = 0
    for i, (part, group) in enumerate(zip(parts, groups)):
        # A building belongs to the strip of its south edge. Extend that strip
        # just enough to keep all interior cells across the seam together.
        if len(parts) > 1 and group:
            high = max(y for _, poly in group for _, y, _ in poly)
            part[3] = max(part[3], min(bounds[3], math.ceil(high/CELL)*CELL))
        saved = prior["pieces"] if prior else None
        if prior and len(parts) > 1:
            saved = saved[i]["pieces"]
        items, data, used = raster(part, saved, MAX_TRANSFER - size, config)
        size += used
        if len(parts) == 1:
            fragments = items
        else:
            fragments.append({"bounds": part, "pieces": items})
        for key, poly in group:
            ring = [((x-part[0])/CELL, (part[3]-y)/CELL) for x, y, _ in poly]
            h, reason = estimate(ring, data)
            counts[reason] += 1
            if h is not None:
                heights[key] = h
        del data
    ranges_used = {"version": 2 if len(parts) > 1 else 1, "dataset": config, "grid": config.get("grid", "EPSG:32611"), "cellMeters": CELL,
                   "bounds": bounds, "bands": list(BANDS.values()), "pieces": fragments, "sourceBytes": size}
    if prior is not None and prior != ranges_used:
        raise ValueError("Review new ranges explicitly")
    if not heights:
        raise ValueError("No height observations meet the inclusion criteria")
    # The raw outlines stay unchanged so the upstream exporter can use its own classifications.
    payload = gzip.compress(json.dumps(heights, sort_keys=True, separators=(",", ":")).encode(),
                            compresslevel=9, mtime=0)
    path = folder / "heights.json.gz"
    meta = folder / "heights.json"
    if record:
        location.write_text(json.dumps(ranges_used, indent=2)+"\n")
    output = {"version": 1, "name": "Inferred heights within footprints", "source": config["name"],
              "date": config["date"], "license": config["license"], "url": config["url"], "input": config["input"],
              "sources": inputs, "method": "Whole-meter median of 4 m overview cells. At least half of interior centers and at least two cells must pass the presence and height tests.",
              "minPresenceScore": MIN_SCORE, "validMeters": [2, 100], "counts": dict(sorted(counts.items())),
              "samples": {"file": location.name, "sha256": sha(location), "bytes": location.stat().st_size},
              "data": {"file": path.name, "sha256": hashlib.sha256(payload).hexdigest(), "bytes": len(payload)}}
    if record:
        path.write_bytes(payload)
        meta.write_text(json.dumps(output, indent=2)+"\n")
    elif output != json.loads(meta.read_text()) or payload != path.read_bytes():
        raise ValueError("Height extraction differs from committed data")
    print(output["counts"], size, "bytes of raster data. Source and estimates", "recorded" if record else "verified")
    print("Maximum estimates for spot checks", sorted(heights.items(), key=lambda e: -e[1])[:8])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--record", action="store_true", help="Record first selection or a reviewed revision")
    args = parser.parse_args()
    capture(args.folder, args.record)
